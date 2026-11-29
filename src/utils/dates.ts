import type { DatePreset } from "@/types/clip";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Local calendar date as an HTML date input value (YYYY-MM-DD). */
export function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Parse an HTML date input value as a local calendar date. */
export function fromDateInputValue(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/** Convert a date input value to a UTC ISO string, optionally at end of day. */
export function toUtcIso(value: string, endOfDay = false): string | null {
  const date = fromDateInputValue(value);
  if (!date) return null;
  if (endOfDay) {
    date.setHours(23, 59, 59, 999);
  } else {
    date.setHours(0, 0, 0, 0);
  }
  return date.toISOString();
}

export function getPresetRange(preset: Exclude<DatePreset, "custom">): {
  start: string;
  end: string;
} {
  const now = new Date();
  const end = toDateInputValue(now);
  const days = preset === "24h" ? 1 : preset === "7d" ? 7 : preset === "30d" ? 30 : 90;
  const start = toDateInputValue(new Date(now.getTime() - (days - 1) * DAY_MS));
  return { start, end };
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

export function formatViews(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}K`;
  }
  return String(value);
}

/** Stable UTC formatting for server rendering; swapped to local time after mount. */
export function formatDateForDisplay(iso: string, local: boolean): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat(local ? undefined : "en-US", {
    month: "short",
    day: "numeric",
    ...(local ? {} : { timeZone: "UTC" as const }),
  }).format(date);
}

export function formatDateForTitle(iso: string, local: boolean): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat(local ? undefined : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    ...(local ? {} : { timeZone: "UTC" as const }),
  }).format(date);
}
