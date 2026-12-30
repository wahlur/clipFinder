"use client";

import {
  AlertTriangle,
  CheckSquare,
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
  { icon: Layers, label: "Up to 9 channels per search" },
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
    <section className="pb-2 pt-10 sm:pt-14">
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-16">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[13px] font-medium text-accent">
            <span className="cf-live-dot" aria-hidden="true" />
            Live Twitch clip search
          </p>

          <h1 className="mt-4 max-w-[13ch] text-[2.65rem] font-medium leading-[1.04] tracking-[-0.03em] text-foreground sm:text-[3.4rem] lg:text-[4.25rem]">
            Search nine Twitch channels at once
          </h1>

          <p className="mt-5 max-w-[46ch] text-base leading-7 text-muted">
            Find clips across up to nine channels, filter and sort the results, then
            select the moments worth keeping and copy their standard Twitch URLs. No
            account required.
          </p>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[13px] text-muted">
            {FEATURES.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2">
                <Icon aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-foreground">
              Search parameters
            </h2>
            <span className="inline-flex items-center gap-2 text-xs text-muted">
              <span className="cf-live-dot" aria-hidden="true" />
              Live Twitch API
            </span>
          </div>

          <div className="mt-6">
            <ChannelList
              channels={channels}
              errors={channelErrors}
              canAdd={canAddChannel}
              onChange={onChannelChange}
              onAdd={onAddChannel}
              onRemove={onRemoveChannel}
            />
          </div>

          <div className="mt-6 border-t border-border pt-6">
            <DateRangePicker
              start={dateRange.start}
              end={dateRange.end}
              preset={preset}
              error={dateError}
              onPresetChange={onPresetChange}
              onChange={onDateChange}
            />
          </div>

          <div className="mt-6 border-t border-border pt-5">
            {formError ? (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-lg border border-danger/40 bg-surface-2 px-3 py-2.5 text-xs text-foreground"
              >
                <AlertTriangle className="mt-0.5 text-danger" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            ) : null}

            <p className="text-xs leading-5 text-muted">
              {filledChannels > 0
                ? `${filledChannels} channel${filledChannels === 1 ? "" : "s"} added. Clips from every successful channel are combined into one grid.`
                : "Add at least one channel to begin. Invalid or duplicate channels are called out before the search runs."}
            </p>

            <button
              type="button"
              onClick={onSearch}
              disabled={searching}
              className="cf-btn cf-btn-primary mt-4 h-11 w-full text-sm"
            >
              {searching ? (
                <>
                  <Loader2 className="animate-spin" aria-hidden="true" />
                  Searching {filledChannels || ""} channel
                  {filledChannels === 1 ? "" : "s"}…
                </>
              ) : (
                <>
                  <Search aria-hidden="true" />
                  Search clips
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-12 border-t border-border pt-6 sm:mt-16">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          {COVERAGE.map((row) => (
            <div key={row.label}>
              <dt className="text-xs text-muted">{row.label}</dt>
              <dd className="mt-1 text-sm font-medium text-foreground">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 max-w-3xl text-xs leading-5 text-muted">
          Searches use app-only Twitch credentials on the server and need no login.
          Copy standard clip URLs from the results and paste them into your preferred
          batch downloader.
        </p>
      </div>
    </section>
  );
}
