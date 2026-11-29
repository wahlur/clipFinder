import { MAX_CHANNELS_PER_REQUEST } from "./config";
import { twitchGet, type TwitchRequestOptions } from "./client";

export interface TwitchUser {
  id: string;
  login: string;
  display_name: string;
  profile_image_url: string;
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
 * are simply absent from the returned map.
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

  for (let index = 0; index < unique.length; index += MAX_CHANNELS_PER_REQUEST) {
    const batch = unique.slice(index, index + MAX_CHANNELS_PER_REQUEST);
    const page = await twitchGet<TwitchUser>(
      "/users",
      { login: batch },
      options,
    );

    for (const user of page.data) {
      if (isTwitchUser(user)) {
        users.set(user.login.toLowerCase(), user);
      }
    }
  }

  return users;
}
