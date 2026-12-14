import { vi } from "vitest";
import type { TwitchClip } from "./clips";
import type { TwitchUser } from "./users";
import { resetUserCache } from "./users";
import { resetTwitchTokenCache } from "./auth";
import { resetRateLimitState } from "./client";

export type FetchHandler = (
  url: URL,
  init: RequestInit,
) => Response | Promise<Response>;

export function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  if (!headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  return new Response(JSON.stringify(body), { ...init, headers });
}

export function tokenResponse(
  accessToken = "test-token",
  expiresIn = 3600,
): Response {
  return jsonResponse({
    access_token: accessToken,
    expires_in: expiresIn,
    token_type: "bearer",
  });
}

export function twitchUser(
  id: string,
  login: string,
  displayName?: string,
): TwitchUser {
  return {
    id,
    login,
    display_name: displayName ?? login.charAt(0).toUpperCase() + login.slice(1),
    profile_image_url: `https://static-cdn.jtvnw.net/user/${login}.png`,
  };
}

export function twitchClip(overrides: Partial<TwitchClip> = {}): TwitchClip {
  return {
    id: "clip-1",
    url: "https://clips.twitch.tv/AwkwardHelplessSalamanderSwiftRage",
    embed_url: "https://clips.twitch.tv/embed?clip=clip-1",
    broadcaster_id: "100",
    broadcaster_name: "Alpha",
    creator_id: "200",
    creator_name: "clipgoblin",
    title: "A very good clip",
    view_count: 1_234,
    created_at: "2026-01-15T12:00:00Z",
    thumbnail_url:
      "https://clips-media-assets2.twitch.tv/thumb-%{width}x%{height}.jpg",
    duration: 30.6,
    ...overrides,
  };
}

export function installFetch(handler: FetchHandler) {
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const raw =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      return handler(new URL(raw), init ?? {});
    },
  );

  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

export function setTwitchEnv(
  clientId = "test-client-id",
  clientSecret = "test-client-secret",
): void {
  process.env.TWITCH_CLIENT_ID = clientId;
  process.env.TWITCH_CLIENT_SECRET = clientSecret;
}

export function clearTwitchEnv(): void {
  delete process.env.TWITCH_CLIENT_ID;
  delete process.env.TWITCH_CLIENT_SECRET;
}

export function resetTwitchTestState(): void {
  resetTwitchTokenCache();
  resetRateLimitState();
  resetUserCache();
}
