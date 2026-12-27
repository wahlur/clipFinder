export interface Clip {
  /** Stable Twitch clip ID. */
  id: string;
  title: string;
  url: string;
  thumbnailUrl: string;
  /** Null when Twitch cannot provide an embeddable player URL. */
  embedUrl: string | null;
  viewCount: number;
  /** ISO-8601 UTC creation timestamp. */
  createdAt: string;
  /** Clip length in seconds. */
  duration: number;
  broadcasterId: string;
  /** The channel the clip belongs to. */
  broadcasterName: string;
  creatorId: string;
  /** The user who created the clip (different from the broadcaster). */
  creatorName: string;
}

export type DatePreset = "24h" | "7d" | "30d" | "90d" | "custom";

export type SortOption =
  | "top-weekly"
  | "newest"
  | "oldest"
  | "most-viewed"
  | "least-viewed"
  | "channel-asc"
  | "channel-desc"
  | "creator-asc"
  | "creator-desc";

export interface ChannelIssue {
  name: string;
  message: string;
}

export interface SearchMeta {
  queriedChannels: string[];
  failedChannels: ChannelIssue[];
  /** True when Twitch's pagination limits may have capped the results. */
  limited: boolean;
  /** True while the interface is showing bundled sample data. */
  isDemo: boolean;
  /** Extra context shown under the results heading, e.g. sample-data limits. */
  note: string | null;
}
