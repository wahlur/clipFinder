import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getUsersByLogin } from "./users";
import {
  clearTwitchEnv,
  installFetch,
  jsonResponse,
  resetTwitchTestState,
  setTwitchEnv,
  tokenResponse,
  twitchUser,
} from "./test-helpers";

describe("Get Users", () => {
  beforeEach(() => {
    resetTwitchTestState();
    setTwitchEnv();
  });

  afterEach(clearTwitchEnv);

  it("deduplicates logins case-insensitively before requesting", async () => {
    let requestedLogins: string[] = [];

    installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();

      requestedLogins = url.searchParams.getAll("login");
      return jsonResponse({
        data: [twitchUser("1", "alpha"), twitchUser("2", "beta")],
      });
    });

    const users = await getUsersByLogin(["Alpha", "alpha", "beta"]);

    expect(requestedLogins).toEqual(["alpha", "beta"]);
    expect(users.size).toBe(2);
    expect(users.get("alpha")?.id).toBe("1");
    expect(users.get("beta")?.id).toBe("2");
  });

  it("omits logins that Twitch does not know", async () => {
    installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();
      return jsonResponse({ data: [twitchUser("1", "alpha")] });
    });

    const users = await getUsersByLogin(["alpha", "missing-channel"]);
    expect(users.has("alpha")).toBe(true);
    expect(users.has("missing-channel")).toBe(false);
  });

  it("batches requests at 100 logins", async () => {
    const logins = Array.from({ length: 101 }, (_, index) => `channel_${index}`);
    const batchSizes: number[] = [];

    installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();

      const batch = url.searchParams.getAll("login");
      batchSizes.push(batch.length);

      return jsonResponse({
        data: batch.map((login, index) =>
          twitchUser(String(batchSizes.length * 1_000 + index), login),
        ),
      });
    });

    const users = await getUsersByLogin(logins);

    expect(batchSizes).toEqual([100, 1]);
    expect(users.size).toBe(101);
  });

  it("reuses resolved users across searches", async () => {
    let userRequests = 0;

    installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();

      userRequests += 1;
      return jsonResponse({ data: [twitchUser("1", "alpha")] });
    });

    const first = await getUsersByLogin(["alpha"]);
    const second = await getUsersByLogin(["alpha"]);

    expect(userRequests).toBe(1);
    expect(first.get("alpha")?.id).toBe("1");
    expect(second.get("alpha")?.id).toBe("1");
  });

  it("only requests logins that are not cached", async () => {
    const requestedBatches: string[][] = [];

    installFetch((url) => {
      if (url.hostname === "id.twitch.tv") return tokenResponse();

      const batch = url.searchParams.getAll("login");
      requestedBatches.push(batch);

      return jsonResponse({
        data: batch.map((login) => twitchUser(login === "alpha" ? "1" : "2", login)),
      });
    });

    await getUsersByLogin(["alpha"]);
    await getUsersByLogin(["alpha", "beta"]);

    expect(requestedBatches).toEqual([["alpha"], ["beta"]]);
  });
});
