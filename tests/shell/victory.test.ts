/**
 * Unit tests for the pure parts of the victory sequence
 * (src/components/overlays/parts/victory/): the stage timings, the rank
 * rule, who walks in the parade, the tally's stats and the firework maths.
 */
import { describe, expect, it } from "vitest";
import { burst, climb, isSparkLit, launchRocket, sparkSize, stepSparks, SPARKS_PER_BURST, SPARK_MAX_LIFE } from "@/components/overlays/parts/victory/fireworkSim";
import { countLabel, everyMonster, finisherCount, paradeGroups } from "@/components/overlays/parts/victory/paradeData";
import { BRONZE_SCORE, GOLD_SCORE, RANK_POINTS, RANK_TITLES, SILVER_SCORE, rankBreakdown, rankTier, victoryRank } from "@/components/overlays/parts/victory/rank";
import {
  MOMENT_MS,
  PARADE_FRAME_MS,
  PARADE_GROUP_FRAMES,
  PARADE_HOLD_FRAMES,
  PARADE_WALK_FRAMES,
  STAGE_ORDER,
  TALLY_BEAT_MS,
  TALLY_LEAD_BEATS,
  TALLY_RANK_BEATS,
  TALLY_STAMP_BEATS,
  nextStage,
  paradeMs,
  paradeProgress,
  sequenceMs,
  stageMs,
  tallyDone,
  tallyMs,
  tallyProgress,
} from "@/components/overlays/parts/victory/sequence";
import { statText, victoryStats } from "@/components/overlays/parts/victory/victoryStats";
import { CHAMPION_MIN_MONSTERS } from "@/lib/game/champions";
import { defaultSave } from "@/lib/game/store";
import { emptyProgress, levelForXp, repoHealth } from "@/lib/game/progress";
import { mulberry32 } from "@/lib/rng";
import type { AnalyzedFile, Finding } from "@/lib/types";
import { makeAnalysis, makeFile, makeFinding } from "../game/helpers";

/** A file whose bugs are all gone from the code, as at the victory. */
function purified(path: string, gone: Finding[]): AnalyzedFile {
  return { ...makeFile(path), realFixes: gone.length, fixedFindings: gone };
}

describe("victory sequence timings", () => {
  it("plays the stages in order and stops on the results", () => {
    expect(STAGE_ORDER).toEqual(["moment", "parade", "tally", "results"]);
    expect(nextStage("moment")).toBe("parade");
    expect(nextStage("parade")).toBe("tally");
    expect(nextStage("tally")).toBe("results");
    expect(nextStage("results")).toBe("results");
  });

  it("gives every stage but the last a length", () => {
    const counts = { groups: 4, stats: 6 };
    expect(stageMs("moment", counts)).toBe(MOMENT_MS);
    expect(stageMs("parade", counts)).toBe(paradeMs(4));
    expect(stageMs("tally", counts)).toBe(tallyMs(6));
    expect(stageMs("results", counts)).toBeNull();
    expect(sequenceMs(counts)).toBe(MOMENT_MS + paradeMs(4) + tallyMs(6));
  });

  it("stays between about 8 and 12 seconds, from a one-species repo to a full parade with ignored bugs", () => {
    expect(sequenceMs({ groups: 1, stats: 6 })).toBeGreaterThanOrEqual(8000);
    expect(sequenceMs({ groups: 8, stats: 7 })).toBeLessThanOrEqual(12500);
  });

  it("walks the hero in, then brings one group at a time", () => {
    expect(paradeProgress(0, 3)).toEqual({ heroArrived: false, groupsShown: 0 });
    expect(paradeProgress(PARADE_WALK_FRAMES - 1, 3)).toEqual({ heroArrived: false, groupsShown: 0 });
    expect(paradeProgress(PARADE_WALK_FRAMES, 3)).toEqual({ heroArrived: true, groupsShown: 1 });
    expect(paradeProgress(PARADE_WALK_FRAMES + PARADE_GROUP_FRAMES, 3).groupsShown).toBe(2);
    expect(paradeProgress(PARADE_WALK_FRAMES + 2 * PARADE_GROUP_FRAMES, 3).groupsShown).toBe(3);
    expect(paradeProgress(1000, 3).groupsShown).toBe(3);
    expect(paradeProgress(1000, 0).groupsShown).toBe(0);
  });

  it("holds the full line-up before the tally", () => {
    const groups = 5;
    const lastArrival = (PARADE_WALK_FRAMES + (groups - 1) * PARADE_GROUP_FRAMES) * PARADE_FRAME_MS;
    expect(paradeMs(groups) - lastArrival).toBe((PARADE_GROUP_FRAMES + PARADE_HOLD_FRAMES) * PARADE_FRAME_MS);
  });

  it("tallies the stats one beat at a time, then the stamp, then the rank", () => {
    const stats = 3;
    expect(tallyProgress(0, stats)).toEqual({ statsShown: 0, stamped: false, ranked: false });
    expect(tallyProgress(TALLY_LEAD_BEATS, stats)).toEqual({ statsShown: 1, stamped: false, ranked: false });
    expect(tallyProgress(TALLY_LEAD_BEATS + 2, stats)).toEqual({ statsShown: 3, stamped: false, ranked: false });
    expect(tallyProgress(TALLY_LEAD_BEATS + stats, stats)).toEqual({ statsShown: 3, stamped: true, ranked: false });
    expect(tallyProgress(TALLY_LEAD_BEATS + stats + TALLY_STAMP_BEATS, stats)).toEqual(tallyDone(stats));
    expect(tallyMs(stats)).toBe((TALLY_LEAD_BEATS + stats + TALLY_STAMP_BEATS + TALLY_RANK_BEATS) * TALLY_BEAT_MS);
  });
});

