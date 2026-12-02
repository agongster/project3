/**
 * A CHAMPION's signature moves (see championBrain.ts for when it uses them).
 * They are written against the same `BossMove` interface as the bosses'
 * moves (boss.ts), so each one is: a warning, the move, a short rest.
 *
 *   crown burst    a red ring charges around it, then a ring of slow orbs
 *                  flies outward; the gaps are wide enough to slip through.
 *                  Enraged: a second ring follows, turned so its orbs fly
 *                  through the first ring's gaps.
 *   hunting marks  it marks the floor under the hero again and again; each
 *                  mark is hit a moment later. Keep moving and none lands.
 *   charge         the Key Thief's dash (keyThief.ts): a red lane, then it
 *                  rushes along it. Only touching it hurts.
 */
import { GAME_CONFIG } from "@/game.config";
import type { MonsterWorld } from "./brain";
import type { BossMove, MovePhase } from "./boss";
import type { Monster } from "./monster";
import { drawWarningRing } from "./telegraphs";

const RULES = GAME_CONFIG.champions;

/** The warning ring drawn around the champion while it charges a burst (px). */
const BURST_WARN_RADIUS_PX = 26;
const BURST_ORB_SPEED = 50;
const BURST_ORB_LIFE_SEC = 2.6;
const BURST_ORB_RADIUS = 5;
/** The enraged second ring follows this long after the first. */
const SECOND_RING_AFTER_SEC = 0.45;

export class CrownBurstMove implements BossMove {
  readonly range = 48;
  readonly windup = 0.8;
  readonly act = SECOND_RING_AFTER_SEC + 0.15;
  readonly rest = 1;
  private turn = 0;
  private sinceRelease = 0;
  private secondRingDue = false;

  begin(m: Monster, world: MonsterWorld): void {
    m.alert = this.windup;
    m.stretch = 0.25;
    world.fx.sfx("shoot", { pitch: 0.5, volume: 0.4 });
  }

  release(m: Monster, world: MonsterWorld, enraged: boolean): void {
    this.turn = world.random() * Math.PI * 2;
    this.sinceRelease = 0;
    this.secondRingDue = enraged;
    this.fireRing(m, world, this.turn);
    world.fx.shake(0.15);
  }

  /** Enraged: the second ring, turned by half a gap. */
  step(m: Monster, world: MonsterWorld, dt: number): boolean {
    this.sinceRelease += dt;
    if (this.secondRingDue && this.sinceRelease >= SECOND_RING_AFTER_SEC) {
      this.secondRingDue = false;
      this.fireRing(m, world, this.turn + Math.PI / RULES.burstOrbs);
    }
    return false;
  }

  reset(): void {
    this.secondRingDue = false;
  }

  drawFloor(g: CanvasRenderingContext2D, m: Monster, phase: MovePhase, progress: number): void {
    if (phase === "windup") drawWarningRing(g, m.x, m.y, BURST_WARN_RADIUS_PX, progress, m.anim);
  }

  private fireRing(m: Monster, world: MonsterWorld, turn: number): void {
    for (let i = 0; i < RULES.burstOrbs; i++) {
      const a = turn + (i / RULES.burstOrbs) * Math.PI * 2;
      world.fireHostile({ x: m.x, y: m.y - 2, vx: Math.cos(a) * BURST_ORB_SPEED, vy: Math.sin(a) * BURST_ORB_SPEED, damage: RULES.signatureDamage, sprite: "orb", radius: BURST_ORB_RADIUS, life: BURST_ORB_LIFE_SEC }, m);
    }
    world.fx.sfx("shoot", { pitch: 0.7 });
  }
}

/** A new mark every this many seconds. */
const MARK_EVERY_SEC = 0.35;
/** Each mark blinks this long on the floor before it is hit. */
const MARK_WARNING_SEC = 0.75;
const MARK_BITS = ["#ffd36b", "#ff4d6d", "#ffffff"];

export class HuntingMarksMove implements BossMove {
  readonly range = 56;
  readonly windup = 0.6;
  /** Long enough for the enraged count; `step` ends it as soon as the last mark is down. */
  readonly act = RULES.enragedMarks * MARK_EVERY_SEC + 0.2;
  readonly rest = 0.9;
  private marksLeft = 0;
  private nextMarkIn = 0;

  begin(m: Monster, world: MonsterWorld): void {
    m.alert = this.windup;
    m.stretch = 0.3;
    world.fx.sfx("error", { pitch: 0.7 });
  }

  release(m: Monster, world: MonsterWorld, enraged: boolean): void {
    this.marksLeft = enraged ? RULES.enragedMarks : RULES.marks;
    this.nextMarkIn = 0;
    world.fx.bits(m.x, m.y - 12, 6, MARK_BITS);
  }

  /** Marks the spot where the hero stands right now, one mark at a time. */
  step(m: Monster, world: MonsterWorld, dt: number): boolean {
    this.nextMarkIn -= dt;
    if (this.marksLeft > 0 && this.nextMarkIn <= 0) {
      world.hazards.drop(m, world.hero.x, world.hero.y, MARK_WARNING_SEC, RULES.signatureDamage);
      this.marksLeft--;
      this.nextMarkIn = MARK_EVERY_SEC;
    }
    return this.marksLeft === 0;
  }

  reset(): void {
    this.marksLeft = 0;
  }
}
