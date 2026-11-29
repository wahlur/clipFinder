import "server-only";

import { getAccessToken, invalidateAccessToken } from "./auth";
import {
  REQUEST_TIMEOUT_MS,
  TWITCH_API_BASE,
  getTwitchCredentials,
} from "./config";
import { TwitchApiError } from "./errors";

const MAX_ATTEMPTS = 3;
const RETRY_BASE_MS = 150;
const MAX_RATE_LIMIT_WAIT_MS = 3_000;

export interface TwitchRateLimit {
  limit: number | null;
  remaining: number | null;
  resetAt: number | null;
}

let lastRateLimit: TwitchRateLimit = {
  limit: null,
  remaining: null,
  resetAt: null,
};

/** Absolute time before which requests should wait, learned from headers. */
let blockedUntil = 0;

export type TwitchQueryValue = string | number | null | undefined;
export type TwitchQuery = Record<string, TwitchQueryValue | TwitchQueryValue[]>;

export interface TwitchPage<T> {
  data: T[];
  cursor: string | null;
  rateLimit: TwitchRateLimit;
}

export interface TwitchRequestOptions {
  signal?: AbortSignal;
}

export function getLastRateLimit(): TwitchRateLimit {
  return { ...lastRateLimit };
}

/** Test helper: clears headers learned from earlier responses. */
export function resetRateLimitState(): void {
  lastRateLimit = { limit: null, remaining: null, resetAt: null };
  blockedUntil = 0;
}

