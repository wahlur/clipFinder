import type { Clip } from "@/types/clip";
import { normalizeHostname } from "@/utils/hostname";
import type { TwitchClip } from "./clips";

const THUMBNAIL_WIDTH = 480;
const THUMBNAIL_HEIGHT = 270;

function isTwitchUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    return (
      url.hostname === "twitch.tv" ||
      url.hostname === "www.twitch.tv" ||
      url.hostname === "clips.twitch.tv" ||
      url.hostname === "player.twitch.tv" ||
      url.hostname.endsWith(".twitch.tv") ||
      url.hostname === "jtvnw.net" ||
      url.hostname.endsWith(".jtvnw.net")
    );
  } catch {
    return false;
  }
}

/** Strips ports and rejects values that cannot be a Twitch embed parent. */
export function sanitizeEmbedParent(host: string | null | undefined): string | null {
  return normalizeHostname(host);
}

function buildThumbnailUrl(value: string): string {
  const url = value.trim();
  if (!url || !isTwitchUrl(url)) return "";
  return url
    .replaceAll("%{width}", String(THUMBNAIL_WIDTH))
    .replaceAll("%{height}", String(THUMBNAIL_HEIGHT));
}

function buildClipUrl(raw: TwitchClip): string {
  if (isTwitchUrl(raw.url)) return raw.url;
  const channel = encodeURIComponent(raw.broadcaster_name || "clip");
  return `https://www.twitch.tv/${channel}/clip/${encodeURIComponent(raw.id)}`;
}

function buildEmbedUrl(raw: TwitchClip, parentHost: string | null): string | null {
  const candidate =
    raw.embed_url && isTwitchUrl(raw.embed_url)
      ? raw.embed_url
      : `https://clips.twitch.tv/embed?clip=${encodeURIComponent(raw.id)}`;

  const parent = sanitizeEmbedParent(parentHost);
  if (!parent) return null;

  try {
    const url = new URL(candidate);
    url.searchParams.set("parent", parent);
    return url.toString();
  } catch {
    return null;
  }
}

function safeTimestamp(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date(0).toISOString() : date.toISOString();
}

/** Maps a Helix clip into the app's stable Clip shape. */
export function normalizeTwitchClip(
  raw: TwitchClip,
  options: { parentHost?: string | null } = {},
): Clip {
  return {
    id: raw.id,
    title: raw.title?.trim() || "Untitled clip",
    url: buildClipUrl(raw),
    thumbnailUrl: buildThumbnailUrl(raw.thumbnail_url ?? ""),
    embedUrl: buildEmbedUrl(raw, options.parentHost ?? null),
    viewCount:
      typeof raw.view_count === "number" && Number.isFinite(raw.view_count)
        ? Math.max(0, Math.trunc(raw.view_count))
        : 0,
    createdAt: safeTimestamp(raw.created_at),
    duration:
      typeof raw.duration === "number" && Number.isFinite(raw.duration)
        ? Math.max(0, Math.round(raw.duration))
        : 0,
    broadcasterId: raw.broadcaster_id,
    broadcasterName: raw.broadcaster_name?.trim() || "Unknown channel",
    creatorId: typeof raw.creator_id === "string" ? raw.creator_id : "",
    creatorName: raw.creator_name?.trim() || "Unknown creator",
  };
}
