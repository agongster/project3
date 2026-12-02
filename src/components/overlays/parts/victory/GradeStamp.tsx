"use client";

/**
 * The repo's report card on the victory panel: its overall grade (the
 * average of every file's code-quality grade, see `reportCard` in
 * ../boardData.ts) with one line saying how it was worked out.
 *
 * In the tally the row is empty paper until its turn; then the grade badge
 * is STAMPED on (it drops in big and tilted) and the row shakes under it.
 * `stamp` asks for that animation; without it the row just shows the grade.
 */
import { cx } from "@/components/ui/kit";
import type { ReportCard } from "../boardData";
import { GradeBadge, GRADE_INFO } from "../GradeBadge";
import { VFX } from "./victoryFx";

interface GradeStampProps {
  card: ReportCard;
  /** False while the tally has not reached the report card (the row keeps its place, empty). */
  shown: boolean;
  /** Play the stamp animation when the grade appears. */
  stamp: boolean;
  /** Shake the row when the stamp lands (off when the player disabled screen shake). */
  shake: boolean;
  /** Extra classes for the row (its padding differs with the size of the game view). */
  className?: string;
}

export function GradeStamp({ card, shown, stamp, shake, className }: GradeStampProps) {
  return (
    <div className={cx("flex items-center gap-3 bg-cream-deep/70 px-3", className, !shown && "invisible", shown && stamp && shake && VFX.thump)}>
      <GradeBadge grade={card.grade} size="md" className={cx("shrink-0", shown && stamp && VFX.stamp)} />
      <div className="min-w-0 text-sm leading-snug">
        <p className="font-bold">
          Repo report card: {card.grade} ({GRADE_INFO[card.grade].word})
        </p>
        <p>
          The average code-quality grade of all {card.fileCount} files: {card.points} (S = 4, A = 3, B = 2, C = 1).
        </p>
      </div>
    </div>
  );
}
