const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Custom ranges are capped at 90 inclusive calendar days. The extra day of
 * tolerance below accounts for local-time ISO bounds and end-of-day padding.
 */
export const MAX_RANGE_DAYS = 90;
const MAX_RANGE_SPAN_MS = (MAX_RANGE_DAYS + 1) * DAY_MS;

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/;

export class RangeValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RangeValidationError";
  }
}

export interface ResolvedRange {
  startedAt: string;
  endedAt: string;
}

function parseDateOnly(value: string): { year: number; month: number; day: number } | null {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

function parseIso(value: string): Date | null {
  if (!ISO_PATTERN.test(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseBoundary(value: string, endOfDay: boolean): Date | null {
  const dateOnly = parseDateOnly(value);
  if (dateOnly) {
    const utc = Date.UTC(dateOnly.year, dateOnly.month - 1, dateOnly.day);
    return new Date(endOfDay ? utc + DAY_MS - 1 : utc);
  }

  return parseIso(value);
}

/**
 * Converts user-facing date bounds into UTC ISO strings for Helix.
 *
 * Date-only end values include the whole final calendar day. Full ISO values
 * keep the instant supplied by the caller.
 */
export function resolveDateRange(startInput: string, endInput: string): ResolvedRange {
  const start = parseBoundary(startInput.trim(), false);
  const end = parseBoundary(endInput.trim(), true);

  if (!start || !end) {
    throw new RangeValidationError(
      "Enter a valid UTC start and end date, using YYYY-MM-DD or an ISO 8601 timestamp.",
    );
  }

  if (end.getTime() < start.getTime()) {
    throw new RangeValidationError("The end date must not be earlier than the start date.");
  }

  if (end.getTime() - start.getTime() >= MAX_RANGE_SPAN_MS) {
    throw new RangeValidationError(
      "Custom ranges are limited to 90 days to keep searches fast.",
    );
  }

  return { startedAt: start.toISOString(), endedAt: end.toISOString() };
}
