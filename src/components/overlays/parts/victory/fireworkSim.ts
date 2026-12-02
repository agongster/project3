/**
 * The maths of the victory fireworks, with no canvas and no React: a rocket
 * climbs straight up, bursts into a ring of sparks, and the sparks fly out,
 * sink under gravity and die. Fireworks.tsx only draws what is computed here.
 *
 * All positions are in the firework canvas's own big pixels (one of them is
 * FIREWORK_PIXEL screen pixels, see Fireworks.tsx), with y growing downwards.
 * Speeds are in those pixels per second.
 */
import type { Rng } from "@/lib/rng";

export interface Rocket {
  x: number;
  y: number;
  /** Height at which it bursts. */
  burstY: number;
  color: string;
}

export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds since the burst. */
  age: number;
  /** Seconds it lives. */
  life: number;
  color: string;
}

/** How fast a rocket climbs: the smallest canvas is about 110 pixels high, so under a second. */
export const ROCKET_SPEED = 130;
export const SPARKS_PER_BURST = 26;
/** The fastest sparks leave the centre at this speed; the others at 35 % of it or more, which fills the ring. */
export const SPARK_SPEED = 42;
const SPARK_MIN_SPEED_SHARE = 0.35;
/** How hard sparks are pulled down. */
export const SPARK_GRAVITY = 34;
/** Sparks slow down as if through air: each second they keep this share of their speed. */
const SPARK_DRAG_PER_SEC = 0.35;
/** A spark lives between these many seconds. */
export const SPARK_MIN_LIFE = 0.7;
export const SPARK_MAX_LIFE = 1.3;
/** A dying spark (the last 35 % of its life) twinkles: on for TWINKLE_FRAMES drawn frames, off for as many. */
const TWINKLE_FROM = 0.65;
const TWINKLE_FRAMES = 4;
/** A spark is drawn big for the first 25 % of its life. */
const BIG_UNTIL = 0.25;
/** Rockets start within the middle 84 % of the width and burst in the upper part of the screen. */
const LAUNCH_MARGIN = 0.08;
const BURST_TOP = 0.12;
const BURST_BOTTOM = 0.5;
/** One spark in this many is white-hot (cream) instead of the rocket's colour. */
const WHITE_SPARK_EVERY = 5;
const WHITE_SPARK = "#fff4d9";

/** A new rocket at the bottom edge of a `width` × `height` canvas. */
export function launchRocket(rng: Rng, width: number, height: number, colors: readonly string[]): Rocket {
  return {
    x: Math.round(width * (LAUNCH_MARGIN + rng() * (1 - 2 * LAUNCH_MARGIN))),
    y: height,
    burstY: Math.round(height * (BURST_TOP + rng() * (BURST_BOTTOM - BURST_TOP))),
    color: colors[Math.floor(rng() * colors.length)],
  };
}

/** Moves a rocket up for `dt` seconds. Returns true once it has reached its burst height. */
export function climb(rocket: Rocket, dt: number): boolean {
  rocket.y -= ROCKET_SPEED * dt;
  return rocket.y <= rocket.burstY;
}

/** The ring of sparks a rocket bursts into. */
export function burst(rocket: Rocket, rng: Rng): Spark[] {
  const sparks: Spark[] = [];
  for (let i = 0; i < SPARKS_PER_BURST; i++) {
    // Evenly round the circle, nudged a little so the ring is not perfectly regular.
    const angle = ((i + rng() * 0.6) / SPARKS_PER_BURST) * Math.PI * 2;
    const speed = SPARK_SPEED * (SPARK_MIN_SPEED_SHARE + rng() * (1 - SPARK_MIN_SPEED_SHARE));
    sparks.push({
      x: rocket.x,
      y: rocket.burstY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0,
      life: SPARK_MIN_LIFE + rng() * (SPARK_MAX_LIFE - SPARK_MIN_LIFE),
      color: i % WHITE_SPARK_EVERY === 0 ? WHITE_SPARK : rocket.color,
    });
  }
  return sparks;
}

/** Moves every spark for `dt` seconds and returns the ones still alive. */
export function stepSparks(sparks: Spark[], dt: number): Spark[] {
  const drag = Math.pow(SPARK_DRAG_PER_SEC, dt);
  for (const spark of sparks) {
    spark.vx *= drag;
    spark.vy = spark.vy * drag + SPARK_GRAVITY * dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.age += dt;
  }
  return sparks.filter((spark) => spark.age < spark.life);
}

/** A fresh spark is a 2 × 2 block, which makes the burst flash; then it shrinks to a single pixel. */
export function sparkSize(spark: Spark): number {
  return spark.age < spark.life * BIG_UNTIL ? 2 : 1;
}

/** False on the frames a dying spark is blinked off (`frame` counts drawn frames). */
export function isSparkLit(spark: Spark, frame: number): boolean {
  if (spark.age < spark.life * TWINKLE_FROM) return true;
  return Math.floor(frame / TWINKLE_FRAMES) % 2 === 0;
}