describe("victory rank", () => {
  const perfect = { fixed: 10, sealed: 0, total: 10, chestsOpened: 5, chestsTotal: 5 };

  it("gives full marks and the gold medal for a clean sweep", () => {
    const rank = victoryRank(perfect, 4, 4);
    expect(rank.points).toEqual(RANK_POINTS);
    expect(rank.score).toBe(100);
    expect(rank.tier).toBe("gold");
    expect(rank.title).toBe(RANK_TITLES.gold);
    expect(rankBreakdown(rank)).toBe("100/100: real fixes 60/60, chests 20/20, right fixes 20/20");
  });

  it("never gives gold while a single bug is only ignored", () => {
    const oneSealed = { ...perfect, fixed: 99, sealed: 1, total: 100 };
    const rank = victoryRank(oneSealed, 4, 4);
    expect(rank.score).toBeGreaterThanOrEqual(GOLD_SCORE);
    expect(rank.tier).toBe("silver");
  });

  it("earns nothing for ignored bugs: sealing everything ends on the paper ribbon", () => {
    const allSealed = { fixed: 0, sealed: 10, total: 10, chestsOpened: 5, chestsTotal: 5 };
    const rank = victoryRank(allSealed, 4, 4);
    expect(rank.points.fixes).toBe(0);
    expect(rank.score).toBe(40);
    expect(rank.tier).toBe("paper");
  });

  it("scores each part by its share and caps it", () => {
    const half = { fixed: 5, sealed: 5, total: 10, chestsOpened: 1, chestsTotal: 4 };
    expect(victoryRank(half, 1, 2).points).toEqual({ fixes: 30, chests: 5, picks: 10 });
    // Lifetime picks from other repos fill the part but never overflow it.
    expect(victoryRank(perfect, 50, 4).points.picks).toBe(RANK_POINTS.picks);
    // A repo with only minions has no finisher to answer: that part is not held against the player.
    expect(victoryRank(perfect, 0, 0).points.picks).toBe(RANK_POINTS.picks);
  });

  it("draws the medal lines at the three scores", () => {
    expect(rankTier(GOLD_SCORE, 0)).toBe("gold");
    expect(rankTier(GOLD_SCORE - 1, 0)).toBe("silver");
    expect(rankTier(SILVER_SCORE, 3)).toBe("silver");
    expect(rankTier(SILVER_SCORE - 1, 3)).toBe("bronze");
    expect(rankTier(BRONZE_SCORE, 3)).toBe("bronze");
    expect(rankTier(BRONZE_SCORE - 1, 3)).toBe("paper");
  });
});

