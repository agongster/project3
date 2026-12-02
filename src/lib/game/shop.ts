/**
 * The market stall in Town Square: coins buy things outright here (the
 * Wishing Well next door is the gamble). Three shelves:
 *
 *   1. SUPPLIES  used up in a fight, carried in the save
 *        Health Potion    press Q to drink one: heals two hearts
 *        Phoenix Feather  used up by itself when the hero would faint
 *   2. TRAINING  permanent upgrades, three tiers each, each tier dearer
 *        Vitality (+1 heart) · Keen Eye (+5% critical hits) · Quick Feet (dash 10% sooner)
 *   3. TODAY'S STOCK  a few catalog items the hero does not own yet, at a
 *        fixed price by rarity; a restock swaps them for others
 *
 * Every price and limit is a number in `GAME_CONFIG.shop` (src/game.config.ts).
 * What the hero has bought lives in `save.shop` (see `ShopSave` in
 * src/lib/types.ts); a save from before the stall has no such field, and
 * `shopOf` then answers with an empty one.
 *
 * Like the Wishing Well's rules (gacha.ts), every function here is pure:
 * it takes a save and returns a new one, or null when the purchase cannot
 * happen. `...Refusal` says why, so the UI can grey the button out.
 *
 * What the things DO is not decided here: playerStats (progress.ts) adds
 * the training tiers to the hero's stats, and the engine drinks potions and
 * burns feathers (src/game/entities/supplies.ts).
 */
import { GAME_CONFIG } from "@/game.config";
import { ALL_ITEMS, getItem } from "@/lib/game/catalog";
import type { ItemDef } from "@/lib/game/catalog";
import { awardItem, hasCoins, spendCoins } from "@/lib/game/actions";
import { mulberry32, shuffled } from "@/lib/rng";
import type { SaveData, ShopSave, TrainingId } from "@/lib/types";

const SHOP = GAME_CONFIG.shop;

// ───────────────────────────── The shelves ─────────────────────────────

export type SupplyId = "potion" | "feather";

export interface SupplyDef {
  id: SupplyId;
  name: string;
  /** One short line for the shelf label (it must fit on one line of the smallest game window). */
  blurb: string;
  /** Coins for one. */
  cost: number;
  /** The most the hero can carry. */
  carryLimit: number;
}

/** 4 half-hearts → "2 hearts". */
function heartsText(halfHearts: number): string {
  const hearts = halfHearts / 2;
  return `${hearts} ${hearts === 1 ? "heart" : "hearts"}`;
}

