"use client";

import { useMemo, useSyncExternalStore } from "react";
import { formatDateForDisplay, formatDateForTitle } from "@/utils/dates";

interface LocalDateProps {
  iso: string;
  /** "short" shows e.g. "Nov 21"; "full" includes the time. */
  variant?: "short" | "full";
  className?: string;
}

const subscribe = () => () => {};

/**
 * True on the client after hydration, false during SSR. Using an external
 * store avoids a state-setting effect while still switching to local time.
 */
function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

/**
 * Renders a stable UTC date during SSR, then switches to the visitor's local
 * timezone after hydration. This avoids hydration mismatches while still
 * presenting dates in local time.
 */
export function LocalDate({ iso, variant = "short", className }: LocalDateProps) {
  const isClient = useIsClient();

  const parts = useMemo(
    () => ({
      label:
        variant === "full"
          ? formatDateForTitle(iso, isClient)
          : formatDateForDisplay(iso, isClient),
      title: formatDateForTitle(iso, isClient),
    }),
    [iso, isClient, variant],
  );

  return (
    <time
      dateTime={iso}
      title={parts.title}
      suppressHydrationWarning
      className={className}
    >
      {parts.label}
    </time>
  );
}
