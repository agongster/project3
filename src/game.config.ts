/**
 * GAME CONFIG: the numbers that decide how the game FEELS, in one place.
 *
 * Change a number, save the file, and the running game reloads with it
 * (`npm run dev`). Every value below is the game's normal setting, so
 * putting a number back restores the original behaviour.
 *
 * Units: distances are pixels (one tile = 16 px), times are seconds, and
 * health is counted in half-hearts (10 = five hearts).
 * A "multiplier" scales the values of the design sheet
 * (src/lib/game/catalog.ts): 1 = as designed, 2 = double, 0.5 = half.
 *
 * To change ONE weapon or ONE monster instead of all of them, edit its row
 * in src/lib/game/catalog.ts.
 */
export const GAME_CONFIG = {
  /** How the hero moves. */
  movement: {
    /** Walking speed in px per second (before speed charms). */
    walkSpeed: 85,
    /** Seconds to reach full speed, and to stop. Smaller = snappier. */
    accelerationSec: 0.088,
    decelerationSec: 0.05,
    /** Walking speed while swinging a weapon, as a share of normal (0.6 = 60%). */
    speedWhileAttacking: 0.7,
    /** A dash covers this many px in this many seconds, then needs the cooldown. */
    dashDistance: 45,
    dashSec: 0.15,
    dashCooldownSec: 0.7,
  },

  /** The hero's health. */
  hero: {
    /** Starting health in half-hearts (10 = five hearts). */
    startingHealth: 10,
    /** Half-hearts gained at each bonus-heart level (levels 3, 6 and 9). */
    healthPerBonusHeart: 2,
    /** Half-hearts a heart pickup restores. */
    heartPickupHeals: 2,
    /** Scales every hit the hero takes (0.5 = monsters hurt half as much, 0 = invincible). */
    damageTakenMultiplier: 1,
    /** Seconds the hero cannot be hurt again after a hit. */
    invulnerableAfterHitSec: 1.0,
  },

  /** The hero's attacks. These scale EVERY weapon in the catalog. */
  attack: {
    /** Damage per hit. A hit always does at least 1. */
    damageMultiplier: 1,
    /** Time between swings (0.5 = twice as fast). */
    cooldownMultiplier: 1,
    /** How far a weapon reaches or a shot flies. */
    rangeMultiplier: 1,
    /** How far a hit pushes a monster back. */
    knockbackMultiplier: 1,
    /** A critical hit does this many times the damage. */
    criticalHitMultiplier: 2,
    /**
     * No one-shots without a powerful weapon: a weapon with at least this much
     * damage per hit (before critical hits) is "powerful". Any other blow that
     * would defeat a monster still at full health leaves it hanging on with 1
     * half-heart instead. Set to 1 to let every weapon one-shot again.
     */
    powerfulWeaponDamage: 3,
  },

  /** Every monster in the catalog. */
  monsters: {
    /** Health (2 = twice as tough). A monster always has at least 1. */
    healthMultiplier: 1,
    /** Walking speed. */
    speedMultiplier: 1,
  },

  /**
   * Champions: the toughest monster of each dungeon with 4 or more monsters
   * (and no boss), crowned and made a mini-boss. Their fight is in
   * src/game/entities/monsters/championBrain.ts and championMoves.ts.
   */
  champions: {
    /** Health compared to its species (3 = three times as tough), and never less than the minimum. */
    healthMultiplier: 3,
    minimumHealth: 18,
    /** A defeated champion drops this many times its species' coins. */
    coinMultiplier: 4,
    /** Seconds between its signature moves (a random time between the two numbers)... */
    signatureEverySec: [4.5, 6] as [number, number],
    /** ...once it is "riled" (health at or below this share, 0.6 = 60%), when a third move joins... */
    riledBelow: 0.6,
    riledSignatureEverySec: [3.2, 4.2] as [number, number],
    /** ...and once it is "enraged": moves throw extras and hits no longer pause it. */
    enragedBelow: 0.3,
    enragedSignatureEverySec: [2.4, 3.2] as [number, number],
    /** Half-hearts a signature move's orb or floor mark takes. */
    signatureDamage: 1,
    /** Orbs in one ring of its crown burst (fewer = wider gaps to slip through). */
    burstOrbs: 8,
    /** Floor marks it drops under the hero in one go, fresh and enraged. */
    marks: 3,
    enragedMarks: 5,
  },

  /** What fights and fixes pay. */
  rewards: {
    /** Coins and XP a defeated monster gives. */
    coinMultiplier: 1,
    xpMultiplier: 1,
    /** Chance (0 to 1) that a defeated monster drops a heart... */
    heartDropChance: 0.15,
    /** ...and the chance while the hero is at or below `lowHealth` half-hearts. */
    heartDropChanceWhenHurt: 0.45,
    lowHealth: 4,
    /** Each combo step adds this share of coins (0.1 = +10%), up to the cap (2 = double). */
    comboCoinBonus: 0.1,
    comboCoinCap: 2,
    /** Seconds a combo survives without another defeat. */
    comboWindowSec: 2.5,
    /** Fixing a bug in the code pays this many times what fighting its monster pays. */
    fixCoinMultiplier: 2,
    fixXpMultiplier: 2,
    /** Picking the right fix in the finisher ("CRITICAL SUBDUE!") pays this many times. */
    criticalSubdueCoinMultiplier: 2,
    criticalSubdueXpMultiplier: 2,
    /** Coins closer than this many px fly to the hero (before magnet charms). */
    coinMagnetRadius: 28,
  },

  /** The Wishing Well. */
  wishingWell: {
    /** Coins for one wish, and for a bundle of ten. */
    wishCost: 30,
    tenWishCost: 270,
  },

  /** The market stall in Town Square (the rules are in src/lib/game/shop.ts). */
  shop: {
    /** Health Potion: its price in coins, how many the hero can carry, and the half-hearts one heals (4 = two hearts). */
    potionCost: 25,
    potionCarryLimit: 3,
    potionHeals: 4,
    /** Phoenix Feather: its price and how many the hero can carry. It is used up instead of fainting... */
    featherCost: 80,
    featherCarryLimit: 1,
    /** ...and the hero stands back up with this many half-hearts (6 = three hearts), unhurtable for this long. */
    featherRevivesWith: 6,
    featherInvulnerableSec: 2,
    /** Training: coins for tier 1, tier 2 and tier 3 of each training. One price per tier, so three tiers. */
    trainingCosts: [80, 160, 320],
    /** What ONE tier of each training gives: half-hearts of health, critical-hit chance (0.05 = 5%), dash cooldown cut (0.1 = 10% shorter). */
    vitalityHealthPerTier: 2,
    keenEyeCritPerTier: 0.05,
    quickFeetCooldownCutPerTier: 0.1,
    /** Today's stock: how many items are on the shelf, and what one costs by its rarity. */
    stockSize: 4,
    stockPrices: { common: 40, rare: 120, epic: 300, legendary: 700 },
    /** Coins to swap the shelf for new items. */
    restockCost: 15,
  },
};

/** A catalog number times a multiplier, as a whole number that never drops below `least`. */
export function scaled(value: number, multiplier: number, least = 0): number {
  return Math.max(least, Math.round(value * multiplier));
}
