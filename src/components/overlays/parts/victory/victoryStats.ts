/**
 * The numbers of the victory tally, as plain data: each stat is a number
 * that counts up, with an optional "/total" and a label. No React.
 *
 * Real fixes and ignored bugs are counted apart (SPEC.md F1): the "ignored
 * with # noqa" stat only appears once there are some.
 */
import type { LevelInfo, RepoHealth } from "@/lib/game";
import type { SaveData } from "@/lib/types";

export interface VictoryStat {
  /** React key. */
  key: string;
  /** The number that counts up from zero. */
  count: number;
  /** Shown as "count/total" when set. */
  total?: number;
  /** Text before the number ("Lv "). */
  prefix?: string;
  label: string;
}

/** The stats in the order they are tallied. The hero's level always comes last. */
export function victoryStats(health: RepoHealth, save: Pick<SaveData, "coins" | "stats" | "look">, level: Pick<LevelInfo, "level" | "title">): VictoryStat[] {
  const stats: VictoryStat[] = [{ key: "fixed", count: health.fixed, total: health.total, label: "fixed in the code" }];
  // Ignored bugs get their own line, only once there are some.
  if (health.sealed > 0) stats.push({ key: "sealed", count: health.sealed, total: health.total, label: "ignored with # noqa" });
  stats.push(
    { key: "dungeons", count: health.dungeonsPurified, total: health.dungeonsTotal, label: "dungeons purified" },
    { key: "chests", count: health.chestsOpened, total: health.chestsTotal, label: "chests opened" },
    { key: "coins", count: save.coins, label: "coins saved up" },
    // Lifetime, like the coins: dazed monsters finished with the right fix (src/lib/game/finisher.ts).
    { key: "picks", count: save.stats.fixesPicked, label: "right fixes picked" },
    { key: "level", count: level.level, prefix: "Lv ", label: `${save.look.name} the ${level.title}` },
  );
  return stats;
}

/** A stat's text while its number shows `count`: "18/22", "640", "Lv 7". */
export function statText(stat: VictoryStat, count: number): string {
  const total = stat.total === undefined ? "" : `/${stat.total}`;
  return `${stat.prefix ?? ""}${count.toLocaleString()}${total}`;
}
