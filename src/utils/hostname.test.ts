import { describe, expect, it } from "vitest";
import { normalizeHostname } from "./hostname";

describe("normalizeHostname", () => {
  it("normalizes valid DNS names", () => {
    expect(normalizeHostname("Example.COM")).toBe("example.com");
    expect(normalizeHostname("example.com:443")).toBe("example.com");
    expect(normalizeHostname("example.com.")).toBe("example.com");
    expect(normalizeHostname("sub-domain.example.co.uk")).toBe(
      "sub-domain.example.co.uk",
    );
    expect(normalizeHostname("127.0.0.1")).toBe("127.0.0.1");
  });

  it("keeps localhost and IPv6 loopback usable", () => {
    expect(normalizeHostname("localhost")).toBe("localhost");
    expect(normalizeHostname("localhost:3000")).toBe("localhost");
    expect(normalizeHostname("[::1]")).toBe("localhost");
    expect(normalizeHostname("[::1]:3000")).toBe("localhost");
  });

  it("rejects malformed, unsafe, and non-DNS values", () => {
    const invalid = [
      null,
      undefined,
      "",
      " ",
      "bad_host.example.com",
      "-leading.example.com",
      "trailing-.example.com",
      "double..dot.example.com",
      "example",
      "example.com:3000:4000",
      "2001:db8::1",
      "[2001:db8::1]",
      "https://example.com",
      "user@example.com",
    ];

    for (const value of invalid) {
      expect(normalizeHostname(value)).toBeNull();
    }
  });
});
