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
  },

  /** Every monster in the catalog. */
  monsters: {
    /** Health (2 = twice as tough). A monster always has at least 1. */
    healthMultiplier: 1,
    /** Walking speed. */
    speedMultiplier: 1,
  },

  /** What fights and fixes pay. */
  rewards: {
    /** Coins and XP a defeated monster gives. */
    coinMultiplier: 1,
    xpMultiplier: 1,
    /** Chance (0 to 1) that a defeated monster drops a heart... */
    heartDropChance: 0.15,
    /** ...and the chance while the hero is at or below `lowHealth` half-hearts. */
    heartDropChanceWhenHurt: 0.6,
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
};

/** A catalog number times a multiplier, as a whole number that never drops below `least`. */
export function scaled(value: number, multiplier: number, least = 0): number {
  return Math.max(least, Math.round(value * multiplier));
}
