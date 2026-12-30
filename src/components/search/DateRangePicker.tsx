"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertCircle,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Globe2,
} from "lucide-react";
import type { DatePreset } from "@/types/clip";
import { toDateInputValue } from "@/utils/dates";
import {
  MONTH_NAMES,
  WEEKDAY_LABELS,
  buildMonthCells,
  formatRangeDisplay,
  getYearMonth,
  orderDateRange,
  shiftMonth,
  type YearMonth,
} from "@/utils/datePicker";

interface DateRangePickerProps {
  start: string;
  end: string;
  preset: DatePreset;
  error: string | null;
  onPresetChange: (preset: DatePreset) => void;
  onChange: (field: "start" | "end", value: string) => void;
}

const PRESETS: Array<{ id: DatePreset; label: string }> = [
  { id: "24h", label: "24h" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "90d", label: "90 days" },
  { id: "custom", label: "Custom" },
];

const DAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

function fallbackView(start: string, end: string): YearMonth {
  const parsed = getYearMonth(start) ?? getYearMonth(end);
  if (parsed) return parsed;
  const today = new Date();
  return { year: today.getFullYear(), month: today.getMonth() };
}

export function DateRangePicker({
  start,
  end,
  preset,
  error,
  onPresetChange,
  onChange,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<"above" | "below">("below");
  const [view, setView] = useState<YearMonth>(() => fallbackView(start, end));
  const [anchor, setAnchor] = useState<string | null>(null);
  const [hoverDate, setHoverDate] = useState<string | null>(null);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  const updatePlacement = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const tray = document.querySelector<HTMLElement>(
      '[aria-label="Clip URL export"]',
    );
    const bottomLimit = tray
      ? Math.min(window.innerHeight, tray.getBoundingClientRect().top)
      : window.innerHeight;
    const needed = calendarRef.current?.offsetHeight ?? 424;
    const spaceBelow = bottomLimit - rect.bottom - 8;
    const spaceAbove = rect.top - 72;

    setPlacement(
      spaceBelow >= needed || spaceBelow >= spaceAbove ? "below" : "above",
    );
  }, []);

  const closeCalendar = useCallback((returnFocus: boolean) => {
    setOpen(false);
    setAnchor(null);
    setHoverDate(null);
    if (returnFocus) {
      window.requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        closeCalendar(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeCalendar(true);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeCalendar, open]);

  useEffect(() => {
    if (!open) return;

    updatePlacement();
    window.addEventListener("resize", updatePlacement);
    window.addEventListener("scroll", updatePlacement, true);
    return () => {
      window.removeEventListener("resize", updatePlacement);
      window.removeEventListener("scroll", updatePlacement, true);
    };
  }, [open, updatePlacement]);

  useEffect(() => {
    if (!open) return;

    const calendar = calendarRef.current;
    if (!calendar) return;

    calendar.focus({ preventScroll: true });
  }, [open]);

  const cells = useMemo(
    () => buildMonthCells(view.year, view.month),
    [view.year, view.month],
  );

  const todayKey = toDateInputValue(new Date());
  const today = new Date();
  const currentYear = today.getFullYear();
  const startYear = Math.min(
    2010,
    currentYear,
    view.year,
    getYearMonth(start)?.year ?? view.year,
    getYearMonth(end)?.year ?? view.year,
  );
  const endYear = Math.max(currentYear + 1, view.year);
  const years = useMemo(
    () =>
      Array.from({ length: endYear - startYear + 1 }, (_, index) => startYear + index),
    [endYear, startYear],
  );

  const preview = anchor
    ? orderDateRange(anchor, hoverDate ?? anchor)
    : start || end
      ? orderDateRange(start || end, end || start)
      : { start: "", end: "" };

  const openCalendar = () => {
    setView(fallbackView(start, end));
    setAnchor(null);
    setHoverDate(null);
    updatePlacement();
    setOpen(true);
  };

  const handleTriggerClick = () => {
    if (open) closeCalendar(false);
    else openCalendar();
  };

  const handlePresetClick = (presetId: DatePreset) => {
    setOpen(false);
    setAnchor(null);
    setHoverDate(null);
    onPresetChange(presetId);
  };

  const handleDayClick = (dateKey: string) => {
    if (anchor === null) {
      setAnchor(dateKey);
      setHoverDate(null);
      onChange("start", dateKey);
      onChange("end", dateKey);
      return;
    }

    const ordered = orderDateRange(anchor, dateKey);
    onChange("start", ordered.start);
    onChange("end", ordered.end);
    closeCalendar(true);
  };

  const rangeLabel = formatRangeDisplay(start, end);

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onBlur={(event) => {
        if (
          open &&
          !event.currentTarget.contains(event.relatedTarget as Node | null)
        ) {
          closeCalendar(false);
        }
      }}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-[13px] font-medium text-foreground">Date range</h2>
        <span className="text-xs text-muted">No limit</span>
      </div>

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Date range presets"
      >
        {PRESETS.map((option) => {
          const active = preset === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => handlePresetClick(option.id)}
              className="cf-chip h-8 px-3 text-xs"
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="relative mt-3">
        <button
          ref={triggerRef}
          id="date-range-trigger"
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? "date-range-calendar" : undefined}
          aria-describedby={error ? "date-range-error" : "date-range-hint"}
          title={rangeLabel}
          onClick={handleTriggerClick}
          className={`flex min-h-11 w-full items-center gap-3 rounded-lg border bg-surface px-3 py-2 text-left transition-colors ${
            error
              ? "border-danger"
              : open
                ? "border-border-strong bg-surface-2"
                : "border-border-strong hover:bg-surface-2"
          }`}
        >
          <CalendarDays className="text-muted" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-muted">Start — End</span>
            <span className="block truncate text-[13px] font-medium text-foreground tabular-nums">
              {rangeLabel}
            </span>
          </span>
          <ChevronDown
            className={`text-muted transition-transform duration-150 ${
              open ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        {open ? (
          <div
            ref={calendarRef}
            id="date-range-calendar"
            role="dialog"
            aria-label="Choose date range"
            tabIndex={-1}
            className={`animate-enter absolute left-0 z-50 w-full rounded-xl border border-border-strong bg-surface p-4 shadow-[0_16px_40px_rgb(0_0_0_/_0.45)] outline-none ${
              placement === "above" ? "bottom-full mb-2" : "top-full mt-2"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => {
                  setView((current) =>
                    shiftMonth(current.year, current.month, -1),
                  );
                  setHoverDate(null);
                }}
                className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
              >
                <ChevronLeft aria-hidden="true" />
              </button>

              <div className="flex min-w-0 items-center gap-2">
                <select
                  aria-label="Month"
                  value={view.month}
                  onChange={(event) => {
                    setView((current) => ({
                      ...current,
                      month: Number(event.target.value),
                    }));
                    setHoverDate(null);
                  }}
                  className="h-9 min-w-0 rounded-lg border border-border-strong bg-surface-2 px-2 text-xs text-foreground outline-none focus-visible:border-accent"
                >
                  {MONTH_NAMES.map((month, index) => (
                    <option key={month} value={index}>
                      {month}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Year"
                  value={view.year}
                  onChange={(event) => {
                    setView((current) => ({
                      ...current,
                      year: Number(event.target.value),
                    }));
                    setHoverDate(null);
                  }}
                  className="h-9 rounded-lg border border-border-strong bg-surface-2 px-2 text-xs text-foreground outline-none focus-visible:border-accent"
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                aria-label="Next month"
                onClick={() => {
                  setView((current) =>
                    shiftMonth(current.year, current.month, 1),
                  );
                  setHoverDate(null);
                }}
                className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
              >
                <ChevronRight aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1">
              {WEEKDAY_LABELS.map((label) => (
                <span
                  key={label}
                  className="py-1 text-center text-xs text-muted"
                >
                  {label}
                </span>
              ))}
            </div>

            <div
              className="mt-1 grid grid-cols-7 gap-1"
              onMouseLeave={() => setHoverDate(null)}
            >
              {cells.map((cell, index) => {
                if (!cell) {
                  return (
                    <span
                      key={`blank-${index}`}
                      aria-hidden="true"
                      className="h-10"
                    />
                  );
                }

                const isStart =
                  preview.start !== "" && cell.dateKey === preview.start;
                const isEnd = preview.end !== "" && cell.dateKey === preview.end;
                const isEndpoint = isStart || isEnd;
                const isInRange =
                  preview.start !== "" &&
                  preview.end !== "" &&
                  cell.dateKey > preview.start &&
                  cell.dateKey < preview.end;
                const isToday = cell.dateKey === todayKey;

                const dayDate = new Date(view.year, view.month, cell.day);
                const fullLabel = DAY_FORMATTER.format(dayDate);
                const suffix = isEndpoint
                  ? isStart && isEnd
                    ? " (selected date)"
                    : isStart
                      ? " (start date)"
                      : " (end date)"
                  : isInRange
                    ? " (in selected range)"
                    : "";

                const stateClass = isEndpoint
                  ? "border-accent-fill bg-accent-fill font-medium text-accent-fill-fg focus-visible:outline-foreground"
                  : isInRange
                    ? "border-transparent bg-accent-soft text-foreground hover:border-border-strong"
                    : isToday
                      ? "border-border-strong bg-surface-2 text-foreground hover:bg-surface-3"
                      : "border-transparent text-foreground hover:bg-surface-2";

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    aria-label={`${fullLabel}${suffix}`}
                    aria-pressed={isEndpoint}
                    aria-current={isToday ? "date" : undefined}
                    onClick={() => handleDayClick(cell.dateKey)}
                    onMouseEnter={() => {
                      if (anchor) setHoverDate(cell.dateKey);
                    }}
                    onFocus={() => {
                      if (anchor) setHoverDate(cell.dateKey);
                    }}
                    className={`flex h-10 w-full items-center justify-center rounded-lg border text-[13px] tabular-nums transition-colors ${stateClass}`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
              <span className="text-xs text-muted">
                {anchor ? "Pick an end date" : "Pick a start date"}
              </span>
              <button
                type="button"
                aria-label="Jump to current month"
                onClick={() => {
                  const now = new Date();
                  setView({ year: now.getFullYear(), month: now.getMonth() });
                  setHoverDate(null);
                }}
                className="text-xs font-medium text-foreground transition-colors hover:text-accent"
              >
                Today
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-2 min-h-4 text-xs">
        {error ? (
          <p
            id="date-range-error"
            className="flex items-center gap-1.5 text-danger"
            role="alert"
          >
            <AlertCircle aria-hidden="true" />
            {error}
          </p>
        ) : (
          <p id="date-range-hint" className="flex items-center gap-1.5 text-muted">
            <Globe2 aria-hidden="true" />
            Shown in your local timezone; Twitch queries use UTC.
          </p>
        )}
      </div>
    </div>
  );
}
