import { describe, expect, it } from "vitest";
import type { ChannelSearchResult } from "@/types/api";
import type { Clip } from "@/types/clip";
import {
  SORT_LABELS,
  broadcasterGroupKey,
  collectSelectedClips,
  filterAndSortClips,
  filterClipsByChannel,
  filterClipsByTitle,
  groupClipsByBroadcaster,
  groupClipsByWeek,
  sortClips,
  summarizeChannels,
  toggleCollapsedGroup,
  weekGroupKey,
} from "./clips";

function makeClip(overrides: Partial<Clip> & { id: string }): Clip {
  return {
    title: `Clip ${overrides.id}`,
    url: `https://clips.twitch.tv/${overrides.id}`,
    thumbnailUrl: "",
    embedUrl: null,
    viewCount: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    duration: 30,
    broadcasterId: "b1",
    broadcasterName: "Alpha",
    creatorId: "c1",
    creatorName: "Creator One",
    ...overrides,
  };
}

const FIXTURE: Clip[] = [
  makeClip({
    id: "newest-beta",
    broadcasterId: "b2",
    broadcasterName: "Beta",
    creatorId: "c-zoe",
    creatorName: "Zoe",
    viewCount: 100,
    createdAt: "2026-03-01T00:00:00.000Z",
  }),
  makeClip({
    id: "mid-alpha",
    broadcasterId: "b1",
    broadcasterName: "alpha",
    creatorId: "c-amy",
    creatorName: "Amy",
    viewCount: 300,
    createdAt: "2026-02-01T00:00:00.000Z",
  }),
  makeClip({
    id: "old-gamma",
    broadcasterId: "b3",
    broadcasterName: "Gamma",
    creatorId: "c-amy-lower",
    creatorName: "amy",
    viewCount: 200,
    createdAt: "2026-01-01T00:00:00.000Z",
  }),
  makeClip({
    id: "old-alpha",
    broadcasterId: "b1",
    broadcasterName: "Alpha",
    creatorId: "",
    creatorName: "",
    viewCount: 100,
    createdAt: "2026-01-01T00:00:00.000Z",
  }),
];

function ids(clips: readonly Clip[]): string[] {
  return clips.map((clip) => clip.id);
}

describe("sortClips", () => {
  it("sorts newest and oldest by parsed timestamps, not display strings", () => {
    expect(ids(sortClips(FIXTURE, "newest"))).toEqual([
      "newest-beta",
      "mid-alpha",
      "old-gamma",
      "old-alpha",
    ]);
    expect(ids(sortClips(FIXTURE, "oldest"))).toEqual([
      "old-gamma",
      "old-alpha",
      "mid-alpha",
      "newest-beta",
    ]);
  });

  it("sorts by numeric view counts with a newest-first tiebreak", () => {
    expect(ids(sortClips(FIXTURE, "most-viewed"))).toEqual([
      "mid-alpha",
      "old-gamma",
      "newest-beta",
      "old-alpha",
    ]);
    expect(ids(sortClips(FIXTURE, "least-viewed"))).toEqual([
      "newest-beta",
      "old-alpha",
      "old-gamma",
      "mid-alpha",
    ]);
  });

  it("sorts channels case-insensitively in both directions", () => {
    expect(ids(sortClips(FIXTURE, "channel-asc"))).toEqual([
      "mid-alpha",
      "old-alpha",
      "newest-beta",
      "old-gamma",
    ]);
    expect(ids(sortClips(FIXTURE, "channel-desc"))).toEqual([
      "old-gamma",
      "newest-beta",
      "mid-alpha",
      "old-alpha",
    ]);
  });

  it("sorts creators case-insensitively in both directions", () => {
    expect(ids(sortClips(FIXTURE, "creator-asc"))).toEqual([
      "mid-alpha",
      "old-gamma",
      "newest-beta",
      "old-alpha",
    ]);
    expect(ids(sortClips(FIXTURE, "creator-desc"))).toEqual([
      "newest-beta",
      "mid-alpha",
      "old-gamma",
      "old-alpha",
    ]);
  });

  it("keeps blank channel and creator names last in both directions", () => {
    const clips = [
      makeClip({ id: "blank", broadcasterName: "  ", creatorName: "" }),
      makeClip({ id: "named", broadcasterName: "Alpha", creatorName: "Amy" }),
    ];

    expect(ids(sortClips(clips, "channel-asc"))).toEqual(["named", "blank"]);
    expect(ids(sortClips(clips, "channel-desc"))).toEqual(["named", "blank"]);
    expect(ids(sortClips(clips, "creator-asc"))).toEqual(["named", "blank"]);
    expect(ids(sortClips(clips, "creator-desc"))).toEqual(["named", "blank"]);
  });

  it("is stable for identical keys and never mutates the source", () => {
    const clips = [
      makeClip({ id: "a" }),
      makeClip({ id: "b" }),
      makeClip({ id: "c" }),
      makeClip({ id: "d" }),
    ];
    const snapshot = ids(clips);

    expect(ids(sortClips(clips, "newest"))).toEqual(["a", "b", "c", "d"]);
    expect(ids(sortClips(clips, "creator-desc"))).toEqual(["a", "b", "c", "d"]);
    expect(ids(clips)).toEqual(snapshot);
  });

  it("sorts weekly top clips by newest week, then views within each week", () => {
    const clips = [
      makeClip({
        id: "jan6-a",
        viewCount: 100,
        createdAt: "2026-01-06T12:00:00.000Z",
      }),
      makeClip({
        id: "jan10-b",
        viewCount: 300,
        createdAt: "2026-01-10T12:00:00.000Z",
      }),
      makeClip({
        id: "jan8-c",
        viewCount: 300,
        createdAt: "2026-01-08T12:00:00.000Z",
      }),
      makeClip({
        id: "jan1-d",
        viewCount: 1000,
        createdAt: "2026-01-01T12:00:00.000Z",
      }),
      makeClip({
        id: "dec24-e",
        viewCount: 50,
        createdAt: "2025-12-24T12:00:00.000Z",
      }),
      makeClip({
        id: "bad-f",
        viewCount: 9999,
        createdAt: "not-a-date",
      }),
    ];

    expect(SORT_LABELS["top-weekly"]).toBe("Top clips by week");
    expect(ids(sortClips(clips, "top-weekly"))).toEqual([
      "jan10-b",
      "jan8-c",
      "jan6-a",
      "jan1-d",
      "dec24-e",
      "bad-f",
    ]);
  });
});

