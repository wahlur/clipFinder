import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ClipsResponse } from "@/types/api";
import { POST } from "./route";
import {
  clearTwitchEnv,
  installFetch,
  jsonResponse,
  resetTwitchTestState,
  setTwitchEnv,
  tokenResponse,
  twitchClip,
  twitchUser,
} from "@/lib/twitch/test-helpers";
import {
  resetSearchControls,
  tryAcquireSearchSlot,
} from "@/lib/server/search-controls";

const VALID_BODY = {
  channels: ["alpha"],
  start: "2026-01-01T00:00:00.000Z",
  end: "2026-01-31T23:59:59.999Z",
};

const CONTROL_ENV_KEYS = [
  "CLIPFINDER_MAX_CONCURRENT_SEARCHES",
  "CLIPFINDER_SEARCH_CACHE_TTL_MS",
  "CLIPFINDER_SEARCH_DEADLINE_MS",
  "CLIPFINDER_PUBLIC_ORIGIN",
  "VERCEL_ENV",
  "VERCEL_URL",
] as const;

const originalEnv = new Map<string, string | undefined>();

function makeRequest(
  body: unknown,
  headers: Record<string, string> = {},
): Request {
  return new Request("http://localhost/api/clips", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function makeStreamRequest(
  chunks: string[],
  headers: Record<string, string> = {},
): Request {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });

  return new Request("http://localhost/api/clips", {
    method: "POST",
    headers,
    body: stream,
    duplex: "half",
  } as RequestInit & { duplex: "half" });
}

function installLiveFetch(options: {
  afterByBroadcaster?: Map<string, string | null>;
} = {}) {
  return installFetch((url) => {
    if (url.hostname === "id.twitch.tv") return tokenResponse();

    if (url.pathname === "/helix/users") {
      return jsonResponse({
        data: [twitchUser("1", "alpha", "Alpha"), twitchUser("2", "beta", "Beta")],
      });
    }

    if (url.pathname === "/helix/clips") {
      const broadcasterId = url.searchParams.get("broadcaster_id") ?? "";
      options.afterByBroadcaster?.set(
        broadcasterId,
        url.searchParams.get("after"),
      );

      return jsonResponse({
        data: [
          twitchClip({
            id: `clip-${broadcasterId}`,
            broadcaster_id: broadcasterId,
            broadcaster_name: broadcasterId === "1" ? "Alpha" : "Beta",
          }),
        ],
        pagination: { cursor: `${broadcasterId}-next` },
      });
    }

    throw new Error(`Unexpected request: ${url.href}`);
  });
}

