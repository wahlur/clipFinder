"use client";

import { useEffect, useRef } from "react";
import { Check, ExternalLink, Play, Plus, X } from "lucide-react";
import type { Clip } from "@/types/clip";
import { formatDuration, formatViews } from "@/utils/dates";
import { LocalDate } from "@/components/ui/LocalDate";

interface ClipPlayerProps {
  clip: Clip;
  selected: boolean;
  onClose: () => void;
  onToggleSelected: () => void;
}

export function ClipPlayer({
  clip,
  selected,
  onClose,
  onToggleSelected,
}: ClipPlayerProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const isDemo = clip.id.startsWith("demo-");

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clip-player-title"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close clip viewer"
        tabIndex={-1}
        className="absolute inset-0 cursor-default bg-black/80"
      />

      <div className="animate-enter relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col border border-foreground bg-surface shadow-[8px_8px_0_var(--cf-hard-shadow)]">
        <div className="flex items-center justify-between gap-3 border-b border-foreground bg-background px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center border border-foreground bg-accent-fill text-accent-fill-fg">
              <Play className="size-3.5 translate-x-px" fill="currentColor" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">
                Clip viewer / 01
              </p>
              <p className="mt-1 truncate font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                {clip.broadcasterName} / {clip.creatorName}
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close clip viewer"
            className="flex size-9 shrink-0 items-center justify-center border border-border-strong bg-surface text-foreground transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="relative aspect-video w-full shrink-0 overflow-hidden border-b border-foreground bg-black">
          {clip.embedUrl ? (
            <iframe
              src={clip.embedUrl}
              title={`Twitch clip player: ${clip.title}`}
              className="h-full w-full"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="absolute inset-0">
              {/* The thumbnail is only requested when the viewer is opened. */}
              {clip.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={clip.thumbnailUrl}
                  alt=""
                  className="h-full w-full object-cover opacity-30"
                />
              ) : null}
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/55 px-6 text-center">
                <span className="flex size-12 items-center justify-center border border-white/40 bg-black/50 text-white">
                  <Play
                    className="size-5 translate-x-0.5"
                    fill="currentColor"
                    aria-hidden="true"
                  />
                </span>
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.04em] text-white">
                    Embed unavailable
                  </p>
                  <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-white/65">
                    Twitch did not provide an embeddable player URL for this clip.
                    Use the link below to open it on Twitch.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="min-h-0 overflow-y-auto p-4 sm:p-6">
          <h2
            id="clip-player-title"
            className="text-lg font-bold leading-6 tracking-[-0.01em] text-foreground sm:text-xl"
          >
            {clip.title}
          </h2>

          <dl className="mt-4 grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-5">
            <div className="bg-surface px-3 py-2.5">
              <dt className="font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-muted">
                Channel
              </dt>
              <dd className="mt-1.5 truncate text-xs font-semibold text-foreground">
                {clip.broadcasterName}
              </dd>
            </div>
            <div className="bg-surface px-3 py-2.5">
              <dt className="font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-muted">
                Creator
              </dt>
              <dd className="mt-1.5 truncate text-xs font-semibold text-foreground">
                {clip.creatorName}
              </dd>
            </div>
            <div className="bg-surface px-3 py-2.5">
              <dt className="font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-muted">
                Views
              </dt>
              <dd className="mt-1.5 font-mono text-xs font-medium text-foreground tabular-nums">
                {formatViews(clip.viewCount)}
              </dd>
            </div>
            <div className="bg-surface px-3 py-2.5">
              <dt className="font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-muted">
                Duration
              </dt>
              <dd className="mt-1.5 font-mono text-xs font-medium text-foreground tabular-nums">
                {formatDuration(clip.duration)}
              </dd>
            </div>
            <div className="col-span-2 bg-surface px-3 py-2.5 sm:col-span-1">
              <dt className="font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-muted">
                Created
              </dt>
              <dd className="mt-1.5 font-mono text-[11px] font-medium text-foreground">
                <LocalDate iso={clip.createdAt} variant="full" />
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-muted">
              {selected
                ? "This clip is selected. Close the viewer to copy it with the rest of your selection."
                : "Select this clip to include it when you copy selected URLs, or open it on Twitch."}
            </p>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleSelected}
                aria-pressed={selected}
                className="cf-btn cf-btn-primary h-10 px-4 text-xs"
              >
                {selected ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Plus className="size-3.5" aria-hidden="true" />
                )}
                {selected ? "Selected" : "Select clip"}
              </button>
              {isDemo ? (
                <span
                  className="inline-flex h-10 items-center gap-1.5 border border-border-strong bg-surface px-3 text-[10px] font-medium uppercase tracking-[0.06em] text-muted"
                  title="Demo clips do not link to live Twitch pages yet."
                >
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                  Link after live search
                </span>
              ) : (
                <a
                  href={clip.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cf-btn cf-btn-secondary h-10 px-4 text-xs"
                >
                  <ExternalLink className="size-3.5 text-accent" aria-hidden="true" />
                  Open on Twitch
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="cf-btn cf-btn-secondary h-10 px-4 text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
