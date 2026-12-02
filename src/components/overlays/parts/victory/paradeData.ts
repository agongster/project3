/**
 * Who walks in the victory parade: the monster species this repo really had,
 * counted from the analysis. Plain functions, no React.
 *
 * Every monster the repo has ever had is counted: the findings still in the
 * code plus the ones already gone from it (fixed or ignored). At the victory
 * the first list is empty, but counting both keeps the parade right if the
 * screen is opened early.
 *
 * Each monster is counted in exactly one group:
 *   - a dungeon's CHAMPION (src/lib/game/champions.ts) joins "Champions",
 *   - a boss species gets its own group ("1 Key Thief"),
 *   - everything else is grouped by species ("3 Gremlins").
 * Ordinary species walk first, champions and bosses last (and are drawn bigger).
 */
import { MONSTERS } from "@/lib/game/catalog";
import { championOf } from "@/lib/game/champions";
import { hasFinisher } from "@/lib/game/finisher";
import type { Finding, MonsterKind, RepoAnalysis } from "@/lib/types";

/** At most this many groups walk, so every label stays readable: 6 fit the smallest game view (800 px wide), 8 a bigger one. */
export const PARADE_MAX_GROUPS_SMALL = 6;
export const PARADE_MAX_GROUPS_ROOMY = 8;

export type ParadeRole = "species" | "champion" | "boss";

export interface ParadeGroup {
  /** React key: the species, or "champions". */
  key: string;
  role: ParadeRole;
  /** The species drawn for this group (for champions: the first champion's). */
  kind: MonsterKind;
  /** Id of one finding of the group, so its sprite wears that finding's real look. */
  sampleId: string;
  count: number;
  /** "3 Gremlins", "1 Key Thief", "2 Champions". */
  label: string;
}

export interface Parade {
  groups: ParadeGroup[];
  /** Monsters of species that did not fit in the parade (shown as "…and N more friends"). */
  hiddenCount: number;
}

/** Species in walking order: the catalog lists minions first, then elites, then bosses. */
const KIND_ORDER = Object.keys(MONSTERS) as MonsterKind[];

/** Plurals that are not just "+ s". */
const IRREGULAR_PLURALS: Partial<Record<MonsterKind, string>> = {
  dustBunny: "Dust Bunnies",
  keyThief: "Key Thieves",
};

/** "1 Gremlin", "3 Gremlins", "2 Dust Bunnies". */
export function countLabel(kind: MonsterKind, count: number): string {
  const name = MONSTERS[kind].name;
  if (count === 1) return `1 ${name}`;
  return `${count} ${IRREGULAR_PLURALS[kind] ?? `${name}s`}`;
}

/** Every monster the repo has had: findings still in the code plus the ones gone from it. */
export function everyMonster(analysis: RepoAnalysis): Finding[] {
  return analysis.files.filter((file) => file.status === "ok").flatMap((file) => [...file.findings, ...(file.fixedFindings ?? [])]);
}

/** How many of the repo's monsters could ask "Which fix really squashes this bug?" (elites and bosses). */
export function finisherCount(analysis: RepoAnalysis): number {
  return everyMonster(analysis).filter((finding) => hasFinisher(finding.severity)).length;
}

/** The groups of the parade, in walking order, at most `maxGroups` of them. */
export function paradeGroups(analysis: RepoAnalysis, maxGroups: number): Parade {
  // One champion per dungeon that has one.
  const champions: Finding[] = [];
  for (const file of analysis.files) {
    const champion = file.status === "ok" ? championOf(file) : null;
    if (champion) champions.push(champion);
  }
  const championIds = new Set(champions.map((finding) => finding.id));

  // Everyone else, by species.
  const bySpecies = new Map<MonsterKind, Finding[]>();
  for (const finding of everyMonster(analysis)) {
    if (championIds.has(finding.id)) continue;
    bySpecies.set(finding.monster, [...(bySpecies.get(finding.monster) ?? []), finding]);
  }

  const ordinary: ParadeGroup[] = [];
  const bosses: ParadeGroup[] = [];
  for (const kind of KIND_ORDER) {
    const members = bySpecies.get(kind);
    if (!members) continue;
    const isBoss = MONSTERS[kind].severity === "boss";
    const group: ParadeGroup = { key: kind, role: isBoss ? "boss" : "species", kind, sampleId: members[0].id, count: members.length, label: countLabel(kind, members.length) };
    (isBoss ? bosses : ordinary).push(group);
  }

  const stars: ParadeGroup[] = [];
  if (champions.length > 0) {
    const label = champions.length === 1 ? "1 Champion" : `${champions.length} Champions`;
    stars.push({ key: "champions", role: "champion", kind: champions[0].monster, sampleId: champions[0].id, count: champions.length, label });
  }
  stars.push(...bosses);

  // Champions and bosses always walk. The ordinary species share the places left:
  // when there are too many, the biggest groups walk and the rest are only counted.
  const places = Math.max(0, maxGroups - stars.length);
  const walking = new Set([...ordinary].sort((a, b) => b.count - a.count).slice(0, places));
  const hiddenCount = ordinary.filter((group) => !walking.has(group)).reduce((sum, group) => sum + group.count, 0);
  return { groups: [...ordinary.filter((group) => walking.has(group)), ...stars], hiddenCount };
}
