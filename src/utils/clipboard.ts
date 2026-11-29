/**
 * Browser-only clipboard helpers for exporting standard Twitch clip URLs.
 *
 * Nothing here touches the network: the utility accepts already loaded clip
 * URLs, normalizes them, removes duplicates, and writes one URL per line to the
 * user's clipboard. Callers keep their selection and filter state untouched.
 */

export type ClipboardFailure =
  | "empty"
  | "unavailable"
  | "insecure"
  | "denied"
  | "failed";

export interface ClipboardCopyResult {
  ok: boolean;
  /** Number of unique, valid clip URLs in the copied text. */
  count: number;
  /** Newline-separated URL list, useful for messages or a manual fallback. */
  text: string;
  code: ClipboardFailure | "copied";
}

export interface ClipboardWriter {
  writeText(text: string): Promise<void>;
}

export type CopyScope = "selected" | "loaded";

const CLIP_HOSTS = new Set(["twitch.tv", "www.twitch.tv", "clips.twitch.tv", "m.twitch.tv"]);

function isPublicTwitchClipUrl(url: URL): boolean {
  if (url.protocol !== "https:") return false;
  if (url.username || url.password || url.port) return false;

  const host = url.hostname.toLowerCase();
  if (!CLIP_HOSTS.has(host)) return false;

  const segments = url.pathname.split("/").filter(Boolean);

  // Legacy short form: https://clips.twitch.tv/ClipSlug
  if (host === "clips.twitch.tv") return segments.length === 1;

  // Standard forms: https://www.twitch.tv/channel/clip/ClipSlug
  // and https://www.twitch.tv/clip/ClipSlug
  return (
    (segments.length === 3 && segments[1] === "clip") ||
    (segments.length === 2 && segments[0] === "clip")
  );
}

/** Returns a canonical HTTPS Twitch clip URL, or null for anything else. */
export function normalizeClipUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    if (!isPublicTwitchClipUrl(url)) return null;

    // Drop tracking queries, fragments, and a trailing slash so the same clip
    // always produces the same export line.
    url.search = "";
    url.hash = "";
    url.pathname = url.pathname.replace(/\/+$/, "");
    return url.toString();
  } catch {
    return null;
  }
}

/** Normalizes, deduplicates, and preserves the original order of clip URLs. */
export function collectClipUrls(values: readonly unknown[]): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];

  for (const value of values) {
    const normalized = normalizeClipUrl(value);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    urls.push(normalized);
  }

  return urls;
}

/** Builds the exact clipboard payload: one unique URL per line. */
export function buildClipboardText(values: readonly unknown[]): string {
  return collectClipUrls(values).join("\n");
}

function defaultClipboard(): ClipboardWriter | null {
  if (typeof navigator === "undefined") return null;
  const clipboard = navigator.clipboard;
  if (!clipboard || typeof clipboard.writeText !== "function") return null;
  return clipboard;
}

function isInsecureContext(): boolean {
  if (typeof window === "undefined") return false;
  return window.isSecureContext === false;
}

/**
 * Copies clip URLs to the clipboard.
 *
 * A result is only successful after `writeText` resolves. Duplicate and
 * non-Twitch values are removed before writing, and an empty input never
 * touches the clipboard.
 */
export async function copyClipUrls(
  values: readonly unknown[],
  options: { clipboard?: ClipboardWriter | null } = {},
): Promise<ClipboardCopyResult> {
  const urls = collectClipUrls(values);
  const text = urls.join("\n");

  if (urls.length === 0) {
    return { ok: false, count: 0, text, code: "empty" };
  }

  if (options.clipboard === undefined && isInsecureContext()) {
    return { ok: false, count: urls.length, text, code: "insecure" };
  }

  const clipboard =
    options.clipboard === undefined ? defaultClipboard() : options.clipboard;

  if (!clipboard || typeof clipboard.writeText !== "function") {
    return { ok: false, count: urls.length, text, code: "unavailable" };
  }

  try {
    await clipboard.writeText(text);
    return { ok: true, count: urls.length, text, code: "copied" };
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    if (name === "NotAllowedError" || name === "SecurityError") {
      return { ok: false, count: urls.length, text, code: "denied" };
    }
    return { ok: false, count: urls.length, text, code: "failed" };
  }
}

export function clipboardErrorMessage(
  code: ClipboardFailure | "copied",
  scope: CopyScope,
): string {
  switch (code) {
    case "empty":
      return scope === "selected"
        ? "Select clips before copying."
        : "No clip URLs are loaded to copy.";
    case "unavailable":
      return "Clipboard access unavailable. Please allow clipboard permissions and try again.";
    case "insecure":
      return "Clipboard access requires HTTPS or localhost. Open ClipFinder over a secure connection and try again.";
    case "denied":
      return "Clipboard access was blocked. Allow clipboard permissions and try again.";
    case "failed":
      return "The clip URLs could not be copied. Please try again.";
    default:
      return "";
  }
}

export function clipboardSuccessMessage(
  count: number,
  scope: CopyScope,
): string {
  const noun = count === 1 ? "clip URL" : "clip URLs";
  return scope === "loaded"
    ? `${count} loaded ${noun} copied.`
    : `${count} ${noun} copied.`;
}
