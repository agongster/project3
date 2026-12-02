/**
 * "Beat the monster first": the workspace asks its forge guard before a
 * save takes a bug out of the code, and the game's answer
 * (src/lib/game/guard.ts) refuses while that bug's monster still stands.
 * On the Demo Kingdom, with the real Ruff (Node build).
 */
import { describe, expect, it } from "vitest";
import { guardRefusal, isGuarded } from "@/lib/game/guard";
import { demoSource, openDemo, viewOf } from "./helpers";

const RECIPES = "bakery/recipes.py";
const UNUSED_IMPORT = `${RECIPES}:3:8:F401`;
const WITHOUT_IMPORT = demoSource(RECIPES).replace("import os\n", "");

describe("the forge guard", () => {
  it("refuses a save that fixes a bug whose monster still stands, and saves nothing", async () => {
    const workspace = await openDemo();
    const asked: string[][] = [];
    workspace.setForgeGuard((_path, leaving) => {
      asked.push(leaving.map((finding) => finding.id));
      return guardRefusal(leaving, { defeated: [] });
    });

    await expect(workspace.forge(RECIPES, WITHOUT_IMPORT)).rejects.toThrow(/Not saved: the Dust Bunny on line 3 still guards its bug/);
    expect(asked).toEqual([[UNUSED_IMPORT]]);
    expect(viewOf(workspace, RECIPES).findings.map((finding) => finding.id)).toContain(UNUSED_IMPORT);
    expect(workspace.changes()).toEqual([]);
  });

  it("allows the same save once the monster was beaten (its id is in the save's subdued list)", async () => {
    const workspace = await openDemo();
    workspace.setForgeGuard((_path, leaving) => guardRefusal(leaving, { defeated: [UNUSED_IMPORT] }));

    const report = await workspace.forge(RECIPES, WITHOUT_IMPORT);
    expect(report.fixed.map((finding) => finding.id)).toEqual([UNUSED_IMPORT]);
  });

  it("never asks about a bug the player wrote themselves: a typo can always be undone", async () => {
    const workspace = await openDemo();
    const asked: number[] = [];
    workspace.setForgeGuard((_path, leaving) => {
      asked.push(leaving.length);
      return "refused";
    });

    const withSlip = `${demoSource(RECIPES)}\nimport sys\n`;
    const slipped = await workspace.forge(RECIPES, withSlip);
    expect(slipped.introduced.length).toBeGreaterThan(0);
    await workspace.revert(RECIPES);
    expect(asked).toEqual([]);
    expect(workspace.changes()).toEqual([]);
  });

  it("lists the guardable bugs of a file: the original findings shown in the world", async () => {
    const workspace = await openDemo();
    const guardable = workspace.guardableIds(RECIPES);
    expect([...guardable].sort()).toEqual(viewOf(workspace, RECIPES).findings.map((finding) => finding.id).sort());
    expect(isGuarded({ id: UNUSED_IMPORT }, guardable, { defeated: [] })).toBe(true);
    expect(isGuarded({ id: UNUSED_IMPORT }, guardable, { defeated: [UNUSED_IMPORT] })).toBe(false);
    expect(workspace.guardableIds("README.md").size).toBe(0);
  });

  it("names the lines when several guarded bugs would leave at once", () => {
    const leaving = [
      { id: "a", line: 12, monster: "gremlin" as const },
      { id: "b", line: 4, monster: "dustBunny" as const },
      { id: "c", line: 30, monster: "echoBat" as const },
    ];
    expect(guardRefusal(leaving, { defeated: ["c"] })).toBe("Not saved: 2 bugs are still guarded by their monsters (lines 4, 12). Beat them in the dungeon first, then fix their lines.");
    expect(guardRefusal(leaving, { defeated: ["a", "b", "c"] })).toBeNull();
  });
});
