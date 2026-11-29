"use client";

import { AlertCircle, CalendarDays, Globe2 } from "lucide-react";
import type { DatePreset } from "@/types/clip";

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

export function DateRangePicker({
  start,
  end,
  preset,
  error,
  onPresetChange,
  onChange,
}: DateRangePickerProps) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <CalendarDays className="size-3.5 text-foreground" aria-hidden="true" />
        <h2 className="cf-label text-foreground">Date range</h2>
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
              onClick={() => onPresetChange(option.id)}
              className="cf-chip h-8 px-2.5 text-xs"
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="date-start"
            className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted"
          >
            Start
          </label>
          <input
            id="date-start"
            type="date"
            value={start}
            max={end || undefined}
            onChange={(event) => onChange("start", event.target.value)}
            className="cf-input h-10 px-2.5 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="date-end"
            className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted"
          >
            End
          </label>
          <input
            id="date-end"
            type="date"
            value={end}
            min={start || undefined}
            onChange={(event) => onChange("end", event.target.value)}
            className="cf-input h-10 px-2.5 text-sm"
          />
        </div>
      </div>

      <div className="mt-2 min-h-[18px] text-xs">
        {error ? (
          <p className="flex items-center gap-1.5 font-medium text-foreground" role="alert">
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            {error}
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-muted">
            <Globe2 className="size-3.5 shrink-0" aria-hidden="true" />
            Shown in your local timezone; Twitch queries use UTC.
          </p>
        )}
      </div>
    </div>
  );
}
