import { z } from "zod";
import type { ApiErrorIssue, ClipsResponse } from "@/types/api";
import {
  DEFAULT_CLIPS_PER_PAGE,
  MAX_CHANNELS,
  TwitchConfigError,
} from "@/lib/twitch/config";
import { TwitchApiError } from "@/lib/twitch/errors";
import { RangeValidationError, resolveDateRange } from "@/lib/twitch/range";
import { dedupeChannelInputs, searchTwitchClips } from "@/lib/twitch/search";
import { extractUsername, validateUsername } from "@/utils/validation";
import { createSearchDeadline, getSearchDeadlineMs } from "@/lib/server/deadline";
import { resolveEmbedParent } from "@/lib/server/origin";
import { readBoundedJson } from "@/lib/server/request-body";
import {
  buildSearchCacheKey,
  getCachedSearch,
  isCacheableSearchResponse,
  setCachedSearch,
  tryAcquireSearchSlot,
} from "@/lib/server/search-controls";

const MAX_CURSOR_LENGTH = 1_024;

const requestSchema = z
  .object({
    channels: z.array(z.string().trim().min(1).max(512)).min(1).max(MAX_CHANNELS),
    start: z.string().trim().min(1).max(64),
    end: z.string().trim().min(1).max(64),
    cursors: z
      .record(z.string().min(1).max(64), z.string().min(1).max(MAX_CURSOR_LENGTH))
      .optional(),
    pageSize: z.number().int().min(1).max(100).optional(),
  })
  .strict();

function errorResponse(
  status: number,
  code: string,
  message: string,
  issues?: ApiErrorIssue[],
  headers?: Record<string, string>,
): Response {
  return Response.json(
    { error: { code, message, ...(issues && issues.length > 0 ? { issues } : {}) } },
    {
      status,
      headers: { "Cache-Control": "no-store", ...headers },
    },
  );
}

function zodIssues(error: z.ZodError): ApiErrorIssue[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join(".") : "body",
    message: issue.message,
  }));
}

function isJsonContentType(value: string | null): boolean {
  if (!value) return false;
  const mediaType = value.split(";", 1)[0]?.trim().toLowerCase();
  return mediaType === "application/json";
}

function isCrossSiteRequest(request: Request): boolean {
  return request.headers.get("sec-fetch-site") === "cross-site";
}

