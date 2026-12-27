import { describe, expect, it } from "vitest";
import type {
  ChannelSearchResult,
  ClipsRequest,
  ClipsResponse,
} from "@/types/api";
import type { Clip, SearchMeta } from "@/types/clip";
import { loadAllClipPages } from "./load-all";
import { createClipSession, type ClipSession } from "./session";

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
  queriedChannels: ["alpha", "beta"],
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

function initialSession(): ClipSession {
  return createClipSession(
    makeResponse({
      clips: [
        makeClip({ id: "a1", broadcasterId: "b1", broadcasterName: "Alpha" }),
        makeClip({ id: "b1", broadcasterId: "b2", broadcasterName: "Beta" }),
      ],
      channels: [
        makeChannel({
          input: "alpha",
          id: "b1",
          name: "Alpha",
          state: "incomplete",
          cursor: "c1",
          hasMore: true,
          count: 1,
        }),
        makeChannel({
          input: "beta",
          id: "b2",
          name: "Beta",
          state: "incomplete",
          cursor: "c2",
          hasMore: true,
          count: 1,
        }),
      ],
    }),
  );
}

const OPTIONS = {
  start: "2026-01-01T00:00:00.000Z",
  end: "2026-01-31T23:59:59.999Z",
  pageSize: 100,
};

