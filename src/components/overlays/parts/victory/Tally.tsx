"use client";

/**
 * The victory stats as a grid of small cells: a big number over its label.
 *
 * During the tally the cells appear one at a time (`shown` of them are on
 * screen) and each number counts up from zero with a tick sound. With
 * `animate` off (the finished panel, or after a skip) every cell simply
 * shows its final number. Hidden cells keep their place, so the panel never
 * changes size while it fills in.
 */
import { cx } from "@/components/ui/kit";
import { useCountUp } from "../hooks";
import { statText } from "./victoryStats";
import type { VictoryStat } from "./victoryStats";

/** How long one number counts up: a little less than one beat of the tally (TALLY_BEAT_MS). */
const STAT_COUNT_MS = 300;
/** The grid is 4 cells wide and 2 rows high, so it holds 8 cells. */
const GRID_CELLS = 8;

interface TallyProps {
  stats: readonly VictoryStat[];
  /** How many stats are on screen (the first `shown` ones). */
  shown: number;
  /** Count the numbers up as they appear. */
  animate: boolean;
  /** Called while a number counts; `progress` is 0–1 (for the tick sound). */
  onTick: (progress: number) => void;
  /** Bigger numbers, for game views with room to spare. */
  roomy: boolean;
}

export function Tally({ stats, shown, animate, onTick, roomy }: TallyProps) {
  // The last stat (the hero's level, with the longest label) takes the cells that are left over.
  const lastSpan = GRID_CELLS - (stats.length - 1);
  return (
    <dl className="grid min-w-0 auto-rows-fr grid-cols-4 gap-2">
      {stats.map((stat, index) => (
        <StatCell
          key={stat.key}
          stat={stat}
          shown={index < shown}
          animate={animate}
          onTick={onTick}
          roomy={roomy}
          span={index === stats.length - 1 ? lastSpan : 1}
        />
      ))}
    </dl>
  );
}

interface StatCellProps {
  stat: VictoryStat;
  shown: boolean;
  animate: boolean;
  onTick: (progress: number) => void;
  roomy: boolean;
  /** How many grid columns the cell covers. */
  span: number;
}

function StatCell({ stat, shown, animate, onTick, roomy, span }: StatCellProps) {
  const counter = useCountUp(stat.count, { durationMs: STAT_COUNT_MS, running: shown && animate, onTick });
  const count = animate ? counter.value : stat.count;
  return (
    <div
      className={cx("flex min-w-0 flex-col items-center justify-center gap-0.5 bg-cream-deep/70 px-1 py-1.5", shown ? animate && "anim-pop" : "invisible")}
      style={{ gridColumn: `span ${span}` }}
    >
      {/* Explicit line heights: Tailwind's text sizes bring roomy ones, and the panel has no height to spare. */}
      <dd className={cx("font-extrabold leading-none", roomy ? "text-2xl" : "text-lg")}>{statText(stat, count)}</dd>
      <dt className="max-w-full truncate text-xs leading-tight">{stat.label}</dt>
    </div>
  );
}
