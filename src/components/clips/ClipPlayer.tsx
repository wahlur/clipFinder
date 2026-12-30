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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clip-player-title"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close clip viewer"
        tabIndex={-1}
        className="absolute inset-0 cursor-default bg-black/75"
      />

      <div className="animate-enter relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_24px_64px_rgb(0_0_0_/_0.5)]">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted">
              <Play className="translate-x-px" fill="currentColor" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">Clip viewer</p>
              <p className="mt-0.5 truncate text-xs text-muted">
                {clip.broadcasterName} · {clip.creatorName}
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close clip viewer"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
          >
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="relative aspect-video w-full shrink-0 overflow-hidden border-b border-border bg-black">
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
              {clip.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={clip.thumbnailUrl}
                  alt=""
                  className="h-full w-full object-cover opacity-30"
                />
              ) : null}
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/55 px-6 text-center">
                <span className="flex size-10 items-center justify-center rounded-full border border-white/30 bg-black/50 text-white">
                  <Play className="translate-x-0.5" fill="currentColor" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-white">Embed unavailable</p>
                  <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-white/65">
                    Twitch did not provide an embeddable player URL for this clip.
                    Use the link below to open it on Twitch.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="min-h-0 overflow-y-auto p-5 sm:p-6">
          <h2
            id="clip-player-title"
            className="text-lg font-medium leading-6 text-foreground sm:text-xl"
          >
            {clip.title}
          </h2>

          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-6">
            <div className="rounded-lg bg-surface-2 px-3 py-2.5">
              <dt className="text-xs text-muted">Channel</dt>
              <dd className="mt-1 truncate text-xs font-medium text-foreground">
                {clip.broadcasterName}
              </dd>
            </div>
            <div className="rounded-lg bg-surface-2 px-3 py-2.5">
              <dt className="text-xs text-muted">Creator</dt>
              <dd className="mt-1 truncate text-xs font-medium text-foreground">
                {clip.creatorName}
              </dd>
            </div>
            <div className="rounded-lg bg-surface-2 px-3 py-2.5">
              <dt className="text-xs text-muted">Views</dt>
              <dd className="mt-1 font-mono text-xs text-foreground tabular-nums">
                {formatViews(clip.viewCount)}
              </dd>
            </div>
            <div className="rounded-lg bg-surface-2 px-3 py-2.5">
              <dt className="text-xs text-muted">Duration</dt>
              <dd className="mt-1 font-mono text-xs text-foreground tabular-nums">
                {formatDuration(clip.duration)}
              </dd>
            </div>
            <div className="col-span-2 rounded-lg bg-surface-2 px-3 py-2.5">
              <dt className="text-xs text-muted">Created</dt>
              <dd className="mt-1 font-mono text-[11px] text-foreground">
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
                className="cf-btn cf-btn-primary h-10 px-4 text-[13px]"
              >
                {selected ? (
                  <Check aria-hidden="true" />
                ) : (
                  <Plus aria-hidden="true" />
                )}
                {selected ? "Selected" : "Select clip"}
              </button>
              {isDemo ? (
                <span
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-3 text-xs text-muted"
                  title="Demo clips do not link to live Twitch pages yet."
                >
                  <ExternalLink aria-hidden="true" />
                  Link after live search
                </span>
              ) : (
                <a
                  href={clip.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cf-btn cf-btn-secondary h-10 px-4 text-[13px]"
                >
                  <ExternalLink aria-hidden="true" />
                  Open on Twitch
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="cf-btn cf-btn-secondary h-10 px-4 text-[13px]"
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