describe("POST /api/clips", () => {
  beforeEach(() => {
    for (const key of CONTROL_ENV_KEYS) {
      originalEnv.set(key, process.env[key]);
      delete process.env[key];
    }

    resetTwitchTestState();
    resetSearchControls();
    setTwitchEnv();
  });

  afterEach(() => {
    clearTwitchEnv();

    for (const key of CONTROL_ENV_KEYS) {
      const value = originalEnv.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    originalEnv.clear();
  });

  it("returns normalized clips and per-channel cursors", async () => {
    installLiveFetch();

    const response = await POST(makeRequest(VALID_BODY));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");

    const body = (await response.json()) as ClipsResponse;

    expect(body.clips).toHaveLength(1);
    expect(body.clips[0].thumbnailUrl).toContain("480x270");
    expect(body.clips[0].embedUrl).toContain("parent=localhost");
    expect(body.channels[0]).toMatchObject({
      input: "alpha",
      id: "1",
      name: "Alpha",
      state: "incomplete",
      cursor: "1-next",
      hasMore: true,
    });
    expect(body.meta).toMatchObject({
      queriedChannels: ["alpha"],
      failedChannels: [],
      limited: true,
      isDemo: false,
    });
    expect(typeof body.fetchedAt).toBe("string");

    expect(JSON.stringify(body)).not.toContain("test-client-secret");
  });

  it("rejects more than nine channels", async () => {
    const response = await POST(
      makeRequest({
        ...VALID_BODY,
        channels: Array.from({ length: 10 }, (_, index) => `channel${index + 1}`),
      }),
    );

    expect(response.status).toBe(400);
    const body = (await response.json()) as {
      error: { code: string; issues?: unknown[] };
    };
    expect(body.error.code).toBe("invalid_request");
    expect(body.error.issues?.length).toBeGreaterThan(0);
  });

  it("rejects case-insensitive duplicates", async () => {
    const response = await POST(
      makeRequest({ ...VALID_BODY, channels: ["alpha", "@ALPHA"] }),
    );

    expect(response.status).toBe(400);
    const body = (await response.json()) as {
      error: { message: string; issues?: Array<{ message: string }> };
    };
    expect(body.error.issues?.[0].message).toBe(
      "This channel is already in the list.",
    );
  });

  it("accepts a range longer than 90 days", async () => {
    installLiveFetch();

    const response = await POST(
      makeRequest({
        ...VALID_BODY,
        start: "2020-01-01T00:00:00.000Z",
        end: "2026-01-01T00:00:00.000Z",
      }),
    );

    expect(response.status).toBe(200);
  });

  it("rejects a reversed range", async () => {
    const response = await POST(
      makeRequest({
        ...VALID_BODY,
        start: "2026-04-03T00:00:00.000Z",
        end: "2026-01-01T00:00:00.000Z",
      }),
    );

    expect(response.status).toBe(400);
    const body = (await response.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe("invalid_range");
    expect(body.error.message).toMatch(/end date must not be earlier/i);
  });

  it("returns a configuration error instead of mock data", async () => {
    clearTwitchEnv();

    const response = await POST(makeRequest(VALID_BODY));
    expect(response.status).toBe(503);

    const body = (await response.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe("not_configured");
    expect(body.error.message).toMatch(/TWITCH_CLIENT_ID/);
    expect("clips" in body).toBe(false);
  });

  it("forwards each broadcaster's own cursor", async () => {
    const afterByBroadcaster = new Map<string, string | null>();
    installLiveFetch({ afterByBroadcaster });

    const response = await POST(
      makeRequest({
        ...VALID_BODY,
        channels: ["alpha", "beta"],
        cursors: { "1": "1-next" },
      }),
    );

    expect(response.status).toBe(200);
    expect(afterByBroadcaster.get("1")).toBe("1-next");
    expect(afterByBroadcaster.get("2")).toBeNull();
  });

  it("rejects malformed JSON and empty channel lists", async () => {
    const malformed = await POST(makeRequest("{not json"));
    expect(malformed.status).toBe(400);

    const empty = await POST(makeRequest({ ...VALID_BODY, channels: [] }));
    expect(empty.status).toBe(400);
  });

  it("accepts application/json with parameters and rejects other media types", async () => {
    installLiveFetch();

    const accepted = await POST(
      makeRequest(VALID_BODY, {
        "content-type": "application/json; charset=utf-8",
      }),
    );
    expect(accepted.status).toBe(200);

    for (const contentType of [
      "text/plain",
      "application/x-www-form-urlencoded",
      "application/problem+json",
    ]) {
      const response = await POST(
        makeRequest(VALID_BODY, { "content-type": contentType }),
      );
      expect(response.status).toBe(415);
      const body = (await response.json()) as { error: { code: string } };
      expect(body.error.code).toBe("unsupported_media_type");
    }
  });

  it("rejects a request with no content type", async () => {
    const response = await POST(
      makeStreamRequest([JSON.stringify(VALID_BODY)]),
    );

    expect(response.status).toBe(415);
  });

  it("rejects cross-site browser requests", async () => {
    const response = await POST(
      makeRequest(VALID_BODY, { "sec-fetch-site": "cross-site" }),
    );

    expect(response.status).toBe(403);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("cross_site_request");
  });

  it("enforces the body limit for Content-Length, chunked, and misleading headers", async () => {
    const oversized = "x".repeat(20_000);

    const withLength = await POST(
      makeRequest(oversized, { "content-length": String(oversized.length) }),
    );
    expect(withLength.status).toBe(413);

    const withoutLength = await POST(makeRequest(oversized));
    expect(withoutLength.status).toBe(413);

    const chunked = await POST(
      makeStreamRequest(
        ["x".repeat(10_000), "x".repeat(10_000), "x".repeat(10_000)],
        { "content-type": "application/json" },
      ),
    );
    expect(chunked.status).toBe(413);

    const misleading = await POST(
      makeRequest(oversized, { "content-length": "10" }),
    );
    expect(misleading.status).toBe(413);
  });

  it("rejects an empty body", async () => {
    const response = await POST(makeRequest(""));

    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("invalid_json");
  });

  it("serves an identical first-page search from the short-lived cache", async () => {
    const fetchMock = installLiveFetch();

    const first = await POST(makeRequest(VALID_BODY));
    expect(first.status).toBe(200);
    const callsAfterFirst = fetchMock.mock.calls.length;

    const second = await POST(makeRequest(VALID_BODY));
    expect(second.status).toBe(200);
    expect(second.headers.get("x-clipfinder-cache")).toBe("hit");
    expect(fetchMock.mock.calls.length).toBe(callsAfterFirst);

    const body = (await second.json()) as ClipsResponse;
    expect(body.clips).toHaveLength(1);
  });

  it("does not share cache entries across different search parameters", async () => {
    const fetchMock = installLiveFetch();

    await POST(makeRequest(VALID_BODY));
    const callsAfterFirst = fetchMock.mock.calls.length;

    const second = await POST(
      makeRequest({
        ...VALID_BODY,
        start: "2026-02-01T00:00:00.000Z",
        end: "2026-02-02T00:00:00.000Z",
      }),
    );

    expect(second.status).toBe(200);
    expect(second.headers.get("x-clipfinder-cache")).toBeNull();
    expect(fetchMock.mock.calls.length).toBeGreaterThan(callsAfterFirst);
  });

  it("does not cache partial failures", async () => {
    const fetchMock = installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();
      if (url.pathname === "/helix/users") {
        return jsonResponse({
          data: [twitchUser("1", "alpha", "Alpha"), twitchUser("2", "beta", "Beta")],
        });
      }

      const broadcasterId = url.searchParams.get("broadcaster_id") ?? "";
      if (broadcasterId === "2") {
        return jsonResponse({ message: "forbidden" }, { status: 403 });
      }

      return jsonResponse({
        data: [
          twitchClip({ id: "clip-1", broadcaster_id: broadcasterId }),
        ],
      });
    });

    const request = makeRequest({ ...VALID_BODY, channels: ["alpha", "beta"] });
    const first = await POST(request);
    expect(first.status).toBe(200);
    const callsAfterFirst = fetchMock.mock.calls.length;

    const second = await POST(
      makeRequest({ ...VALID_BODY, channels: ["alpha", "beta"] }),
    );
    expect(second.status).toBe(200);
    expect(second.headers.get("x-clipfinder-cache")).toBeNull();
    expect(fetchMock.mock.calls.length).toBeGreaterThan(callsAfterFirst);
  });

  it("returns 503 when the per-instance search slot limit is reached", async () => {
    process.env.CLIPFINDER_MAX_CONCURRENT_SEARCHES = "1";
    const release = tryAcquireSearchSlot();
    expect(release).not.toBeNull();

    try {
      const response = await POST(
        makeRequest({ ...VALID_BODY, channels: ["gamma"] }),
      );

      expect(response.status).toBe(503);
      expect(response.headers.get("retry-after")).toBe("1");
      const body = (await response.json()) as { error: { code: string } };
      expect(body.error.code).toBe("server_busy");
    } finally {
      release?.();
    }
  });

  it("returns 504 when the overall search deadline expires", async () => {
    process.env.CLIPFINDER_SEARCH_DEADLINE_MS = "20";

    installFetch((url, init) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();

      return new Promise<Response>((_, reject) => {
        const signal = init.signal;
        const fail = () => reject(new DOMException("Aborted", "AbortError"));
        if (signal?.aborted) fail();
        else signal?.addEventListener("abort", fail, { once: true });
      });
    });

    const response = await POST(makeRequest(VALID_BODY));

    expect(response.status).toBe(504);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("search_timeout");
  });

  it("returns 408 when the incoming request is already aborted", async () => {
    const controller = new AbortController();
    const request = new Request("http://localhost/api/clips", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(VALID_BODY),
      signal: controller.signal,
    });
    controller.abort();

    const response = await POST(request);

    expect(response.status).toBe(408);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("request_aborted");
  });

  it("ignores spoofed forwarded hosts in development", async () => {
    installLiveFetch();

    const response = await POST(
      makeRequest(VALID_BODY, {
        host: "evil.example",
        "x-forwarded-host": "evil.example",
      }),
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as ClipsResponse;
    expect(body.clips[0].embedUrl).toContain("parent=localhost");
    expect(body.clips[0].embedUrl).not.toContain("evil.example");
  });
});
