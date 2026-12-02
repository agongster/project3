/**
 * The supplies bought at the market stall, used during play:
 *
 *   Health Potion    the potion key (Q) drinks one: it heals two hearts.
 *                    At full health nothing happens and no potion is used up.
 *   Phoenix Feather  nobody presses anything: when the hero's health hits
 *                    zero the feather burns up instead, and the hero stands
 *                    back up with three hearts, unhurtable for a moment.
 *
 * How many of each the hero carries is in the save (`save.shop`); the rules
 * for buying and using them up are in src/lib/game/shop.ts. This file is
 * only the "in the world" half: the healing, the sound and the sparkles.
 */
import { GAME_CONFIG } from "@/game.config";
import { uiSprite } from "@/game/art/ui";
import { burnFeather, drinkPotion, supplyCount } from "@/lib/game";
import type { SceneContext } from "../scenes/context";

const SHOP = GAME_CONFIG.shop;
/** Little hearts that rise from the hero after a potion. */
const POTION_HEARTS = 6;
/** Embers that burst out of the hero when a feather burns, in the colours of a flame. */
const FEATHER_EMBERS = 22;
const EMBER_COLORS = ["#fff1a8", "#ffb23f", "#ff7b3f"];

/** Call once per step: drinks a Health Potion when the potion key was just pressed. */
export function drinkPotionOnKey(ctx: SceneContext): void {
  const { input, player } = ctx.game;
  if (!input.pressed("potion") || player.fainted || player.hp <= 0) return;
  const aboveHead = player.y - player.height;
  if (supplyCount(ctx.save.get(), "potion") === 0) {
    ctx.audio.sfx("error");
    ctx.floatText(player.x, aboveHead, "No potions", "info");
    return;
  }
  // Full health: the potion stays in the bag.
  if (player.hp >= player.maxHp) {
    ctx.floatText(player.x, aboveHead, "Full health", "info");
    return;
  }
  const after = drinkPotion(ctx.save.get());
  if (!after) return;
  ctx.save.set(after);
  player.heal(SHOP.potionHeals);
  ctx.audio.sfx("heart", { pitch: 0.8 });
  ctx.floatText(player.x, aboveHead, `+${SHOP.potionHeals / 2} hearts`, "heal");
  ctx.juice.flash("#ff7b93", 0.25, 0.35, "vignette");
  for (let i = 0; i < POTION_HEARTS; i++) {
    ctx.particles.emit({ x: player.x + (Math.random() - 0.5) * 14, y: player.y, z: 4 + Math.random() * 10, vz: 22 + Math.random() * 14, life: 0.8, sprite: uiSprite("heartTiny"), delay: i * 0.05 });
  }
}

/**
 * Called at the moment the hero would faint. With a Phoenix Feather in the
 * bag it burns up instead and the hero is back on their feet; returns true
 * when that happened (so the caller skips the faint).
 */
export function reviveWithFeather(ctx: SceneContext): boolean {
  const after = burnFeather(ctx.save.get());
  if (!after) return false;
  ctx.save.set(after);
  const player = ctx.game.player;
  player.hp = Math.min(player.maxHp, SHOP.featherRevivesWith);
  // Longer than the pause after an ordinary hit, so the hero glows white for a moment (Player.draw
  // paints the white flash while `invuln` is above that ordinary pause) and then blinks as usual.
  player.invuln = SHOP.featherInvulnerableSec;
  ctx.audio.sfx("revealEpic", { pitch: 1.2 });
  ctx.juice.flash("#ffb23f", 0.5, 0.6);
  ctx.shake(0.4);
  ctx.floatText(player.x, player.y - player.height, "Revived!", "good");
  for (let i = 0; i < FEATHER_EMBERS; i++) {
    const angle = (i / FEATHER_EMBERS) * Math.PI * 2;
    ctx.particles.emit({ x: player.x, y: player.y, z: 8, vx: Math.cos(angle) * 40, vy: Math.sin(angle) * 22, vz: 30 + Math.random() * 30, gravity: 60, life: 0.9, color: EMBER_COLORS[i % EMBER_COLORS.length], size: 2, shrink: true });
  }
  ctx.emit({ type: "toast", text: "Your Phoenix Feather burned up and saved you!", tone: "good" });
  return true;
}
