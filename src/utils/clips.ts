import type { ChannelSearchResult, ChannelState } from "@/types/api";
import type { Clip, SortOption } from "@/types/clip";

/**
 * Local-only clip management helpers.
 *
 * Everything in this module operates on already retrieved clips: sorting,
 * filtering, channel grouping, selection lookups, and channel summaries never
 * perform network requests.
 */

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

export const SORT_LABELS: Record<SortOption, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  "most-viewed": "Most viewed",
  "least-viewed": "Least viewed",
  "channel-asc": "Channel name A–Z",
  "channel-desc": "Channel name Z–A",
  "creator-asc": "Clip creator A–Z",
  "creator-desc": "Clip creator Z–A",
};

function parseTimestamp(value: string | null | undefined): number {
  if (!value) return 0;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : 0;
}

/**
 * Case-insensitive name comparison with a consistent missing-value policy:
 * blank names always sort after named entries in both directions.
 */
function compareNames(
  a: string | null | undefined,
  b: string | null | undefined,
  direction: 1 | -1 = 1,
): number {
  const left = (a ?? "").trim();
  const right = (b ?? "").trim();

  if (!left && !right) return 0;
  if (!left) return 1;
  if (!right) return -1;

  return direction * collator.compare(left, right);
}

interface DecoratedClip {
  clip: Clip;
  index: number;
  time: number;
}

function compareDecorated(
  a: DecoratedClip,
  b: DecoratedClip,
  sort: SortOption,
): number {
  const left = a.clip;
  const right = b.clip;

  switch (sort) {
    case "newest":
      return b.time - a.time;
    case "oldest":
      return a.time - b.time;
    case "most-viewed":
      return b.clip.viewCount - a.clip.viewCount || b.time - a.time;
    case "least-viewed":
      return a.clip.viewCount - b.clip.viewCount || b.time - a.time;
    case "channel-asc":
      return (
        compareNames(left.broadcasterName, right.broadcasterName) ||
        b.time - a.time
      );
    case "channel-desc":
      return (
        compareNames(left.broadcasterName, right.broadcasterName, -1) ||
        b.time - a.time
      );
    case "creator-asc":
      return (
        compareNames(left.creatorName, right.creatorName) || b.time - a.time
      );
    case "creator-desc":
      return (
        compareNames(left.creatorName, right.creatorName, -1) ||
        b.time - a.time
      );
    default:
      return b.time - a.time;
  }
}

/**
 * Sorts a copy of the clips. The original array is never mutated.
 *
 * Clips are decorated with their parsed timestamp and original index so the
 * comparator parses each date once and ties keep their previous order, which
 * makes sorting stable even when every key matches.
 */
export function sortClips(clips: readonly Clip[], sort: SortOption): Clip[] {
  if (clips.length < 2) return [...clips];

  const decorated: DecoratedClip[] = clips.map((clip, index) => ({
    clip,
    index,
    time: parseTimestamp(clip.createdAt),
  }));

  decorated.sort(
    (a, b) => compareDecorated(a, b, sort) || a.index - b.index,
  );

  return decorated.map((entry) => entry.clip);
}

/** Filters loaded clips by broadcaster ID. Empty selection shows nothing. */
export function filterClipsByChannel(
  clips: readonly Clip[],
  activeChannelIds: readonly string[],
): Clip[] {
  if (activeChannelIds.length === 0) return [];
  const active = new Set(activeChannelIds);
  return clips.filter((clip) => active.has(clip.broadcasterId));
}

/** Filter first, then sort. Both steps are local and never refetch. */
export function filterAndSortClips(
  clips: readonly Clip[],
  activeChannelIds: readonly string[],
  sort: SortOption,
): Clip[] {
  return sortClips(filterClipsByChannel(clips, activeChannelIds), sort);
}

/** Stable identity for a channel: Twitch broadcaster ID first, normalized name second. */
export function broadcasterGroupKey(clip: Clip): string {
  const broadcasterId = clip.broadcasterId.trim();
  if (broadcasterId) return `id:${broadcasterId}`;

  const name = clip.broadcasterName.trim().toLowerCase();
  return name ? `name:${name}` : "name:unknown";
}

export interface BroadcasterGroup {
  key: string;
  broadcasterId: string | null;
  broadcasterName: string;
  clips: Clip[];
}

/**
 * Groups clips by the channel/streamer they belong to (the broadcaster).
 *
 * Clips with the same Twitch broadcaster ID stay together even if the display
 * name changed. Clips without an ID fall back to a case-insensitive name key,
 * so identical display names and missing names group predictably.
 */
export function groupClipsByBroadcaster(
  clips: readonly Clip[],
): BroadcasterGroup[] {
  const groups = new Map<string, BroadcasterGroup>();

  for (const clip of clips) {
    const key = broadcasterGroupKey(clip);
    const displayName = clip.broadcasterName.trim() || "Unknown channel";
    const existing = groups.get(key);

    if (!existing) {
      groups.set(key, {
        key,
        broadcasterId: clip.broadcasterId.trim() || null,
        broadcasterName: displayName,
        clips: [clip],
      });
      continue;
    }

    if (
      existing.broadcasterName === "Unknown channel" &&
      displayName !== "Unknown channel"
    ) {
      existing.broadcasterName = displayName;
    }
    existing.clips.push(clip);
  }

  return Array.from(groups.values());
}

/** Immutable collapse toggle keyed by creator group key. */
export function toggleCollapsedGroup(
  collapsed: ReadonlySet<string>,
  key: string,
): Set<string> {
  const next = new Set(collapsed);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next;
}

/** Resolves selected clip IDs to clips without dropping hidden selections. */
export function collectSelectedClips(
  clips: readonly Clip[],
  selectedIds: ReadonlySet<string>,
): Clip[] {
  return clips.filter((clip) => selectedIds.has(clip.id));
}

export interface ChannelSummary {
  key: string;
  id: string | null;
  name: string;
  /** Clips currently loaded from this channel across all retrieved pages. */
  loadedCount: number;
  /** Latest server state, adjusted so a later empty page cannot erase history. */
  state: ChannelState;
  hasMore: boolean;
  message: string | null;
}

/**
 * Combines server channel state with the clips actually loaded on the client.
 * Failed and unresolved channels stay visible even though they returned none.
 */
export function summarizeChannels(
  channels: readonly ChannelSearchResult[],
  clips: readonly Clip[],
): ChannelSummary[] {
  const counts = new Map<string, number>();
  for (const clip of clips) {
    counts.set(clip.broadcasterId, (counts.get(clip.broadcasterId) ?? 0) + 1);
  }

  return channels
    .map((channel): ChannelSummary => {
      const loadedCount = channel.id ? counts.get(channel.id) ?? 0 : 0;
      const state: ChannelState =
        channel.state === "empty" && loadedCount > 0 ? "ok" : channel.state;

      return {
        key: channel.id
          ? `id:${channel.id}`
          : `input:${channel.input.trim().toLowerCase()}`,
        id: channel.id,
        name: channel.name || channel.input,
        loadedCount,
        state,
        hasMore: channel.hasMore,
        message: channel.message,
      };
    })
    .sort((a, b) => compareNames(a.name, b.name));
}
