"use client";

/**
 * The price button of everything in the market stall.
 *
 *   refusal null     a gold button with the price: click to buy
 *   refusal "poor"   the same button, dimmed; a click is refused by the
 *                    rule and the button shakes (like the Wishing Well's)
 *   anything else    a greyed-out label saying why ("Bag full", "Sold"…)
 */
import { PixelButton, cx } from "@/components/ui/kit";
import type { Refusal } from "@/lib/game";
import { PixelSprite } from "../PixelSprite";
import { uiIcon } from "../sprites";

interface BuyButtonProps {
  /** Coins it costs. */
  price: number;
  /** Why it cannot be bought right now (from src/lib/game/shop.ts), or null. */
  refusal: Refusal | null;
  /** What the button says when it is not a matter of coins. */
  blockedLabel: string;
  /** Accessible name, e.g. "Buy a Health Potion". */
  label: string;
  /** A word shown before the price ("Restock"). */
  prefix?: string;
  /** Plays the "can't afford" shake. */
  shaking: boolean;
  onShakeEnd: () => void;
  onBuy: () => void;
}

export function BuyButton({ price, refusal, blockedLabel, label, prefix, shaking, onShakeEnd, onBuy }: BuyButtonProps) {
  if (refusal !== null && refusal !== "poor") {
    return (
      <PixelButton tone="cream" small disabled className="shrink-0">
        {blockedLabel}
      </PixelButton>
    );
  }
  return (
    <PixelButton
      tone="gold"
      small
      aria-label={`${label} for ${price} coins`}
      className={cx("inline-flex shrink-0 items-center gap-1", refusal === "poor" && "opacity-60", shaking && "anim-shake")}
      onAnimationEnd={onShakeEnd}
      onClick={onBuy}
    >
      {prefix}
      <PixelSprite sprite={uiIcon("coin")} scale={2} />
      {price}
    </PixelButton>
  );
}
