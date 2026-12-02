/**
 * The champion's own fight (championBrain.ts, championMoves.ts), headless:
 * signature moves come between the species' attacks, each after a warning;
 * the fight gets harder in phases; and weak weapons cannot one-shot.
 */
import { describe, expect, it } from "vitest";
import { GAME_CONFIG } from "@/game.config";
import { ChampionBrain } from "@/game/entities/monsters/championBrain";
import { createBrain } from "@/game/entities/monsters/brains";
import { Monster } from "@/game/entities/monsters/monster";
import { championPlan, plainPlan } from "@/game/entities/monsters/variety";
import { MONSTERS } from "@/lib/game/catalog";
import { generateDungeon } from "@/lib/worldgen";
import type { MonsterKind } from "@/lib/types";
import { DT, fileWithEveryMonster, TestWorld } from "./monstersWorld";

/** One champion of `kind` in a real dungeon, engaged, with the hero standing a few tiles away in plain sight. */
function championOfKind(kind: MonsterKind, seed = 0) {
  const file = fileWithEveryMonster("champ/brain.py");
  const dungeon = generateDungeon(file, 1);
  const world = new TestWorld(dungeon, 1);
  const finding = file.findings.find((f) => f.monster === kind)!;
  const spawn = dungeon.monsters.find((s) => s.findingId === finding.id)!;
  const m = new Monster(spawn, finding, createBrain(kind, true, seed), world, { plan: championPlan(finding) });
  world.hero.x = m.x + 40;
  world.hero.y = m.y;
  m.engaged = true;
  return { world, m };
}

/** Runs the champion for `seconds`, keeping the hero where it is, and counts what its moves threw. */
function fight(world: TestWorld, m: Monster, seconds: number) {
  for (let t = 0; t < seconds; t += DT) {
    world.time += DT;
    m.engaged = true;
    m.update(DT);
    world.hazards.update(DT, world);
  }
  return { shots: world.shots.length, hits: world.heroHits };
}

describe("a champion's signature moves", () => {
  it("wraps the species' brain of every ordinary monster, and leaves bosses alone", () => {
    for (const def of Object.values(MONSTERS)) {
      const brain = createBrain(def.kind, true);
      expect(brain instanceof ChampionBrain).toBe(def.archetype !== "boss");
    }
    expect(createBrain("gremlin", false) instanceof ChampionBrain).toBe(false);
  });

  it("fires a ring of orbs after a warning: nothing flies before the wind-up is over", () => {
    // Seed 0 opens with the crown burst.
    const { world, m } = championOfKind("spaghetti", 0);
    fight(world, m, 2.4);
    expect(world.shots.length).toBe(0);
    // The ring is thrown within a few seconds (after the species' own attack, if one is under way), all at once.
    let waited = 0;
    while (world.shots.length === 0 && waited < 6) {
      fight(world, m, DT);
      waited += DT;
    }
    expect(world.shots.length).toBe(GAME_CONFIG.champions.burstOrbs);
    // It was committed (trembling, warning ring on the floor) for the whole wind-up before that.
    expect(waited + 2.4).toBeGreaterThan(2.5 + 0.8 - 2 * DT);
  });

  it("opens with a different move for a different seed", () => {
    // Seed 1 opens with the hunting marks: floor hazards, no orbs.
    const { world, m } = championOfKind("spaghetti", 1);
    let marks = 0;
    for (let t = 0; t < 6; t += DT) {
      fight(world, m, DT);
      marks = Math.max(marks, world.hazards.list.filter((h) => h.kind === "block").length);
    }
    expect(marks).toBeGreaterThan(0);
  });

  it("throws more once enraged: a second ring follows the first", () => {
    const { world, m } = championOfKind("spaghetti", 0);
    m.hp = Math.floor(m.maxHp * GAME_CONFIG.champions.enragedBelow);
    fight(world, m, 5);
    expect(world.shots.length).toBeGreaterThanOrEqual(GAME_CONFIG.champions.burstOrbs * 2);
  });

  it("goes back to calm when the hero faints", () => {
    const { world, m } = championOfKind("spaghetti", 0);
    fight(world, m, 3.2);
    m.resetForRetry();
    expect((m.brain as ChampionBrain).committed(m)).toBe(false);
    expect(m.shiver).toBe(false);
    expect(m.dizzy).toBe(false);
  });
});

describe("no one-shots without a powerful weapon", () => {
  const hit = (damage: number, light: boolean) => ({ damage, knockbackX: 0, knockbackY: 0, crit: false, source: "weapon" as const, light });

  function plainMonster(kind: MonsterKind) {
    const file = fileWithEveryMonster("oneshot/file.py");
    const dungeon = generateDungeon(file, 1);
    const world = new TestWorld(dungeon, 1);
    const finding = file.findings.find((f) => f.monster === kind)!;
    const spawn = dungeon.monsters.find((s) => s.findingId === finding.id)!;
    return new Monster(spawn, finding, createBrain(kind), world, { plan: plainPlan(MONSTERS[kind]) });
  }

  it("a weak weapon's blow leaves a full-health monster at 1 half-heart, once", () => {
    const m = plainMonster("dustBunny");
    m.takeHit(hit(99, true));
    expect(m.alive).toBe(true);
    expect(m.hp).toBe(1);
    m.takeHit(hit(1, true));
    expect(m.hp).toBe(0);
  });

  it("a powerful weapon's blow still defeats it in one", () => {
    const m = plainMonster("dustBunny");
    m.takeHit(hit(MONSTERS.dustBunny.hp, false));
    expect(m.hp).toBe(0);
  });

  it("no starter or common weapon can one-shot the weakest monsters by damage alone", () => {
    const weakest = Math.min(...Object.values(MONSTERS).map((def) => def.hp));
    expect(weakest).toBeGreaterThanOrEqual(2);
    expect(GAME_CONFIG.attack.powerfulWeaponDamage).toBeGreaterThanOrEqual(3);
  });
});
