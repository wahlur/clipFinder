"use client";

import { AlertCircle, Globe2 } from "lucide-react";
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
              onClick={() => onPresetChange(option.id)}
              className="cf-chip h-8 px-2.5"
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="date-start"
            className="mb-1.5 block font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-muted"
          >
            Start
          </label>
          <input
            id="date-start"
            type="date"
            value={start}
            max={end || undefined}
            onChange={(event) => onChange("start", event.target.value)}
            className="cf-input h-11 px-2.5 text-xs"
          />
        </div>
        <div>
          <label
            htmlFor="date-end"
            className="mb-1.5 block font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-muted"
          >
            End
          </label>
          <input
            id="date-end"
            type="date"
            value={end}
            min={start || undefined}
            onChange={(event) => onChange("end", event.target.value)}
            className="cf-input h-11 px-2.5 text-xs"
          />
        </div>
      </div>

      <div className="mt-3 min-h-[18px] text-[11px]">
        {error ? (
          <p className="flex items-center gap-1.5 font-medium text-danger" role="alert">
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            {error}
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-muted">
            <Globe2 className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
            Shown in your local timezone; Twitch queries use UTC.
          </p>
        )}
      </div>
    </div>
  );
}
