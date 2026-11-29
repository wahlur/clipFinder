import "server-only";

import {
  REQUEST_TIMEOUT_MS,
  TOKEN_EXPIRY_BUFFER_MS,
  TWITCH_AUTH_URL,
  getTwitchCredentials,
} from "./config";
import { TwitchApiError } from "./errors";

interface CachedToken {
  accessToken: string;
  expiresAt: number;
}

let cachedToken: CachedToken | null = null;
let inFlightToken: Promise<CachedToken> | null = null;

function isFresh(token: CachedToken): boolean {
  return token.expiresAt > Date.now();
}

async function requestToken(): Promise<CachedToken> {
  const { clientId, clientSecret } = getTwitchCredentials();

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "client_credentials",
  });

  let response: Response;
  try {
    response = await fetch(TWITCH_AUTH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new TwitchApiError("Twitch authentication timed out.", {
        code: "timeout",
        retryable: true,
        cause: error,
      });
    }
    throw new TwitchApiError("Could not reach Twitch authentication.", {
      code: "network",
      retryable: true,
      cause: error,
    });
  }

  if (!response.ok) {
    const retryable = response.status === 429 || response.status >= 500;
    throw new TwitchApiError(
      response.status === 429
        ? "Twitch rate-limited the authentication request."
        : "Twitch rejected the application credentials.",
      {
        code: response.status === 429 ? "rate_limited" : "unauthorized",
        status: response.status,
        retryable,
      },
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    throw new TwitchApiError("Twitch returned an unreadable authentication response.", {
      code: "invalid_response",
      cause: error,
    });
  }

  const data = payload as { access_token?: unknown; expires_in?: unknown };
  if (
    !data ||
    typeof data.access_token !== "string" ||
    data.access_token.length === 0 ||
    typeof data.expires_in !== "number" ||
    !Number.isFinite(data.expires_in) ||
    data.expires_in <= 0
  ) {
    throw new TwitchApiError("Twitch returned an unreadable authentication response.", {
      code: "invalid_response",
    });
  }

  const ttlMs = data.expires_in * 1000;
  const bufferMs = Math.min(TOKEN_EXPIRY_BUFFER_MS, ttlMs / 4);

  return {
    accessToken: data.access_token,
    expiresAt: Date.now() + ttlMs - bufferMs,
  };
}

/**
 * Returns a cached app access token, refreshing shortly before expiry and
 * sharing one in-flight request across concurrent callers.
 */
export async function getAccessToken(): Promise<string> {
  if (cachedToken && isFresh(cachedToken)) {
    return cachedToken.accessToken;
  }

  if (inFlightToken) {
    return (await inFlightToken).accessToken;
  }

  const request = requestToken()
    .then((token) => {
      cachedToken = token;
      return token;
    })
    .finally(() => {
      if (inFlightToken === request) inFlightToken = null;
    });

  inFlightToken = request;
  return (await request).accessToken;
}

export function invalidateAccessToken(token?: string): void {
  if (!token || cachedToken?.accessToken === token) {
    cachedToken = null;
  }
}

/** Test helper: clears the module-level token cache. */
export function resetTwitchTokenCache(): void {
  cachedToken = null;
  inFlightToken = null;
}
