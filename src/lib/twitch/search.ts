import type { ChannelSearchResult, ClipsResponse } from "@/types/api";
import type { ChannelIssue, Clip } from "@/types/clip";
import { extractUsername } from "@/utils/validation";
import { getClipsForBroadcaster, type TwitchClip } from "./clips";
import { DEFAULT_CLIPS_PER_PAGE } from "./config";
import { TwitchApiError, toChannelFailureMessage } from "./errors";
import { normalizeTwitchClip } from "./normalize";
import { getUsersByLogin, type TwitchUser } from "./users";

/** Maximum number of channels fetched in parallel. */
export const CHANNEL_CONCURRENCY = 3;

interface ChannelInput {
  input: string;
  login: string;
}

interface ResolvedChannel {
  entry: ChannelInput;
  user: TwitchUser;
}

interface PageSuccess {
  ok: true;
  entry: ChannelInput;
  user: TwitchUser;
  clips: TwitchClip[];
  cursor: string | null;
  hadCursor: boolean;
}

interface PageFailure {
  ok: false;
  entry: ChannelInput;
  user: TwitchUser;
  error: unknown;
  hadCursor: boolean;
  aborted: boolean;
}

export interface SearchClipsOptions {
  channels: string[];
  startedAt: string;
  endedAt: string;
  cursors?: Record<string, string>;
  pageSize?: number;
  parentHost?: string | null;
  signal?: AbortSignal;
}

/**
 * Runs limited-concurrency map while preserving result order.
 */
export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  mapper: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (items.length === 0) return [];

  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const workerCount = Math.min(Math.max(1, limit), items.length);

  const workers = Array.from({ length: workerCount }, async () => {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= items.length) return;
      results[index] = await mapper(items[index], index);
    }
  });

  await Promise.all(workers);
  return results;
}

/** Deduplicates raw inputs case-insensitively, preserving the original label. */
export function dedupeChannelInputs(channels: string[]): ChannelInput[] {
  const seen = new Set<string>();
  const entries: ChannelInput[] = [];

  for (const input of channels) {
    const login = extractUsername(input);
    if (!login) continue;

    const key = login.toLowerCase();
    if (seen.has(key)) continue;

    seen.add(key);
    entries.push({ input: input.trim(), login });
  }

  return entries;
}

function failedChannelNames(channels: ChannelSearchResult[]): ChannelIssue[] {
  return channels
    .filter((channel) => channel.state === "invalid" || channel.state === "failed")
    .map((channel) => ({
      name: channel.name,
      message: channel.message ?? "This channel could not be searched.",
    }));
}

function resultNote(channels: ChannelSearchResult[]): string | null {
  const invalid = channels.filter((channel) => channel.state === "invalid").length;
  const failed = channels.filter((channel) => channel.state === "failed").length;

  if (invalid > 0 && failed > 0) {
    return "Some channel names could not be resolved and some requests failed. Every successful channel is still shown.";
  }
  if (invalid > 0) {
    return "Some channel names could not be resolved on Twitch. Every successful channel is still shown.";
  }
  if (failed > 0) {
    return "Some channel requests failed. Every successful channel is still shown.";
  }
  return null;
}

function combineNotes(...notes: Array<string | null>): string | null {
  const present = notes.filter((note): note is string => Boolean(note));
  return present.length > 0 ? present.join(" ") : null;
}

/**
 * Resolves channels, retrieves one clip page per broadcaster with bounded
 * concurrency, and merges the results into a single normalized feed.
 */
