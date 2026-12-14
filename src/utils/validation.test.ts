import { describe, expect, it } from "vitest";
import { validateDateRange } from "./validation";

describe("validateDateRange", () => {
  it("accepts ranges longer than 90 days", () => {
    expect(validateDateRange("2020-01-01", "2026-01-01")).toBeNull();
  });

  it("accepts a single-day range", () => {
    expect(validateDateRange("2026-01-01", "2026-01-01")).toBeNull();
  });

  it("rejects reversed dates", () => {
    expect(validateDateRange("2026-02-01", "2026-01-01")).toBe(
      "The end date must not be earlier than the start date.",
    );
  });

  it("rejects missing or impossible dates", () => {
    expect(validateDateRange("", "2026-01-01")).toBe(
      "Choose both a start date and an end date.",
    );
    expect(validateDateRange("2026-02-30", "2026-03-01")).toBe(
      "Enter valid dates.",
    );
  });
});
