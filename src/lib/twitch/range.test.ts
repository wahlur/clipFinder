import { describe, expect, it } from "vitest";
import { RangeValidationError, resolveDateRange } from "./range";

describe("resolveDateRange", () => {
  it("includes the whole final calendar day for date-only input", () => {
    expect(resolveDateRange("2026-01-01", "2026-01-01")).toEqual({
      startedAt: "2026-01-01T00:00:00.000Z",
      endedAt: "2026-01-01T23:59:59.999Z",
    });
  });

  it("preserves explicit UTC instants", () => {
    expect(
      resolveDateRange("2026-01-01T05:00:00+05:00", "2026-01-02T00:00:00.000Z"),
    ).toEqual({
      startedAt: "2026-01-01T00:00:00.000Z",
      endedAt: "2026-01-02T00:00:00.000Z",
    });
  });

  it("allows a 90-day custom range but rejects anything longer", () => {
    expect(() => resolveDateRange("2026-01-01", "2026-04-01")).not.toThrow();
    expect(() => resolveDateRange("2026-01-01", "2026-04-02")).toThrow(
      RangeValidationError,
    );
  });

  it("rejects reversed and impossible dates", () => {
    expect(() => resolveDateRange("2026-02-01", "2026-01-01")).toThrow(
      /end date must not be earlier/i,
    );
    expect(() => resolveDateRange("2026-02-30", "2026-03-01")).toThrow(
      /valid UTC start and end date/i,
    );
  });
});
