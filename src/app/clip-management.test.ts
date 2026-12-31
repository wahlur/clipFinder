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

  it("wires Load all clips through the paginated load-all helper", () => {
    const explorer = readSource("../components/ClipExplorer.tsx");
    const grid = readSource("../components/clips/ClipGrid.tsx");
    const selectionBar = readSource("../components/clips/SelectionBar.tsx");

    expect(explorer).toMatch(/loadAllClipPages/);
    expect(explorer).toMatch(/handleLoadAll/);
    expect(explorer).toMatch(/loadingAll=\{loadingAll\}/);
    expect(explorer).toMatch(/onLoadAll=\{handleLoadAll\}/);
    expect(explorer).toMatch(/onStopLoadAll=\{handleStopLoadAll\}/);
    expect(selectionBar).toMatch(/Load more clips/);
    expect(selectionBar).toMatch(/Load all clips/);
    expect(selectionBar).toMatch(/onClick=\{onLoadMore\}/);
    expect(selectionBar).toMatch(/onClick=\{onLoadAll\}/);
    expect(selectionBar).toMatch(/onClick=\{onStopLoadAll\}/);
    expect(grid).not.toMatch(/Load all clips/);
  });

  it("keeps search parameters beside scrolling results without internal scrolling", () => {
    const explorer = readSource("../components/ClipExplorer.tsx");
    const panel = readSource("../components/search/SearchPanel.tsx");
    const selectionBar = readSource("../components/clips/SelectionBar.tsx");
    const grid = readSource("../components/clips/ClipGrid.tsx");
    const globals = readSource("./globals.css");
    const filtersIndex = explorer.indexOf("<ClipFilters");
    const sortIndex = explorer.indexOf("<ClipSort");

    expect(panel).toMatch(/export function SearchIntro/);
    expect(explorer).toMatch(/<SearchIntro \/>/);
    expect(explorer).toMatch(/<aside className="[^"]*lg:sticky[^"]*lg:self-start/);
    expect(explorer).not.toMatch(/overflow-y-auto/);
    expect(explorer).not.toMatch(/--cf-selection-bar/);
    expect(explorer).not.toMatch(/Live Twitch data:/);
    expect(filtersIndex).toBeGreaterThan(-1);
    expect(sortIndex).toBeGreaterThan(filtersIndex);
    expect(explorer).not.toMatch(/max-w-7xl/);
    expect(selectionBar).toMatch(/aria-label="Clip URL export"/);
    expect(grid).toMatch(/cf-clip-grid/);
    expect(globals).toMatch(/min-width: 1280px/);
    expect(globals).toMatch(/min-width: 1536px/);
    expect(grid).not.toMatch(/onLoadMore/);
  });

  it("filters loaded clips by title from a search bar under pagination status", () => {
    const explorer = readSource("../components/ClipExplorer.tsx");
    const titleSearch = readSource("../components/clips/ClipTitleSearch.tsx");

    expect(titleSearch).toMatch(/aria-label="Filter clips by title"/);
    expect(titleSearch).not.toMatch(/Search clips by title/);
    expect(titleSearch).toMatch(/Clear title search/);
    expect(explorer).toMatch(/<ClipTitleSearch/);
    expect(explorer).toMatch(
      /filterAndSortClips\(clips, activeChannelIds, sort, titleQuery\)/,
    );
    expect(explorer).toMatch(/setTitleQuery\(""\)/);
    expect(explorer).toMatch(/No clips match this title search/);
  });

  it("shows selected clip URLs from the bottom tray", () => {
    const explorer = readSource("../components/ClipExplorer.tsx");
    const selectionBar = readSource("../components/clips/SelectionBar.tsx");
    const dialog = readSource("../components/clips/SelectedUrlsDialog.tsx");

    expect(selectionBar).toMatch(/Show selected URLs/);
    expect(selectionBar).toMatch(/onShowSelected/);
    expect(explorer).toMatch(/showSelectedUrls/);
    expect(explorer).toMatch(/<SelectedUrlsDialog/);
    expect(explorer).toMatch(/clips=\{selectedClips\}/);
    expect(dialog).toMatch(/role="dialog"/);
    expect(dialog).toMatch(/aria-modal="true"/);
    expect(dialog).toMatch(/clip\.url/);
    expect(dialog).toMatch(/clip\.embedUrl/);
    expect(dialog).toMatch(/<iframe/);
    expect(dialog).toMatch(/normalizeClipUrl/);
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

  it("defaults search results to most viewed", () => {
    const explorer = readSource("../components/ClipExplorer.tsx");

    expect(explorer).toMatch(/useState<SortOption>\("most-viewed"\)/);
    expect(explorer).toMatch(/setSort\("most-viewed"\)/);
    expect(explorer).not.toMatch(/setSort\("newest"\)/);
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
