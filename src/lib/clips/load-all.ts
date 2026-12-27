import type { ClipsRequest, ClipsResponse } from "@/types/api";
import { appendClipSession, nextPageRequest, type ClipSession } from "./session";

/** Safety ceiling per “Load all clips” click (100 clips per channel per page). */
export const MAX_LOAD_ALL_PAGES = 25;

export type LoadAllStopReason =
  | "complete"
  | "page-limit"
  | "no-progress"
  | "aborted";

export interface LoadAllPagesOptions {
  session: ClipSession;
  start: string;
  end: string;
  pageSize: number;
  maxPages?: number;
  signal?: AbortSignal;
  requestPage: (
    payload: ClipsRequest,
    signal?: AbortSignal,
  ) => Promise<ClipsResponse>;
  onPage?: (session: ClipSession, response: ClipsResponse) => void;
}

export interface LoadAllPagesResult {
  session: ClipSession;
  pagesLoaded: number;
  clipsAdded: number;
  failedChannels: string[];
  stopReason: LoadAllStopReason;
}

/**
 * Repeatedly requests the next clip page until every healthy channel's cursor
 * is exhausted. Each request includes only channels that still have a cursor,
 * so finished or failed channels are never restarted from page one. A
 * no-progress page stops the loop instead of spinning forever, and a page cap
 * keeps an accidental giant history from monopolizing the browser.
 */
export async function loadAllClipPages(
  options: LoadAllPagesOptions,
): Promise<LoadAllPagesResult> {
  const maxPages = Math.max(1, Math.trunc(options.maxPages ?? MAX_LOAD_ALL_PAGES));
  let current = options.session;
  let page = nextPageRequest(current.channels);
  let pagesLoaded = 0;
  let clipsAdded = 0;
  const failed = new Set<string>();

  if (options.signal?.aborted) {
    return {
      session: current,
      pagesLoaded,
      clipsAdded,
      failedChannels: [],
      stopReason: "aborted",
    };
  }

  if (Object.keys(page.cursors).length === 0) {
    return {
      session: current,
      pagesLoaded,
      clipsAdded,
      failedChannels: [],
      stopReason: "complete",
    };
  }

  while (Object.keys(page.cursors).length > 0) {
    if (pagesLoaded >= maxPages) {
      return {
        session: current,
        pagesLoaded,
        clipsAdded,
        failedChannels: Array.from(failed),
        stopReason: "page-limit",
      };
    }
    if (options.signal?.aborted) {
      return {
        session: current,
        pagesLoaded,
        clipsAdded,
        failedChannels: Array.from(failed),
        stopReason: "aborted",
      };
    }

    const response = await options.requestPage(
      {
        channels: page.channels,
        start: options.start,
        end: options.end,
        cursors: page.cursors,
        pageSize: options.pageSize,
      },
      options.signal,
    );

    const updated = appendClipSession(current, response);
    current = updated;
    pagesLoaded += 1;
    clipsAdded += updated.lastPageAdded;

    for (const failure of response.meta.failedChannels) {
      failed.add(failure.name);
    }

    const nextPage = nextPageRequest(updated.channels);
    options.onPage?.(updated, response);
    page = nextPage;

    if (updated.lastPageAdded === 0 && Object.keys(page.cursors).length > 0) {
      return {
        session: current,
        pagesLoaded,
        clipsAdded,
        failedChannels: Array.from(failed),
        stopReason: "no-progress",
      };
    }
  }

  return {
    session: current,
    pagesLoaded,
    clipsAdded,
    failedChannels: Array.from(failed),
    stopReason: "complete",
  };
}