export async function searchTwitchClips(
  options: SearchClipsOptions,
): Promise<ClipsResponse> {
  const entries = dedupeChannelInputs(options.channels);
  if (entries.length === 0) {
    throw new TwitchApiError("Add at least one Twitch channel to search.", {
      code: "upstream",
    });
  }

  const users = await getUsersByLogin(
    entries.map((entry) => entry.login),
    { signal: options.signal },
  );

  const resolved: ResolvedChannel[] = [];
  const channels: ChannelSearchResult[] = [];

  for (const entry of entries) {
    const user = users.get(entry.login.toLowerCase());

    if (!user) {
      channels.push({
        input: entry.input,
        id: null,
        name: entry.login,
        state: "invalid",
        message: "No Twitch channel matches this name.",
        cursor: null,
        hasMore: false,
        count: 0,
      });
      continue;
    }

    resolved.push({ entry, user });
  }

  const pageSize = Math.min(
    Math.max(Math.trunc(options.pageSize ?? DEFAULT_CLIPS_PER_PAGE), 1),
    100,
  );

  const pages = await mapWithConcurrency(
    resolved,
    CHANNEL_CONCURRENCY,
    async ({ entry, user }): Promise<PageSuccess | PageFailure> => {
      const cursor = options.cursors?.[user.id];
      const after = cursor && cursor.length > 0 ? cursor : null;

      if (options.signal?.aborted) {
        return {
          ok: false,
          entry,
          user,
          error: new TwitchApiError("The search was cancelled.", {
            code: "aborted",
          }),
          hadCursor: after !== null,
          aborted: true,
        };
      }

      try {
        const page = await getClipsForBroadcaster(
          {
            broadcasterId: user.id,
            startedAt: options.startedAt,
            endedAt: options.endedAt,
            first: pageSize,
            after,
          },
          { signal: options.signal },
        );

        return {
          ok: true,
          entry,
          user,
          clips: page.clips,
          cursor: page.cursor,
          hadCursor: after !== null,
        };
      } catch (error) {
        return {
          ok: false,
          entry,
          user,
          error,
          hadCursor: after !== null,
          aborted: options.signal?.aborted === true,
        };
      }
    },
  );

  const clipsById = new Map<string, Clip>();
  const resolvedFailures: PageFailure[] = [];

  for (const page of pages) {
    if (!page.ok) {
      resolvedFailures.push(page);

      channels.push({
        input: page.entry.input,
        id: page.user.id,
        name: page.user.display_name || page.user.login,
        state: "failed",
        message: toChannelFailureMessage(page.error),
        cursor: options.cursors?.[page.user.id] ?? null,
        hasMore: page.hadCursor,
        count: 0,
      });
      continue;
    }

    const normalized = page.clips.map((clip) =>
      normalizeTwitchClip(clip, { parentHost: options.parentHost ?? null }),
    );

    for (const clip of normalized) {
      if (!clipsById.has(clip.id)) clipsById.set(clip.id, clip);
    }

    const hasMore = page.cursor !== null;
    channels.push({
      input: page.entry.input,
      id: page.user.id,
      name: page.user.display_name || page.user.login,
      state: hasMore ? "incomplete" : normalized.length > 0 ? "ok" : "empty",
      message: null,
      cursor: page.cursor,
      hasMore,
      count: normalized.length,
    });
  }

  const aborted = pages.some((page) => !page.ok && page.aborted);

  if (resolved.length > 0 && resolvedFailures.length === resolved.length) {
    if (aborted) {
      throw new TwitchApiError("The search was cancelled.", { code: "aborted" });
    }

    throw new TwitchApiError(
      "Twitch could not return clips for any selected channel. Please try again shortly.",
      { code: "upstream" },
    );
  }

  const clips = Array.from(clipsById.values());
  const failedChannels = failedChannelNames(channels);

  return {
    clips,
    channels,
    meta: {
      queriedChannels: entries.map((entry) => entry.login),
      failedChannels,
      limited: channels.some((channel) => channel.hasMore) || aborted,
      isDemo: false,
      note: combineNotes(
        resultNote(channels),
        aborted
          ? "The search reached its time limit, so results may be incomplete."
          : null,
      ),
    },
    fetchedAt: new Date().toISOString(),
  };
}