function readNumberHeader(headers: Headers, name: string): number | null {
  const raw = headers.get(name);
  if (raw === null || raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function updateRateLimit(headers: Headers): void {
  const limit = readNumberHeader(headers, "ratelimit-limit");
  const remaining = readNumberHeader(headers, "ratelimit-remaining");
  const resetAt = readNumberHeader(headers, "ratelimit-reset");

  lastRateLimit = {
    limit: limit ?? lastRateLimit.limit,
    remaining: remaining ?? lastRateLimit.remaining,
    resetAt: resetAt ?? lastRateLimit.resetAt,
  };

  if (remaining === 0 && resetAt !== null) {
    blockedUntil = resetAt * 1000;
  } else if (remaining !== null && remaining > 0) {
    blockedUntil = 0;
  }
}

function clampWait(ms: number): number {
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.min(Math.ceil(ms), MAX_RATE_LIMIT_WAIT_MS);
}

function retryDelayForResponse(response: Response): number {
  const retryAfterSeconds = readNumberHeader(response.headers, "retry-after");
  if (retryAfterSeconds !== null) {
    return clampWait(retryAfterSeconds * 1000);
  }

  const resetAt = readNumberHeader(response.headers, "ratelimit-reset");
  if (resetAt !== null) {
    return clampWait(resetAt * 1000 - Date.now());
  }

  return clampWait(500);
}

function retryDelayForAttempt(attempt: number): number {
  return Math.min(RETRY_BASE_MS * 2 ** (attempt - 1), 2_000);
}

export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (!Number.isFinite(ms) || ms <= 0) return Promise.resolve();

  if (signal?.aborted) {
    return Promise.reject(
      new TwitchApiError("The Twitch request was cancelled.", { code: "aborted" }),
    );
  }

  return new Promise<void>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    function cleanup() {
      if (timer !== null) clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    }

    function onAbort() {
      cleanup();
      reject(
        new TwitchApiError("The Twitch request was cancelled.", {
          code: "aborted",
        }),
      );
    }

    timer = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function buildTwitchUrl(path: string, query: TwitchQuery = {}): string {
  const url = new URL(
    path.startsWith("/") ? `${TWITCH_API_BASE}${path}` : `${TWITCH_API_BASE}/${path}`,
  );

  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === "") continue;

    if (Array.isArray(value)) {
      for (const entry of value) {
        if (entry === null || entry === undefined || entry === "") continue;
        url.searchParams.append(key, String(entry));
      }
    } else {
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

function classifyFetchError(error: unknown): TwitchApiError {
  if (error instanceof TwitchApiError) return error;

  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
    if (error.name === "AbortError") {
      return new TwitchApiError("The Twitch request was cancelled.", {
        code: "aborted",
        cause: error,
      });
    }
    return new TwitchApiError("Twitch did not respond in time.", {
      code: "timeout",
      retryable: true,
      cause: error,
    });
  }

  return new TwitchApiError("Twitch could not be reached.", {
    code: "network",
    retryable: true,
    cause: error,
  });
}

async function requestPage<T>(
  url: string,
  headers: HeadersInit,
  signal: AbortSignal | undefined,
): Promise<TwitchPage<T>> {
  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const response = await fetch(url, {
    method: "GET",
    headers,
    cache: "no-store",
    signal: signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal,
  });

  updateRateLimit(response.headers);

  if (!response.ok) {
    const status = response.status;
    const retryable = status === 429 || status >= 500;
    const retryAfterMs = retryable ? retryDelayForResponse(response) : null;

    if (status === 401) {
      throw new TwitchApiError("Twitch rejected the app access token.", {
        code: "unauthorized",
        status,
      });
    }
    if (status === 403) {
      throw new TwitchApiError("Twitch denied access to this resource.", {
        code: "forbidden",
        status,
      });
    }
    if (status === 404) {
      throw new TwitchApiError("Twitch reported that the resource was not found.", {
        code: "not_found",
        status,
      });
    }
    if (status === 429) {
      throw new TwitchApiError("Twitch rate-limited this request.", {
        code: "rate_limited",
        status,
        retryable,
        retryAfterMs,
      });
    }

    throw new TwitchApiError("Twitch rejected the request.", {
      code: "upstream",
      status,
      retryable,
      retryAfterMs,
    });
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    throw new TwitchApiError("Twitch returned an unreadable response.", {
      code: "invalid_response",
      cause: error,
    });
  }

  if (!payload || typeof payload !== "object") {
    throw new TwitchApiError("Twitch returned an unreadable response.", {
      code: "invalid_response",
    });
  }

  const record = payload as { data?: unknown; pagination?: { cursor?: unknown } };
  if (!Array.isArray(record.data)) {
    throw new TwitchApiError("Twitch returned an unreadable response.", {
      code: "invalid_response",
    });
  }

  const cursor =
    record.pagination && typeof record.pagination.cursor === "string"
      ? record.pagination.cursor
      : null;

  return {
    data: record.data as T[],
    cursor: cursor && cursor.length > 0 ? cursor : null,
    rateLimit: getLastRateLimit(),
  };
}

/**
 * GET request against Helix with a shared token, bounded retries, header-aware
 * rate-limit waits, and a single token refresh on 401.
 */
export async function twitchGet<T>(
  path: string,
  query: TwitchQuery = {},
  options: TwitchRequestOptions = {},
): Promise<TwitchPage<T>> {
  const url = buildTwitchUrl(path, query);
  const { clientId } = getTwitchCredentials();

  let token = await getAccessToken();
  let authRetried = false;
  let lastError: TwitchApiError | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    if (options.signal?.aborted) {
      throw new TwitchApiError("The Twitch request was cancelled.", { code: "aborted" });
    }

    const waitForRateLimit = clampWait(blockedUntil - Date.now());
    if (waitForRateLimit > 0) {
      await sleep(waitForRateLimit, options.signal);
    }

    try {
      return await requestPage<T>(
        url,
        {
          "Client-Id": clientId,
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        options.signal,
      );
    } catch (error) {
      const apiError = classifyFetchError(error);

      if (apiError.code === "aborted") throw apiError;

      if (apiError.code === "unauthorized" && !authRetried) {
        authRetried = true;
        invalidateAccessToken(token);
        token = await getAccessToken();
        attempt -= 1;
        continue;
      }

      lastError = apiError;
      if (!apiError.retryable || attempt === MAX_ATTEMPTS) break;

      const delay = apiError.retryAfterMs ?? retryDelayForAttempt(attempt);
      if (delay > 0) await sleep(delay, options.signal);
    }
  }

  throw (
    lastError ??
    new TwitchApiError("Twitch could not complete the request.", { code: "upstream" })
  );
}