describe("channel filtering", () => {
  it("filters locally by broadcaster ID", () => {
    expect(ids(filterClipsByChannel(FIXTURE, ["b1"]))).toEqual([
      "mid-alpha",
      "old-alpha",
    ]);
    expect(ids(filterClipsByChannel(FIXTURE, ["b1", "b3"]))).toEqual([
      "mid-alpha",
      "old-gamma",
      "old-alpha",
    ]);
  });

  it("shows nothing when no channels are selected", () => {
    expect(filterClipsByChannel(FIXTURE, [])).toEqual([]);
  });

  it("ignores unknown channel IDs", () => {
    expect(filterClipsByChannel(FIXTURE, ["missing"])).toEqual([]);
  });

  it("combines filtering and sorting without refetching", () => {
    expect(ids(filterAndSortClips(FIXTURE, ["b1"], "oldest"))).toEqual([
      "old-alpha",
      "mid-alpha",
    ]);
  });
});

describe("title search", () => {
  const TITLED: Clip[] = [
    makeClip({ id: "one", title: "Clutch play" }),
    makeClip({ id: "two", title: "Funny CLUTCH moment" }),
    makeClip({ id: "three", title: "Opening" }),
  ];

  it("filters titles case-insensitively and trims the query", () => {
    expect(ids(filterClipsByTitle(TITLED, "  clutch "))).toEqual([
      "one",
      "two",
    ]);
    expect(ids(filterClipsByTitle(TITLED, "opening"))).toEqual(["three"]);
    expect(ids(filterClipsByTitle(TITLED, "missing"))).toEqual([]);
  });

  it("returns all clips for an empty query and combines with channels and sort", () => {
    expect(ids(filterClipsByTitle(TITLED, "   "))).toEqual([
      "one",
      "two",
      "three",
    ]);

    const mixed: Clip[] = [
      makeClip({
        id: "b-low",
        title: "Clutch",
        broadcasterId: "b2",
        viewCount: 10,
      }),
      makeClip({
        id: "a-high",
        title: "Clutch",
        broadcasterId: "b1",
        viewCount: 20,
      }),
      makeClip({
        id: "a-other",
        title: "Other",
        broadcasterId: "b1",
        viewCount: 30,
      }),
    ];

    expect(
      ids(filterAndSortClips(mixed, ["b1", "b2"], "most-viewed", "clutch")),
    ).toEqual(["a-high", "b-low"]);
  });
});

