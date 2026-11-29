import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildClipboardText,
  clipboardErrorMessage,
  clipboardSuccessMessage,
  collectClipUrls,
  copyClipUrls,
  normalizeClipUrl,
  type ClipboardWriter,
} from "./clipboard";

const ONE = "https://www.twitch.tv/alpha/clip/ClipOne";
const TWO = "https://www.twitch.tv/beta/clip/ClipTwo";
const THREE = "https://clips.twitch.tv/ClipThree";

function writer(
  implementation: (text: string) => Promise<void> = async () => {},
): ClipboardWriter & { writeText: ReturnType<typeof vi.fn> } {
  return { writeText: vi.fn(implementation) };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("clip URL normalization", () => {
  it("accepts standard and legacy public Twitch clip URLs", () => {
    expect(normalizeClipUrl(`  ${ONE}  `)).toBe(ONE);
    expect(normalizeClipUrl(THREE)).toBe(THREE);
    expect(normalizeClipUrl("https://twitch.tv/alpha/clip/ClipOne")).toBe(
      "https://twitch.tv/alpha/clip/ClipOne",
    );
    expect(normalizeClipUrl("https://m.twitch.tv/alpha/clip/ClipOne")).toBe(
      "https://m.twitch.tv/alpha/clip/ClipOne",
    );
  });

  it("strips tracking queries, fragments, and trailing slashes", () => {
    expect(normalizeClipUrl(`${ONE}?tt_content=clip`)).toBe(ONE);
    expect(normalizeClipUrl(`${ONE}#player`)).toBe(ONE);
    expect(normalizeClipUrl(`${ONE}/`)).toBe(ONE);
    expect(
      collectClipUrls([ONE, `${ONE}?ref=twitch`, `${ONE}/`, THREE]),
    ).toEqual([ONE, THREE]);
  });

  it("rejects empty, malformed, insecure, and non-Twitch values", () => {
    expect(normalizeClipUrl("")).toBeNull();
    expect(normalizeClipUrl("   ")).toBeNull();
    expect(normalizeClipUrl(null)).toBeNull();
    expect(normalizeClipUrl(42)).toBeNull();
    expect(normalizeClipUrl("not a url")).toBeNull();
    expect(normalizeClipUrl("http://www.twitch.tv/alpha/clip/ClipOne")).toBeNull();
    expect(normalizeClipUrl("https://example.com/alpha/clip/ClipOne")).toBeNull();
    expect(normalizeClipUrl("https://www.twitch.tv/dashboard")).toBeNull();
    expect(normalizeClipUrl("https://www.twitch.tv/videos/123")).toBeNull();
    expect(normalizeClipUrl("javascript:alert(1)")).toBeNull();
  });

  it("cleans duplicates while preserving the original order", () => {
    expect(collectClipUrls([ONE, TWO, ONE, "", THREE, TWO, null])).toEqual([
      ONE,
      TWO,
      THREE,
    ]);
  });

  it("builds one URL per line with no blank lines", () => {
    expect(buildClipboardText([ONE, TWO, ONE, THREE])).toBe(
      `${ONE}\n${TWO}\n${THREE}`,
    );
    expect(buildClipboardText([])).toBe("");
  });
});

describe("copyClipUrls", () => {
  it("copies one clip URL", async () => {
    const clipboard = writer();

    const result = await copyClipUrls([ONE], { clipboard });

    expect(result).toMatchObject({ ok: true, count: 1, text: ONE, code: "copied" });
    expect(clipboard.writeText).toHaveBeenCalledOnce();
    expect(clipboard.writeText).toHaveBeenCalledWith(ONE);
  });

  it("copies multiple unique URLs and reports the unique count", async () => {
    const clipboard = writer();

    const result = await copyClipUrls([ONE, TWO, ONE, THREE, TWO], { clipboard });

    expect(result.ok).toBe(true);
    expect(result.count).toBe(3);
    expect(result.text).toBe(`${ONE}\n${TWO}\n${THREE}`);
    expect(clipboard.writeText).toHaveBeenCalledWith(result.text);
  });

  it("never touches the clipboard when there are no valid URLs", async () => {
    const clipboard = writer();

    const result = await copyClipUrls(["", "not a url", null], { clipboard });

    expect(result).toMatchObject({ ok: false, count: 0, text: "", code: "empty" });
    expect(clipboard.writeText).not.toHaveBeenCalled();
  });

  it("does not mutate the caller's URL array", async () => {
    const input = [ONE, TWO, ONE];
    const snapshot = [...input];
    const clipboard = writer();

    await copyClipUrls(input, { clipboard });

    expect(input).toEqual(snapshot);
  });

  it("reports clipboard denial without claiming success", async () => {
    const denied = new Error("denied");
    denied.name = "NotAllowedError";
    const clipboard = writer(async () => {
      throw denied;
    });

    const result = await copyClipUrls([ONE], { clipboard });

    expect(result).toMatchObject({ ok: false, count: 1, code: "denied" });
  });

  it("reports a security error as denied", async () => {
    const blocked = new Error("blocked");
    blocked.name = "SecurityError";
    const clipboard = writer(async () => {
      throw blocked;
    });

    const result = await copyClipUrls([ONE], { clipboard });

    expect(result.code).toBe("denied");
    expect(result.ok).toBe(false);
  });

  it("reports unexpected clipboard failures", async () => {
    const clipboard = writer(async () => {
      throw new Error("boom");
    });

    const result = await copyClipUrls([ONE], { clipboard });

    expect(result).toMatchObject({ ok: false, count: 1, code: "failed" });
  });

  it("reports an unavailable clipboard API", async () => {
    const result = await copyClipUrls([ONE], { clipboard: null });

    expect(result).toMatchObject({ ok: false, count: 1, code: "unavailable" });
  });

  it("reports an insecure browser context before writing", async () => {
    vi.stubGlobal("window", { isSecureContext: false });

    const result = await copyClipUrls([ONE]);

    expect(result).toMatchObject({ ok: false, count: 1, code: "insecure" });
  });
});

describe("clipboard messages", () => {
  it("reports the unique count for selected and loaded copies", () => {
    expect(clipboardSuccessMessage(1, "selected")).toBe("1 clip URL copied.");
    expect(clipboardSuccessMessage(12, "selected")).toBe("12 clip URLs copied.");
    expect(clipboardSuccessMessage(1, "loaded")).toBe("1 loaded clip URL copied.");
    expect(clipboardSuccessMessage(48, "loaded")).toBe(
      "48 loaded clip URLs copied.",
    );
  });

  it("explains empty, unavailable, insecure, denied, and failed copies", () => {
    expect(clipboardErrorMessage("empty", "selected")).toBe(
      "Select clips before copying.",
    );
    expect(clipboardErrorMessage("empty", "loaded")).toBe(
      "No clip URLs are loaded to copy.",
    );
    expect(clipboardErrorMessage("unavailable", "selected")).toMatch(
      /clipboard access unavailable/i,
    );
    expect(clipboardErrorMessage("insecure", "selected")).toMatch(
      /https or localhost/i,
    );
    expect(clipboardErrorMessage("denied", "selected")).toMatch(
      /permissions/i,
    );
    expect(clipboardErrorMessage("failed", "selected")).toMatch(/could not/i);
  });
});