describe("victory parade", () => {
  it("labels groups with a count and a proper plural", () => {
    expect(countLabel("gremlin", 1)).toBe("1 Gremlin");
    expect(countLabel("gremlin", 3)).toBe("3 Gremlins");
    expect(countLabel("dustBunny", 2)).toBe("2 Dust Bunnies");
    expect(countLabel("keyThief", 2)).toBe("2 Key Thieves");
  });

  it("counts monsters still in the code and the ones already gone, but not failed files", () => {
    const analysis = makeAnalysis([
      makeFile("a.py", { findings: [makeFinding("a.py", 1, "gremlin")] }),
      purified("b.py", [makeFinding("b.py", 1, "dustBunny"), makeFinding("b.py", 2, "phantom")]),
      { ...makeFile("c.py", { status: "failed" }), fixedFindings: [makeFinding("c.py", 1)] },
    ]);
    expect(everyMonster(analysis).map((finding) => finding.id)).toEqual(["a.py:1:1:F401", "b.py:1:1:F401", "b.py:2:1:F401"]);
    // The gremlin and the phantom are elites: they could ask for the right fix. The dust bunny is a minion.
    expect(finisherCount(analysis)).toBe(2);
  });

  it("walks ordinary species first (minions, then elites), bosses last", () => {
    const analysis = makeAnalysis([
      purified("a.py", [makeFinding("a.py", 1, "keyThief"), makeFinding("a.py", 2, "gremlin"), makeFinding("a.py", 3, "dustBunny")]),
      purified("b.py", [makeFinding("b.py", 1, "gremlin")]),
    ]);
    const { groups, hiddenCount } = paradeGroups(analysis, 6);
    expect(groups.map((group) => group.label)).toEqual(["1 Dust Bunny", "2 Gremlins", "1 Key Thief"]);
    expect(groups.map((group) => group.role)).toEqual(["species", "species", "boss"]);
    expect(groups[1].sampleId).toBe("a.py:2:1:F401");
    expect(hiddenCount).toBe(0);
  });

  it("puts each dungeon's champion in the Champions group instead of its species", () => {
    // A dungeon with CHAMPION_MIN_MONSTERS monsters and no boss crowns its toughest one (here the only elite).
    const bunnies = Array.from({ length: CHAMPION_MIN_MONSTERS - 1 }, (_, index) => makeFinding("a.py", index + 1, "dustBunny"));
    const gremlin = makeFinding("a.py", 9, "gremlin");
    const { groups } = paradeGroups(makeAnalysis([purified("a.py", [...bunnies, gremlin])]), 6);
    expect(groups.map((group) => group.label)).toEqual([`${bunnies.length} Dust Bunnies`, "1 Champion"]);
    expect(groups[1]).toMatchObject({ role: "champion", kind: "gremlin", sampleId: gremlin.id });
    // Every monster is in exactly one group.
    expect(groups.reduce((sum, group) => sum + group.count, 0)).toBe(bunnies.length + 1);
  });

  it("keeps the biggest groups when there are too many species, and counts the rest", () => {
    const analysis = makeAnalysis([
      purified("a.py", [
        makeFinding("a.py", 1, "dustBunny"),
        makeFinding("a.py", 2, "todoMite"),
        makeFinding("a.py", 3, "todoMite"),
        makeFinding("a.py", 4, "keyThief"),
      ]),
      purified("b.py", [makeFinding("b.py", 1, "echoBat"), makeFinding("b.py", 2, "echoBat"), makeFinding("b.py", 3, "echoBat")]),
    ]);
    const { groups, hiddenCount } = paradeGroups(analysis, 3);
    // The boss always walks; the two places left go to the bats (3) and the mites (2), in walking order.
    expect(groups.map((group) => group.label)).toEqual(["2 Todo Mites", "3 Echo Bats", "1 Key Thief"]);
    expect(hiddenCount).toBe(1);
  });
});

