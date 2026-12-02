"use client";

/**
 * The rows of the market stall's left side: a shelf title, one row per
 * supply or training (icon, name, what it does, how many you have, and the
 * price button passed in as children), and the pips that count training tiers.
 */
import type { ReactNode } from "react";
import { TRAINING_TIERS } from "@/lib/game";
import { PixelSprite } from "../PixelSprite";
import type { Sprite } from "../sprites";

export function ShelfTitle({ children }: { children: ReactNode }) {
  return <h3 className="font-label whitespace-nowrap text-sm uppercase leading-none tracking-wide text-ink-soft">{children}</h3>;
}

interface ShelfRowProps {
  icon: Sprite | null;
  name: string;
  /** One line: what it does. */
  detail: string;
  /** Shown next to the name: "Bag 2/3", or the tier pips. */
  status: ReactNode;
  /** The price button. */
  children: ReactNode;
}

export function ShelfRow({ icon, name, detail, status, children }: ShelfRowProps) {
  return (
    <div className="flex items-center gap-3 bg-cream-deep/60 px-2 py-0.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-cream">
        <PixelSprite sprite={icon} scale={2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-x-2 whitespace-nowrap font-bold leading-tight">
          {name}
          <span className="text-xs font-bold text-ink-soft">{status}</span>
        </p>
        <p className="truncate text-sm leading-tight opacity-80" title={detail}>
          {detail}
        </p>
      </div>
      {children}
    </div>
  );
}

/** One square per tier of a training: filled for the tiers bought. */
export function TierPips({ tier }: { tier: number }) {
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={`Tier ${tier} of ${TRAINING_TIERS}`}>
      {Array.from({ length: TRAINING_TIERS }, (_, index) => (
        <span key={index} className={index < tier ? "bg-leaf-deep" : "bg-ink/20"} style={{ width: 10, height: 10, boxShadow: "0 0 0 2px var(--color-ink)" }} />
      ))}
    </span>
  );
}
