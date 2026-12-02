import { describe, expect, it } from "vitest";
import { GAME_CONFIG } from "@/game.config";
import { ALL_ITEMS } from "@/lib/game/catalog";
import { playerStats } from "@/lib/game/progress";
import {
  RESTOCK_COST,
  SUPPLIES,
  TRAININGS,
  TRAINING_TIERS,
  burnFeather,
  buyStockItem,
  buySupply,
  buyTraining,
  drinkPotion,
  freeRestock,
  itemPrice,
  restock,
  restockRefusal,
  shopOf,
  shopStock,
  stockRefusal,
  supplyCount,
  supplyRefusal,
  trainingCost,
  trainingRefusal,
  trainingTier,
} from "@/lib/game/shop";
import { defaultSave, sanitizeSave } from "@/lib/game/store";
import type { SaveData, ShopSave } from "@/lib/types";
import { STARTER_IDS, deepFreeze, expectValidSave, saveWith } from "./helpers";

const SHOP = GAME_CONFIG.shop;

/** Enough coins for everything the stall sells. Frozen, so a rule that mutated its input would throw. */
const rich = (overrides: Partial<SaveData> = {}): SaveData => deepFreeze(saveWith({ coins: 100_000, ...overrides }));

/** A save that already used the stall, with some fields replaced. */
const shopWith = (overrides: Partial<ShopSave>): ShopSave => ({ ...shopOf(defaultSave()), ...overrides });

const SELLABLE = ALL_ITEMS.filter((item) => !item.starter);

/** Buys with a rule that must succeed (a null would be a bug in the test). */
function must(save: SaveData | null): SaveData {
  expect(save).not.toBeNull();
  return save as SaveData;
}

describe("supplies", () => {
  it("sells a potion for its price and puts it in the bag", () => {
    const before = rich();
    const after = must(buySupply(before, "potion"));
    expect(after.coins).toBe(before.coins - SHOP.potionCost);
    expect(supplyCount(after, "potion")).toBe(1);
    expect(supplyCount(after, "feather")).toBe(0);
    expect(before.shop).toBeUndefined(); // the input save was not touched
  });

  it("stops at the carry limit of each supply", () => {
    for (const supply of SUPPLIES) {
      let save = rich();
      for (let i = 0; i < supply.carryLimit; i++) save = must(buySupply(save, supply.id));
      expect(supplyCount(save, supply.id)).toBe(supply.carryLimit);
      expect(supplyRefusal(save, supply.id)).toBe("full");
      expect(buySupply(save, supply.id)).toBeNull();
    }
  });

  it("refuses when the hero cannot pay, without changing anything", () => {
    const poor = deepFreeze(saveWith({ coins: SHOP.potionCost - 1 }));
    expect(supplyRefusal(poor, "potion")).toBe("poor");
    expect(buySupply(poor, "potion")).toBeNull();
    expect(supplyRefusal(saveWith({ coins: SHOP.potionCost }), "potion")).toBeNull();
  });

  it("uses up one potion per drink and none when the bag is empty", () => {
    const two = rich({ shop: shopWith({ potions: 2 }) });
    const one = must(drinkPotion(two));
    expect(supplyCount(one, "potion")).toBe(1);
    expect(one.coins).toBe(two.coins);
    expect(drinkPotion(must(drinkPotion(one)))).toBeNull();
    expect(drinkPotion(defaultSave())).toBeNull();
  });

  it("burns the one feather and then has none", () => {
    const carrying = must(buySupply(rich(), "feather"));
    const burnt = must(burnFeather(carrying));
    expect(supplyCount(burnt, "feather")).toBe(0);
    expect(burnFeather(burnt)).toBeNull();
  });
});

