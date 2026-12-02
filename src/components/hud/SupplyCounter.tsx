"use client";

/**
 * The supplies bought at the market stall, in a small plate above the
 * weapon: Health Potions with the key that drinks one (Q), and the Phoenix
 * Feather while the hero carries one (it works by itself, so it has no key).
 *
 * Hidden until the save knows the stall (the first purchase, or the first
 * free restock after a purified dungeon), so a new player's HUD stays
 * uncluttered; after that the potion count stays, greyed out at zero, so
 * running out is easy to see.
 */
import { supplyHudIcon } from "@/game/art/shopIcons";
import { supplyCount } from "@/lib/game";
import { useStore } from "@/lib/game/useStore";
import type { SaveData, Store } from "@/lib/types";
import { ArtSprite } from "./ArtSprite";
import { ap, HUD_SMALL_FONT_SIZE, PLATE_STYLE } from "./units";

/** The key that drinks a potion, as shown to the player (the binding is KeyQ in src/game/engine/input.ts). */
const POTION_KEY = "Q";

export function SupplyCounter({ save }: { save: Store<SaveData> }) {
  const visited = useStore(save, (s) => s.shop !== undefined);
  const potions = useStore(save, (s) => supplyCount(s, "potion"));
  const feathers = useStore(save, (s) => supplyCount(s, "feather"));
  if (!visited) return null;

  return (
    <div className="flex items-center font-bold" style={{ ...PLATE_STYLE, gap: ap(4), fontSize: HUD_SMALL_FONT_SIZE }}>
      <span className="flex items-center" style={{ gap: ap(2), opacity: potions > 0 ? 1 : 0.55 }} role="img" aria-label={`${potions} Health Potions, press ${POTION_KEY} to drink one`}>
        <ArtSprite sprite={supplyHudIcon("potion")} />
        <span className="tabular-nums">{potions}</span>
        <span className="bg-cream text-ink" style={{ padding: `0 ${ap(1.5)}` }}>
          {POTION_KEY}
        </span>
      </span>
      {feathers > 0 && (
        <span className="flex items-center" style={{ gap: ap(2) }} role="img" aria-label={`${feathers} Phoenix Feather`}>
          <ArtSprite sprite={supplyHudIcon("feather")} />
          <span className="tabular-nums">{feathers}</span>
        </span>
      )}
    </div>
  );
}
