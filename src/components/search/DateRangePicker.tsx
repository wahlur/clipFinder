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
  const [view, setView] = useState<YearMonth>(() => fallbackView(start, end));
  const [anchor, setAnchor] = useState<string | null>(null);
  const [hoverDate, setHoverDate] = useState<string | null>(null);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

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

    const calendar = calendarRef.current;
    if (!calendar) return;

    calendar.focus({ preventScroll: true });
    calendar.scrollIntoView({ block: "nearest", inline: "nearest" });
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
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="cf-label flex items-center gap-2 text-foreground">
          <span className="text-accent">02</span> / Date range
        </h2>
        <span className="border border-border bg-background px-2 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-muted">
          No limit
        </span>
      </div>

      <div
        className="flex flex-wrap gap-1.5"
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
              className="cf-chip h-8 px-2.5"
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="relative mt-4">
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
          className={`flex min-h-11 w-full items-center gap-2.5 border bg-surface px-3 py-2 text-left transition-colors hover:border-foreground ${
            error
              ? "border-danger"
              : open
                ? "border-accent"
                : "border-border-strong"
          }`}
        >
          <CalendarDays className="size-4 shrink-0 text-accent" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-[8px] font-medium uppercase tracking-[0.16em] text-muted">
              Start — End
            </span>
            <span className="block truncate text-[12px] font-medium text-foreground tabular-nums">
              {rangeLabel}
            </span>
          </span>
          <ChevronDown
            className={`size-3.5 shrink-0 text-muted transition-transform duration-150 ${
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
            className="absolute left-0 top-full z-50 mt-2 w-full border border-foreground bg-surface p-3 shadow-[6px_6px_0_var(--cf-hard-shadow)] outline-none sm:w-[360px]"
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
                className="flex size-8 shrink-0 items-center justify-center border border-border-strong bg-surface text-foreground transition-colors hover:border-accent hover:bg-accent-soft"
              >
                <ChevronLeft className="size-3.5" aria-hidden="true" />
              </button>

              <div className="flex min-w-0 items-center gap-1.5">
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
                  className="h-8 min-w-0 border border-border-strong bg-surface px-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-foreground outline-none focus-visible:border-accent"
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
                  className="h-8 border border-border-strong bg-surface px-1.5 font-mono text-[10px] font-medium tracking-[0.04em] text-foreground outline-none focus-visible:border-accent"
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
                className="flex size-8 shrink-0 items-center justify-center border border-border-strong bg-surface text-foreground transition-colors hover:border-accent hover:bg-accent-soft"
              >
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-1">
              {WEEKDAY_LABELS.map((label) => (
                <span
                  key={label}
                  className="py-1 text-center font-mono text-[9px] font-medium uppercase tracking-[0.08em] text-muted"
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
                      className="h-9 sm:h-10"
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
                  ? "border-foreground bg-accent-fill font-semibold text-accent-fill-fg"
                  : isInRange
                    ? "border-transparent bg-accent-soft text-foreground hover:border-accent"
                    : isToday
                      ? "border-accent bg-surface text-foreground hover:bg-surface-2"
                      : "border-transparent bg-transparent text-foreground hover:border-border-strong hover:bg-surface-2";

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
                    className={`flex h-9 w-full items-center justify-center border font-mono text-[11px] tabular-nums transition-colors focus-visible:outline-foreground sm:h-10 ${stateClass}`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-2.5">
              <span className="font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-muted">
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
                className="font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-accent underline-offset-2 hover:underline"
              >
                Today
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-3 min-h-[18px] text-[11px]">
        {error ? (
          <p
            id="date-range-error"
            className="flex items-center gap-1.5 font-medium text-danger"
            role="alert"
          >
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            {error}
          </p>
        ) : (
          <p id="date-range-hint" className="flex items-center gap-1.5 text-muted">
            <Globe2 className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
            Shown in your local timezone; Twitch queries use UTC.
          </p>
        )}
      </div>
    </div>
  );
}
