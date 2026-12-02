/**
 * Icons for what the market stall sells besides catalog items: the two
 * supplies (Health Potion, Phoenix Feather) and the three trainings
 * (Vitality, Keen Eye, Quick Feet).
 *
 *   shopIcon("potion")       16×16, anchored at its centre like an item icon
 *   supplyHudIcon("potion")  a tiny version for the HUD, the size of a heart
 *
 * Same recipe as the item icons (items.ts): a string grid plus a palette,
 * with the outline added by `outlined()`.
 */
import { cached, type Palette, type Pix, type Sprite } from "./engine";
import { outlined, placeCenter } from "./uiKit";

export type ShopIconName = "potion" | "feather" | "vitality" | "keenEye" | "quickFeet";

const ICON_SIZE = 16;

interface IconArt {
  rows: string[];
  pal: Palette;
}

/** Red potion: c/C cork, g glass, r/R drink. Flame feather: y gold edge, o orange, r red, q quill. */
const POTION_PAL: Palette = { c: "#c99560", C: "#a8693f", g: "#d8f4ff", r: "#ff5a6e", R: "#d63a55" };
const FEATHER_PAL: Palette = { y: "#ffd34d", o: "#ff9a3c", r: "#e5484d", q: "#fff1a8" };

const ICONS: Record<ShopIconName, IconArt> = {
  potion: {
    rows: [
      "...cccc...",
      "...cCCc...",
      "...gggg...",
      "...gwgg...",
      "..gggggg..",
      ".grrrrrrg.",
      "grrwrrrrrg",
      "grwrrrrrRg",
      "grrrrrrrRg",
      "grrrrrrRRg",
      ".gRRRRRRg.",
      "..gggggg..",
    ],
    pal: POTION_PAL,
  },
  feather: {
    rows: [
      "........yyy.",
      "......yyooy.",
      ".....yooooy.",
      "....yooorry.",
      "...yooorroy.",
      "...yoorrooy.",
      "..yoorrooy..",
      "..yorrooy...",
      "..qrrooy....",
      ".q.yyy......",
      "q...........",
    ],
    pal: FEATHER_PAL,
  },
  // A heart with a white plus: more health.
  vitality: {
    rows: [
      ".rr...rr.",
      "rhrr.rrrr",
      "rhrrrrrrR",
      "rrrrwrrrR",
      "rrrwwwrrR",
      ".rrrwrrR.",
      "..rrrrR..",
      "...rrR...",
      "....R....",
    ],
    pal: { r: "#ff5a6e", R: "#d63a55", h: "#ffd0d8" },
  },
  // A wide-open eye: e white of the eye, b/B iris, k pupil (ink), w shine.
  keenEye: {
    rows: [
      "...eeeeee...",
      ".eeebbbbeee.",
      "eeebBkkBbeee",
      "eeebkwkkbeee",
      "eeebBkkBbeee",
      ".eeebbbbeee.",
      "...eeeeee...",
    ],
    pal: { e: "#fff4e6", b: "#5aa9ff", B: "#3b7fd1" },
  },
  // A boot with speed lines behind it: b/B leather, d sole, s the lines.
  quickFeet: {
    rows: [
      "....bbbb....",
      "....bBBb....",
      "....bBBb....",
      "ss..bBBb....",
      "....bBBbb...",
      "sss.bBBBBbb.",
      "....bBBBBBBb",
      "ss..bbbbbbbb",
      "....dddddddd",
    ],
    pal: { b: "#c98a5a", B: "#a8693f", d: "#5a3a2a", s: "#6ec6ff" },
  },
};

/** The supplies again, small enough to sit next to the HUD's hearts and coins (about 8×9 with the outline). */
const HUD_ICONS: Record<"potion" | "feather", IconArt> = {
  potion: { rows: ["..c..", "..g..", ".rrr.", "rwrrR", "rrrRR", ".RRR."], pal: POTION_PAL },
  feather: { rows: ["....yy", "...yoy", "..yooy", ".yoro.", ".yro..", ".qo...", "q....."], pal: FEATHER_PAL },
};

const store = new Map<string, Sprite>();

function paint(art: IconArt): Pix {
  return outlined(art.rows, art.pal);
}

/** A 16×16 shop icon, anchored at its centre. Cached. */
export function shopIcon(name: ShopIconName): Sprite {
  return cached(store, name, () => placeCenter(paint(ICONS[name]), ICON_SIZE, ICON_SIZE).toSprite(ICON_SIZE / 2, ICON_SIZE / 2));
}

/** A supply's tiny HUD icon, anchored at its bottom-centre like the hearts. Cached. */
export function supplyHudIcon(name: "potion" | "feather"): Sprite {
  return cached(store, `hud:${name}`, () => paint(HUD_ICONS[name]).toSprite());
}
