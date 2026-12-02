/**
 * The script of the victory sequence: its stages, their order and how long
 * each one lasts. Plain numbers and functions (no React), so every timing
 * can be read here and is unit-tested (tests/shell/victory.test.ts).
 *
 *   moment ──► parade ──► tally ──► results
 *
 *   moment   a flash, the world dims, "THE LAND IS PURE!" slams in
 *   parade   the hero walks in, then the repo's monsters arrive one group at a time
 *   tally    the results panel appears; its numbers count up one by one,
 *            then the grade is stamped on and the rank medal is awarded
 *   results  the finished panel with its buttons (it stays until closed)
 *
 * Skipping (a click, Enter, Space or Escape) jumps straight to `results`.
 */

export type VictoryStage = "moment" | "parade" | "tally" | "results";

/** The stages in the order they play. */
export const STAGE_ORDER: readonly VictoryStage[] = ["moment", "parade", "tally", "results"];

// ───────────────────────────── Moment ─────────────────────────────

/** Long enough for the 2 s fanfare (`victory` in src/game/audio/sfx.ts) to ring out under the title. */
export const MOMENT_MS = 2000;

// ───────────────────────────── Parade ─────────────────────────────

/** The parade is counted in animation frames: one step of the hero's walk cycle. */
export const PARADE_FRAME_MS = 140;
/** Frames the hero needs to walk in before the first monsters arrive. */
export const PARADE_WALK_FRAMES = 6;
/** Frames between one group of monsters and the next (about 0.4 s: time to read a label). */
export const PARADE_GROUP_FRAMES = 3;
/** Frames the full line-up stays on screen before the tally. */
export const PARADE_HOLD_FRAMES = 8;

/** How far the parade has come after `frame` frames. */
export function paradeProgress(frame: number, groupCount: number): { heroArrived: boolean; groupsShown: number } {
  const heroArrived = frame >= PARADE_WALK_FRAMES;
  if (!heroArrived) return { heroArrived, groupsShown: 0 };
  // The first group arrives together with the hero, then one more every PARADE_GROUP_FRAMES.
  const arrived = Math.floor((frame - PARADE_WALK_FRAMES) / PARADE_GROUP_FRAMES) + 1;
  return { heroArrived, groupsShown: Math.min(groupCount, arrived) };
}

/** Length of the parade for `groupCount` groups of monsters. */
export function paradeMs(groupCount: number): number {
  return (PARADE_WALK_FRAMES + groupCount * PARADE_GROUP_FRAMES + PARADE_HOLD_FRAMES) * PARADE_FRAME_MS;
}

// ───────────────────────────── Tally ─────────────────────────────

/** The tally moves in beats: each stat takes one beat. */
export const TALLY_BEAT_MS = 350;
/** Beats before the first stat, while the panel pops in. */
export const TALLY_LEAD_BEATS = 1;
/** Beats the grade stamp gets (the thump and the shake). */
export const TALLY_STAMP_BEATS = 2;
/** Beats the rank medal gets before the buttons appear. */
export const TALLY_RANK_BEATS = 2;

export interface TallyProgress {
  /** How many stats are on screen (they appear in order). */
  statsShown: number;
  /** True once the report-card grade is stamped on. */
  stamped: boolean;
  /** True once the rank medal is awarded. */
  ranked: boolean;
}

/** Everything revealed: the state of the finished panel. */
export function tallyDone(statCount: number): TallyProgress {
  return { statsShown: statCount, stamped: true, ranked: true };
}

/** What the tally shows on `beat` (0 = the panel just appeared). */
export function tallyProgress(beat: number, statCount: number): TallyProgress {
  const stampBeat = TALLY_LEAD_BEATS + statCount;
  return {
    statsShown: Math.max(0, Math.min(statCount, beat - TALLY_LEAD_BEATS + 1)),
    stamped: beat >= stampBeat,
    ranked: beat >= stampBeat + TALLY_STAMP_BEATS,
  };
}

/** Length of the tally for `statCount` stats. */
export function tallyMs(statCount: number): number {
  return (TALLY_LEAD_BEATS + statCount + TALLY_STAMP_BEATS + TALLY_RANK_BEATS) * TALLY_BEAT_MS;
}

// ───────────────────────────── The whole sequence ─────────────────────────────

/** What the timings depend on: how much there is to show. */
export interface SequenceCounts {
  /** Groups of monsters in the parade. */
  groups: number;
  /** Numbers in the tally. */
  stats: number;
}

/** How long `stage` lasts, or null for `results`, which stays until the player leaves. */
export function stageMs(stage: VictoryStage, counts: SequenceCounts): number | null {
  if (stage === "moment") return MOMENT_MS;
  if (stage === "parade") return paradeMs(counts.groups);
  if (stage === "tally") return tallyMs(counts.stats);
  return null;
}

/** The stage after `stage` (`results` is the last one and follows itself). */
export function nextStage(stage: VictoryStage): VictoryStage {
  const index = STAGE_ORDER.indexOf(stage);
  return STAGE_ORDER[Math.min(index + 1, STAGE_ORDER.length - 1)];
}

/** Length of the whole sequence up to the finished panel. */
export function sequenceMs(counts: SequenceCounts): number {
  return MOMENT_MS + paradeMs(counts.groups) + tallyMs(counts.stats);
}
