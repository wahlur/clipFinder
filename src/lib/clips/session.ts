import type { ChannelSearchResult, ClipsResponse } from "@/types/api";
import type { Clip, SearchMeta } from "@/types/clip";

/**
 * Client-side search session.
 *
 * A session is created for exactly one Twitch search and only grows through
 * explicit page merges. Creating a new session is how the interface guarantees
 * that results, cursors, and channel state from an older search cannot leak
 * into a newer one.
 */
export interface ClipSession {
  clips: Clip[];
  channels: ChannelSearchResult[];
  meta: SearchMeta;
  /** Clips added by the most recent merge; the initial page reports its size. */
  lastPageAdded: number;
}

export const EMPTY_SEARCH_META: SearchMeta = {
  queriedChannels: [],
  failedChannels: [],
  limited: false,
  isDemo: false,
  note: null,
};

export const EMPTY_CLIP_SESSION: ClipSession = {
  clips: [],
  channels: [],
  meta: EMPTY_SEARCH_META,
  lastPageAdded: 0,
};

function channelKey(channel: ChannelSearchResult): string {
  return channel.id
    ? `id:${channel.id}`
    : `input:${channel.input.trim().toLowerCase()}`;
}

function dedupeClips(clips: readonly Clip[]): Clip[] {
  const seen = new Set<string>();
  const unique: Clip[] = [];

  for (const clip of clips) {
    if (seen.has(clip.id)) continue;
    seen.add(clip.id);
    unique.push(clip);
  }

  return unique;
}

function dedupeChannels(
  channels: readonly ChannelSearchResult[],
): ChannelSearchResult[] {
  const seen = new Set<string>();
  const unique: ChannelSearchResult[] = [];

  for (const channel of channels) {
    const key = channelKey(channel);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(channel);
  }

  return unique;
}

/** Server state for the latest page is authoritative; cursors are derived. */
function deriveMeta(meta: SearchMeta, channels: ChannelSearchResult[]): SearchMeta {
  const failedChannels = channels
    .filter((channel) => channel.state === "invalid" || channel.state === "failed")
    .map((channel) => ({
      name: channel.name,
      message:
        channel.message ??
        (channel.state === "invalid"
          ? "No Twitch channel matches this name."
          : "Twitch could not return this channel's clips."),
    }));

  return {
    ...meta,
    failedChannels,
    limited: channels.some((channel) => channel.hasMore),
    isDemo: false,
  };
}

/** Builds the initial session for a brand-new search. */
export function createClipSession(response: ClipsResponse): ClipSession {
  const clips = dedupeClips(response.clips);
  const channels = dedupeChannels(response.channels);

  return {
    clips,
    channels,
    meta: deriveMeta(response.meta, channels),
    lastPageAdded: clips.length,
  };
}

/**
 * Merges one pagination response into the existing session.
 *
 * Existing clips keep their order, new clips append, duplicates are dropped,
 * and channel entries update in place. Unresolved channels from the first
 * search are preserved because pagination responses omit them.
 */
export function appendClipSession(
  session: ClipSession,
  response: ClipsResponse,
): ClipSession {
  const existingIds = new Set(session.clips.map((clip) => clip.id));
  const additions: Clip[] = [];

  for (const clip of response.clips) {
    if (existingIds.has(clip.id)) continue;
    existingIds.add(clip.id);
    additions.push(clip);
  }

  const clips =
    additions.length > 0 ? [...session.clips, ...additions] : session.clips;

  const merged = new Map(
    session.channels.map((channel) => [channelKey(channel), channel]),
  );
  for (const channel of response.channels) {
    merged.set(channelKey(channel), channel);
  }
  const channels = Array.from(merged.values());

  return {
    clips,
    channels,
    meta: deriveMeta(session.meta, channels),
    lastPageAdded: additions.length,
  };
}

/** Broadcaster ID → cursor for every channel that reported another page. */
export function nextCursors(
  channels: readonly ChannelSearchResult[],
): Record<string, string> {
  const cursors: Record<string, string> = {};

  for (const channel of channels) {
    if (channel.id && channel.hasMore && channel.cursor) {
      cursors[channel.id] = channel.cursor;
    }
  }

  return cursors;
}

export interface NextPageRequest {
  /** Original inputs for channels that still have another page. */
  channels: string[];
  /** Broadcaster ID → cursor for exactly those channels. */
  cursors: Record<string, string>;
}

/**
 * Builds the next pagination payload using only channels that still have a
 * cursor. Sending finished, failed, or invalid channels would make Twitch
 * restart them from their first page and endlessly re-return known clips.
 */
export function nextPageRequest(
  channels: readonly ChannelSearchResult[],
): NextPageRequest {
  const inputs: string[] = [];
  const cursors: Record<string, string> = {};

  for (const channel of channels) {
    if (!channel.id || !channel.hasMore || !channel.cursor) continue;
    if (channel.state === "failed" || channel.state === "invalid") continue;
    if (channel.id in cursors) continue;

    inputs.push(channel.input);
    cursors[channel.id] = channel.cursor;
  }

  return { channels: inputs, cursors };
}
