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
  index = 0,
  rank,
  onToggle,
  onOpen,
}: ClipCardProps) {
  const animationDelay = `${Math.min(index, 11) * 40}ms`;

  return (
    <article
      style={{ animationDelay }}
      className={`cf-card-in group relative flex min-w-0 flex-col border bg-surface transition-[transform,box-shadow,border-color] duration-200 ${
        selected
          ? "border-accent shadow-[4px_4px_0_var(--cf-hard-shadow)]"
          : "border-border-strong hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-foreground hover:shadow-[4px_4px_0_var(--cf-hard-shadow)]"
      }`}
    >
      <div className="relative aspect-video w-full overflow-hidden border-b border-border bg-surface-3">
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
              className="h-full w-full object-cover saturate-[0.92] transition-[transform,filter] duration-500 group-hover:scale-[1.04] group-hover:saturate-100"
            />
          ) : null}
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-black/0 transition-colors duration-200 group-hover:bg-black/25"
          />
          <span
            className="absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            <span className="flex size-11 items-center justify-center border border-foreground bg-accent-fill text-accent-fill-fg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
              <Play className="size-4 translate-x-px" fill="currentColor" />
            </span>
          </span>
        </button>

        <label
          className="absolute left-2.5 top-2.5 z-10 flex size-7 cursor-pointer items-center justify-center border border-white/90 bg-black/70 transition-colors hover:bg-black"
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
            className={`flex size-4 items-center justify-center border transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white ${
              selected
                ? "border-foreground bg-accent-fill text-accent-fill-fg"
                : "border-white/80 bg-transparent text-transparent"
            }`}
            aria-hidden="true"
          >
            <Check className="size-2.5" strokeWidth={3.2} />
          </span>
        </label>

        {selected ? (
          <span className="pointer-events-none absolute right-2.5 top-2.5 border border-foreground bg-accent-fill px-1.5 py-0.5 font-mono text-[8px] font-semibold uppercase tracking-[0.08em] text-accent-fill-fg">
            Selected
          </span>
        ) : null}

        <span className="pointer-events-none absolute bottom-2.5 right-2.5 border border-white/15 bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white tabular-nums">
          {formatDuration(clip.duration)}
        </span>
      </div>

      <button
        type="button"
        onClick={() => onOpen(clip)}
        className="flex flex-1 flex-col p-3.5 text-left sm:p-4"
      >
        <span className="flex items-center justify-between gap-2 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-muted">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <Tv className="size-3 shrink-0 text-accent" aria-hidden="true" />
            <span className="truncate text-foreground">{clip.broadcasterName}</span>
          </span>
          <LocalDate iso={clip.createdAt} className="shrink-0" />
        </span>

        <span className="mt-2.5 line-clamp-2 min-h-[2.5rem] text-[14px] font-semibold leading-[1.3] tracking-[-0.01em] text-foreground transition-colors group-hover:text-accent">
          {clip.title}
        </span>

        <span className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
          <Scissors className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">Clipped by {clip.creatorName}</span>
        </span>

        <span className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-2.5 text-[10px] text-muted">
          <span className="flex items-center gap-1.5 font-mono tabular-nums">
            {rank ? (
              <span
                className="border border-foreground bg-accent-fill px-1 py-0.5 text-[9px] font-semibold leading-none text-accent-fill-fg"
                title={`Weekly views rank: #${rank}`}
              >
                #{rank}
              </span>
            ) : null}
            {formatViews(clip.viewCount)} views
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-foreground transition-colors group-hover:text-accent">
            Open clip
            <ArrowUpRight className="size-3" aria-hidden="true" />
          </span>
        </span>
      </button>
    </article>
  );
}

export const ClipCard = memo(ClipCardComponent);
