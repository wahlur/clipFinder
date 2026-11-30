"use client";

import { memo } from "react";
import { ArrowUpRight, Check, Play, Scissors, Tv } from "lucide-react";
import type { Clip } from "@/types/clip";
import { formatDuration, formatViews } from "@/utils/dates";
import { LocalDate } from "@/components/ui/LocalDate";

interface ClipCardProps {
  clip: Clip;
  selected: boolean;
  onToggle: (id: string) => void;
  onOpen: (clip: Clip) => void;
}

function ClipCardComponent({ clip, selected, onToggle, onOpen }: ClipCardProps) {
  return (
    <article
      className={`group flex min-w-0 flex-col border bg-surface transition-colors ${
        selected
          ? "border-foreground"
          : "border-border hover:border-border-strong"
      }`}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-surface-3">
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
              className="h-full w-full object-cover"
            />
          ) : null}
          <span
            className="absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            <span className="flex size-9 items-center justify-center border border-white/40 bg-black/70 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
              <Play className="size-3.5 translate-x-px" fill="currentColor" />
            </span>
          </span>
        </button>

        <label
          className="absolute left-2 top-2 z-10 flex size-7 cursor-pointer items-center justify-center border border-border bg-surface transition-colors hover:border-foreground"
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
            className={`flex size-4 items-center justify-center border transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground ${
              selected
                ? "border-foreground bg-foreground text-background"
                : "border-border-strong bg-surface text-transparent"
            }`}
            aria-hidden="true"
          >
            <Check className="size-2.5" strokeWidth={3} />
          </span>
        </label>

        <span className="pointer-events-none absolute bottom-2 right-2 border border-black/20 bg-black px-1.5 py-0.5 font-mono text-[10px] font-medium text-white tabular-nums">
          {formatDuration(clip.duration)}
        </span>
      </div>

      <button
        type="button"
        onClick={() => onOpen(clip)}
        className="flex flex-1 flex-col p-3.5 text-left"
      >
        <span className="flex items-center justify-between gap-2 text-[10px] font-medium uppercase tracking-[0.1em] text-muted">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <Tv className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate text-foreground">{clip.broadcasterName}</span>
          </span>
          <LocalDate iso={clip.createdAt} className="shrink-0" />
        </span>

        <span className="mt-2 line-clamp-2 min-h-[2.5rem] text-[13px] font-semibold leading-5 text-foreground group-hover:underline group-hover:decoration-1 group-hover:underline-offset-2">
          {clip.title}
        </span>

        <span className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted">
          <Scissors className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">Clipped by {clip.creatorName}</span>
        </span>

        <span className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2.5 text-[11px] text-muted">
          <span className="tabular-nums">{formatViews(clip.viewCount)} views</span>
          <span className="inline-flex items-center gap-1 text-foreground">
            Open clip
            <ArrowUpRight className="size-3" aria-hidden="true" />
          </span>
        </span>
      </button>
    </article>
  );
}

export const ClipCard = memo(ClipCardComponent);
