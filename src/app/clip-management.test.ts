import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function readSource(relativePath: string): string {
  return readFileSync(new URL(relativePath, import.meta.url), "utf8");
}

describe("clip management UI", () => {
  it("lets the clip viewer toggle the shared clip selection", () => {
    const player = readSource("../components/clips/ClipPlayer.tsx");
    const explorer = readSource("../components/ClipExplorer.tsx");

    expect(player).toMatch(/selected:\s*boolean/);
    expect(player).toMatch(/onToggleSelected:\s*\(\)\s*=>\s*void/);
    expect(player).toMatch(/aria-pressed=\{selected\}/);
    expect(player).toMatch(/Select clip/);
    expect(explorer).toMatch(/selected=\{selectedIds\.has\(playerClip\.id\)\}/);
    expect(explorer).toMatch(/onToggleSelected=\{\(\) => handleToggleClip\(playerClip\.id\)\}/);
  });

  it("offers a weekly top-clips sort and wires weekly grouping", () => {
    const explorer = readSource("../components/ClipExplorer.tsx");
    const sort = readSource("../components/clips/ClipSort.tsx");
    const grid = readSource("../components/clips/ClipGrid.tsx");
    const helpers = readSource("../utils/clips.ts");

    expect(sort).toMatch(/"top-weekly"/);
    expect(helpers).toMatch(/"top-weekly": "Top clips by week"/);
    expect(grid).toMatch(/groupClipsByWeek/);
    expect(grid).toMatch(/Top clips from \$\{group\.label\}/);
    expect(grid).toMatch(/renderCard\(clip, cardIndex, cardIndex \+ 1\)/);
    expect(explorer).toMatch(/const groupByWeek = sort === "top-weekly"/);
    expect(explorer).toMatch(/groupByWeek=\{groupByWeek\}/);
    expect(explorer).toMatch(/groupDisabled=\{groupByWeek\}/);
  });

  it("groups clips by channel instead of by clip creator", () => {
    const sort = readSource("../components/clips/ClipSort.tsx");
    const grid = readSource("../components/clips/ClipGrid.tsx");

    expect(sort).toMatch(/Group by channel/);
    expect(sort).not.toMatch(/Group by creator/);
    expect(grid).toMatch(/groupClipsByBroadcaster/);
    expect(grid).not.toMatch(/groupClipsByCreator/);
    expect(grid).toMatch(/Clips from \$\{group\.broadcasterName\}/);
  });
});
