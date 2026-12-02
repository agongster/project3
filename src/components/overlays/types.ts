/**
 * Overlays are the HTML screens that appear on top of the paused game:
 * chest reveals, the Wishing Well, the market stall, the bag, the bug codex, and so on.
 *
 * The app shell keeps at most one `OverlayRequest` open at a time and renders
 * it through `OverlayHost`. Each overlay component receives the same
 * `OverlayContext` so it can read/write the save, play sounds, and close
 * itself (closing resumes the game).
 */
import type { AudioApi, WorkshopTarget } from "@/game/bridge";
import type { Bounty } from "@/lib/game/bounties";
import type { Finding, RepoAnalysis, SaveData, Store } from "@/lib/types";

export type OverlayRequest =
  /** A treasure chest: reward for a clean file, or for clearing a dungeon. */
  | { kind: "chest"; source: "clean-file" | "dungeon-clear"; path: string }
  /** The Wishing Well (gacha). */
  | { kind: "gacha" }
  /** The market stall: buy supplies, training and today's stock with coins. */
  | { kind: "shop" }
  /** Inventory: equip weapons, charms, hats, pets, trails; see the collection. */
  | { kind: "bag" }
  /** Change the hero's look and the scenery theme. */
  | { kind: "wardrobe" }
  /** Every finding in the repo (the bug to-do list). */
  | { kind: "codex"; focusFindingId?: string }
  /** Notice board: repo statistics. */
  | { kind: "board" }
  /** One finding in detail (shown when a boss is defeated). */
  | { kind: "bugCard"; finding: Finding }
  /** "Which fix really squashes this bug?" for a dazed elite or boss. */
  | { kind: "finisher"; finding: Finding }
  /** All dungeons cleared. */
  | { kind: "victory" }
  /** An NPC or sign talking; `edit` adds a button that opens the Workshop (a plaque's "Edit this function"). */
  | { kind: "dialog"; speaker: string; lines: string[]; edit?: { label: string; target: WorkshopTarget } }
  /** Pause menu (settings, controls, exit). */
  | { kind: "pause" };

export interface OverlayContext {
  /** The repo as the code is now (it changes when the player forges in the Workshop). */
  analysis: RepoAnalysis;
  /** Key of this repo's progress in `SaveData.repos`. */
  repoKey: string;
  save: Store<SaveData>;
  audio: AudioApi;
  /** Replace the current overlay with another one (e.g. pause → bag). */
  open(request: OverlayRequest): void;
  /** Close the overlay and resume the game. */
  close(): void;
  /** Tells the engine how a finisher ended (the Finisher overlay calls it right before `close`). */
  resolveFinisher(findingId: string, correct: boolean): void;
  /** The finisher's "Fix it for real": the dazed monster gets back up (call it before `openWorkshop`). */
  spareFinisher(findingId: string): void;
  /** Closes the overlay and opens the Workshop at `target` (the game stays paused); with no target, at the code where the hero is. */
  openWorkshop(target?: WorkshopTarget): void;
  /** The notice board's WANTED posters. */
  bounties: readonly Bounty[];
  /** Leave the world and go back to the title screen. */
  exitToTitle(): void;
}

/** Props every overlay component receives. */
export interface OverlayProps<K extends OverlayRequest["kind"]> {
  request: Extract<OverlayRequest, { kind: K }>;
  ctx: OverlayContext;
}
