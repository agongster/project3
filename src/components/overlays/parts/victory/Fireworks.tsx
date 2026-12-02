"use client";

/**
 * Pixel fireworks behind the victory screen, drawn on one <canvas> that
 * fills the game view.
 *
 * The canvas is kept FIREWORK_PIXEL times smaller than the space it covers
 * and stretched with crisp pixels, so every spark is a chunky square like
 * the rest of the art. One requestAnimationFrame loop launches rockets,
 * moves everything (the maths is in fireworkSim.ts) and redraws.
 *
 * `quiet` only changes how often rockets go up: often during the opening,
 * rarely once the results panel is up. Nothing is drawn for players who
 * asked for reduced motion (the overlay does not render this at all).
 */
import { useEffect, useEffectEvent, useRef } from "react";
import { mulberry32 } from "@/lib/rng";
import { PARTY_COLORS } from "../Confetti";
import { burst, climb, isSparkLit, launchRocket, sparkSize, stepSparks } from "./fireworkSim";
import type { Rocket, Spark } from "./fireworkSim";

/** One canvas pixel covers this many screen pixels. */
const FIREWORK_PIXEL = 4;
/** Seconds between rockets, on average. */
const LOUD_GAP_SEC = 0.42;
const QUIET_GAP_SEC = 1.1;
/** Each gap is the average times a random 0.5–1.5, so the rhythm is not mechanical. */
const GAP_JITTER = 0.5;
/** A frame never advances the simulation by more than this (a hidden tab would otherwise jump). */
const MAX_STEP_SEC = 0.05;
/** Same fireworks every time: they are decoration, they need not differ. */
const SEED = 2024;
/** The rocket's tail: this many pixels below its head, in a darker gold. */
const TAIL_PIXELS = 3;
const TAIL_COLOR = "#d99a12";

interface FireworksProps {
  /** Few rockets instead of many. */
  quiet: boolean;
  /** Called each time a rocket bursts (for the sound). */
  onBurst?: () => void;
}

export function Fireworks({ quiet, onBurst }: FireworksProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Effect events always see the latest props, so the loop below can run for the overlay's whole life.
  const gapSeconds = useEffectEvent(() => (quiet ? QUIET_GAP_SEC : LOUD_GAP_SEC));
  const announceBurst = useEffectEvent(() => onBurst?.());

  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;

    const rng = mulberry32(SEED);
    let rockets: Rocket[] = [];
    let sparks: Spark[] = [];
    let untilLaunch = 0;
    let drawnFrames = 0;
    let lastTime = performance.now();
    let frameId = 0;

    const frame = (now: number) => {
      const dt = Math.min(MAX_STEP_SEC, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      // Keep the canvas at 1/FIREWORK_PIXEL of its box (setting the size also clears it).
      const width = Math.max(1, Math.round(canvas.clientWidth / FIREWORK_PIXEL));
      const height = Math.max(1, Math.round(canvas.clientHeight / FIREWORK_PIXEL));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      // Launch.
      untilLaunch -= dt;
      if (untilLaunch <= 0) {
        rockets.push(launchRocket(rng, width, height, PARTY_COLORS));
        untilLaunch = gapSeconds() * (1 - GAP_JITTER + rng() * 2 * GAP_JITTER);
      }

      // Move: a rocket that reaches its height turns into sparks.
      const flying: Rocket[] = [];
      for (const rocket of rockets) {
        if (climb(rocket, dt)) {
          sparks.push(...burst(rocket, rng));
          announceBurst();
        } else {
          flying.push(rocket);
        }
      }
      rockets = flying;
      sparks = stepSparks(sparks, dt);

      // Draw.
      g.clearRect(0, 0, width, height);
      for (const rocket of rockets) {
        g.fillStyle = TAIL_COLOR;
        g.fillRect(rocket.x, Math.round(rocket.y) + 1, 1, TAIL_PIXELS);
        g.fillStyle = rocket.color;
        g.fillRect(rocket.x, Math.round(rocket.y), 1, 1);
      }
      for (const spark of sparks) {
        if (!isSparkLit(spark, drawnFrames)) continue;
        const size = sparkSize(spark);
        g.fillStyle = spark.color;
        g.fillRect(Math.round(spark.x), Math.round(spark.y), size, size);
      }
      drawnFrames++;
      frameId = requestAnimationFrame(frame);
    };
    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pixelated pointer-events-none absolute inset-0 h-full w-full" />;
}
