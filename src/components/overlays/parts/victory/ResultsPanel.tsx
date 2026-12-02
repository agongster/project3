"use client";

/**
 * The victory results panel: the title, the hero doing a happy spin, the
 * final stats, the repo's report card, the rank medal with the honest
 * closing line, and the buttons.
 *
 * It is shown in two stages of the sequence (sequence.ts):
 *
 *   tally    the panel fills in beat by beat: the stats count up one at a
 *            time, the grade is stamped on, the medal is awarded. Nothing
 *            can be pressed yet (the overlay's skip layer covers it).
 *   results  everything is there and the buttons appear. This is also what
 *            a skip, or reduced motion, shows straight away.
 *
 * Everything keeps its place while hidden, so the panel does not move as it fills.
 */
import { useEffect } from "react";
import type { CSSProperties } from "react";
import { Modal, PixelButton, cx } from "@/components/ui/kit";
import type { RepoHealth } from "@/lib/game";
import type { RepoProgress, SaveData } from "@/lib/types";
import { reportCard } from "../boardData";
import { Confetti } from "../Confetti";
import { CopyChecklistButton } from "../CopyChecklistButton";
import { FX } from "../fx";
import { useTicker, useTimeout } from "../hooks";
import { PANEL_MEDIUM } from "../panelSizes";
import { PixelSprite } from "../PixelSprite";
import { heroSprite, petFrame } from "../sprites";
import type { Facing } from "../sprites";
import { victoryTakeaway } from "../victoryText";
import type { OverlayContext } from "../../types";
import { GradeStamp } from "./GradeStamp";
import { RankMedal } from "./RankMedal";
import type { VictoryRank } from "./rank";
import { TALLY_BEAT_MS, tallyDone, tallyProgress } from "./sequence";
import { Tally } from "./Tally";
import { playRank, playStamp, playTallyTick } from "./victorySounds";
import type { VictoryStat } from "./victoryStats";

/** The hero turns on the spot: a little victory twirl. */
const TWIRL: readonly Facing[] = ["down", "left", "up", "right"];
const TWIRL_MS = 260;
/**
 * Sizes for the smallest game view (800 × 450) and for bigger ones. On the
 * small view every pixel of height counts: the panel is the shared medium
 * panel with tighter gaps and padding, so nothing has to scroll.
 */
const LAYOUT_SMALL = {
  panel: "flex h-full w-full flex-col gap-2 p-3",
  /** The hero box beside the stats: its column width, and no minimum height (the two rows of stats set it). */
  columns: "grid-cols-[120px_minmax(0,1fr)]",
  heroBox: "",
  /** Padding of the report-card and rank rows. */
  row: "py-1.5",
  heroScale: 3,
  petScale: 2,
  rays: "220px",
} as const;
const LAYOUT_ROOMY = {
  panel: PANEL_MEDIUM,
  columns: "grid-cols-[200px_minmax(0,1fr)]",
  heroBox: "min-h-[180px]",
  row: "py-3",
  heroScale: 4,
  petScale: 2,
  rays: "340px",
} as const;
/** The stamp sound waits for the badge to land (the first 70 % of the 240 ms stamp animation). */
const STAMP_LAND_MS = 170;

interface ResultsPanelProps {
  ctx: OverlayContext;
  stage: "tally" | "results";
  save: SaveData;
  progress: RepoProgress;
  health: RepoHealth;
  stats: readonly VictoryStat[];
  rank: VictoryRank;
  /** "Every bug in owner/repo has been fixed. Hooray!" */
  subtitle: string;
  /** True on the smallest game view. */
  small: boolean;
  /** Plays the sequence again; null when there is none to watch (reduced motion). */
  onReplay: (() => void) | null;
}

export function ResultsPanel({ ctx, stage, save, progress, health, stats, rank, subtitle, small, onReplay }: ResultsPanelProps) {
  const { analysis, audio } = ctx;
  const card = reportCard(analysis);
  const done = stage === "results";
  const animate = !done;
  const shake = save.settings.screenShake;
  const size = small ? LAYOUT_SMALL : LAYOUT_ROOMY;

  // The tally's clock: one beat at a time until the stage ends.
  const beat = useTicker(TALLY_BEAT_MS, animate);
  const tally = animate ? tallyProgress(beat, stats.length) : tallyDone(stats.length);
  const twirl = useTicker(TWIRL_MS);

  useTimeout(() => playStamp(audio), STAMP_LAND_MS, animate && tally.stamped);
  useEffect(() => {
    if (animate && tally.ranked) playRank(audio, rank.tier);
  }, [animate, tally.ranked, audio, rank.tier]);

  return (
    // No dimming here: the overlay already darkened the game, and its fireworks should stay bright around the panel.
    <Modal label="Victory" onClose={ctx.close} dismissable={done} dim={false} className={size.panel}>
      {done && <Confetti />}
      <header className="relative text-center">
        <h2 className="font-title text-pixel-md leading-tight text-gold [text-shadow:0_3px_0_var(--color-ink)]">THE LAND IS PURE!</h2>
        <p className={cx("font-bold leading-snug", small && "text-sm")}>{subtitle}</p>
        {/* In the header's corner, on a wrapper: a px-btn positions itself, so it cannot be `absolute`. */}
        {done && onReplay && (
          <div className="anim-fade-in absolute right-0 top-0">
            <PixelButton tone="cream" small onClick={onReplay}>
              Watch again
            </PixelButton>
          </div>
        )}
      </header>

      <div className="px-scroll flex min-h-0 flex-1 flex-col justify-center-safe gap-2 pr-1">
        <div className={cx("grid gap-3", size.columns)}>
          <div className={cx("px-panel dark relative flex items-center justify-center overflow-hidden", size.heroBox)}>
            <span aria-hidden="true" className={FX.rays} style={{ "--fx-color": "var(--color-gold)", "--rays-size": size.rays } as CSSProperties} />
            <div className="anim-bob relative flex items-end gap-1">
              <PixelSprite sprite={heroSprite(save.look, save.equipped.hat, TWIRL[twirl % TWIRL.length], 0)} scale={size.heroScale} label={save.look.name} />
              {save.equipped.pet && <PixelSprite sprite={petFrame(save.equipped.pet, twirl)} scale={size.petScale} />}
            </div>
          </div>
          <Tally stats={stats} shown={tally.statsShown} animate={animate} onTick={(tickProgress) => playTallyTick(audio, tickProgress)} roomy={!small} />
        </div>
        <GradeStamp card={card} shown={tally.stamped} stamp={animate} shake={shake} className={size.row} />
        <RankMedal rank={rank} takeaway={victoryTakeaway(health)} shown={tally.ranked} animate={animate} className={size.row} />
      </div>

      <footer className={cx("flex flex-wrap items-start justify-center gap-2", done ? "anim-slide-up" : "invisible")}>
        <CopyChecklistButton analysis={analysis} progress={progress} onCopied={() => audio.sfx("uiSelect")} />
        <PixelButton tone="leaf" onClick={ctx.close}>
          Keep exploring
        </PixelButton>
        <PixelButton tone="grape" onClick={ctx.exitToTitle}>
          Try another repo
        </PixelButton>
      </footer>
    </Modal>
  );
}