describe("loadAllClipPages", () => {
  it("loads every remaining page until all healthy cursors are exhausted", async () => {
    const requests: ClipsRequest[] = [];
    const pagesSeen: string[][] = [];
    const source = initialSession();

    const result = await loadAllClipPages({
      ...OPTIONS,
      session: source,
      onPage: (session) => {
        pagesSeen.push(session.clips.map((clip) => clip.id));
      },
      requestPage: async (payload) => {
        requests.push(payload);

        if (requests.length === 1) {
          return makeResponse({
            clips: [
              makeClip({ id: "a2", broadcasterId: "b1", broadcasterName: "Alpha" }),
              makeClip({ id: "b2", broadcasterId: "b2", broadcasterName: "Beta" }),
            ],
            channels: [
              makeChannel({
                input: "alpha",
                id: "b1",
                name: "Alpha",
                state: "ok",
                cursor: null,
                hasMore: false,
                count: 1,
              }),
              makeChannel({
                input: "beta",
                id: "b2",
                name: "Beta",
                state: "incomplete",
                cursor: "c2-next",
                hasMore: true,
                count: 1,
              }),
            ],
          });
        }

        return makeResponse({
          clips: [
            makeClip({ id: "b3", broadcasterId: "b2", broadcasterName: "Beta" }),
          ],
          channels: [
            makeChannel({
              input: "beta",
              id: "b2",
              name: "Beta",
              state: "ok",
              cursor: null,
              hasMore: false,
              count: 1,
            }),
          ],
        });
      },
    });

    expect(requests).toHaveLength(2);
    expect(requests[0]).toMatchObject({
      channels: ["alpha", "beta"],
      start: OPTIONS.start,
      end: OPTIONS.end,
      pageSize: 100,
      cursors: { b1: "c1", b2: "c2" },
    });
    // Once alpha is exhausted it is left out of the following page request.
    expect(requests[1]).toMatchObject({
      channels: ["beta"],
      cursors: { b2: "c2-next" },
    });
    expect(pagesSeen).toEqual([
      ["a1", "b1", "a2", "b2"],
      ["a1", "b1", "a2", "b2", "b3"],
    ]);
    expect(result).toMatchObject({
      pagesLoaded: 2,
      clipsAdded: 3,
      failedChannels: [],
      stopReason: "complete",
    });
    expect(result.session.clips.map((clip) => clip.id)).toEqual([
      "a1",
      "b1",
      "a2",
      "b2",
      "b3",
    ]);
    // The starting session is never mutated.
    expect(source.clips.map((clip) => clip.id)).toEqual(["a1", "b1"]);
  });

  it("drops failed channels from further retries and records their names", async () => {
    const requests: ClipsRequest[] = [];
    const result = await loadAllClipPages({
      ...OPTIONS,
      session: initialSession(),
      requestPage: async (payload) => {
        requests.push(payload);
        return makeResponse({
          clips: [
            makeClip({ id: "b2", broadcasterId: "b2", broadcasterName: "Beta" }),
          ],
          channels: [
            makeChannel({
              input: "alpha",
              id: "b1",
              name: "Alpha",
              state: "failed",
              message: "Twitch could not return clips.",
              cursor: "c1",
              hasMore: true,
            }),
            makeChannel({
              input: "beta",
              id: "b2",
              name: "Beta",
              state: "ok",
              cursor: null,
              hasMore: false,
              count: 1,
            }),
          ],
          meta: {
            ...META,
            failedChannels: [
              { name: "Alpha", message: "Twitch could not return clips." },
            ],
          },
        });
      },
    });

    expect(requests).toHaveLength(1);
    expect(result).toMatchObject({
      pagesLoaded: 1,
      clipsAdded: 1,
      failedChannels: ["Alpha"],
      stopReason: "complete",
    });
    expect(result.session.channels.find((channel) => channel.id === "b1")?.state).toBe(
      "failed",
    );
  });

  it("never requests channels that are already failed or invalid", async () => {
    const session = createClipSession(
      makeResponse({
        channels: [
          makeChannel({
            input: "alpha",
            id: "b1",
            state: "failed",
            cursor: "c1",
            hasMore: true,
          }),
          makeChannel({
            input: "beta",
            id: null,
            state: "invalid",
            cursor: null,
            hasMore: false,
          }),
        ],
      }),
    );
    let called = false;

    const result = await loadAllClipPages({
      ...OPTIONS,
      session,
      requestPage: async () => {
        called = true;
        return makeResponse();
      },
    });

    expect(called).toBe(false);
    expect(result).toMatchObject({
      pagesLoaded: 0,
      clipsAdded: 0,
      stopReason: "complete",
    });
  });

  it("stops on a no-progress page instead of looping forever", async () => {
    let requests = 0;
    const result = await loadAllClipPages({
      ...OPTIONS,
      session: initialSession(),
      requestPage: async () => {
        requests += 1;
        return makeResponse({
          // Only an already-loaded clip is returned, but the channel still has more.
          clips: [
            makeClip({ id: "a1", broadcasterId: "b1", broadcasterName: "Alpha" }),
          ],
          channels: [
            makeChannel({
              input: "alpha",
              id: "b1",
              name: "Alpha",
              state: "incomplete",
              cursor: "c1-next",
              hasMore: true,
            }),
          ],
        });
      },
    });

    expect(requests).toBe(1);
    expect(result).toMatchObject({
      pagesLoaded: 1,
      clipsAdded: 0,
      stopReason: "no-progress",
    });
  });

  it("stops at the page safety limit with cursors still remaining", async () => {
    let requests = 0;
    const result = await loadAllClipPages({
      ...OPTIONS,
      session: initialSession(),
      maxPages: 2,
      requestPage: async () => {
        requests += 1;
        return makeResponse({
          clips: [
            makeClip({
              id: `new-${requests}`,
              broadcasterId: "b1",
              broadcasterName: "Alpha",
            }),
          ],
          channels: [
            makeChannel({
              input: "alpha",
              id: "b1",
              name: "Alpha",
              state: "incomplete",
              cursor: `c1-${requests}`,
              hasMore: true,
            }),
          ],
        });
      },
    });

    expect(requests).toBe(2);
    expect(result).toMatchObject({
      pagesLoaded: 2,
      clipsAdded: 2,
      stopReason: "page-limit",
    });
  });

  it("returns immediately when there are no remaining cursors", async () => {
    const session = createClipSession(
      makeResponse({
        clips: [makeClip({ id: "a1" })],
        channels: [
          makeChannel({ input: "alpha", id: "b1", state: "ok", cursor: null }),
        ],
      }),
    );
    let called = false;

    const result = await loadAllClipPages({
      ...OPTIONS,
      session,
      requestPage: async () => {
        called = true;
        return makeResponse();
      },
    });

    expect(called).toBe(false);
    expect(result.stopReason).toBe("complete");
    expect(result.pagesLoaded).toBe(0);
  });

  it("returns aborted without requesting when the signal is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    let called = false;

    const result = await loadAllClipPages({
      ...OPTIONS,
      session: initialSession(),
      signal: controller.signal,
      requestPage: async () => {
        called = true;
        return makeResponse();
      },
    });

    expect(called).toBe(false);
    expect(result.stopReason).toBe("aborted");
    expect(result.pagesLoaded).toBe(0);
  });
});
