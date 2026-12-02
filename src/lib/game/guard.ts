/**
 * THE GUARD: beating a bug takes BOTH steps, in order.
 *
 *   1. beat its monster in the dungeon (the monster is then SUBDUED and
 *      stays bound to its glowing line)
 *   2. fix (or ignore) its line of code in the Workshop
 *
 * Fixing the code alone does not defeat a monster: while a monster still
 * stands, it guards its bug, and the Workshop refuses to save a text that
 * takes that bug out of the code. The workspace asks before every save
 * (`ForgeGuard` in src/lib/workspace/contract.ts) and this file answers.
 *
 * Only bugs of the repo's original code are guarded. A bug the player wrote
 * themselves (a typo) can always be removed again.
 */
import { MONSTERS } from "@/lib/game/catalog";
import type { Finding, RepoProgress } from "@/lib/types";

/** The message lists at most this many line numbers. */
const MAX_LINES_LISTED = 4;

type GuardFinding = Pick<Finding, "id" | "line" | "monster">;

/** The findings among `leaving` whose monster was not beaten yet (it is not in the save's subdued list). */
export function guardedFindings<T extends GuardFinding>(leaving: readonly T[], progress: Pick<RepoProgress, "defeated">): T[] {
  const subdued = new Set(progress.defeated);
  return leaving.filter((finding) => !subdued.has(finding.id));
}

/** True while the monster of this finding still stands (so its bug cannot be fixed yet). */
export function isGuarded(finding: Pick<Finding, "id">, guardableIds: ReadonlySet<string>, progress: Pick<RepoProgress, "defeated">): boolean {
  return guardableIds.has(finding.id) && !progress.defeated.includes(finding.id);
}

/**
 * What the Workshop says when a save would take guarded bugs out of the
 * code, or null when the save may go ahead (every bug leaving the code has
 * a subdued monster).
 */
export function guardRefusal(leaving: readonly GuardFinding[], progress: Pick<RepoProgress, "defeated">): string | null {
  const guarded = guardedFindings(leaving, progress);
  if (guarded.length === 0) return null;
  if (guarded.length === 1) {
    const [only] = guarded;
    return `Not saved: the ${MONSTERS[only.monster].name} on line ${only.line} still guards its bug. Beat it in the dungeon first, then fix its line.`;
  }
  const lines = [...new Set(guarded.map((finding) => finding.line))].sort((a, b) => a - b);
  const listed = lines.slice(0, MAX_LINES_LISTED).join(", ") + (lines.length > MAX_LINES_LISTED ? ", …" : "");
  return `Not saved: ${guarded.length} bugs are still guarded by their monsters (lines ${listed}). Beat them in the dungeon first, then fix their lines.`;
}
