/**
 * The sounds of the victory sequence, each as one small function, so the
 * components say what happens ("a monster arrives") and the choice of sound
 * effect, pitch and volume lives here. The recipes themselves are in
 * src/game/audio/sfx.ts.
 */
import type { AudioApi, SfxName } from "@/game/bridge";
import type { RankTier } from "./rank";

/** Fireworks are background: well under the fanfare. */
const FIREWORK_VOLUME = 0.35;
/** Each burst is pitched a little differently (0.85–1.15×) so they do not sound copied. */
const FIREWORK_PITCH_SPREAD = 0.3;

export function playFirework(audio: AudioApi): void {
  audio.sfx("firework", { volume: FIREWORK_VOLUME, pitch: 1 - FIREWORK_PITCH_SPREAD / 2 + Math.random() * FIREWORK_PITCH_SPREAD });
}

/** Each group of the parade pops in a little higher than the one before. */
const ARRIVAL_PITCH_STEP = 0.08;
const ARRIVAL_VOLUME = 0.6;

/** A group of monsters arrives; `index` is its place in the line (0 = first). */
export function playArrival(audio: AudioApi, index: number): void {
  audio.sfx("catch", { pitch: 1 + index * ARRIVAL_PITCH_STEP, volume: ARRIVAL_VOLUME });
}

/** How much higher the last tick of a count-up sounds than the first. */
const TICK_PITCH_RISE = 0.5;
const TICK_VOLUME = 0.7;

/** One tick of a number counting up; `progress` is 0–1. */
export function playTallyTick(audio: AudioApi, progress: number): void {
  audio.sfx("uiMove", { pitch: 1 + progress * TICK_PITCH_RISE, volume: TICK_VOLUME });
}

/** The grade hits the report card. */
export function playStamp(audio: AudioApi): void {
  audio.sfx("stamp");
}

/** The better the medal, the bigger its fanfare (the same ladder as item rarities). */
const RANK_SFX: Readonly<Record<RankTier, SfxName>> = {
  paper: "revealCommon",
  bronze: "revealRare",
  silver: "revealEpic",
  gold: "revealLegendary",
};

export function playRank(audio: AudioApi, tier: RankTier): void {
  audio.sfx(RANK_SFX[tier]);
}
