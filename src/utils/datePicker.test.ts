import { describe, expect, it } from "vitest";
import {
  buildMonthCells,
  formatDisplayDate,
  formatRangeDisplay,
  getYearMonth,
  orderDateRange,
  shiftMonth,
} from "./datePicker";

describe("datePicker helpers", () => {
  it("builds a Monday-first 6×7 grid for a month", () => {
    // January 2026 starts on Thursday and has 31 days.
    const cells = buildMonthCells(2026, 0);

    expect(cells).toHaveLength(42);
    expect(cells.slice(0, 3)).toEqual([null, null, null]);
    expect(cells[3]).toEqual({ day: 1, dateKey: "2026-01-01" });
    expect(cells[33]).toEqual({ day: 31, dateKey: "2026-01-31" });
    expect(cells[34]).toBeNull();
  });

  it("handles a leap-year February and a Monday-start month", () => {
    // February 2024 starts on Thursday and has 29 days.
    const leap = buildMonthCells(2024, 1);
    expect(leap.filter(Boolean)).toHaveLength(29);
    expect(leap[31]).toEqual({ day: 29, dateKey: "2024-02-29" });
    expect(leap[32]).toBeNull();

    // June 2026 starts on Monday, so no leading blanks.
    const june = buildMonthCells(2026, 5);
    expect(june[0]).toEqual({ day: 1, dateKey: "2026-06-01" });
    expect(june[29]).toEqual({ day: 30, dateKey: "2026-06-30" });
    expect(june[30]).toBeNull();
  });

  it("shifts months across year boundaries in both directions", () => {
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth(2026, 5, 0)).toEqual({ year: 2026, month: 5 });
  });

  it("parses local year/month from a date key and rejects bad values", () => {
    expect(getYearMonth("2026-12-21")).toEqual({ year: 2026, month: 11 });
    expect(getYearMonth("2026-02-30")).toBeNull();
    expect(getYearMonth("")).toBeNull();
    expect(getYearMonth("not-a-date")).toBeNull();
  });

  it("orders first and second picks regardless of click order", () => {
    expect(orderDateRange("2026-01-05", "2026-01-12")).toEqual({
      start: "2026-01-05",
      end: "2026-01-12",
    });
    expect(orderDateRange("2026-01-12", "2026-01-05")).toEqual({
      start: "2026-01-05",
      end: "2026-01-12",
    });
    expect(orderDateRange("2026-01-05", "2026-01-05")).toEqual({
      start: "2026-01-05",
      end: "2026-01-05",
    });
  });

  it("formats dates and ranges for the single trigger box", () => {
    expect(formatDisplayDate("2026-12-21")).toBe("Dec 21, 2026");
    expect(formatDisplayDate("2026-02-30")).toBe("Select date");
    expect(formatRangeDisplay("2026-12-21", "2026-12-27")).toBe(
      "Dec 21, 2026 – Dec 27, 2026",
    );
    expect(formatRangeDisplay("", "")).toBe("Select start – end");
    expect(formatRangeDisplay("2026-12-21", "")).toBe(
      "Dec 21, 2026 – Select end",
    );
    expect(formatRangeDisplay("", "2026-12-27")).toBe(
      "Select start – Dec 27, 2026",
    );
  });
});
