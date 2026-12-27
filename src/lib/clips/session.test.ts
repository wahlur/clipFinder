import { describe, expect, it } from "vitest";
import type { ChannelSearchResult, ClipsResponse } from "@/types/api";
import type { Clip, SearchMeta } from "@/types/clip";
import {
  EMPTY_CLIP_SESSION,
  appendClipSession,
  createClipSession,
  nextCursors,
  nextPageRequest,
} from "./session";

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
    creatorName: "Creator",
    ...overrides,
  };
}

function makeChannel(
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

const META: SearchMeta = {
  queriedChannels: ["alpha"],
  failedChannels: [],
  limited: false,
  isDemo: false,
  note: null,
};

function makeResponse(
  overrides: Partial<ClipsResponse> = {},
): ClipsResponse {
  return {
    clips: [],
    channels: [],
    meta: { ...META },
    fetchedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("createClipSession", () => {
  it("dedupes clips and channels and reports the initial page size", () => {
    const response = makeResponse({
      clips: [
        makeClip({ id: "a" }),
        makeClip({ id: "a" }),
        makeClip({ id: "b" }),
      ],
      channels: [
        makeChannel({ input: "alpha", id: "b1" }),
        makeChannel({ input: "ALPHA", id: "b1" }),
      ],
      meta: { ...META, limited: true },
    });

    const session = createClipSession(response);

    expect(session.clips.map((clip) => clip.id)).toEqual(["a", "b"]);
    expect(session.channels).toHaveLength(1);
    expect(session.lastPageAdded).toBe(2);
    expect(session.meta.limited).toBe(false);
  });

  it("derives failure metadata from channel state", () => {
    const session = createClipSession(
      makeResponse({
        channels: [
          makeChannel({ input: "alpha", id: "b1" }),
          makeChannel({
            input: "ghost",
            id: null,
            name: "ghost",
            state: "invalid",
          }),
          makeChannel({
            input: "broken",
            id: "b2",
            state: "failed",
            message: "Twitch could not return this channel's clips.",
          }),
        ],
      }),
    );

    expect(session.meta.failedChannels).toEqual([
      { name: "ghost", message: "No Twitch channel matches this name." },
      {
        name: "broken",
        message: "Twitch could not return this channel's clips.",
      },
    ]);
  });

  it("never mixes a previous search into a new session", () => {
    const first = createClipSession(
      makeResponse({
        clips: [makeClip({ id: "old" })],
        channels: [makeChannel({ input: "alpha", id: "b1" })],
      }),
    );

    const second = createClipSession(
      makeResponse({
        clips: [makeClip({ id: "new", broadcasterId: "b9" })],
        channels: [makeChannel({ input: "other", id: "b9", name: "Other" })],
      }),
    );

    expect(first.clips.map((clip) => clip.id)).toEqual(["old"]);
    expect(second.clips.map((clip) => clip.id)).toEqual(["new"]);
    expect(second.channels.map((channel) => channel.id)).toEqual(["b9"]);
  });
});

describe("appendClipSession", () => {
  it("appends only new clips, preserves order, and reports the addition count", () => {
    const session = createClipSession(
      makeResponse({
        clips: [makeClip({ id: "a" }), makeClip({ id: "b" })],
        channels: [
          makeChannel({
            input: "alpha",
            id: "b1",
            state: "incomplete",
            hasMore: true,
            cursor: "p2",
          }),
        ],
      }),
    );

    const updated = appendClipSession(
      session,
      makeResponse({
        clips: [
          makeClip({ id: "b" }),
          makeClip({ id: "c" }),
          makeClip({ id: "c" }),
          makeClip({ id: "d" }),
        ],
        channels: [makeChannel({ input: "alpha", id: "b1" })],
      }),
    );

    expect(updated.clips.map((clip) => clip.id)).toEqual(["a", "b", "c", "d"]);
    expect(updated.lastPageAdded).toBe(2);
    expect(updated.channels[0].hasMore).toBe(false);
    expect(updated.meta.limited).toBe(false);
  });

  it("keeps the existing clips array when a page adds nothing", () => {
    const session = createClipSession(
      makeResponse({ clips: [makeClip({ id: "a" })] }),
    );

    const updated = appendClipSession(
      session,
      makeResponse({ clips: [makeClip({ id: "a" })] }),
    );

    expect(updated.clips).toBe(session.clips);
    expect(updated.lastPageAdded).toBe(0);
  });

  it("preserves unresolved channels omitted from pagination responses", () => {
    const session = createClipSession(
      makeResponse({
        clips: [makeClip({ id: "a" })],
        channels: [
          makeChannel({ input: "alpha", id: "b1", hasMore: true, cursor: "p2" }),
          makeChannel({
            input: "ghost",
            id: null,
            name: "ghost",
            state: "invalid",
          }),
        ],
      }),
    );

    const updated = appendClipSession(
      session,
      makeResponse({
        channels: [makeChannel({ input: "alpha", id: "b1" })],
      }),
    );

    expect(updated.channels.map((channel) => channel.input)).toEqual([
      "alpha",
      "ghost",
    ]);
    expect(updated.meta.failedChannels).toEqual([
      { name: "ghost", message: "No Twitch channel matches this name." },
    ]);
    expect(updated.meta.limited).toBe(false);
  });

  it("records a failed page without discarding loaded clips", () => {
    const session = createClipSession(
      makeResponse({
        clips: [makeClip({ id: "a" })],
        channels: [
          makeChannel({
            input: "alpha",
            id: "b1",
            state: "incomplete",
            hasMore: true,
            cursor: "p2",
          }),
        ],
      }),
    );

    const updated = appendClipSession(
      session,
      makeResponse({
        channels: [
          makeChannel({
            input: "alpha",
            id: "b1",
            state: "failed",
            message: "Twitch could not return this channel's clips.",
            hasMore: true,
            cursor: "p2",
          }),
        ],
      }),
    );

    expect(updated.clips.map((clip) => clip.id)).toEqual(["a"]);
    expect(updated.channels[0].state).toBe("failed");
    expect(updated.meta.failedChannels[0].name).toBe("alpha");
    expect(nextCursors(updated.channels)).toEqual({ b1: "p2" });
  });
  it("tracks nine independent cursors and drops exhausted channels", () => {
    const channels = Array.from({ length: 9 }, (_, index) =>
      makeChannel({
        input: `channel${index}`,
        id: `b${index}`,
        name: `Channel ${index}`,
        state: index < 6 ? "incomplete" : "ok",
        hasMore: index < 6,
        cursor: index < 6 ? `cursor-${index}` : null,
      }),
    );

    const session = createClipSession(
      makeResponse({
        clips: channels.map((channel, index) =>
          makeClip({ id: `clip-${index}`, broadcasterId: channel.id as string }),
        ),
        channels,
      }),
    );

    expect(nextCursors(session.channels)).toEqual({
      b0: "cursor-0",
      b1: "cursor-1",
      b2: "cursor-2",
      b3: "cursor-3",
      b4: "cursor-4",
      b5: "cursor-5",
    });

    const updated = appendClipSession(
      session,
      makeResponse({
        clips: [
          makeClip({ id: "clip-0", broadcasterId: "b0" }),
          makeClip({ id: "clip-0b", broadcasterId: "b0" }),
        ],
        channels: [makeChannel({ input: "channel0", id: "b0" })],
      }),
    );

    expect(updated.clips).toHaveLength(10);
    expect(updated.lastPageAdded).toBe(1);
    expect(nextCursors(updated.channels)).toEqual({
      b1: "cursor-1",
      b2: "cursor-2",
      b3: "cursor-3",
      b4: "cursor-4",
      b5: "cursor-5",
    });
  });
});

describe("nextCursors", () => {  it("returns only channels with both a cursor and another page", () => {
    const channels = [
      makeChannel({
        input: "alpha",
        id: "b1",
        state: "incomplete",
        hasMore: true,
        cursor: "c1",
      }),
      makeChannel({
        input: "beta",
        id: "b2",
        state: "incomplete",
        hasMore: true,
        cursor: null,
      }),
      makeChannel({ input: "gamma", id: "b3" }),
      makeChannel({ input: "ghost", id: null, state: "invalid" }),
    ];

    expect(nextCursors(channels)).toEqual({ b1: "c1" });
  });

  it("returns an empty object when every channel is exhausted", () => {
    expect(
      nextCursors([makeChannel({ input: "alpha", id: "b1" })]),
    ).toEqual({});
  });
});

describe("nextPageRequest", () => {
  it("pairs each pending cursor with that channel's original input only", () => {
    const request = nextPageRequest([
      makeChannel({
        input: "@Alpha",
        id: "b1",
        state: "incomplete",
        hasMore: true,
        cursor: "c1",
      }),
      makeChannel({
        input: "https://www.twitch.tv/beta",
        id: "b2",
        state: "incomplete",
        hasMore: true,
        cursor: "c2",
      }),
      makeChannel({
        input: "gamma",
        id: "b3",
        state: "ok",
        hasMore: false,
        cursor: null,
      }),
    ]);

    expect(request).toEqual({
      channels: ["@Alpha", "https://www.twitch.tv/beta"],
      cursors: { b1: "c1", b2: "c2" },
    });
  });

  it("excludes finished, failed, invalid, and duplicate channels", () => {
    const request = nextPageRequest([
      makeChannel({
        input: "alpha",
        id: "b1",
        state: "incomplete",
        hasMore: true,
        cursor: "c1",
      }),
      makeChannel({
        input: "alpha duplicate",
        id: "b1",
        state: "incomplete",
        hasMore: true,
        cursor: "c1-dup",
      }),
      makeChannel({
        input: "failed",
        id: "b2",
        state: "failed",
        hasMore: true,
        cursor: "c2",
      }),
      makeChannel({
        input: "invalid",
        id: "b3",
        state: "invalid",
        hasMore: true,
        cursor: "c3",
      }),
      makeChannel({
        input: "missing-id",
        id: null,
        state: "incomplete",
        hasMore: true,
        cursor: "c4",
      }),
      makeChannel({
        input: "missing-cursor",
        id: "b4",
        state: "incomplete",
        hasMore: true,
        cursor: null,
      }),
    ]);

    expect(request).toEqual({
      channels: ["alpha"],
      cursors: { b1: "c1" },
    });
  });

  it("returns an empty request when no channel has another page", () => {
    expect(
      nextPageRequest([makeChannel({ input: "alpha", id: "b1" })]),
    ).toEqual({ channels: [], cursors: {} });
  });
});

describe("EMPTY_CLIP_SESSION", () => {
  it("starts with no clips, channels, or pagination state", () => {
    expect(EMPTY_CLIP_SESSION.clips).toEqual([]);
    expect(EMPTY_CLIP_SESSION.channels).toEqual([]);
    expect(EMPTY_CLIP_SESSION.lastPageAdded).toBe(0);
    expect(nextCursors(EMPTY_CLIP_SESSION.channels)).toEqual({});
  });
});
