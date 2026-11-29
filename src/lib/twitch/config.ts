import "server-only";

/** Twitch Helix API base URL. */
export const TWITCH_API_BASE = "https://api.twitch.tv/helix";

/** Twitch OAuth token endpoint (client credentials grant). */
export const TWITCH_AUTH_URL = "https://id.twitch.tv/oauth2/token";

/** Product limits mirrored by both the client and the API route. */
export const MAX_CHANNELS = 9;
export const MAX_CHANNELS_PER_REQUEST = 100;
export const MAX_CLIPS_PER_PAGE = 100;
export const DEFAULT_CLIPS_PER_PAGE = 20;

/** Network budget for a single Twitch request. */
export const REQUEST_TIMEOUT_MS = 8_000;

/** Refresh app tokens this long before Twitch says they expire. */
export const TOKEN_EXPIRY_BUFFER_MS = 5 * 60 * 1000;

export class TwitchConfigError extends Error {
  readonly code = "twitch_not_configured";

  constructor(message: string) {
    super(message);
    this.name = "TwitchConfigError";
  }
}

export interface TwitchCredentials {
  clientId: string;
  clientSecret: string;
}

/**
 * Reads the app-only credentials from the server environment.
 *
 * The returned values are never logged or serialized. Missing configuration
 * throws a clear error instead of silently falling back to sample data.
 */
export function getTwitchCredentials(): TwitchCredentials {
  const clientId = process.env.TWITCH_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.TWITCH_CLIENT_SECRET?.trim() ?? "";

  const missing: string[] = [];
  if (!clientId) missing.push("TWITCH_CLIENT_ID");
  if (!clientSecret) missing.push("TWITCH_CLIENT_SECRET");

  if (missing.length > 0) {
    throw new TwitchConfigError(
      `Live Twitch search is not configured. Set ${missing.join(" and ")} in the server environment.`,
    );
  }

  return { clientId, clientSecret };
}
