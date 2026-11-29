import { describe, expect, it } from "vitest";
import { resolveEmbedParent } from "./origin";

function request(
  url = "https://clipfinder.example.com/api/clips",
  headers: Record<string, string> = {},
): Request {
  return new Request(url, { headers });
}

describe("resolveEmbedParent", () => {
  it("uses a valid configured canonical origin", () => {
    const result = resolveEmbedParent(request(), {
      NODE_ENV: "production",
      CLIPFINDER_PUBLIC_ORIGIN: "https://clipfinder.example.com",
    });

    expect(result).toEqual({
      parentHost: "clipfinder.example.com",
      error: null,
      source: "configured",
    });
  });

  it("normalizes ports and paths in the configured origin", () => {
    expect(
      resolveEmbedParent(request(), {
        NODE_ENV: "production",
        CLIPFINDER_PUBLIC_ORIGIN: "https://ClipFinder.Example.com:8443/some/path",
      }).parentHost,
    ).toBe("clipfinder.example.com");
  });

  it("fails closed in production when no canonical origin is configured", () => {
    const result = resolveEmbedParent(
      request("https://evil.example/api/clips", {
        host: "evil.example",
        "x-forwarded-host": "evil.example",
      }),
      { NODE_ENV: "production" },
    );

    expect(result).toEqual({
      parentHost: null,
      error: "origin_not_configured",
      source: "none",
    });
  });

  it("ignores spoofed forwarded-host and host headers when configured", () => {
    const result = resolveEmbedParent(
      request("https://evil.example/api/clips", {
        host: "evil.example",
        "x-forwarded-host": "evil.example",
      }),
      {
        NODE_ENV: "production",
        CLIPFINDER_PUBLIC_ORIGIN: "https://clipfinder.example.com",
      },
    );

    expect(result.parentHost).toBe("clipfinder.example.com");
  });

  it("rejects malformed configured origins", () => {
    const invalidOrigins = [
      "not a url",
      "ftp://clipfinder.example.com",
      "https://user:pass@clipfinder.example.com",
      "https://bad_host.example.com",
      "https://-leading.example.com",
      "https://trailing-.example.com",
      "http://clipfinder.example.com",
      "https://[2001:db8::1]",
    ];

    for (const origin of invalidOrigins) {
      expect(
        resolveEmbedParent(request(), {
          NODE_ENV: "production",
          CLIPFINDER_PUBLIC_ORIGIN: origin,
        }),
      ).toMatchObject({
        parentHost: null,
        error: "origin_invalid",
        source: "configured",
      });
    }
  });

  it("allows localhost over HTTP and handles IPv6 loopback", () => {
    expect(
      resolveEmbedParent(request(), {
        NODE_ENV: "production",
        CLIPFINDER_PUBLIC_ORIGIN: "http://localhost:3100",
      }).parentHost,
    ).toBe("localhost");

    expect(
      resolveEmbedParent(request(), {
        NODE_ENV: "production",
        CLIPFINDER_PUBLIC_ORIGIN: "http://[::1]:3100",
      }).parentHost,
    ).toBe("localhost");
  });

  it("uses VERCEL_URL deliberately for preview deployments", () => {
    const result = resolveEmbedParent(request(), {
      NODE_ENV: "production",
      VERCEL_ENV: "preview",
      VERCEL_URL: "clipfinder-git-main-owner.vercel.app",
      CLIPFINDER_PUBLIC_ORIGIN: "https://clipfinder.example.com",
    });

    expect(result).toEqual({
      parentHost: "clipfinder-git-main-owner.vercel.app",
      error: null,
      source: "vercel-preview",
    });
  });

  it("falls back to the request hostname in development and ignores forwarded hosts", () => {
    const result = resolveEmbedParent(
      request("http://localhost:3000/api/clips", {
        host: "localhost:3000",
        "x-forwarded-host": "evil.example",
      }),
      { NODE_ENV: "development" },
    );

    expect(result).toEqual({
      parentHost: "localhost",
      error: null,
      source: "development",
    });
  });

  it("rejects an invalid preview URL", () => {
    const result = resolveEmbedParent(request(), {
      NODE_ENV: "production",
      VERCEL_ENV: "preview",
      VERCEL_URL: "bad_host",
    });

    expect(result).toEqual({
      parentHost: null,
      error: "origin_invalid",
      source: "vercel-preview",
    });
  });
});
