import { MAX_CHANNELS_PER_REQUEST } from "./config";
import { twitchGet, type TwitchRequestOptions } from "./client";

export interface TwitchUser {
  id: string;
  login: string;
  display_name: string;
  profile_image_url: string;
}

interface CachedUser {
  user: TwitchUser;
  expiresAt: number;
}

/** Resolved broadcaster IDs are stable enough to reuse across searches. */
const USER_CACHE_TTL_MS = 60 * 60 * 1000;
const USER_CACHE_MAX_ENTRIES = 1_000;
const userCache = new Map<string, CachedUser>();

/** Test helper: clears cached Twitch users. */
export function resetUserCache(): void {
  userCache.clear();
}

function cacheUser(user: TwitchUser, now: number): void {
  if (userCache.size >= USER_CACHE_MAX_ENTRIES) {
    const oldest = userCache.keys().next().value;
    if (oldest !== undefined) userCache.delete(oldest);
  }

  userCache.set(user.login.toLowerCase(), {
    user,
    expiresAt: now + USER_CACHE_TTL_MS,
  });
}

function isTwitchUser(value: unknown): value is TwitchUser {
  if (!value || typeof value !== "object") return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.id === "string" &&
    user.id.length > 0 &&
    typeof user.login === "string" &&
    user.login.length > 0
  );
}

/**
 * Resolves logins (not display names) in case-insensitive batches.
 *
 * Get Users accepts up to 100 `login` parameters per request. Unknown logins
 * are simply absent from the returned map. Successful lookups are cached for a
 * short time so repeat searches skip the extra Twitch round trip.
 */
export async function getUsersByLogin(
  logins: string[],
  options: TwitchRequestOptions = {},
): Promise<Map<string, TwitchUser>> {
  const unique = Array.from(
    new Set(
      logins
        .map((login) => login.trim().toLowerCase())
        .filter((login) => login.length > 0),
    ),
  );

  const users = new Map<string, TwitchUser>();
  const missing: string[] = [];
  const now = Date.now();

  for (const login of unique) {
    const cached = userCache.get(login);

    if (cached && cached.expiresAt > now) {
      users.set(login, cached.user);

      // Refresh insertion order so the map behaves like a small LRU cache.
      userCache.delete(login);
      userCache.set(login, cached);
      continue;
    }

    if (cached) userCache.delete(login);
    missing.push(login);
  }

  for (let index = 0; index < missing.length; index += MAX_CHANNELS_PER_REQUEST) {
    const batch = missing.slice(index, index + MAX_CHANNELS_PER_REQUEST);
    const page = await twitchGet<TwitchUser>(
      "/users",
      { login: batch },
      options,
    );

    for (const user of page.data) {
      if (isTwitchUser(user)) {
        users.set(user.login.toLowerCase(), user);
        cacheUser(user, now);
      }
    }
  }

  return users;
}