export async function POST(request: Request): Promise<Response> {
  if (isCrossSiteRequest(request)) {
    return errorResponse(
      403,
      "cross_site_request",
      "Cross-site search requests are not allowed.",
    );
  }

  if (!isJsonContentType(request.headers.get("content-type"))) {
    return errorResponse(
      415,
      "unsupported_media_type",
      "Send the search payload as application/json.",
    );
  }

  if (request.signal.aborted) {
    return errorResponse(408, "request_aborted", "The request was cancelled.");
  }

  const body = await readBoundedJson(request);
  if (request.signal.aborted) {
    return errorResponse(408, "request_aborted", "The request was cancelled.");
  }
  if (!body.ok) {
    return errorResponse(body.status, body.code, body.message);
  }

  const parsed = requestSchema.safeParse(body.value);
  if (!parsed.success) {
    return errorResponse(
      400,
      "invalid_request",
      "The search request is invalid.",
      zodIssues(parsed.error),
    );
  }

  const issues: ApiErrorIssue[] = [];
  const seen = new Set<string>();

  parsed.data.channels.forEach((raw, index) => {
    const username = extractUsername(raw);
    const validation = validateUsername(raw);

    if (validation) {
      issues.push({ field: `channels.${index}`, message: validation });
      return;
    }

    const key = username.toLowerCase();
    if (seen.has(key)) {
      issues.push({
        field: `channels.${index}`,
        message: "This channel is already in the list.",
      });
      return;
    }

    seen.add(key);
  });

  if (issues.length > 0) {
    return errorResponse(
      400,
      "invalid_request",
      "Fix the highlighted fields before searching.",
      issues,
    );
  }

  const entries = dedupeChannelInputs(parsed.data.channels);
  if (entries.length === 0) {
    return errorResponse(
      400,
      "invalid_request",
      "Add at least one Twitch channel to search.",
    );
  }

  let range: { startedAt: string; endedAt: string };
  try {
    range = resolveDateRange(parsed.data.start, parsed.data.end);
  } catch (error) {
    if (error instanceof RangeValidationError) {
      return errorResponse(400, "invalid_range", error.message);
    }
    throw error;
  }

  const origin = resolveEmbedParent(request);
  if (origin.error === "origin_not_configured") {
    return errorResponse(
      503,
      "origin_not_configured",
      "The server's public origin is not configured. Set CLIPFINDER_PUBLIC_ORIGIN.",
    );
  }
  if (origin.error === "origin_invalid") {
    return errorResponse(
      503,
      "origin_invalid",
      "CLIPFINDER_PUBLIC_ORIGIN must be a valid HTTPS origin.",
    );
  }

  const pageSize = Math.min(
    Math.max(
      Math.trunc(parsed.data.pageSize ?? DEFAULT_CLIPS_PER_PAGE),
      1,
    ),
    100,
  );
  const isFirstPage =
    !parsed.data.cursors || Object.keys(parsed.data.cursors).length === 0;
  const cacheKey = buildSearchCacheKey({
    channels: entries.map((entry) => entry.login),
    startedAt: range.startedAt,
    endedAt: range.endedAt,
    cursors: parsed.data.cursors,
    pageSize,
  });

  if (isFirstPage) {
    const cached = getCachedSearch(cacheKey);
    if (cached) {
      return Response.json(cached, {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-ClipFinder-Cache": "hit",
        },
      });
    }
  }

  const release = tryAcquireSearchSlot();
  if (!release) {
    return errorResponse(
      503,
      "server_busy",
      "The server is busy. Please try again shortly.",
      undefined,
      { "Retry-After": "1" },
    );
  }

  const deadline = createSearchDeadline(request.signal, getSearchDeadlineMs());

  try {
    const result = await searchTwitchClips({
      channels: parsed.data.channels,
      startedAt: range.startedAt,
      endedAt: range.endedAt,
      cursors: parsed.data.cursors,
      pageSize,
      parentHost: origin.parentHost,
      signal: deadline.signal,
    });

    if (
      isFirstPage &&
      !deadline.signal.aborted &&
      isCacheableSearchResponse(result)
    ) {
      setCachedSearch(cacheKey, result);
    }

    const responseBody: ClipsResponse = {
      clips: result.clips,
      channels: result.channels,
      meta: result.meta,
      fetchedAt: result.fetchedAt,
    };

    return Response.json(responseBody, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof TwitchConfigError) {
      return errorResponse(503, "not_configured", error.message);
    }

    if (error instanceof TwitchApiError) {
      if (error.code === "aborted") {
        if (deadline.reason === "client" || request.signal.aborted) {
          return errorResponse(408, "request_aborted", "The request was cancelled.");
        }

        return errorResponse(
          504,
          "search_timeout",
          "The search took too long. Try a smaller date range or fewer channels.",
        );
      }

      if (error.code === "timeout") {
        return errorResponse(
          504,
          "upstream_timeout",
          "Twitch did not respond in time. Please try again.",
        );
      }

      if (error.code === "rate_limited") {
        return errorResponse(
          503,
          "rate_limited",
          "Twitch is rate-limiting requests right now. Please try again shortly.",
        );
      }

      if (error.code === "unauthorized" || error.code === "forbidden") {
        return errorResponse(
          502,
          "upstream_auth",
          "Twitch rejected the server credentials. Check TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET.",
        );
      }

      if (error.code === "network") {
        return errorResponse(
          502,
          "upstream_unreachable",
          "Could not reach Twitch. Please try again shortly.",
        );
      }

      return errorResponse(
        502,
        "upstream_error",
        error.code === "not_found"
          ? "Twitch could not find the requested resources."
          : error.message,
      );
    }

    console.error(
      "[api/clips] Unexpected search failure:",
      error instanceof Error ? error.name : "unknown error",
    );

    return errorResponse(
      500,
      "internal_error",
      "The clip search failed unexpectedly. Please try again.",
    );
  } finally {
    deadline.dispose();
    release();
  }
}
