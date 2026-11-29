import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAccessToken } from "./auth";
import { TwitchConfigError, getTwitchCredentials } from "./config";
import {
  clearTwitchEnv,
  installFetch,
  jsonResponse,
  resetTwitchTestState,
  setTwitchEnv,
} from "./test-helpers";

describe("Twitch app authentication", () => {
  beforeEach(() => {
    resetTwitchTestState();
    setTwitchEnv();
  });

  afterEach(() => {
    clearTwitchEnv();
    vi.useRealTimers();
  });

  it("uses the client credentials grant and caches the token", async () => {
    const fetchMock = installFetch((url) => {
      expect(url.href).toBe("https://id.twitch.tv/oauth2/token");
      return jsonResponse({
        access_token: "cached-token",
        expires_in: 3600,
        token_type: "bearer",
      });
    });

    await expect(getAccessToken()).resolves.toBe("cached-token");
    await expect(getAccessToken()).resolves.toBe("cached-token");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const init = fetchMock.mock.calls[0][1];
    expect(init?.method).toBe("POST");

    const body = init?.body as URLSearchParams;
    expect(body.get("grant_type")).toBe("client_credentials");
    expect(body.get("client_id")).toBe("test-client-id");
    expect(body.get("client_secret")).toBe("test-client-secret");
  });

  it("deduplicates concurrent token refreshes", async () => {
    let resolveToken: ((response: Response) => void) | undefined;

    const fetchMock = installFetch(
      () =>
        new Promise<Response>((resolve) => {
          resolveToken = resolve;
        }),
    );

    const first = getAccessToken();
    const second = getAccessToken();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(resolveToken).toBeTypeOf("function");

    resolveToken?.(
      jsonResponse({ access_token: "shared-token", expires_in: 3600 }),
    );

    await expect(first).resolves.toBe("shared-token");
    await expect(second).resolves.toBe("shared-token");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refreshes before the cached token expires", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));

    let issued = 0;
    const fetchMock = installFetch(() => {
      issued += 1;
      return jsonResponse({
        access_token: `token-${issued}`,
        expires_in: 3600,
      });
    });

    await expect(getAccessToken()).resolves.toBe("token-1");

    // Tokens are considered stale five minutes before Twitch expiry.
    vi.setSystemTime(new Date("2026-01-01T00:56:00.000Z"));
    await expect(getAccessToken()).resolves.toBe("token-2");

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("fails clearly when credentials are missing, without leaking values", async () => {
    delete process.env.TWITCH_CLIENT_ID;
    process.env.TWITCH_CLIENT_SECRET = "super-secret-value";

    const error = await getAccessToken().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(TwitchConfigError);
    expect((error as Error).message).toContain("TWITCH_CLIENT_ID");
    expect((error as Error).message).not.toContain("super-secret-value");
  });

  it("reports rejected credentials without echoing the secret", async () => {
    installFetch(() =>
      jsonResponse({ message: "invalid client" }, { status: 401 }),
    );

    const error = await getAccessToken().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(/rejected the application credentials/i);
    expect((error as Error).message).not.toContain("test-client-secret");
  });

  it("returns both credentials only when fully configured", () => {
    expect(getTwitchCredentials()).toEqual({
      clientId: "test-client-id",
      clientSecret: "test-client-secret",
    });
  });
});
