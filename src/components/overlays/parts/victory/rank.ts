/**
 * The final RANK on the victory screen: a medal and a title earned from what
 * the save and the progress already record. Plain functions, no React.
 *
 * The score is out of 100 points:
 *
 *   60  real fixes     the share of the repo's bugs fixed in the code itself
 *                      (a bug only ignored with `# noqa` earns nothing)
 *   20  chests         the share of the repo's chests opened
 *   20  right fixes    right answers to "Which fix really squashes this bug?",
 *                      out of the monsters of this repo that can ask it
 *
 * Real fixes weigh the most because fixing the code is the point of the
 * game. The gold medal also needs a clean sweep: not a single ignored bug.
 */
import type { RepoHealth } from "@/lib/game";

export type RankTier = "gold" | "silver" | "bronze" | "paper";

/** Points each part of the score is worth; they add up to 100. */
export const RANK_POINTS = { fixes: 60, chests: 20, picks: 20 } as const;

/** The lowest score that earns each medal (below bronze: the paper ribbon). */
export const GOLD_SCORE = 90;
export const SILVER_SCORE = 70;
export const BRONZE_SCORE = 45;

/** The title that goes with each medal. */
export const RANK_TITLES: Readonly<Record<RankTier, string>> = {
  gold: "Grand Purifier",
  silver: "Master Mender",
  bronze: "Bug Wrangler",
  paper: "Apprentice Tidier",
};

export interface VictoryRank {
  tier: RankTier;
  title: string;
  /** 0–100, a whole number. */
  score: number;
  /** The points each part earned (whole numbers that add up to `score`). */
  points: { fixes: number; chests: number; picks: number };
}

/** `done` out of `total` as a share 0–1. Nothing to do counts as all done. */
function share(done: number, total: number): number {
  if (total <= 0) return 1;
  return Math.max(0, Math.min(1, done / total));
}

/** The medal for a score. `sealed` is how many bugs are only ignored: gold needs zero. */
export function rankTier(score: number, sealed: number): RankTier {
  if (score >= GOLD_SCORE && sealed === 0) return "gold";
  if (score >= SILVER_SCORE) return "silver";
  if (score >= BRONZE_SCORE) return "bronze";
  return "paper";
}

/**
 * The rank for a finished repo.
 *
 * `fixesPicked` is the save's lifetime count of right finisher answers (the
 * same number the stats show) and `finisherCount` how many monsters of this
 * repo could ask the question; the share is capped at 1, so picks from
 * earlier repos can fill this part but never overflow it.
 */
export function victoryRank(
  health: Pick<RepoHealth, "fixed" | "sealed" | "total" | "chestsOpened" | "chestsTotal">,
  fixesPicked: number,
  finisherCount: number,
): VictoryRank {
  const points = {
    fixes: Math.round(share(health.fixed, health.total) * RANK_POINTS.fixes),
    chests: Math.round(share(health.chestsOpened, health.chestsTotal) * RANK_POINTS.chests),
    picks: Math.round(share(fixesPicked, finisherCount) * RANK_POINTS.picks),
  };
  const score = points.fixes + points.chests + points.picks;
  const tier = rankTier(score, health.sealed);
  return { tier, title: RANK_TITLES[tier], score, points };
}

/** How the score adds up: "82/100: real fixes 49/60, chests 17/20, right fixes 16/20". */
export function rankBreakdown(rank: VictoryRank): string {
  const { fixes, chests, picks } = rank.points;
  return `${rank.score}/100: real fixes ${fixes}/${RANK_POINTS.fixes}, chests ${chests}/${RANK_POINTS.chests}, right fixes ${picks}/${RANK_POINTS.picks}`;
}
