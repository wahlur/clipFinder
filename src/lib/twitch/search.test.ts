import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { searchTwitchClips, dedupeChannelInputs } from "./search";
import {
  clearTwitchEnv,
  installFetch,
  jsonResponse,
  resetTwitchTestState,
  setTwitchEnv,
  tokenResponse,
  twitchClip,
  twitchUser,
} from "./test-helpers";

const RANGE = {
  startedAt: "2026-01-01T00:00:00.000Z",
  endedAt: "2026-01-31T23:59:59.999Z",
};

async function waitFor(predicate: () => boolean, timeoutMs = 1_000): Promise<void> {
  const startedAt = Date.now();
  while (!predicate()) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error("Timed out waiting for the test condition.");
    }
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

describe("searchTwitchClips", () => {
  beforeEach(() => {
    resetTwitchTestState();
    setTwitchEnv();
  });

  afterEach(clearTwitchEnv);

  it("keeps successful channels when another channel fails", async () => {
    installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();
      if (url.pathname === "/helix/users") {
        return jsonResponse({
          data: [twitchUser("1", "alpha"), twitchUser("2", "beta")],
        });
      }

      if (url.searchParams.get("broadcaster_id") === "1") {
        return jsonResponse({
          data: [twitchClip({ id: "clip-a", broadcaster_id: "1", broadcaster_name: "Alpha" })],
        });
      }

      return jsonResponse({ message: "server error" }, { status: 500 });
    });

    const result = await searchTwitchClips({
      channels: ["alpha", "beta"],
      ...RANGE,
      parentHost: "localhost",
    });

    expect(result.clips).toHaveLength(1);
    expect(result.clips[0].broadcasterName).toBe("Alpha");
    expect(result.meta.failedChannels).toEqual([
      {
        name: "Beta",
        message: "Twitch could not return this channel's clips.",
      },
    ]);
    expect(result.meta.note).toMatch(/requests failed/i);
    expect(result.meta.isDemo).toBe(false);

    const beta = result.channels.find((channel) => channel.input === "beta");
    expect(beta?.state).toBe("failed");
  });

  it("distinguishes invalid channels from failed and successful ones", async () => {
    installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();
      if (url.pathname === "/helix/users") {
        return jsonResponse({ data: [twitchUser("1", "alpha")] });
      }

      return jsonResponse({
        data: [twitchClip({ id: "clip-a", broadcaster_id: "1" })],
      });
    });

    const result = await searchTwitchClips({
      channels: ["alpha", "missing_channel"],
      ...RANGE,
      parentHost: "localhost",
    });

    const missing = result.channels.find(
      (channel) => channel.input === "missing_channel",
    );
    expect(missing?.state).toBe("invalid");
    expect(missing?.id).toBeNull();
    expect(result.meta.failedChannels[0]).toEqual({
      name: "missing_channel",
      message: "No Twitch channel matches this name.",
    });
    expect(result.meta.note).toMatch(/could not be resolved/i);
    expect(result.clips).toHaveLength(1);
  });

  it("returns independent cursors per broadcaster and merges pages without duplicates", async () => {
    const requestedAfter = new Map<string, string | null>();

    installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();
      if (url.pathname === "/helix/users") {
        return jsonResponse({
          data: [twitchUser("1", "alpha"), twitchUser("2", "beta")],
        });
      }

      const broadcasterId = url.searchParams.get("broadcaster_id") ?? "";
      const after = url.searchParams.get("after");
      requestedAfter.set(broadcasterId, after);

      if (after === null) {
        return jsonResponse({
          data: [
            twitchClip({
              id: `clip-${broadcasterId}-1`,
              broadcaster_id: broadcasterId,
            }),
          ],
          pagination: { cursor: `${broadcasterId}-next` },
        });
      }

      return jsonResponse({
        data:
          broadcasterId === "1"
            ? [
                // Twitch can repeat the boundary clip between pages.
                twitchClip({ id: "clip-1-1", broadcaster_id: "1" }),
                twitchClip({ id: "clip-1-2", broadcaster_id: "1" }),
              ]
            : [twitchClip({ id: "clip-2-2", broadcaster_id: "2" })],
      });
    });

    const first = await searchTwitchClips({
      channels: ["alpha", "beta"],
      ...RANGE,
      parentHost: "localhost",
    });

    expect(first.clips.map((clip) => clip.id).sort()).toEqual([
      "clip-1-1",
      "clip-2-1",
    ]);
    expect(first.meta.limited).toBe(true);
    expect(first.channels.map((channel) => channel.cursor)).toEqual([
      "1-next",
      "2-next",
    ]);
    expect(first.channels.every((channel) => channel.state === "incomplete")).toBe(
      true,
    );

    const second = await searchTwitchClips({
      channels: ["alpha", "beta"],
      ...RANGE,
      cursors: { "1": "1-next", "2": "2-next" },
      parentHost: "localhost",
    });

    expect(requestedAfter.get("1")).toBe("1-next");
    expect(requestedAfter.get("2")).toBe("2-next");
    expect(second.clips.map((clip) => clip.id).sort()).toEqual([
      "clip-1-1",
      "clip-1-2",
      "clip-2-2",
    ]);
    expect(new Set(second.clips.map((clip) => clip.id)).size).toBe(3);
    expect(second.meta.limited).toBe(false);
    expect(second.channels.map((channel) => channel.cursor)).toEqual([null, null]);
  });

  it("retrieves every channel in parallel", async () => {
    const logins = [
      "alpha",
      "bravo",
      "charlie",
      "delta",
      "echo",
      "foxtrot",
      "golf",
      "hotel",
      "india",
    ];
    let active = 0;
    let maxActive = 0;

    installFetch(async (url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();
      if (url.pathname === "/helix/users") {
        return jsonResponse({
          data: logins.map((login, index) => twitchUser(String(index + 1), login)),
        });
      }

      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 15));
      active -= 1;

      const broadcasterId = url.searchParams.get("broadcaster_id") ?? "0";
      return jsonResponse({
        data: [twitchClip({ id: `clip-${broadcasterId}`, broadcaster_id: broadcasterId })],
      });
    });

    const result = await searchTwitchClips({
      channels: logins,
      ...RANGE,
      parentHost: "localhost",
    });

    expect(result.clips).toHaveLength(9);
    expect(maxActive).toBe(9);
  });

  it("rejects when every resolved channel fails", async () => {
    installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();
      if (url.pathname === "/helix/users") {
        return jsonResponse({ data: [twitchUser("1", "alpha")] });
      }
      return jsonResponse({ message: "down" }, { status: 500 });
    });

    await expect(
      searchTwitchClips({
        channels: ["alpha"],
        ...RANGE,
        parentHost: "localhost",
      }),
    ).rejects.toThrow(/any selected channel/i);
  });

  it("returns partial results when cancellation interrupts one channel", async () => {
    let betaStarted = false;

    installFetch((url, init) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();
      if (url.pathname === "/helix/users") {
        return jsonResponse({
          data: [twitchUser("1", "alpha"), twitchUser("2", "beta")],
        });
      }

      const broadcasterId = url.searchParams.get("broadcaster_id");
      if (broadcasterId === "1") {
        return jsonResponse({
          data: [
            twitchClip({
              id: "clip-a",
              broadcaster_id: "1",
              broadcaster_name: "Alpha",
            }),
          ],
        });
      }

      betaStarted = true;
      return new Promise<Response>((_, reject) => {
        const signal = init.signal;
        const fail = () => reject(new DOMException("Aborted", "AbortError"));
        if (signal?.aborted) fail();
        else signal?.addEventListener("abort", fail, { once: true });
      });
    });

    const controller = new AbortController();
    const pending = searchTwitchClips({
      channels: ["alpha", "beta"],
      ...RANGE,
      parentHost: "localhost",
      signal: controller.signal,
    });

    await waitFor(() => betaStarted);
    await new Promise((resolve) => setTimeout(resolve, 10));
    controller.abort();

    const result = await pending;

    expect(result.clips).toHaveLength(1);
    expect(result.clips[0].broadcasterName).toBe("Alpha");
    expect(result.channels.find((channel) => channel.input === "beta")?.state).toBe(
      "failed",
    );
    expect(result.meta.failedChannels).toHaveLength(1);
    expect(result.meta.note).toMatch(/time limit/i);
    expect(result.meta.limited).toBe(true);
  });

  it("throws an aborted error when every channel is cancelled", async () => {
    let clipStarted = false;

    installFetch((url, init) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();
      if (url.pathname === "/helix/users") {
        return jsonResponse({ data: [twitchUser("1", "alpha")] });
      }

      clipStarted = true;
      return new Promise<Response>((_, reject) => {
        const signal = init.signal;
        const fail = () => reject(new DOMException("Aborted", "AbortError"));
        if (signal?.aborted) fail();
        else signal?.addEventListener("abort", fail, { once: true });
      });
    });

    const controller = new AbortController();
    const pending = searchTwitchClips({
      channels: ["alpha"],
      ...RANGE,
      signal: controller.signal,
    });

    await waitFor(() => clipStarted);
    controller.abort();

    await expect(pending).rejects.toMatchObject({ code: "aborted" });
  });

  it("stops retrying after the request is aborted", async () => {
    let clipCalls = 0;

    installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();
      if (url.pathname === "/helix/users") {
        return jsonResponse({ data: [twitchUser("1", "alpha")] });
      }

      clipCalls += 1;
      return jsonResponse({ message: "down" }, { status: 500 });
    });

    const controller = new AbortController();
    const pending = searchTwitchClips({
      channels: ["alpha"],
      ...RANGE,
      signal: controller.signal,
    });

    await waitFor(() => clipCalls >= 1);
    controller.abort();

    await expect(pending).rejects.toMatchObject({ code: "aborted" });
    expect(clipCalls).toBe(1);
  });

  it("deduplicates URL, @handle and plain username forms", () => {
    expect(
      dedupeChannelInputs([
        "@Alpha",
        "https://www.twitch.tv/alpha",
        "alpha",
        "beta",
      ]),
    ).toEqual([
      { input: "@Alpha", login: "Alpha" },
      { input: "beta", login: "beta" },
    ]);
  });
});
