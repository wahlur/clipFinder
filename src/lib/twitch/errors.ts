export type TwitchErrorCode =
  | "aborted"
  | "forbidden"
  | "invalid_response"
  | "network"
  | "not_found"
  | "rate_limited"
  | "timeout"
  | "unauthorized"
  | "upstream";

export interface TwitchApiErrorOptions {
  code?: TwitchErrorCode;
  status?: number;
  retryable?: boolean;
  retryAfterMs?: number | null;
  cause?: unknown;
}

/**
 * Normalized error for every Twitch request.
 *
 * Messages are written by this project, never copied from a request URL or a
 * credential-bearing payload, so they are safe to surface to the browser.
 */
export class TwitchApiError extends Error {
  readonly code: TwitchErrorCode;
  readonly status: number | null;
  readonly retryable: boolean;
  readonly retryAfterMs: number | null;

  constructor(message: string, options: TwitchApiErrorOptions = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "TwitchApiError";
    this.code = options.code ?? "upstream";
    this.status = options.status ?? null;
    this.retryable = options.retryable ?? false;
    this.retryAfterMs = options.retryAfterMs ?? null;
  }
}

/** Short, user-facing text for a per-channel failure. */
export function toChannelFailureMessage(error: unknown): string {
  if (error instanceof TwitchApiError) {
    switch (error.code) {
      case "aborted":
        return "The search was cancelled before this channel finished.";
      case "timeout":
        return "Twitch did not respond in time.";
      case "rate_limited":
        return "Twitch rate-limited this channel's request.";
      case "unauthorized":
      case "forbidden":
        return "Twitch rejected the server credentials.";
      case "not_found":
        return "This channel could not be found on Twitch.";
      case "network":
        return "Twitch could not be reached.";
      case "invalid_response":
        return "Twitch returned an unreadable response.";
      default:
        return "Twitch could not return this channel's clips.";
    }
  }
  return "Twitch could not return this channel's clips.";
}

export function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === "AbortError") ||
    (error instanceof Error && error.name === "AbortError")
  );
}
