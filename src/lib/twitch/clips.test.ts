import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getClipsForBroadcaster } from "./clips";
import { getLastRateLimit } from "./client";
import { normalizeTwitchClip } from "./normalize";
import {
  clearTwitchEnv,
  installFetch,
  jsonResponse,
  resetTwitchTestState,
  setTwitchEnv,
  tokenResponse,
  twitchClip,
} from "./test-helpers";

const RANGE = {
  startedAt: "2026-01-01T00:00:00.000Z",
  endedAt: "2026-01-31T23:59:59.999Z",
};

describe("Get Clips", () => {
  beforeEach(() => {
    resetTwitchTestState();
    setTwitchEnv();
  });

  afterEach(clearTwitchEnv);

  it("sends broadcaster, UTC range, page size and cursor parameters", async () => {
    const fetchMock = installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();

      expect(url.pathname).toBe("/helix/clips");
      expect(url.searchParams.get("broadcaster_id")).toBe("123");
      expect(url.searchParams.get("started_at")).toBe(RANGE.startedAt);
      expect(url.searchParams.get("ended_at")).toBe(RANGE.endedAt);
      expect(url.searchParams.get("first")).toBe("50");
      expect(url.searchParams.get("after")).toBe("cursor-2");

      return jsonResponse(
        {
          data: [twitchClip()],
          pagination: { cursor: "next-cursor" },
        },
        {
          headers: {
            "ratelimit-limit": "800",
            "ratelimit-remaining": "799",
            "ratelimit-reset": "1767225600",
          },
        },
      );
    });

    const page = await getClipsForBroadcaster({
      broadcasterId: "123",
      startedAt: RANGE.startedAt,
      endedAt: RANGE.endedAt,
      first: 50,
      after: "cursor-2",
    });

    expect(page.clips).toHaveLength(1);
    expect(page.cursor).toBe("next-cursor");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getLastRateLimit()).toEqual({
      limit: 800,
      remaining: 799,
      resetAt: 1_767_225_600,
    });
  });

  it("clamps the page size to Twitch's 1-100 limit", async () => {
    installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();
      expect(url.searchParams.get("first")).toBe("100");
      return jsonResponse({ data: [] });
    });

    await getClipsForBroadcaster({
      broadcasterId: "123",
      startedAt: RANGE.startedAt,
      endedAt: RANGE.endedAt,
      first: 500,
    });
  });

  it("retries a 429 response using the retry hint", async () => {
    let clipCalls = 0;

    installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();

      clipCalls += 1;
      if (clipCalls === 1) {
        return jsonResponse(
          { message: "rate limited" },
          { status: 429, headers: { "retry-after": "0" } },
        );
      }

      return jsonResponse({ data: [twitchClip()] });
    });

    const page = await getClipsForBroadcaster({
      broadcasterId: "123",
      ...RANGE,
      first: 20,
    });

    expect(clipCalls).toBe(2);
    expect(page.clips).toHaveLength(1);
  });

  it("refreshes the app token once after a 401", async () => {
    let tokenCalls = 0;
    let clipCalls = 0;
    const authorizationHeaders: string[] = [];

    installFetch((url, init) => {
      if (url.hostname === "id.twitch.tv") {
        tokenCalls += 1;
        return tokenResponse(`token-${tokenCalls}`);
      }

      clipCalls += 1;
      const headers = new Headers(init.headers);
      authorizationHeaders.push(headers.get("authorization") ?? "");

      if (clipCalls === 1) {
        return jsonResponse({ message: "unauthorized" }, { status: 401 });
      }

      return jsonResponse({ data: [twitchClip()] });
    });

    await getClipsForBroadcaster({
      broadcasterId: "123",
      ...RANGE,
      first: 20,
    });

    expect(tokenCalls).toBe(2);
    expect(clipCalls).toBe(2);
    expect(authorizationHeaders).toEqual(["Bearer token-1", "Bearer token-2"]);
  });

  it("normalizes Helix clips into the app model", async () => {
    installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();
      return jsonResponse({ data: [twitchClip()] });
    });

    const page = await getClipsForBroadcaster({
      broadcasterId: "123",
      ...RANGE,
      first: 20,
    });

    const clip = normalizeTwitchClip(page.clips[0], { parentHost: "localhost:3000" });

    expect(clip.id).toBe("clip-1");
    expect(clip.title).toBe("A very good clip");
    expect(clip.duration).toBe(31);
    expect(clip.viewCount).toBe(1_234);
    expect(clip.createdAt).toBe("2026-01-15T12:00:00.000Z");
    expect(clip.broadcasterName).toBe("Alpha");
    expect(clip.creatorName).toBe("clipgoblin");
    expect(clip.thumbnailUrl).toBe(
      "https://clips-media-assets2.twitch.tv/thumb-480x270.jpg",
    );
    expect(clip.embedUrl).toBe(
      "https://clips.twitch.tv/embed?clip=clip-1&parent=localhost",
    );
  });

  it("accepts Twitch's current static CDN thumbnail host", () => {
    const clip = normalizeTwitchClip(
      twitchClip({
        thumbnail_url:
          "https://static-cdn.jtvnw.net/thumb-%{width}x%{height}.jpg",
      }),
      { parentHost: "localhost" },
    );

    expect(clip.thumbnailUrl).toBe(
      "https://static-cdn.jtvnw.net/thumb-480x270.jpg",
    );
  });

  it("keeps creator and broadcaster distinct and falls back safely", () => {
    const clip = normalizeTwitchClip(
      twitchClip({
        creator_id: "",
        creator_name: "  ",
        title: " ",
        thumbnail_url: "javascript:alert(1)",
        embed_url: "",
      }),
      { parentHost: null },
    );

    expect(clip.broadcasterName).toBe("Alpha");
    expect(clip.creatorName).toBe("Unknown creator");
    expect(clip.title).toBe("Untitled clip");
    expect(clip.thumbnailUrl).toBe("");
    expect(clip.embedUrl).toBeNull();
  });
});
