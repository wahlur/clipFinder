import { fromDateInputValue, toDateInputValue } from "./dates";

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const SHORT_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const WEEKDAY_LABELS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export interface YearMonth {
  year: number;
  month: number;
}

export interface MonthCell {
  day: number;
  dateKey: string;
}

/** Local year/month for a YYYY-MM-DD value, or null when unusable. */
export function getYearMonth(value: string): YearMonth | null {
  const date = fromDateInputValue(value);
  if (!date) return null;
  return { year: date.getFullYear(), month: date.getMonth() };
}

/** Shifts a 0-indexed month by any positive or negative offset. */
export function shiftMonth(
  year: number,
  month: number,
  delta: number,
): YearMonth {
  const date = new Date(year, month + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

/**
 * Builds a fixed 6×7 Monday-first calendar grid. Leading/trailing cells outside
 * the month are null so the grid height stays stable between months.
 */
export function buildMonthCells(
  year: number,
  month: number,
): Array<MonthCell | null> {
  const first = new Date(year, month, 1);
  const leading = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<MonthCell | null> = [];

  for (let index = 0; index < leading; index += 1) cells.push(null);

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      day,
      dateKey: toDateInputValue(new Date(year, month, day)),
    });
  }

  while (cells.length < 42) cells.push(null);
  return cells;
}

/** Orders two YYYY-MM-DD picks into an inclusive start/end pair. */
export function orderDateRange(a: string, b: string): {
  start: string;
  end: string;
} {
  return a <= b ? { start: a, end: b } : { start: b, end: a };
}

/** Human-readable date for the range trigger, e.g. `Dec 21, 2026`. */
export function formatDisplayDate(value: string): string {
  const date = fromDateInputValue(value);
  if (!date) return "Select date";
  return `${SHORT_MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatRangeDisplay(start: string, end: string): string {
  if (start && end) {
    return `${formatDisplayDate(start)} – ${formatDisplayDate(end)}`;
  }
  if (start) return `${formatDisplayDate(start)} – Select end`;
  if (end) return `Select start – ${formatDisplayDate(end)}`;
  return "Select start – end";
}
