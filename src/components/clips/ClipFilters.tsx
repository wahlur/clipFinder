"use client";

import { CheckCheck, Filter, ListChecks, X } from "lucide-react";
import type { ChannelSummary } from "@/utils/clips";

interface ClipFiltersProps {
  channels: ChannelSummary[];
  activeChannelIds: string[];
  selectedCount: number;
  visibleCount: number;
  loadedCount: number;
  onToggleChannel: (id: string) => void;
  onSelectAllChannels: () => void;
  onDeselectAllChannels: () => void;
  onSelectVisible: () => void;
  onSelectLoaded: () => void;
  onClearSelection: () => void;
}

function channelStatusLabel(channel: ChannelSummary): string | null {
  if (channel.state === "failed") return "failed";
  if (channel.state === "invalid") return "not found";
  if (channel.state === "empty" && channel.loadedCount === 0) return "empty";
  if (channel.hasMore) return "more";
  return null;
}

function channelTitle(channel: ChannelSummary): string {
  if (channel.message) return channel.message;
  if (channel.state === "empty" && channel.loadedCount === 0) {
    return "No clips returned in this range.";
  }
  if (channel.hasMore) {
    return "Another page of clips is available for this channel.";
  }
  return `${channel.loadedCount} clip${
    channel.loadedCount === 1 ? "" : "s"
  } loaded from this channel.`;
}

export function ClipFilters({
  channels,
  activeChannelIds,
  selectedCount,
  visibleCount,
  loadedCount,
  onToggleChannel,
  onSelectAllChannels,
  onDeselectAllChannels,
  onSelectVisible,
  onSelectLoaded,
  onClearSelection,
}: ClipFiltersProps) {
  const resolvedChannels = channels.filter((channel) => channel.id !== null);
  const allActive =
    resolvedChannels.length > 0 &&
    activeChannelIds.length === resolvedChannels.length;
  const noneActive = activeChannelIds.length === 0;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="cf-label flex items-center gap-2 text-foreground">
          <Filter className="size-3.5 text-accent" aria-hidden="true" />
          Filter by channel
        </p>
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
          {activeChannelIds.length} of {resolvedChannels.length} active
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={onSelectAllChannels}
          aria-pressed={allActive}
          className="cf-chip h-8 px-2.5"
        >
          All channels
          <span className="cf-chip-count">{loadedCount}</span>
        </button>

        <button
          type="button"
          onClick={onDeselectAllChannels}
          aria-pressed={noneActive}
          className="cf-chip h-8 px-2.5"
        >
          None
        </button>

        {channels.map((channel) => {
          const status = channelStatusLabel(channel);
          const active =
            channel.id !== null && activeChannelIds.includes(channel.id);
          const content = (
            <>
              <span className="max-w-[10rem] truncate">{channel.name}</span>
              <span className="cf-chip-count">{channel.loadedCount}</span>
              {status ? (
                <span
                  className={`text-[9px] font-medium uppercase tracking-[0.06em] ${
                    active ? "text-background/80" : "text-muted"
                  }`}
                >
                  {status}
                </span>
              ) : null}
            </>
          );

          if (channel.id === null) {
            return (
              <span
                key={channel.key}
                title={channelTitle(channel)}
                className="cf-chip h-8 cursor-default px-2.5 text-muted hover:border-border-strong hover:bg-surface hover:text-muted"
              >
                {content}
              </span>
            );
          }

          return (
            <button
              key={channel.key}
              type="button"
              onClick={() => onToggleChannel(channel.id as string)}
              aria-pressed={active}
              title={channelTitle(channel)}
              className="cf-chip h-8 px-2.5"
            >
              {content}
              <span className="sr-only">
                {active ? "Hide" : "Show"} channel. {channel.loadedCount} clip
                {channel.loadedCount === 1 ? "" : "s"} loaded
                {channel.hasMore ? ", another page available" : ""}.
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <button
          type="button"
          onClick={onSelectVisible}
          disabled={visibleCount === 0}
          className="cf-btn cf-btn-secondary h-8 px-3 text-xs"
        >
          <ListChecks className="size-3.5" aria-hidden="true" />
          Select visible ({visibleCount})
        </button>
        <button
          type="button"
          onClick={onSelectLoaded}
          disabled={loadedCount === 0}
          className="cf-btn cf-btn-secondary h-8 px-3 text-xs"
        >
          <CheckCheck className="size-3.5" aria-hidden="true" />
          Select all loaded ({loadedCount})
        </button>
        {selectedCount > 0 ? (
          <button
            type="button"
            onClick={onClearSelection}
            className="cf-btn cf-btn-secondary h-8 px-3 text-xs hover:border-danger hover:text-danger"
          >
            <X className="size-3.5" aria-hidden="true" />
            Deselect all ({selectedCount})
          </button>
        ) : null}
        <p
          className={`ml-auto flex items-center gap-2 border px-2.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] ${
            selectedCount > 0
              ? "border-foreground bg-accent-soft text-foreground"
              : "border-border text-muted"
          }`}
          aria-live="polite"
        >
          <span className="text-foreground tabular-nums">{selectedCount}</span> selected
        </p>
      </div>

      <p className="mt-2.5 text-[11px] leading-4 text-muted">
        Selection covers loaded clips only, and stays intact while you sort, filter,
        group, or load more. Clips on later pages are never selected implicitly.
        Selecting prepares clips for URL export; ClipFinder does not download video
        files.
      </p>
    </div>
  );
}
