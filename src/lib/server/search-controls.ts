import "server-only";

import type { ClipsResponse } from "@/types/api";

const DEFAULT_MAX_CONCURRENT_SEARCHES = 8;
const DEFAULT_CACHE_TTL_MS = 30_000;
const MAX_CACHE_ENTRIES = 100;
const MAX_CACHE_TTL_MS = 300_000;

export interface SearchControlsEnv {
  [key: string]: string | undefined;
  CLIPFINDER_MAX_CONCURRENT_SEARCHES?: string;
  CLIPFINDER_SEARCH_CACHE_TTL_MS?: string;
}

export interface SearchCacheInput {
  channels: string[];
  startedAt: string;
  endedAt: string;
  cursors?: Record<string, string>;
  pageSize: number;
}

interface CacheEntry {
  expiresAt: number;
  value: ClipsResponse;
}

const cache = new Map<string, CacheEntry>();
let activeSearches = 0;

export function getMaxConcurrentSearches(
  env: SearchControlsEnv = process.env,
): number {
  const parsed = Number(env.CLIPFINDER_MAX_CONCURRENT_SEARCHES);
  if (Number.isFinite(parsed) && parsed >= 1) {
    return Math.min(Math.trunc(parsed), 100);
  }
  return DEFAULT_MAX_CONCURRENT_SEARCHES;
}

export function getSearchCacheTtlMs(
  env: SearchControlsEnv = process.env,
): number {
  const parsed = Number(env.CLIPFINDER_SEARCH_CACHE_TTL_MS);
  if (Number.isFinite(parsed) && parsed >= 0) {
    return Math.min(Math.trunc(parsed), MAX_CACHE_TTL_MS);
  }
  return DEFAULT_CACHE_TTL_MS;
}

export function getActiveSearchCount(): number {
  return activeSearches;
}

/**
 * Claims one of the per-instance search slots.
 *
 * Returns a release function, or `null` when the instance is at capacity.
 * The release function is idempotent so a `finally` block cannot double-count.
 */
export function tryAcquireSearchSlot(
  env: SearchControlsEnv = process.env,
): (() => void) | null {
  const limit = getMaxConcurrentSearches(env);
  if (activeSearches >= limit) return null;

  activeSearches += 1;
  let released = false;

  return () => {
    if (released) return;
    released = true;
    activeSearches = Math.max(0, activeSearches - 1);
  };
}

/** Deterministic key for a normalized, validated search. */
export function buildSearchCacheKey(input: SearchCacheInput): string {
  const cursors = input.cursors
    ? Object.entries(input.cursors).sort(([a], [b]) => a.localeCompare(b))
    : [];

  return JSON.stringify([
    input.channels.map((channel) => channel.toLowerCase()),
    input.startedAt,
    input.endedAt,
    input.pageSize,
    cursors,
  ]);
}

/** Only complete, non-partial responses are cached. */
export function isCacheableSearchResponse(response: ClipsResponse): boolean {
  if (response.meta.failedChannels.length > 0) return false;
  return response.channels.every(
    (channel) => channel.state !== "failed" && channel.state !== "invalid",
  );
}

export function getCachedSearch(
  key: string,
  now = Date.now(),
): ClipsResponse | null {
  const entry = cache.get(key);
  if (!entry) return null;

  if (entry.expiresAt <= now) {
    cache.delete(key);
    return null;
  }

  // Refresh insertion order so the map behaves like a small LRU cache.
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

export function setCachedSearch(
  key: string,
  value: ClipsResponse,
  now = Date.now(),
): void {
  const ttl = getSearchCacheTtlMs();
  if (ttl <= 0) return;

  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }

  cache.set(key, { expiresAt: now + ttl, value });
}

/** Test helper: clears in-memory cache and concurrency state. */
export function resetSearchControls(): void {
  cache.clear();
  activeSearches = 0;
}
