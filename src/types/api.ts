import type { Clip, SearchMeta } from "@/types/clip";

export type ChannelState = "ok" | "empty" | "invalid" | "failed" | "incomplete";

export interface ChannelSearchResult {
  /** Original channel text supplied by the user. */
  input: string;
  /** Helix broadcaster ID; null when the login could not be resolved. */
  id: string | null;
  /** Resolved Twitch login or display name where available. */
  name: string;
  state: ChannelState;
  message: string | null;
  /** Opaque cursor for this broadcaster's next page, or null. */
  cursor: string | null;
  hasMore: boolean;
  /** Number of clips returned for this page. */
  count: number;
}

export interface ClipsRequest {
  channels: string[];
  /** UTC ISO 8601 instant or YYYY-MM-DD calendar day. */
  start: string;
  /** UTC ISO 8601 instant or YYYY-MM-DD calendar day. */
  end: string;
  /** Broadcaster ID to next-page cursor. */
  cursors?: Record<string, string>;
  pageSize?: number;
}

export interface ClipsResponse {
  clips: Clip[];
  channels: ChannelSearchResult[];
  meta: SearchMeta;
  fetchedAt: string;
}

export interface ApiErrorIssue {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    issues?: ApiErrorIssue[];
  };
}
