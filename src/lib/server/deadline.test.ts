import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SEARCH_DEADLINE_MS,
  createSearchDeadline,
  getSearchDeadlineMs,
} from "./deadline";

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe("search deadline", () => {
  it("reads a bounded deadline override", () => {
    expect(getSearchDeadlineMs({})).toBe(DEFAULT_SEARCH_DEADLINE_MS);
    expect(getSearchDeadlineMs({ CLIPFINDER_SEARCH_DEADLINE_MS: "20000" })).toBe(
      20_000,
    );
    expect(getSearchDeadlineMs({ CLIPFINDER_SEARCH_DEADLINE_MS: "0" })).toBe(
      DEFAULT_SEARCH_DEADLINE_MS,
    );
    expect(getSearchDeadlineMs({ CLIPFINDER_SEARCH_DEADLINE_MS: "999999" })).toBe(
      25_000,
    );
  });

  it("aborts when the deadline expires", async () => {
    const requestSignal = new AbortController().signal;
    const deadline = createSearchDeadline(requestSignal, 10);

    expect(deadline.signal.aborted).toBe(false);
    await wait(25);

    expect(deadline.signal.aborted).toBe(true);
    expect(deadline.reason).toBe("deadline");

    deadline.dispose();
  });

  it("aborts when the incoming request aborts", () => {
    const controller = new AbortController();
    const deadline = createSearchDeadline(controller.signal, 1_000);

    controller.abort();

    expect(deadline.signal.aborted).toBe(true);
    expect(deadline.reason).toBe("client");

    deadline.dispose();
  });

  it("preserves an already-aborted request signal", () => {
    const controller = new AbortController();
    controller.abort();

    const deadline = createSearchDeadline(controller.signal, 1_000);

    expect(deadline.signal.aborted).toBe(true);
    expect(deadline.reason).toBe("client");

    deadline.dispose();
  });

  it("clears the timer and listener on dispose", async () => {
    const controller = new AbortController();
    const removeListener = vi.spyOn(controller.signal, "removeEventListener");
    const deadline = createSearchDeadline(controller.signal, 10);

    deadline.dispose();
    await wait(25);

    expect(deadline.signal.aborted).toBe(false);
    expect(removeListener).toHaveBeenCalled();
  });
});
