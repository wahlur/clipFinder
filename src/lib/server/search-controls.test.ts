import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ClipsResponse } from "@/types/api";
import {
  buildSearchCacheKey,
  getActiveSearchCount,
  getCachedSearch,
  getMaxConcurrentSearches,
  getSearchCacheTtlMs,
  isCacheableSearchResponse,
  resetSearchControls,
  setCachedSearch,
  tryAcquireSearchSlot,
} from "./search-controls";

const ENV_KEYS = [
  "CLIPFINDER_MAX_CONCURRENT_SEARCHES",
  "CLIPFINDER_SEARCH_CACHE_TTL_MS",
] as const;

const originalEnv = new Map<string, string | undefined>();

function response(overrides: Partial<ClipsResponse> = {}): ClipsResponse {
  return {
    clips: [],
    channels: [
      {
        input: "alpha",
        id: "1",
        name: "Alpha",
        state: "ok",
        message: null,
        cursor: null,
        hasMore: false,
        count: 0,
      },
    ],
    meta: {
      queriedChannels: ["alpha"],
      failedChannels: [],
      limited: false,
      isDemo: false,
      note: null,
    },
    fetchedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("search controls", () => {
  beforeEach(() => {
    for (const key of ENV_KEYS) {
      originalEnv.set(key, process.env[key]);
      delete process.env[key];
    }
    resetSearchControls();
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      const value = originalEnv.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    originalEnv.clear();
    resetSearchControls();
  });

  it("uses safe defaults and reads bounded environment overrides", () => {
    expect(getMaxConcurrentSearches({})).toBe(8);
    expect(getSearchCacheTtlMs({})).toBe(30_000);

    expect(getMaxConcurrentSearches({ CLIPFINDER_MAX_CONCURRENT_SEARCHES: "2" })).toBe(2);
    expect(getMaxConcurrentSearches({ CLIPFINDER_MAX_CONCURRENT_SEARCHES: "0" })).toBe(8);
    expect(getMaxConcurrentSearches({ CLIPFINDER_MAX_CONCURRENT_SEARCHES: "999" })).toBe(100);

    expect(getSearchCacheTtlMs({ CLIPFINDER_SEARCH_CACHE_TTL_MS: "0" })).toBe(0);
    expect(getSearchCacheTtlMs({ CLIPFINDER_SEARCH_CACHE_TTL_MS: "-1" })).toBe(30_000);
    expect(getSearchCacheTtlMs({ CLIPFINDER_SEARCH_CACHE_TTL_MS: "999999" })).toBe(300_000);
  });

  it("enforces the per-instance concurrency cap", () => {
    process.env.CLIPFINDER_MAX_CONCURRENT_SEARCHES = "2";

    const first = tryAcquireSearchSlot();
    const second = tryAcquireSearchSlot();

    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(getActiveSearchCount()).toBe(2);
    expect(tryAcquireSearchSlot()).toBeNull();

    first?.();
    expect(getActiveSearchCount()).toBe(1);
    expect(tryAcquireSearchSlot()).not.toBeNull();
  });

  it("makes release idempotent", () => {
    const release = tryAcquireSearchSlot();
    expect(release).not.toBeNull();

    release?.();
    release?.();

    expect(getActiveSearchCount()).toBe(0);
  });

  it("builds deterministic keys and isolates every result-affecting input", () => {
    const base = {
      channels: ["Alpha", "beta"],
      startedAt: "2026-01-01T00:00:00.000Z",
      endedAt: "2026-01-31T23:59:59.999Z",
      pageSize: 20,
    };

    expect(buildSearchCacheKey(base)).toBe(
      buildSearchCacheKey({ ...base, channels: ["alpha", "BETA"] }),
    );

    const keys = new Set([
      buildSearchCacheKey(base),
      buildSearchCacheKey({ ...base, channels: ["alpha"] }),
      buildSearchCacheKey({ ...base, startedAt: "2026-01-02T00:00:00.000Z" }),
      buildSearchCacheKey({ ...base, endedAt: "2026-02-01T00:00:00.000Z" }),
      buildSearchCacheKey({ ...base, pageSize: 50 }),
      buildSearchCacheKey({ ...base, cursors: { "1": "next" } }),
      buildSearchCacheKey({ ...base, cursors: { "1": "other" } }),
    ]);

    expect(keys.size).toBe(7);
  });

  it("ignores cursor map ordering but keeps cursor values distinct", () => {
    const base = {
      channels: ["alpha"],
      startedAt: "2026-01-01T00:00:00.000Z",
      endedAt: "2026-01-31T23:59:59.999Z",
      pageSize: 20,
    };

    expect(
      buildSearchCacheKey({ ...base, cursors: { "2": "b", "1": "a" } }),
    ).toBe(buildSearchCacheKey({ ...base, cursors: { "1": "a", "2": "b" } }));

    expect(
      buildSearchCacheKey({ ...base, cursors: { "1": "a", "2": "b" } }),
    ).not.toBe(
      buildSearchCacheKey({ ...base, cursors: { "1": "a", "2": "c" } }),
    );
  });

  it("only caches complete, non-partial responses", () => {
    expect(isCacheableSearchResponse(response())).toBe(true);
    expect(
      isCacheableSearchResponse(
        response({
          meta: {
            ...response().meta,
            failedChannels: [{ name: "Beta", message: "failed" }],
          },
        }),
      ),
    ).toBe(false);
    expect(
      isCacheableSearchResponse(
        response({
          channels: [
            {
              ...response().channels[0],
              state: "failed",
              message: "failed",
            },
          ],
        }),
      ),
    ).toBe(false);
    expect(
      isCacheableSearchResponse(
        response({
          channels: [
            {
              ...response().channels[0],
              state: "invalid",
              id: null,
              message: "missing",
            },
          ],
        }),
      ),
    ).toBe(false);
  });

  it("returns cached values until the TTL expires", () => {
    const key = "key";
    const value = response();

    setCachedSearch(key, value, 1_000);

    expect(getCachedSearch(key, 1_001)).toBe(value);
    expect(getCachedSearch(key, 31_000)).toBeNull();
  });

  it("disables caching when the TTL is zero", () => {
    process.env.CLIPFINDER_SEARCH_CACHE_TTL_MS = "0";
    const key = "key";

    setCachedSearch(key, response(), 1_000);

    expect(getCachedSearch(key, 1_001)).toBeNull();
  });

  it("bounds the cache and evicts the oldest entry", () => {
    for (let index = 0; index < 101; index += 1) {
      setCachedSearch(`key-${index}`, response(), 1_000);
    }

    expect(getCachedSearch("key-0", 1_001)).toBeNull();
    expect(getCachedSearch("key-1", 1_001)).not.toBeNull();
    expect(getCachedSearch("key-100", 1_001)).not.toBeNull();
  });
});
