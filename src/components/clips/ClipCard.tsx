"use client";

import { memo } from "react";
import { ArrowUpRight, Check, Play, Scissors, Tv } from "lucide-react";
import type { Clip } from "@/types/clip";
import { formatDuration, formatViews } from "@/utils/dates";
import { LocalDate } from "@/components/ui/LocalDate";

interface ClipCardProps {
  clip: Clip;
  selected: boolean;
  index?: number;
  /** Weekly rank by views, when grouped into a week. */
  rank?: number;
  onToggle: (id: string) => void;
  onOpen: (clip: Clip) => void;
}

function ClipCardComponent({
  clip,
  selected,
  rank,
  onToggle,
  onOpen,
}: ClipCardProps) {
  return (
    <article
      className={`group relative flex min-w-0 flex-col overflow-hidden rounded-xl border bg-surface transition-colors duration-150 ${
        selected
          ? "border-accent"
          : "border-border hover:border-border-strong"
      }`}
    >
      <div className="relative aspect-video w-full overflow-hidden border-b border-border bg-surface-2">
        <button
          type="button"
          onClick={() => onOpen(clip)}
          className="absolute inset-0 block h-full w-full text-left"
          aria-label={`Open clip: ${clip.title}`}
        >
          {/* Twitch thumbnail only. No video is loaded in the grid. */}
          {clip.thumbnailUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={clip.thumbnailUrl}
              alt=""
              width={480}
              height={270}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-opacity duration-150 group-hover:opacity-90"
            />
          ) : null}
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-black/0 transition-colors duration-150 group-hover:bg-black/20"
          />
          <span
            className="absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            <span className="flex size-10 items-center justify-center rounded-full bg-black/65 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
              <Play className="translate-x-px" fill="currentColor" />
            </span>
          </span>
        </button>

        <label
          className="absolute left-3 top-3 z-10 flex size-7 cursor-pointer items-center justify-center rounded-md border border-white/25 bg-black/55 transition-colors hover:bg-black/75"
          title={selected ? "Deselect clip" : "Select clip"}
        >
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onToggle(clip.id)}
            className="peer sr-only"
            aria-label={`Select clip: ${clip.title}`}
          />
          <span
            className={`flex size-4 items-center justify-center rounded-[4px] border transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white ${
              selected
                ? "border-accent-fill bg-accent-fill text-accent-fill-fg"
                : "border-white/70 bg-transparent text-transparent"
            }`}
            aria-hidden="true"
          >
            <Check className="size-3" strokeWidth={2.5} />
          </span>
        </label>

        <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-md bg-black/65 px-1.5 py-0.5 font-mono text-[11px] text-white tabular-nums">
          {formatDuration(clip.duration)}
        </span>
      </div>

      <button
        type="button"
        onClick={() => onOpen(clip)}
        className="flex flex-1 flex-col p-4 text-left"
      >
        <span className="flex items-center justify-between gap-2 text-xs text-muted">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <Tv aria-hidden="true" />
            <span className="truncate font-medium text-foreground">
              {clip.broadcasterName}
            </span>
          </span>
          <LocalDate
            iso={clip.createdAt}
            className="shrink-0 font-mono text-[11px]"
          />
        </span>

        <span className="mt-2 line-clamp-2 min-h-10 text-[15px] font-medium leading-5 text-foreground">
          {clip.title}
        </span>

        <span className="mt-2 flex items-center gap-1.5 text-xs text-muted">
          <Scissors aria-hidden="true" />
          <span className="truncate">Clipped by {clip.creatorName}</span>
        </span>

        <span className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted">
          <span className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
            {rank ? (
              <span
                className="rounded bg-surface-2 px-1.5 py-0.5 text-[11px] text-muted-strong"
                title={`Weekly views rank: #${rank}`}
              >
                #{rank}
              </span>
            ) : null}
            {formatViews(clip.viewCount)} views
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground transition-colors group-hover:text-accent">
            Open clip
            <ArrowUpRight aria-hidden="true" />
          </span>
        </span>
      </button>
    </article>
  );
}

export const ClipCard = memo(ClipCardComponent);