describe("training", () => {
  it("charges each tier its own, rising price", () => {
    let save = rich();
    for (let tier = 0; tier < TRAINING_TIERS; tier++) {
      const cost = trainingCost(save, "vitality");
      expect(cost).toBe(SHOP.trainingCosts[tier]);
      const before = save.coins;
      save = must(buyTraining(save, "vitality"));
      expect(save.coins).toBe(before - (cost ?? 0));
      expect(trainingTier(save, "vitality")).toBe(tier + 1);
    }
    expect([...SHOP.trainingCosts]).toEqual([...SHOP.trainingCosts].sort((a, b) => a - b));
  });

  it("stops at the last tier", () => {
    const maxed = rich({ shop: shopWith({ training: { vitality: TRAINING_TIERS, keenEye: 0, quickFeet: 0 } }) });
    expect(trainingCost(maxed, "vitality")).toBeNull();
    expect(trainingRefusal(maxed, "vitality")).toBe("maxed");
    expect(buyTraining(maxed, "vitality")).toBeNull();
    expect(trainingRefusal(maxed, "keenEye")).toBeNull();
  });

  it("refuses a tier the hero cannot pay for", () => {
    const poor = deepFreeze(saveWith({ coins: SHOP.trainingCosts[0] - 1 }));
    expect(trainingRefusal(poor, "quickFeet")).toBe("poor");
    expect(buyTraining(poor, "quickFeet")).toBeNull();
  });

  it("keeps the three trainings apart", () => {
    const save = must(buyTraining(must(buyTraining(rich(), "keenEye")), "keenEye"));
    expect(TRAININGS.map((training) => trainingTier(save, training.id))).toEqual([0, 2, 0]);
  });

  it("adds every tier to the hero's stats", () => {
    const base = playerStats(defaultSave());
    const trained = playerStats(saveWith({ shop: shopWith({ training: { vitality: 2, keenEye: 3, quickFeet: 1 } }) }));
    expect(trained.maxHp).toBe(base.maxHp + 2 * SHOP.vitalityHealthPerTier);
    expect(trained.critChance).toBeCloseTo(base.critChance + 3 * SHOP.keenEyeCritPerTier);
    expect(trained.dashCooldownMult).toBeCloseTo(base.dashCooldownMult * (1 - SHOP.quickFeetCooldownCutPerTier));
  });

  it("stacks with charms: the Coffee Mug's halved dash gets shorter still", () => {
    const coffee = ALL_ITEMS.find((item) => item.slot === "charm" && item.effect === "dash");
    if (!coffee) throw new Error("the catalog has no dash charm");
    const wearing = saveWith({ owned: [...STARTER_IDS, coffee.id], equipped: { ...defaultSave().equipped, charms: [coffee.id] } });
    const trained = { ...wearing, shop: shopWith({ training: { vitality: 0, keenEye: 0, quickFeet: TRAINING_TIERS } }) };
    expect(playerStats(trained).dashCooldownMult).toBeLessThan(playerStats(wearing).dashCooldownMult);
    expect(playerStats(trained).dashCooldownMult).toBeGreaterThan(0);
  });
});

