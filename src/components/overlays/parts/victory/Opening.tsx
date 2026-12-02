"use client";

/**
 * The opening scene of the victory sequence, drawn over the dimmed game:
 *
 *   moment   a white flash, then "THE LAND IS PURE!" slams into the middle of
 *            the view on turning gold rays, and the scene jolts
 *   parade   the title slides to the top and the parade (passed in as
 *            `children`) walks in underneath
 *
 * One element holds the title in both stages, so it can slide instead of
 * jumping. Nothing here can be clicked: the overlay's skip layer sits on top.
 * Like the kit's Modal, the scene takes the keyboard focus when it appears,
 * so key presses go to the overlay and not to a button left behind it.
 */
import { useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import { cx } from "@/components/ui/kit";
import { FX } from "../fx";
import { VFX } from "./victoryFx";

/** Where the middle of the title block sits, as a share of the view's height. */
const TITLE_TOP = { moment: "46%", parade: "17%" } as const;
/** The line under the title waits for the slam (420 ms) and the jolt before it fades in. */
const SUBTITLE_DELAY_MS = 750;
/** The rays reach well past the title: 560 px wide on the small game view, 760 px on a big one. */
const RAYS_SMALL = { "--fx-color": "var(--color-gold)", "--rays-size": "560px" } as CSSProperties;
const RAYS_ROOMY = { "--fx-color": "var(--color-gold)", "--rays-size": "760px" } as CSSProperties;

interface OpeningProps {
  stage: "moment" | "parade";
  /** "Every bug in owner/repo has been fixed. Hooray!" */
  subtitle: string;
  /** True on the smallest game view (800 × 450). */
  small: boolean;
  /** False when the player switched screen shake off in the settings. */
  shake: boolean;
  /** The parade, shown under the title in the `parade` stage. */
  children: ReactNode;
}

export function Opening({ stage, subtitle, small, shake, children }: OpeningProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    sceneRef.current?.focus();
  }, []);

  return (
    <div ref={sceneRef} role="dialog" aria-label="Victory" tabIndex={-1} className={cx("absolute inset-0 z-40 overflow-hidden outline-none", shake && VFX.quake)}>
      <span aria-hidden="true" className={VFX.flash} />
      <div className={cx(VFX.title, "px-4 text-center")} style={{ top: TITLE_TOP[stage] }}>
        {stage === "moment" && <span aria-hidden="true" className={FX.rays} style={small ? RAYS_SMALL : RAYS_ROOMY} />}
        {/* 48 px is the next crisp size of the pixel font after text-pixel-lg (it is drawn on an 8 px grid). */}
        <h2 className={cx("font-title relative text-gold [text-shadow:0_4px_0_var(--color-wood-deep)]", VFX.slam, small ? "text-pixel-lg" : "text-[48px]")}>
          THE LAND IS PURE!
        </h2>
        <p className="anim-fade-in ink-outline relative mt-2 font-bold text-cream" style={{ animationDelay: `${SUBTITLE_DELAY_MS}ms` }}>
          {subtitle}
        </p>
      </div>
      {stage === "parade" && children}
    </div>
  );
}
