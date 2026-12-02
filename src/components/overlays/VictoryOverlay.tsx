"use client";

/**
 * Every dungeon purified (every bug fixed or sealed): the victory sequence.
 * It plays once, takes about ten seconds and ends on the results panel:
 *
 *   moment ──► parade ──► tally ──► results        (timings: parts/victory/sequence.ts)
 *
 *   moment   a flash, the world dims, "THE LAND IS PURE!" slams in, fireworks start
 *   parade   the hero walks in and the repo's monsters arrive as friends
 *   tally    the results panel fills in: stats count up, the grade is stamped, the medal is awarded
 *   results  the finished panel: stats, report card, rank, the closing line and the buttons
 *
 * This file only keeps track of the stage and stacks the layers; each part
 * is drawn by a component in parts/victory/. Real fixes and seals are
 * counted apart, and the closing line gently reminds a player who sealed
 * bugs that they are not fixed.
 *
 * Skipping: a click, Enter, Space or Escape jumps to `results` (where Escape
 * closes, as on every overlay). Players who asked for reduced motion get
 * `results` at once, with no fireworks, flashes or shaking. "Watch again"
 * on the panel replays the sequence.
 */
import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "@/components/app/useMediaQuery";
import { KeyCap } from "@/components/ui/kit";
import { getProgress, levelForXp, repoHealth } from "@/lib/game";
import { useStore } from "@/lib/game/useStore";
import { isConfirmKey, useKeyDown, useReady, useTimeout } from "./parts/hooks";
import { SMALL_GAME_AREA } from "./parts/panelSizes";
import { howDealtWith } from "./parts/victoryText";
import { Fireworks } from "./parts/victory/Fireworks";
import { Opening } from "./parts/victory/Opening";
import { Parade } from "./parts/victory/Parade";
import { PARADE_MAX_GROUPS_ROOMY, PARADE_MAX_GROUPS_SMALL, finisherCount, paradeGroups } from "./parts/victory/paradeData";
import { victoryRank } from "./parts/victory/rank";
import { ResultsPanel } from "./parts/victory/ResultsPanel";
import { nextStage, stageMs } from "./parts/victory/sequence";
import type { VictoryStage } from "./parts/victory/sequence";
import { playArrival, playFirework } from "./parts/victory/victorySounds";
import { victoryStats } from "./parts/victory/victoryStats";
import type { OverlayProps } from "./types";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
/** Ignore skip keys briefly, so a key the player was still pressing in the world doesn't skip the whole show. */
const INPUT_GRACE_MS = 350;

export default function VictoryOverlay({ ctx }: OverlayProps<"victory">) {
  const { analysis, audio } = ctx;
  const save = useStore(ctx.save, (state) => state);
  const progress = getProgress(save, ctx.repoKey);
  const health = repoHealth(analysis, progress);
  const stats = victoryStats(health, save, levelForXp(save.xp));
  const rank = victoryRank(health, save.stats.fixesPicked, finisherCount(analysis));
  const subtitle = `Every bug in ${analysis.repo.owner}/${analysis.repo.repo} has been ${howDealtWith(health)}. Hooray!`;

  const reducedMotion = useMediaQuery(REDUCED_MOTION);
  const small = useMediaQuery(SMALL_GAME_AREA);
  const ready = useReady(INPUT_GRACE_MS);
  const parade = paradeGroups(analysis, small ? PARADE_MAX_GROUPS_SMALL : PARADE_MAX_GROUPS_ROOMY);

  // `playing` is where the sequence is; `run` counts how often it was started ("Watch again" starts it anew).
  const [playing, setPlaying] = useState<VictoryStage>("moment");
  const [run, setRun] = useState(0);
  const stage: VictoryStage = reducedMotion ? "results" : playing;
  const inSequence = stage !== "results";

  // Each stage schedules the next one; `results` has no length, so the chain ends there.
  const stageLength = stageMs(stage, { groups: parade.groups.length, stats: stats.length });
  useTimeout(() => setPlaying(nextStage(stage)), stageLength ?? 0, stageLength === null ? null : `${run}:${stage}`);

  // One fanfare per run (the ref stops React's dev-mode double effect from playing it twice).
  const fanfareRun = useRef(-1);
  useEffect(() => {
    if (fanfareRun.current === run) return;
    fanfareRun.current = run;
    audio.sfx("victory");
  }, [audio, run]);

  /** Fireworks are heard while the sequence plays; behind the finished panel they are silent. */
  function burstSound() {
    if (inSequence) playFirework(audio);
  }
  function skip() {
    setPlaying("results");
  }
  function replay() {
    setRun(run + 1);
    setPlaying("moment");
  }

  useKeyDown((event) => {
    if (!isConfirmKey(event) && event.key !== "Escape") return;
    event.preventDefault();
    skip();
  }, ready && inSequence);

  return (
    <>
      {/* The dimmed world with the fireworks on it; every other layer is drawn above. */}
      <div aria-hidden="true" className="anim-fade-in absolute inset-0 z-40 bg-[#120d24]/85">
        {!reducedMotion && <Fireworks quiet={stage === "tally" || stage === "results"} onBurst={burstSound} />}
      </div>

      {(stage === "moment" || stage === "parade") && (
        <Opening stage={stage} subtitle={subtitle} small={small} shake={save.settings.screenShake}>
          <Parade parade={parade} save={save} small={small} onArrive={(index) => playArrival(audio, index)} />
        </Opening>
      )}

      {(stage === "tally" || stage === "results") && (
        <ResultsPanel
          ctx={ctx}
          stage={stage}
          save={save}
          progress={progress}
          health={health}
          stats={stats}
          rank={rank}
          subtitle={subtitle}
          small={small}
          onReplay={reducedMotion ? null : replay}
        />
      )}

      {/* The skip layer: while the sequence plays it covers everything, so a click anywhere skips. */}
      {inSequence && (
        <button type="button" aria-label="Skip to the results" onClick={skip} className="absolute inset-0 z-50 cursor-pointer">
          <span className="absolute bottom-2 right-2 bg-[#120d24]/80 px-2 py-1 text-xs font-bold text-cream">
            <KeyCap>Space</KeyCap> or click to skip
          </span>
        </button>
      )}
    </>
  );
}