describe("today's stock", () => {
  it("shows the same shelf for the same save", () => {
    const save = rich();
    expect(shopStock(save)).toEqual(shopStock(save));
    expect(shopStock(save)).toHaveLength(SHOP.stockSize);
  });

  it("only offers items the hero does not own, never a starter item, at the price of their rarity", () => {
    const owned = [...STARTER_IDS, ...SELLABLE.slice(0, 20).map((item) => item.id)];
    for (let seed = 0; seed < 50; seed++) {
      const save = rich({ owned, shop: shopWith({ stockSeed: seed }) });
      for (const entry of shopStock(save)) {
        expect(owned).not.toContain(entry.item.id);
        expect(entry.item.starter).toBeFalsy();
        expect(entry.price).toBe(SHOP.stockPrices[entry.item.rarity]);
        expect(entry.sold).toBe(false);
      }
    }
  });

  it("always has a weapon in front while one is left to buy", () => {
    for (let seed = 0; seed < 50; seed++) {
      expect(shopStock(rich({ shop: shopWith({ stockSeed: seed }) }))[0].item.slot).toBe("weapon");
    }
  });

  it("has no two of the same item", () => {
    for (let seed = 0; seed < 50; seed++) {
      const ids = shopStock(rich({ shop: shopWith({ stockSeed: seed }) })).map((entry) => entry.item.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("sells an item: the hero pays, owns it, and it stays on the shelf as sold", () => {
    const before = rich();
    const shelf = shopStock(before);
    const bought = shelf[1];
    const after = must(buyStockItem(before, bought.item.id));
    expect(after.coins).toBe(before.coins - bought.price);
    expect(after.owned).toContain(bought.item.id);
    // The rest of the shelf did not move.
    expect(shopStock(after).map((entry) => entry.item.id)).toEqual(shelf.map((entry) => entry.item.id));
    expect(shopStock(after).map((entry) => entry.sold)).toEqual([false, true, false, false]);
    // And it cannot be bought twice.
    expect(stockRefusal(after, bought.item.id)).toBe("sold");
    expect(buyStockItem(after, bought.item.id)).toBeNull();
    expectValidSave(sanitizeSave(after));
  });

  it("refuses items that are not on the shelf, unknown ids, and prices the hero cannot pay", () => {
    const save = rich();
    const onShelf = new Set(shopStock(save).map((entry) => entry.item.id));
    const elsewhere = SELLABLE.find((item) => !onShelf.has(item.id));
    expect(buyStockItem(save, elsewhere?.id ?? "")).toBeNull();
    expect(buyStockItem(save, "no-such-item")).toBeNull();

    const first = shopStock(save)[0];
    const poor = deepFreeze(saveWith({ coins: first.price - 1 }));
    expect(stockRefusal(poor, first.item.id)).toBe("poor");
    expect(buyStockItem(poor, first.item.id)).toBeNull();
  });

  it("replaces an item the hero got somewhere else with the next one", () => {
    const save = rich();
    const [first] = shopStock(save);
    const wonAtTheWell = { ...save, owned: [...save.owned, first.item.id] };
    const shelf = shopStock(wonAtTheWell);
    expect(shelf.map((entry) => entry.item.id)).not.toContain(first.item.id);
    expect(shelf).toHaveLength(SHOP.stockSize);
  });

  it("restocks for a fee: a different shelf, and nothing on it is sold", () => {
    const before = must(buyStockItem(rich(), shopStock(rich())[0].item.id));
    const after = must(restock(before));
    expect(after.coins).toBe(before.coins - RESTOCK_COST);
    expect(shopOf(after).stockSeed).toBe(shopOf(before).stockSeed + 1);
    expect(shopStock(after).every((entry) => !entry.sold)).toBe(true);
    expect(shopStock(after).map((entry) => entry.item.id)).not.toEqual(shopStock(before).map((entry) => entry.item.id));
  });

  it("does not restock without the fee", () => {
    const poor = deepFreeze(saveWith({ coins: RESTOCK_COST - 1 }));
    expect(restockRefusal(poor)).toBe("poor");
    expect(restock(poor)).toBeNull();
  });

  it("restocks for free after a purified dungeon, keeping the coins", () => {
    const before = rich();
    const after = freeRestock(before);
    expect(after.coins).toBe(before.coins);
    expect(shopOf(after).stockSeed).toBe(1);
  });

  it("has nothing to restock once every item left is already on the shelf", () => {
    // The hero owns everything except three items: all three are on the shelf.
    const missing = SELLABLE.slice(0, 3).map((item) => item.id);
    const save = rich({ owned: ALL_ITEMS.map((item) => item.id).filter((id) => !missing.includes(id)) });
    expect(shopStock(save).map((entry) => entry.item.id).sort()).toEqual([...missing].sort());
    expect(restockRefusal(save)).toBe("nothing");
    expect(restock(save)).toBeNull();
    expect(freeRestock(save)).toBe(save);
  });

  it("shows an empty shelf to a hero who owns everything", () => {
    expect(shopStock(rich({ owned: ALL_ITEMS.map((item) => item.id) }))).toEqual([]);
  });

  it("prices every rarity higher than the one below", () => {
    const priceOf = (rarity: string) => itemPrice(SELLABLE.find((item) => item.rarity === rarity) ?? SELLABLE[0]);
    expect(priceOf("common")).toBeLessThan(priceOf("rare"));
    expect(priceOf("rare")).toBeLessThan(priceOf("epic"));
    expect(priceOf("epic")).toBeLessThan(priceOf("legendary"));
  });
});

describe("the stall in the save file", () => {
  it("leaves a save from before the stall without a shop field", () => {
    const old = JSON.parse(JSON.stringify(defaultSave()));
    expect(sanitizeSave(old).shop).toBeUndefined();
    expect(sanitizeSave(old)).toEqual(defaultSave());
    expect(shopOf(sanitizeSave(old))).toEqual({ potions: 0, feathers: 0, training: { vitality: 0, keenEye: 0, quickFeet: 0 }, stockSeed: 0, sold: [] });
  });

  it("brings a valid shop back unchanged", () => {
    let save = must(buySupply(rich(), "potion"));
    save = must(buyTraining(save, "keenEye"));
    save = must(buyStockItem(save, shopStock(save)[0].item.id));
    save = must(restock(save));
    const reloaded = sanitizeSave(JSON.parse(JSON.stringify(save)));
    expect(reloaded).toEqual(save);
    expectValidSave(reloaded);
  });

  it("clamps a hand-edited shop to the limits", () => {
    const edited = { ...defaultSave(), shop: { potions: 99, feathers: -3, training: { vitality: 50, keenEye: "lots", quickFeet: 1.9 }, stockSeed: -5, sold: ["twig", "no-such-item", 7] } };
    const shop = sanitizeSave(edited).shop;
    expect(shop).toEqual({
      potions: SHOP.potionCarryLimit,
      feathers: 0,
      training: { vitality: TRAINING_TIERS, keenEye: 0, quickFeet: 1 },
      stockSeed: 0,
      sold: ["twig"], // owned, so it may stay; unknown ids and non-strings are dropped
    });
  });

  it("turns a garbage shop into an empty one", () => {
    for (const garbage of ["potions", 42, [1, 2], true]) {
      expect(sanitizeSave({ ...defaultSave(), shop: garbage }).shop).toEqual(shopOf(defaultSave()));
    }
  });
});
