"use client";

/**
 * The victory parade: the hero walks in from the left (own look, hat and
 * pet), then the monster species this repo really had hop in from the right
 * one group at a time, friendly now, each with a small label ("3 Gremlins").
 * Champions (crowned) and bosses come last and are drawn bigger.
 *
 * Who walks is decided in paradeData.ts and when in sequence.ts; this file
 * only draws. One frame counter drives everything: the hero's walk cycle,
 * the monsters' idle frames and, through `paradeProgress`, who has arrived.
 *
 * Layout: a grid with one column per walker and two rows, sprites on top
 * (standing on a strip of grass) and labels below, so the labels line up
 * however tall the sprites are.
 */
import { useEffect, useEffectEvent } from "react";
import type { CSSProperties } from "react";
import { cx } from "@/components/ui/kit";
import type { SaveData } from "@/lib/types";
import { FX } from "../fx";
import { useTicker } from "../hooks";
import { PixelSprite } from "../PixelSprite";
import { crownSprite, heroSprite, lookFromId, monsterFrame, petFrame, uiIcon } from "../sprites";
import type { Facing } from "../sprites";
import type { Parade as ParadeData, ParadeGroup } from "./paradeData";
import { PARADE_FRAME_MS, PARADE_WALK_FRAMES, paradeProgress } from "./sequence";
import { VFX } from "./victoryFx";

/** Once arrived the hero turns on the spot, one quarter turn every 2 frames. */
const TWIRL: readonly Facing[] = ["down", "left", "up", "right"];
const TWIRL_FRAMES = 2;
/** The walk step at which the hero stands still (WALK_CYCLE[1] in src/game/art is the standing pose). */
const STAND_STEP = 1;
/** Zoom of the sprites: 3 on the smallest game view (800 × 450), 4 on bigger ones. */
const SCALE_SMALL = 3;
const SCALE_ROOMY = 4;
/** A champion is drawn one zoom step bigger than its species (bosses are bigger art already: 32 px instead of 16). */
const CHAMPION_EXTRA_SCALE = 1;
/** The crown sinks this many art pixels into the top of the champion's sprite (most species leave a few rows empty above the head). */
const CROWN_SINK_PX = 3;
const HEART_SCALE = 2;
/** Each monster bobs a little later than its neighbour, so the line ripples. */
const BOB_STAGGER_MS = 150;
/** The hero's walk-in takes exactly the frames sequence.ts gives it. */
const WALK_STYLE = { "--walk-ms": `${PARADE_WALK_FRAMES * PARADE_FRAME_MS}ms` } as CSSProperties;

/** Top row: a sprite standing on the grass. */
const SPRITE_CELL = "flex items-end justify-center border-b-4 border-leaf px-2 pb-0.5";
/** Bottom row: its label (up to two lines, e.g. "2 Spaghetti / Beasts"). */
const LABEL_CELL = "ink-outline max-w-[112px] justify-self-center px-1 pt-1 text-center text-sm font-bold leading-tight text-cream";

interface ParadeProps {
  parade: ParadeData;
  /** The hero's look, hat and pet come from the save. */
  save: Pick<SaveData, "look" | "equipped">;
  /** True on the smallest game view. */
  small: boolean;
  /** Called when group `index` arrives (for its sound). */
  onArrive: (index: number) => void;
}

export function Parade({ parade, save, small, onArrive }: ParadeProps) {
  const frame = useTicker(PARADE_FRAME_MS);
  const { heroArrived, groupsShown } = paradeProgress(frame, parade.groups.length);
  const scale = small ? SCALE_SMALL : SCALE_ROOMY;

  const announce = useEffectEvent(onArrive);
  useEffect(() => {
    if (groupsShown > 0) announce(groupsShown - 1);
  }, [groupsShown]);

  // Walking: facing right, one step per frame. Arrived: standing and twirling.
  const facing = heroArrived ? TWIRL[Math.floor(frame / TWIRL_FRAMES) % TWIRL.length] : "right";
  const hero = heroSprite(save.look, save.equipped.hat, facing, heroArrived ? STAND_STEP : frame);

  return (
    <div className="absolute inset-x-0 bottom-[9%] flex flex-col items-center gap-2 px-2">
      <div className="grid grid-flow-col grid-rows-[auto_auto] justify-center">
        <div className={SPRITE_CELL}>
          <div className={cx("flex items-end gap-1", VFX.walkIn)} style={WALK_STYLE}>
            {/* The pet trots behind the hero (pets face right, like the walk). */}
            {save.equipped.pet && <PixelSprite sprite={petFrame(save.equipped.pet, frame)} scale={scale - 1} />}
            <PixelSprite sprite={hero} scale={scale} label={save.look.name} />
          </div>
        </div>
        <p className={cx(LABEL_CELL, "text-gold", heroArrived ? "anim-fade-in" : "invisible")}>{save.look.name}</p>
        {parade.groups.map((group, index) => (
          <Walker key={group.key} group={group} shown={index < groupsShown} frame={frame} scale={scale} bobDelayMs={index * BOB_STAGGER_MS} />
        ))}
      </div>
      {parade.hiddenCount > 0 && groupsShown === parade.groups.length && (
        <p className="anim-fade-in ink-outline text-sm font-bold text-cream">…and {parade.hiddenCount} more friends</p>
      )}
    </div>
  );
}

interface WalkerProps {
  group: ParadeGroup;
  /** False until it is this group's turn (it still takes up its place, so nothing shifts). */
  shown: boolean;
  frame: number;
  scale: number;
  bobDelayMs: number;
}

/** One column of the parade: a monster on the grass and its label underneath. */
function Walker({ group, shown, frame, scale, bobDelayMs }: WalkerProps) {
  const isChampion = group.role === "champion";
  const spriteScale = isChampion ? scale + CHAMPION_EXTRA_SCALE : scale;
  const look = lookFromId(group.sampleId, group.kind);
  return (
    <>
      {/* The grass is there from the start; only the monster waits for its turn. */}
      <div className={SPRITE_CELL}>
        <div className={shown ? VFX.hopIn : "invisible"}>
          <div className="anim-bob relative flex" style={{ animationDelay: `${bobDelayMs}ms` }}>
            {/* Monsters are drawn facing right; flipped, they look at the hero. */}
            <PixelSprite sprite={monsterFrame(group.kind, frame, look)} scale={spriteScale} flipX />
            {isChampion && (
              <PixelSprite
                sprite={crownSprite(frame)}
                scale={spriteScale}
                className="absolute left-1/2 -translate-x-1/2"
                style={{ bottom: `calc(100% - ${CROWN_SINK_PX * spriteScale}px)` }}
              />
            )}
            {/* A heart floats up once as it arrives: it is a friend now. */}
            {shown && <PixelSprite sprite={uiIcon("heartFull")} scale={HEART_SCALE} className={cx("absolute -top-5 left-1/2 -ml-2", FX.floatUp)} />}
          </div>
        </div>
      </div>
      <p className={cx(LABEL_CELL, shown ? "anim-fade-in" : "invisible")}>{group.label}</p>
    </>
  );
}