describe("weekly top grouping", () => {
  const WEEKLY_CLIPS: Clip[] = [
    makeClip({
      id: "jan6-a",
      viewCount: 100,
      createdAt: "2026-01-06T12:00:00.000Z",
    }),
    makeClip({
      id: "jan10-b",
      viewCount: 300,
      createdAt: "2026-01-10T12:00:00.000Z",
    }),
    makeClip({
      id: "jan8-c",
      viewCount: 300,
      createdAt: "2026-01-08T12:00:00.000Z",
    }),
    makeClip({
      id: "jan1-d",
      viewCount: 1000,
      createdAt: "2026-01-01T12:00:00.000Z",
    }),
    makeClip({
      id: "dec24-e",
      viewCount: 50,
      createdAt: "2025-12-24T12:00:00.000Z",
    }),
    makeClip({
      id: "sun-g",
      viewCount: 10,
      createdAt: "2026-01-04T23:59:59.000Z",
    }),
    makeClip({
      id: "mon-h",
      viewCount: 20,
      createdAt: "2026-01-05T00:00:00.000Z",
    }),
    makeClip({
      id: "bad-f",
      viewCount: 9999,
      createdAt: "not-a-date",
    }),
  ];

  it("groups into Monday–Sunday UTC weeks, newest week first, with range labels", () => {
    const groups = groupClipsByWeek(WEEKLY_CLIPS);

    expect(
      groups.map((group) => ({
        key: group.key,
        weekStart: group.weekStart,
        weekEnd: group.weekEnd,
        label: group.label,
      })),
    ).toEqual([
      {
        key: "week:2026-01-05",
        weekStart: "2026-01-05",
        weekEnd: "2026-01-11",
        label: "January 5–11",
      },
      {
        key: "week:2025-12-29",
        weekStart: "2025-12-29",
        weekEnd: "2026-01-04",
        label: "December 29, 2025 – January 4, 2026",
      },
      {
        key: "week:2025-12-22",
        weekStart: "2025-12-22",
        weekEnd: "2025-12-28",
        label: "December 22–28",
      },
      {
        key: "week:unknown",
        weekStart: null,
        weekEnd: null,
        label: "Unknown date",
      },
    ]);
  });

  it("ranks clips inside each week by views, newest first on ties", () => {
    const groups = groupClipsByWeek(WEEKLY_CLIPS);

    expect(ids(groups[0].clips)).toEqual([
      "jan10-b",
      "jan8-c",
      "jan6-a",
      "mon-h",
    ]);
    expect(ids(groups[1].clips)).toEqual(["jan1-d", "sun-g"]);
    expect(ids(groups[2].clips)).toEqual(["dec24-e"]);
    expect(ids(groups[3].clips)).toEqual(["bad-f"]);
  });

  it("keeps Sunday and Monday clips in their own calendar weeks", () => {
    const groups = groupClipsByWeek(WEEKLY_CLIPS);
    const dec29Week = groups.find((group) => group.weekStart === "2025-12-29");
    const jan5Week = groups.find((group) => group.weekStart === "2026-01-05");

    expect(ids(dec29Week?.clips ?? [])).toContain("sun-g");
    expect(ids(jan5Week?.clips ?? [])).toContain("mon-h");
    expect(weekGroupKey(WEEKLY_CLIPS[5])).toBe("week:2025-12-29");
    expect(weekGroupKey(WEEKLY_CLIPS[6])).toBe("week:2026-01-05");
    expect(weekGroupKey(WEEKLY_CLIPS[7])).toBe("week:unknown");
  });

  it("summarizes each week's clip count, total views, and top views", () => {
    const groups = groupClipsByWeek(WEEKLY_CLIPS);

    expect(
      groups.map((group) => ({
        count: group.clips.length,
        totalViews: group.totalViews,
        topViews: group.topViews,
      })),
    ).toEqual([
      { count: 4, totalViews: 720, topViews: 300 },
      { count: 2, totalViews: 1010, topViews: 1000 },
      { count: 1, totalViews: 50, topViews: 50 },
      { count: 1, totalViews: 9999, topViews: 9999 },
    ]);
  });

  it("formats a full January 1–7 week and a same-year cross-month week", () => {
    const january = groupClipsByWeek([
      makeClip({
        id: "new-year",
        createdAt: "2024-01-01T00:00:00.000Z",
      }),
      makeClip({
        id: "jan-end",
        createdAt: "2024-01-07T23:59:59.000Z",
      }),
    ]);
    const crossMonth = groupClipsByWeek([
      makeClip({ id: "aug", createdAt: "2026-08-31T00:00:00.000Z" }),
      makeClip({ id: "sep", createdAt: "2026-09-06T23:59:59.000Z" }),
    ]);

    expect(january[0].label).toBe("January 1–7");
    expect(january[0].weekStart).toBe("2024-01-01");
    expect(january[0].weekEnd).toBe("2024-01-07");
    expect(ids(january[0].clips)).toEqual(["jan-end", "new-year"]);
    expect(crossMonth[0].label).toBe("August 31 – September 6");
  });

  it("returns no groups for an empty list and never mutates the source", () => {
    const snapshot = ids(WEEKLY_CLIPS);

    expect(groupClipsByWeek([])).toEqual([]);
    groupClipsByWeek(WEEKLY_CLIPS);
    expect(ids(WEEKLY_CLIPS)).toEqual(snapshot);
  });
});

