"use client";

import {
  AlertTriangle,
  CheckSquare,
  Database,
  Layers,
  Loader2,
  Search,
  UserRound,
} from "lucide-react";
import type { DatePreset } from "@/types/clip";
import { ChannelList } from "./ChannelList";
import { DateRangePicker } from "./DateRangePicker";

interface SearchPanelProps {
  channels: string[];
  channelErrors: Record<number, string>;
  canAddChannel: boolean;
  dateRange: { start: string; end: string };
  preset: DatePreset;
  dateError: string | null;
  formError: string | null;
  searching: boolean;
  onChannelChange: (index: number, value: string) => void;
  onAddChannel: () => void;
  onRemoveChannel: (index: number) => void;
  onPresetChange: (preset: DatePreset) => void;
  onDateChange: (field: "start" | "end", value: string) => void;
  onSearch: () => void;
}

const FEATURES = [
  { icon: Layers, label: "9 channels per search" },
  { icon: UserRound, label: "No login required" },
  { icon: CheckSquare, label: "Batch selection" },
];

const COVERAGE = [
  { label: "Channels", value: "Up to 9" },
  { label: "Source", value: "Twitch Helix" },
  { label: "Window", value: "24h — any date" },
  { label: "Mode", value: "Live API" },
];

export function SearchPanel({
  channels,
  channelErrors,
  canAddChannel,
  dateRange,
  preset,
  dateError,
  formError,
  searching,
  onChannelChange,
  onAddChannel,
  onRemoveChannel,
  onPresetChange,
  onDateChange,
  onSearch,
}: SearchPanelProps) {
  const filledChannels = channels.filter((value) => value.trim().length > 0).length;

  return (
    <section className="pb-10 pt-10 sm:pb-12 sm:pt-14">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
        <div className="min-w-0">
          <p className="cf-label flex items-center gap-2.5">
            <span className="size-1.5 bg-foreground" aria-hidden="true" />
            01 / Search
          </p>
          <h1 className="mt-5 max-w-2xl text-[2.1rem] font-semibold leading-[1.05] tracking-[-0.035em] text-foreground sm:text-[2.6rem] lg:text-[2.9rem]">
            Every clip.
            <br />
            One clean search.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted">
            Search up to nine Twitch channels at once, then sort, filter, and
            select the moments worth keeping. No account, no noise — just a
            structured view of the clips you came for.
          </p>

          <ul className="mt-7 grid grid-cols-1 border border-border bg-surface sm:grid-cols-3">
            {FEATURES.map(({ icon: Icon, label }, index) => (
              <li
                key={label}
                className={`flex items-center gap-2 px-4 py-3 text-[10px] font-medium uppercase tracking-[0.12em] text-muted ${
                  index > 0 ? "border-t border-border sm:border-l sm:border-t-0" : ""
                }`}
              >
                <Icon className="size-3.5 text-foreground" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <aside className="border border-border bg-surface-2">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
            <p className="cf-label flex items-center gap-1.5">
              <Database className="size-3.5 text-foreground" aria-hidden="true" />
              Dataset
            </p>
            <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
              Live
            </span>
          </div>
          <dl className="divide-y divide-border">
            {COVERAGE.map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-3 px-4 py-2.5"
              >
                <dt className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                  {row.label}
                </dt>
                <dd className="text-right text-xs font-medium text-foreground">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-border px-4 py-3 text-[11px] leading-4 text-muted">
            Searches use app-only Twitch credentials on the server and need no
            login. Copy standard clip URLs from the results and paste them into
            your preferred batch downloader.
          </p>
        </aside>
      </div>

      <div className="mt-8 border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Search parameters</h2>
            <p className="mt-1 text-xs text-muted">
              Add up to nine channels, then choose a date range.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 border border-border bg-surface-2 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
            <span className="size-1.5 bg-foreground" aria-hidden="true" />
            Live Twitch API
          </span>
        </div>

        <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
          <div className="border-b border-border p-4 sm:p-5 lg:border-b-0 lg:border-r">
            <ChannelList
              channels={channels}
              errors={channelErrors}
              canAdd={canAddChannel}
              onChange={onChannelChange}
              onAdd={onAddChannel}
              onRemove={onRemoveChannel}
            />
          </div>
          <div className="p-4 sm:p-5">
            <DateRangePicker
              start={dateRange.start}
              end={dateRange.end}
              preset={preset}
              error={dateError}
              onPresetChange={onPresetChange}
              onChange={onDateChange}
            />
          </div>
        </div>

        <div className="border-t border-border bg-surface-2 px-4 py-3.5 sm:px-5">
          {formError ? (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 border border-foreground bg-surface px-3 py-2.5 text-xs text-foreground"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl text-xs leading-5 text-muted">
              {filledChannels > 0
                ? `${filledChannels} channel${filledChannels === 1 ? "" : "s"} added. Clips from every successful channel are combined into one grid.`
                : "Add at least one channel to begin. Invalid or duplicate channels are called out before the search runs."}
            </p>
            <button
              type="button"
              onClick={onSearch}
              disabled={searching}
              className="cf-btn cf-btn-primary h-10 shrink-0 px-5 text-sm"
            >
              {searching ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Searching {filledChannels || ""} channel
                  {filledChannels === 1 ? "" : "s"}…
                </>
              ) : (
                <>
                  <Search className="size-4" aria-hidden="true" />
                  Search clips
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