/** 0.05 → "5%". */
function percentText(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

export const SUPPLIES: readonly SupplyDef[] = [
  {
    id: "potion",
    name: "Health Potion",
    blurb: `Press Q to drink: +${heartsText(SHOP.potionHeals)}`,
    cost: SHOP.potionCost,
    carryLimit: SHOP.potionCarryLimit,
  },
  {
    id: "feather",
    name: "Phoenix Feather",
    blurb: `Revives you once with ${heartsText(SHOP.featherRevivesWith)}`,
    cost: SHOP.featherCost,
    carryLimit: SHOP.featherCarryLimit,
  },
];

export interface TrainingDef {
  id: TrainingId;
  name: string;
  /** What every tier adds, in words. */
  perTier: string;
}

export const TRAININGS: readonly TrainingDef[] = [
  { id: "vitality", name: "Vitality", perTier: `+${heartsText(SHOP.vitalityHealthPerTier)} of health` },
  { id: "keenEye", name: "Keen Eye", perTier: `+${percentText(SHOP.keenEyeCritPerTier)} critical hits` },
  { id: "quickFeet", name: "Quick Feet", perTier: `Dash ready ${percentText(SHOP.quickFeetCooldownCutPerTier)} sooner` },
];

/** How many tiers every training has (one price per tier in the config). */
export const TRAINING_TIERS = SHOP.trainingCosts.length;

/** Coins to swap the shelf for new items. */
export const RESTOCK_COST = SHOP.restockCost;

/** Starter items are owned from the start, so they are never for sale. */
const SELLABLE_ITEMS: readonly ItemDef[] = ALL_ITEMS.filter((item) => !item.starter);

/** Why a purchase cannot happen right now. */
export type Refusal =
  | "full" // already carrying as many as allowed
  | "maxed" // every tier of the training is bought
  | "sold" // not on the shelf, or already bought
  | "nothing" // a restock would not bring anything new
  | "poor"; // not enough coins

// ───────────────────────────── Reading the save ─────────────────────────────

/** A stall nobody has bought from yet. */
function emptyShop(): ShopSave {
  return { potions: 0, feathers: 0, training: { vitality: 0, keenEye: 0, quickFeet: 0 }, stockSeed: 0, sold: [] };
}

/** What the hero has bought at the stall (an empty record for a save from before it). */
export function shopOf(save: SaveData): ShopSave {
  return save.shop ?? emptyShop();
}

/** How many of a supply the hero carries. */
export function supplyCount(save: SaveData, id: SupplyId): number {
  const shop = shopOf(save);
  return id === "potion" ? shop.potions : shop.feathers;
}

/** The save with the hero carrying `count` of a supply. */
function withSupplyCount(save: SaveData, id: SupplyId, count: number): SaveData {
  const shop = shopOf(save);
  return { ...save, shop: id === "potion" ? { ...shop, potions: count } : { ...shop, feathers: count } };
}

// ───────────────────────────── Supplies ─────────────────────────────

function supplyDef(id: SupplyId): SupplyDef {
  return SUPPLIES.find((supply) => supply.id === id) ?? SUPPLIES[0];
}

/** Why the hero cannot buy this supply right now, or null when they can. */
export function supplyRefusal(save: SaveData, id: SupplyId): Refusal | null {
  const supply = supplyDef(id);
  if (supplyCount(save, id) >= supply.carryLimit) return "full";
  return hasCoins(save, supply.cost) ? null : "poor";
}

/** Buys one potion or feather. Returns null, changing nothing, when `supplyRefusal` says no. */
export function buySupply(save: SaveData, id: SupplyId): SaveData | null {
  if (supplyRefusal(save, id) !== null) return null;
  const paid = spendCoins(save, supplyDef(id).cost);
  return paid && withSupplyCount(paid, id, supplyCount(paid, id) + 1);
}

/** Uses up one supply. Returns null when the hero carries none. */
function takeOneSupply(save: SaveData, id: SupplyId): SaveData | null {
  const count = supplyCount(save, id);
  return count > 0 ? withSupplyCount(save, id, count - 1) : null;
}

/** One Health Potion fewer (the engine heals the hero). Null when the hero has none. */
export function drinkPotion(save: SaveData): SaveData | null {
  return takeOneSupply(save, "potion");
}

/** One Phoenix Feather fewer (the engine stands the hero back up). Null when the hero has none. */
export function burnFeather(save: SaveData): SaveData | null {
  return takeOneSupply(save, "feather");
}

// ───────────────────────────── Training ─────────────────────────────

/** Tiers of a training the hero has bought (0 to TRAINING_TIERS). */
export function trainingTier(save: SaveData, id: TrainingId): number {
  return shopOf(save).training[id];
}

/** Coins for the NEXT tier of a training, or null when every tier is bought. */
export function trainingCost(save: SaveData, id: TrainingId): number | null {
  // trainingCosts[0] is the price of tier 1, so the tiers already bought index the next price.
  return SHOP.trainingCosts[trainingTier(save, id)] ?? null;
}

/** Why the hero cannot buy the next tier right now, or null when they can. */
export function trainingRefusal(save: SaveData, id: TrainingId): Refusal | null {
  const cost = trainingCost(save, id);
  if (cost === null) return "maxed";
  return hasCoins(save, cost) ? null : "poor";
}

/** Buys the next tier of a training. Returns null, changing nothing, when `trainingRefusal` says no. */
export function buyTraining(save: SaveData, id: TrainingId): SaveData | null {
  const cost = trainingCost(save, id);
  if (cost === null) return null;
  const paid = spendCoins(save, cost);
  if (!paid) return null;
  const shop = shopOf(paid);
  return { ...paid, shop: { ...shop, training: { ...shop.training, [id]: shop.training[id] + 1 } } };
}

// ───────────────────────────── Today's stock ─────────────────────────────

/** Coins for a catalog item: a fixed price for its rarity. */
export function itemPrice(item: ItemDef): number {
  return SHOP.stockPrices[item.rarity];
}

export interface StockEntry {
  item: ItemDef;
  price: number;
  /** True once the hero bought it from this shelf (it stays there, crossed out, until a restock). */
  sold: boolean;
}

/**
 * The items on the shelf right now. The same save always shows the same
 * shelf, because the only randomness is a shuffle seeded by `stockSeed`:
 *
 *   1. shuffle the whole catalog with the seed (same seed, same order);
 *   2. keep the items the hero does not own, plus the ones bought from this
 *      very shelf (so a bought item does not make the others jump around);
 *   3. put the first weapon in front, so there is always a weapon to save
 *      up for while any is left;
 *   4. take the first `stockSize`.
 *
 * Fewer entries (or none) come back once the hero owns nearly everything.
 */
export function shopStock(save: SaveData): StockEntry[] {
  const { stockSeed, sold } = shopOf(save);
  const owned = new Set(save.owned);
  const inShelfOrder = shuffled(mulberry32(stockSeed), SELLABLE_ITEMS);
  const wanted = inShelfOrder.filter((item) => !owned.has(item.id) || sold.includes(item.id));
  const weapon = wanted.find((item) => item.slot === "weapon");
  const weaponFirst = weapon ? [weapon, ...wanted.filter((item) => item !== weapon)] : wanted;
  return weaponFirst.slice(0, SHOP.stockSize).map((item) => ({ item, price: itemPrice(item), sold: sold.includes(item.id) }));
}

/** Why the hero cannot buy this item right now, or null when they can. */
export function stockRefusal(save: SaveData, itemId: string): Refusal | null {
  const entry = shopStock(save).find((candidate) => candidate.item.id === itemId);
  if (!entry || entry.sold) return "sold";
  return hasCoins(save, entry.price) ? null : "poor";
}

/**
 * Buys an item off the shelf: the hero pays its price and owns it, through
 * the same `awardItem` the Wishing Well and the chests use. Returns null,
 * changing nothing, when `stockRefusal` says no.
 */
export function buyStockItem(save: SaveData, itemId: string): SaveData | null {
  const item = getItem(itemId);
  if (!item || stockRefusal(save, itemId) !== null) return null;
  const paid = spendCoins(save, itemPrice(item));
  if (!paid) return null;
  const owning = awardItem(paid, item).save;
  const shop = shopOf(owning);
  return { ...owning, shop: { ...shop, sold: [...shop.sold, itemId] } };
}

/** The save with a new shelf: the next seed, and nothing sold from it yet. */
function withNewStock(save: SaveData): SaveData {
  const shop = shopOf(save);
  return { ...save, shop: { ...shop, stockSeed: shop.stockSeed + 1, sold: [] } };
}

/** True when the hero does not own some item that is not on the shelf: a restock has something new to show. */
function restockBringsSomethingNew(save: SaveData): boolean {
  const onShelf = new Set(shopStock(save).map((entry) => entry.item.id));
  return SELLABLE_ITEMS.some((item) => !save.owned.includes(item.id) && !onShelf.has(item.id));
}

/** Why the hero cannot pay for a restock right now, or null when they can. */
export function restockRefusal(save: SaveData): Refusal | null {
  if (!restockBringsSomethingNew(save)) return "nothing";
  return hasCoins(save, RESTOCK_COST) ? null : "poor";
}

/** Pays RESTOCK_COST for a new shelf. Returns null, changing nothing, when `restockRefusal` says no. */
export function restock(save: SaveData): SaveData | null {
  if (restockRefusal(save) !== null) return null;
  const paid = spendCoins(save, RESTOCK_COST);
  return paid && withNewStock(paid);
}

/**
 * A new shelf for free: the stall's thank-you each time a dungeon is
 * purified. The same save comes back when there would be nothing new to show.
 */
export function freeRestock(save: SaveData): SaveData {
  return restockBringsSomethingNew(save) ? withNewStock(save) : save;
}