describe("channel grouping", () => {
  it("groups by broadcaster ID even when display names differ", () => {
    const clips = [
      makeClip({
        id: "a",
        broadcasterId: "b-1",
        broadcasterName: "Channel One",
      }),
      makeClip({
        id: "b",
        broadcasterId: "b-1",
        broadcasterName: "Channel Renamed",
      }),
      makeClip({
        id: "c",
        broadcasterId: "b-2",
        broadcasterName: "Channel One",
      }),
    ];

    const groups = groupClipsByBroadcaster(clips);

    expect(groups).toHaveLength(2);
    expect(ids(groups[0].clips)).toEqual(["a", "b"]);
    expect(groups[0].broadcasterName).toBe("Channel One");
    expect(groups[1].broadcasterName).toBe("Channel One");
    expect(groups[1].key).not.toBe(groups[0].key);
  });

  it("uses the broadcaster, not the clip creator", () => {
    const clips = [
      makeClip({ id: "a", broadcasterId: "b1", creatorId: "c-1" }),
      makeClip({ id: "b", broadcasterId: "b2", creatorId: "c-1" }),
      makeClip({ id: "c", broadcasterId: "b1", creatorId: "c-2" }),
    ];

    const groups = groupClipsByBroadcaster(clips);
    expect(groups).toHaveLength(2);
    expect(ids(groups[0].clips)).toEqual(["a", "c"]);
  });

  it("falls back to case-insensitive names when IDs are missing", () => {
    const clips = [
      makeClip({ id: "a", broadcasterId: "", broadcasterName: "Same Name" }),
      makeClip({ id: "b", broadcasterId: "", broadcasterName: " same name " }),
      makeClip({ id: "c", broadcasterId: "", broadcasterName: "" }),
      makeClip({ id: "d", broadcasterId: "", broadcasterName: "   " }),
    ];

    const groups = groupClipsByBroadcaster(clips);

    expect(groups).toHaveLength(2);
    expect(ids(groups[0].clips)).toEqual(["a", "b"]);
    expect(groups[0].broadcasterName).toBe("Same Name");
    expect(ids(groups[1].clips)).toEqual(["c", "d"]);
    expect(groups[1].broadcasterName).toBe("Unknown channel");
    expect(groups[1].key).toBe("name:unknown");
  });

  it("exposes stable keys for collapse state across pages", () => {
    const first = makeClip({
      id: "a",
      broadcasterId: "b-1",
      broadcasterName: "One",
    });
    const second = makeClip({
      id: "b",
      broadcasterId: "b-1",
      broadcasterName: "One",
    });

    expect(broadcasterGroupKey(first)).toBe(broadcasterGroupKey(second));
  });

  it("keeps each channel's clips together and counts them", () => {
    const clips = [
      makeClip({ id: "a", broadcasterId: "b-1" }),
      makeClip({ id: "b", broadcasterId: "b-2" }),
      makeClip({ id: "c", broadcasterId: "b-1" }),
    ];

    const groups = groupClipsByBroadcaster(clips);
    expect(groups.map((group) => group.clips.length)).toEqual([2, 1]);
    expect(groups.flatMap((group) => ids(group.clips))).toEqual(["a", "c", "b"]);
  });

  it("toggles collapse state immutably", () => {
    const original = new Set<string>();
    const collapsed = toggleCollapsedGroup(original, "id:b-1");
    const restored = toggleCollapsedGroup(collapsed, "id:b-1");

    expect(original.size).toBe(0);
    expect(collapsed.has("id:b-1")).toBe(true);
    expect(restored.has("id:b-1")).toBe(false);
  });
});

