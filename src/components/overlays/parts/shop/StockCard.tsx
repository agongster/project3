"use client";

/**
 * One item of today's stock in the market stall, as a row framed in its
 * rarity colour: icon, name and stars, what it is, and the price button
 * (passed in as children). An item already bought from this shelf is faded.
 */
import type { ReactNode } from "react";
import type { StockEntry } from "@/lib/game";
import { cx } from "@/components/ui/kit";
import { ItemIcon } from "../ItemIcon";
import { itemHeadlineStat, SLOT_LABEL } from "../itemText";
import { RarityStars } from "../RarityStars";

export function StockCard({ entry, children }: { entry: StockEntry; children: ReactNode }) {
  const { item, sold } = entry;
  const what = `${SLOT_LABEL[item.slot]} · ${itemHeadlineStat(item)}`;
  return (
    <div data-rarity={item.rarity} className="rarity-ring flex items-center gap-3 bg-cream px-2 py-0.5">
      <div className={cx("flex min-w-0 flex-1 items-center gap-3", sold && "opacity-50")}>
        <ItemIcon item={item} scale={2} tight />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-bold leading-tight">
            <span className="truncate">{item.name}</span>
            <RarityStars rarity={item.rarity} scale={1} starsOnly />
          </p>
          <p className="truncate text-sm leading-tight opacity-80" title={`${what}. ${item.blurb}`}>
            {what}
          </p>
        </div>
      </div>
      {children}
    </div>
  );
}
