/**
 * Class names of the victory sequence's animations in victoryFx.css.
 * Importing this module also loads the stylesheet (the same idea as ../fx.ts).
 */
import "./victoryFx.css";

export const VFX = {
  /** A white flash over the whole game view. */
  flash: "vfx-flash",
  /** The title dropping in from very big. */
  slam: "vfx-slam",
  /** The scene jolting when the title lands. */
  quake: "vfx-quake",
  /** The title block; it slides when its `top` changes. */
  title: "vfx-title",
  /** The hero walking in from the left (length via --walk-ms). */
  walkIn: "vfx-walk-in",
  /** A group of monsters hopping in from the right. */
  hopIn: "vfx-hop-in",
  /** The grade badge being stamped on. */
  stamp: "vfx-stamp",
  /** The report card shaking under the stamp. */
  thump: "vfx-thump",
} as const;
