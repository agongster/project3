"use client";

/**
 * The last line of the victory panel: the medal and title the player earned
 * (the rule is in rank.ts), how the points add up, and the honest closing
 * sentence about real fixes versus ignored bugs (../victoryText.ts).
 *
 * The medal is a chunky square badge like the grade badge, in gold, silver,
 * bronze or plain paper, with the game's star icon pressed into it.
 */
import { cx } from "@/components/ui/kit";
import { FX } from "../fx";
import { PixelSprite } from "../PixelSprite";
import { uiIcon } from "../sprites";
import { rankBreakdown } from "./rank";
import type { RankTier, VictoryRank } from "./rank";

/** Face colour of each medal, from the game's palette (gold, the "common" silver-blue, wood, paper). */
const MEDAL_COLOR: Readonly<Record<RankTier, string>> = {
  gold: "var(--color-gold)",
  silver: "var(--color-common)",
  bronze: "var(--color-wood)",
  paper: "var(--color-cream)",
};
/** The same notched ink border and inner shading as the grade badge. */
const MEDAL_SHADOW =
  "0 -3px 0 0 var(--color-ink), 0 3px 0 0 var(--color-ink), -3px 0 0 0 var(--color-ink), 3px 0 0 0 var(--color-ink), inset 0 -4px 0 0 rgb(0 0 0 / 0.2), inset 0 3px 0 0 rgb(255 255 255 / 0.45)";
const STAR_SCALE = 3;
/** The star is pressed into the medal: only its shape, in dark ink (brightness 0 = black, a little see-through). */
const STAR_FILTER = "brightness(0) opacity(0.7)";

interface RankMedalProps {
  rank: VictoryRank;
  /** The closing sentence (`victoryTakeaway`). */
  takeaway: string;
  /** False while the tally has not reached the rank (the row keeps its place, empty). */
  shown: boolean;
  /** Pop the medal in when it appears. */
  animate: boolean;
  /** Extra classes for the row (its padding differs with the size of the game view). */
  className?: string;
}

export function RankMedal({ rank, takeaway, shown, animate, className }: RankMedalProps) {
  return (
    <div className={cx("flex items-center gap-3 bg-cream-deep/70 px-3", className, !shown && "invisible")}>
      <span
        title={`${rank.title} medal`}
        className={cx("inline-flex h-10 w-10 shrink-0 items-center justify-center", shown && animate && FX.cardPop)}
        style={{ background: MEDAL_COLOR[rank.tier], boxShadow: MEDAL_SHADOW }}
      >
        <PixelSprite sprite={uiIcon("star")} scale={STAR_SCALE} style={{ filter: STAR_FILTER }} />
      </span>
      <div className="min-w-0 text-sm leading-snug">
        <p>
          <span className="font-bold">Rank: {rank.title}</span>{" "}
          <span className="text-xs">{rankBreakdown(rank)}</span>
        </p>
        <p className="font-bold">{takeaway}</p>
      </div>
    </div>
  );
}
