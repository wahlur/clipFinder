import { MAX_CLIPS_PER_PAGE } from "./config";
import { twitchGet, type TwitchRequestOptions } from "./client";

export interface TwitchClip {
  id: string;
  url: string;
  embed_url: string;
  broadcaster_id: string;
  broadcaster_name: string;
  creator_id: string;
  creator_name: string;
  title: string;
  view_count: number;
  created_at: string;
  thumbnail_url: string;
  duration: number;
}

export interface GetClipsParams {
  broadcasterId: string;
  startedAt: string;
  endedAt: string;
  first: number;
  after?: string | null;
}

export interface TwitchClipPage {
  clips: TwitchClip[];
  cursor: string | null;
}

function isTwitchClip(value: unknown): value is TwitchClip {
  if (!value || typeof value !== "object") return false;
  const clip = value as Record<string, unknown>;
  return (
    typeof clip.id === "string" &&
    clip.id.length > 0 &&
    typeof clip.broadcaster_id === "string" &&
    clip.broadcaster_id.length > 0 &&
    typeof clip.created_at === "string"
  );
}

/** Retrieves one cursor page of clips for a single broadcaster. */
export async function getClipsForBroadcaster(
  params: GetClipsParams,
  options: TwitchRequestOptions = {},
): Promise<TwitchClipPage> {
  const first = Math.min(Math.max(Math.trunc(params.first), 1), MAX_CLIPS_PER_PAGE);

  const page = await twitchGet<TwitchClip>(
    "/clips",
    {
      broadcaster_id: params.broadcasterId,
      started_at: params.startedAt,
      ended_at: params.endedAt,
      first,
      after: params.after ?? undefined,
    },
    options,
  );

  return {
    clips: page.data.filter(isTwitchClip),
    cursor: page.cursor,
  };
}
