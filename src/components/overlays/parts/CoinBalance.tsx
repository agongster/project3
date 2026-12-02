"use client";

/** The player's purse in a panel header (Wishing Well, market stall): a coin and the total on a dark plate. */
import { PixelSprite } from "./PixelSprite";
import { uiIcon } from "./sprites";

export function CoinBalance({ coins }: { coins: number }) {
  return (
    <p className="flex items-center gap-2 bg-ink px-3 py-1 text-gold" aria-label={`${coins} coins`}>
      <PixelSprite sprite={uiIcon("coin")} scale={2} />
      <span className="text-lg font-extrabold">{coins.toLocaleString()}</span>
    </p>
  );
}