describe("selection", () => {
  it("resolves by stable clip ID across sorting, filtering, grouping, and paging", () => {
    const selected = new Set(["mid-alpha", "old-gamma"]);
    const sorted = sortClips(FIXTURE, "oldest");
    const filtered = filterClipsByChannel(sorted, ["b1"]);
    const grouped = groupClipsByBroadcaster(sorted).flatMap((group) => group.clips);
    const paged = [...sorted, makeClip({ id: "page-two" })];

    expect(ids(collectSelectedClips(sorted, selected))).toEqual([
      "old-gamma",
      "mid-alpha",
    ]);
    expect(ids(collectSelectedClips(filtered, selected))).toEqual(["mid-alpha"]);
    expect(ids(collectSelectedClips(grouped, selected))).toEqual([
      "old-gamma",
      "mid-alpha",
    ]);
    expect(ids(collectSelectedClips(paged, selected))).toEqual([
      "old-gamma",
      "mid-alpha",
    ]);
    expect(collectSelectedClips(paged, selected).some((clip) => clip.id === "page-two")).toBe(
      false,
    );
  });
});

function channel(
  overrides: Partial<ChannelSearchResult> & { input: string },
): ChannelSearchResult {
  return {
    id: "b1",
    name: overrides.input,
    state: "ok",
    message: null,
    cursor: null,
    hasMore: false,
    count: 0,
    ...overrides,
  };
}

describe("summarizeChannels", () => {
  it("keeps empty, failed, and unresolved channels visible with zero counts", () => {
    const clips = [makeClip({ id: "a", broadcasterId: "b1" })];
    const summaries = summarizeChannels(
      [
        channel({ input: "alpha", name: "Alpha", id: "b1" }),
        channel({ input: "empty", name: "Empty", id: "b2", state: "empty" }),
        channel({
          input: "broken",
          name: "Broken",
          id: "b3",
          state: "failed",
          message: "Boom",
        }),
        channel({ input: "ghost", name: "ghost", id: null, state: "invalid" }),
      ],
      clips,
    );

    expect(summaries.map((summary) => summary.name)).toEqual([
      "Alpha",
      "Broken",
      "Empty",
      "ghost",
    ]);
    expect(summaries.find((summary) => summary.name === "Alpha")?.loadedCount).toBe(1);
    expect(summaries.find((summary) => summary.name === "Empty")?.state).toBe("empty");
    expect(summaries.find((summary) => summary.name === "Broken")?.state).toBe("failed");
    expect(summaries.find((summary) => summary.name === "ghost")?.id).toBeNull();
    expect(summaries.find((summary) => summary.name === "Broken")?.message).toBe("Boom");
  });

  it("does not report a channel as empty after earlier pages returned clips", () => {
    const clips = [makeClip({ id: "a", broadcasterId: "b1" })];
    const [summary] = summarizeChannels(
      [channel({ input: "alpha", id: "b1", state: "empty" })],
      clips,
    );

    expect(summary.state).toBe("ok");
    expect(summary.loadedCount).toBe(1);
  });

  it("reports whether more pages are available", () => {
    const [summary] = summarizeChannels(
      [
        channel({
          input: "alpha",
          state: "incomplete",
          hasMore: true,
          cursor: "next",
        }),
      ],
      [],
    );

    expect(summary.hasMore).toBe(true);
  });
});

describe("large result sets", () => {
  function dataset(size: number): Clip[] {
    return Array.from({ length: size }, (_, index) =>
      makeClip({
        id: `clip-${index}`,
        broadcasterId: `b${index % 9}`,
        broadcasterName: `Channel ${index % 9}`,
        creatorId: `c${index % 40}`,
        creatorName: `Creator ${index % 40}`,
        viewCount: (index * 7919) % 100_000,
        createdAt: new Date(Date.UTC(2026, 0, 1) + index * 60_000).toISOString(),
      }),
    );
  }

  it.each([100, 500, 1000, 2000])(
    "sorts, filters, and groups %i clips within a safe bound",
    (size) => {
      const clips = dataset(size);
      const active = Array.from({ length: 9 }, (_, index) => `b${index}`);

      const startedAt = performance.now();
      const sorted = sortClips(clips, "most-viewed");
      const filtered = filterAndSortClips(clips, active.slice(0, 4), "creator-asc");
      const groups = groupClipsByBroadcaster(sorted);
      const elapsed = performance.now() - startedAt;

      expect(sorted).toHaveLength(size);
      expect(filtered).toHaveLength(
        clips.filter((clip) => active.slice(0, 4).includes(clip.broadcasterId)).length,
      );
      expect(groups.length).toBeGreaterThan(0);
      // Generous ceiling: catches accidental quadratic work without being flaky.
      expect(elapsed).toBeLessThan(1_000);

      console.log(
        `[clips perf] ${size} clips: sort+filter+group ${elapsed.toFixed(1)}ms`,
      );
    },
  );
});
