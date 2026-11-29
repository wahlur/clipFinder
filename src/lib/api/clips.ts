import type { ApiErrorResponse, ClipsRequest, ClipsResponse } from "@/types/api";

export class ClipsRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "ClipsRequestError";
    this.status = status;
    this.code = code;
  }
}

function isClipsResponse(value: unknown): value is ClipsResponse {
  if (!value || typeof value !== "object") return false;
  const body = value as Partial<ClipsResponse>;
  return (
    Array.isArray(body.clips) &&
    Array.isArray(body.channels) &&
    typeof body.meta === "object" &&
    body.meta !== null &&
    typeof body.fetchedAt === "string"
  );
}

/** Calls the internal clip-search route and normalizes failures for the UI. */
export async function requestClips(
  payload: ClipsRequest,
  signal?: AbortSignal,
): Promise<ClipsResponse> {
  let response: Response;
  try {
    response = await fetch("/api/clips", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;

    throw new ClipsRequestError(
      "Could not reach the clip search service. Check your connection and try again.",
      0,
      "network_error",
    );
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const errorBody = body as Partial<ApiErrorResponse> | null;
    const message =
      typeof errorBody?.error?.message === "string" && errorBody.error.message.length > 0
        ? errorBody.error.message
        : "The clip search failed. Please try again.";

    throw new ClipsRequestError(
      message,
      response.status,
      typeof errorBody?.error?.code === "string" ? errorBody.error.code : "unknown_error",
    );
  }

  if (!isClipsResponse(body)) {
    throw new ClipsRequestError(
      "The clip search returned an unexpected response.",
      response.status,
      "invalid_response",
    );
  }

  return body;
}
