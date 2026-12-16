"use client";

import {
  AlertTriangle,
  CheckSquare,
  Database,
  Layers,
  Loader2,
  Search,
  SlidersHorizontal,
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
    <section className="relative pb-0 pt-5 sm:pt-6">
      <div className="flex items-center justify-between gap-4 border-b border-border pb-2.5 font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-muted">
        <span>[ 01 — Clip desk ]</span>
        <span className="hidden sm:inline">
          Helix feed / UTC <span className="text-foreground">/ 24h — any date</span>
        </span>
      </div>

      <div className="grid items-start gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-12 xl:gap-16">
        <div className="min-w-0">
          <p className="cf-label flex items-center gap-2 text-accent">
            <span className="size-1.5 bg-accent-fill" aria-hidden="true" />
            Search
          </p>

          <h1
            className="cf-reveal mt-4 font-display text-[clamp(3.2rem,8.1vw,7rem)] uppercase leading-[0.84] tracking-[0.005em] text-foreground"
            style={{ animationDelay: "0ms" }}
          >
            Every clip.
            <br />
            <span className="cf-outline">One clean</span>
            <br />
            Search<span className="text-accent">.</span>
          </h1>

          <p
            className="cf-reveal mt-6 max-w-[48ch] text-[15px] leading-6 text-muted"
            style={{ animationDelay: "70ms" }}
          >
            Search up to nine Twitch channels at once, then sort, filter, and
            select the moments worth keeping. No account, no noise — just a
            structured view of the clips you came for.
          </p>

          <ul
            className="cf-reveal mt-8 grid grid-cols-3 border-y border-foreground"
            style={{ animationDelay: "120ms" }}
          >
            {FEATURES.map(({ icon: Icon, label }, index) => (
              <li
                key={label}
                className={`flex flex-col gap-2 py-3.5 ${
                  index === 0 ? "pr-3 sm:pr-4" : "border-l border-border pl-3 pr-3 sm:pl-4 sm:pr-4"
                } ${index === 2 ? "pr-0 sm:pr-0" : ""}`}
              >
                <span className="flex items-center gap-1.5 font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-muted">
                  <span className="text-accent">0{index + 1}</span> /
                </span>
                <span className="flex items-start gap-2 text-[11px] font-semibold uppercase leading-[1.35] tracking-[0.03em] text-foreground">
                  <Icon
                    className="mt-0.5 hidden size-3.5 shrink-0 text-accent sm:block"
                    aria-hidden="true"
                  />
                  {label}
                </span>
              </li>
            ))}
          </ul>

          <div
            className="cf-reveal mt-5 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-muted"
            style={{ animationDelay: "160ms" }}
          >
            <span>A / Add channels</span>
            <span>B / Pick a window</span>
            <span>C / Cut &amp; copy</span>
          </div>

          <div className="cf-ruler mt-8 hidden max-w-md sm:block" aria-hidden="true" />
        </div>

        <div className="cf-reveal" style={{ animationDelay: "90ms" }}>
          <div className="relative">
            <span className="cf-corner cf-corner-tl" aria-hidden="true" />
            <span className="cf-corner cf-corner-tr" aria-hidden="true" />
            <span className="cf-corner cf-corner-bl" aria-hidden="true" />
            <span className="cf-corner cf-corner-br" aria-hidden="true" />

            <div className="border border-foreground bg-surface shadow-[6px_6px_0_var(--cf-hard-shadow)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground bg-foreground px-4 py-3 text-background">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal
                  className="size-3.5 text-accent-fill"
                  aria-hidden="true"
                />
                <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]">
                  Search parameters
                </h2>
              </div>
              <span className="inline-flex items-center gap-2 font-mono text-[9px] font-medium uppercase tracking-[0.12em] opacity-70">
                <span className="cf-live-dot" aria-hidden="true" />
                Live Twitch API
              </span>
            </div>

            <div className="border-b border-border p-4 sm:p-5">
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

            <div className="border-t border-foreground px-4 py-4 sm:px-5">
              {formError ? (
                <div
                  role="alert"
                  className="mb-3 flex items-start gap-2 border border-danger bg-surface px-3 py-2.5 text-xs text-foreground"
                >
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-danger"
                    aria-hidden="true"
                  />
                  <span>{formError}</span>
                </div>
              ) : null}

              <p className="text-[11px] leading-5 text-muted">
                {filledChannels > 0
                  ? `${filledChannels} channel${filledChannels === 1 ? "" : "s"} added. Clips from every successful channel are combined into one grid.`
                  : "Add at least one channel to begin. Invalid or duplicate channels are called out before the search runs."}
              </p>

              <button
                type="button"
                onClick={onSearch}
                disabled={searching}
                className="cf-btn cf-btn-primary mt-3 h-11 w-full text-sm"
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

          <p className="mt-3 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-muted">
            Form 01 — Query builder / Press enter to add a slot
          </p>
        </div>
      </div>

      <div className="mt-12 border border-foreground bg-surface sm:mt-14">
        <div className="flex items-center justify-between gap-3 border-b border-foreground px-4 py-2.5">
          <p className="cf-label flex items-center gap-2 text-foreground">
            <Database className="size-3.5 text-accent" aria-hidden="true" />
            Dataset / Helix
          </p>
          <span className="inline-flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
            <span className="cf-live-dot" aria-hidden="true" />
            Live
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
          {COVERAGE.map((row) => (
            <div
              key={row.label}
              className="flex flex-col gap-2 bg-surface p-4"
            >
              <dt className="font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-muted">
                {row.label}
              </dt>
              <dd className="font-mono text-[13px] font-medium text-foreground">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-col gap-4 border-t border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-3xl text-[11px] leading-5 text-muted">
            Searches use app-only Twitch credentials on the server and need no
            login. Copy standard clip URLs from the results and paste them into
            your preferred batch downloader.
          </p>
          <span className="cf-eq shrink-0" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
          </span>
        </div>
      </div>
    </section>
  );
}