describe("victory stats", () => {
  const analysis = makeAnalysis([purified("a.py", [makeFinding("a.py", 1), makeFinding("a.py", 2)]), makeFile("clean.py")]);
  const save = { ...defaultSave(), coins: 1234, xp: 0, stats: { ...defaultSave().stats, fixesPicked: 3 } };
  const level = levelForXp(save.xp);

  it("lists the stats in tally order and ends with the hero's level", () => {
    const stats = victoryStats(repoHealth(analysis, emptyProgress()), save, level);
    expect(stats.map((stat) => stat.key)).toEqual(["fixed", "dungeons", "chests", "coins", "picks", "level"]);
    expect(statText(stats[0], stats[0].count)).toBe("2/2");
    expect(statText(stats[3], stats[3].count)).toBe((1234).toLocaleString());
    expect(statText(stats[5], stats[5].count)).toBe(`Lv ${level.level}`);
    expect(stats[5].label).toBe(`${save.look.name} the ${level.title}`);
    // While counting, the total stays put and only the number moves.
    expect(statText(stats[0], 1)).toBe("1/2");
  });

  it("shows ignored bugs on their own line, only once there are some", () => {
    const sealedOne = { ...emptyProgress(), sealed: ["a.py:1:1:F401"] };
    const stats = victoryStats(repoHealth(analysis, sealedOne), save, level);
    expect(stats.map((stat) => stat.key)).toEqual(["fixed", "sealed", "dungeons", "chests", "coins", "picks", "level"]);
    expect(statText(stats[0], stats[0].count)).toBe("1/2");
    expect(statText(stats[1], stats[1].count)).toBe("1/2");
    expect(stats[1].label).toBe("ignored with # noqa");
  });
});

describe("firework maths", () => {
  const COLORS = ["#ffc93c", "#ff8fab"];

  it("launches a rocket from the bottom edge towards a burst height in the upper half", () => {
    const rng = mulberry32(1);
    for (let i = 0; i < 50; i++) {
      const rocket = launchRocket(rng, 200, 100, COLORS);
      expect(rocket.y).toBe(100);
      expect(rocket.x).toBeGreaterThanOrEqual(0);
      expect(rocket.x).toBeLessThanOrEqual(200);
      expect(rocket.burstY).toBeGreaterThan(0);
      expect(rocket.burstY).toBeLessThanOrEqual(50);
      expect(COLORS).toContain(rocket.color);
    }
  });

  it("climbs until the burst height, then bursts into a ring of sparks there", () => {
    const rng = mulberry32(2);
    const rocket = launchRocket(rng, 200, 100, COLORS);
    let steps = 0;
    while (!climb(rocket, 0.05)) steps++;
    expect(steps).toBeGreaterThan(0);
    expect(rocket.y).toBeLessThanOrEqual(rocket.burstY);
    const sparks = burst(rocket, rng);
    expect(sparks).toHaveLength(SPARKS_PER_BURST);
    expect(sparks.every((spark) => spark.x === rocket.x && spark.y === rocket.burstY && spark.age === 0)).toBe(true);
    // A ring: sparks fly both left and right, both up and down.
    expect(sparks.some((spark) => spark.vx < 0) && sparks.some((spark) => spark.vx > 0)).toBe(true);
    expect(sparks.some((spark) => spark.vy < 0) && sparks.some((spark) => spark.vy > 0)).toBe(true);
  });

  it("moves sparks, pulls them down and removes the dead ones", () => {
    const rng = mulberry32(3);
    // One spark flying level to the right: drag slows it, gravity starts pulling it down.
    const [flying] = stepSparks([{ x: 0, y: 0, vx: 10, vy: 0, age: 0, life: 1, color: COLORS[0] }], 0.1);
    expect(flying.age).toBeCloseTo(0.1);
    expect(flying.vx).toBeGreaterThan(0);
    expect(flying.vx).toBeLessThan(10);
    expect(flying.vy).toBeGreaterThan(0);
    expect(flying.x).toBeGreaterThan(0);
    expect(flying.y).toBeGreaterThan(0);
    // A whole burst is gone once the longest life has passed.
    let sparks = burst(launchRocket(rng, 200, 100, COLORS), rng);
    for (let t = 0; t < SPARK_MAX_LIFE + 0.2; t += 0.1) sparks = stepSparks(sparks, 0.1);
    expect(sparks).toHaveLength(0);
  });

  it("draws a fresh spark big and lets a dying one twinkle", () => {
    const spark = { x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1, color: COLORS[0] };
    expect(sparkSize(spark)).toBe(2);
    expect(sparkSize({ ...spark, age: 0.5 })).toBe(1);
    expect(isSparkLit({ ...spark, age: 0.5 }, 5)).toBe(true);
    const dying = { ...spark, age: 0.9 };
    const lit = Array.from({ length: 16 }, (_, frame) => isSparkLit(dying, frame));
    expect(lit.includes(true) && lit.includes(false)).toBe(true);
  });
});
