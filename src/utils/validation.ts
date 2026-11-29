import type { DatePreset } from "@/types/clip";
import { fromDateInputValue } from "./dates";

/** Twitch login names are 4-25 characters: letters, numbers and underscores. */
const USERNAME_PATTERN = /^[a-zA-Z0-9_]{4,25}$/;

export function extractUsername(raw: string): string {
  let value = raw.trim();
  if (!value) return "";

  // Accept a pasted Twitch URL and keep only the first path segment.
  const urlMatch = value.match(
    /(?:https?:\/\/)?(?:www\.)?twitch\.tv\/+([^/?#\s]+)/i,
  );
  if (urlMatch) {
    value = urlMatch[1];
  }

  value = value.replace(/^@/, "").replace(/\/+$/, "").trim();
  return value;
}

export function validateUsername(value: string): string | null {
  const username = extractUsername(value);
  if (!username) return "Enter a channel name or a Twitch channel URL.";
  if (!USERNAME_PATTERN.test(username)) {
    return "Use 4-25 letters, numbers or underscores.";
  }
  return null;
}

export function validateDateRange(
  start: string,
  end: string,
  preset: DatePreset,
): string | null {
  if (!start || !end) return "Choose both a start date and an end date.";
  const startDate = fromDateInputValue(start);
  const endDate = fromDateInputValue(end);
  if (!startDate || !endDate) return "Enter valid dates.";
  if (endDate.getTime() < startDate.getTime()) {
    return "The end date must not be earlier than the start date.";
  }
  if (preset === "custom" && endDate.getTime() - startDate.getTime() > 90 * 24 * 60 * 60 * 1000) {
    return "Custom ranges are limited to 90 days to keep searches fast.";
  }
  return null;
}
