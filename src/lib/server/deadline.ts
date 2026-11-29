import "server-only";

export type DeadlineReason = "client" | "deadline";

export interface SearchDeadline {
  readonly signal: AbortSignal;
  readonly reason: DeadlineReason | null;
  dispose(): void;
}

export const DEFAULT_SEARCH_DEADLINE_MS = 15_000;
const MAX_SEARCH_DEADLINE_MS = 25_000;

export interface DeadlineEnv {
  [key: string]: string | undefined;
  CLIPFINDER_SEARCH_DEADLINE_MS?: string;
}

export function getSearchDeadlineMs(env: DeadlineEnv = process.env): number {
  const parsed = Number(env.CLIPFINDER_SEARCH_DEADLINE_MS);
  if (Number.isFinite(parsed) && parsed >= 1) {
    return Math.min(Math.trunc(parsed), MAX_SEARCH_DEADLINE_MS);
  }
  return DEFAULT_SEARCH_DEADLINE_MS;
}

/**
 * Combines the incoming request signal with an overall search deadline.
 *
 * The first abort wins. `reason` distinguishes a client disconnect from the
 * deadline so the route can return the correct response. Call `dispose()` in a
 * `finally` block to clear the timer and listener.
 */
export function createSearchDeadline(
  requestSignal: AbortSignal,
  timeoutMs: number,
): SearchDeadline {
  const controller = new AbortController();
  let reason: DeadlineReason | null = null;

  const abort = (next: DeadlineReason) => {
    if (reason !== null) return;
    reason = next;
    controller.abort(
      new DOMException(
        next === "deadline" ? "Search deadline reached" : "Request aborted",
        "AbortError",
      ),
    );
  };

  if (requestSignal.aborted) abort("client");

  const onAbort = () => abort("client");
  requestSignal.addEventListener("abort", onAbort, { once: true });

  const timer = setTimeout(() => abort("deadline"), Math.max(1, timeoutMs));
  (timer as unknown as { unref?: () => void }).unref?.();

  return {
    signal: controller.signal,
    get reason() {
      return reason;
    },
    dispose() {
      clearTimeout(timer);
      requestSignal.removeEventListener("abort", onAbort);
    },
  };
}
