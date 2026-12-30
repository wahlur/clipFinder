"use client";

import { useEffect, useRef } from "react";
import { ExternalLink, Link2, Play, X } from "lucide-react";
import type { Clip } from "@/types/clip";
import { normalizeClipUrl } from "@/utils/clipboard";

interface SelectedUrlsDialogProps {
  clips: Clip[];
  onClose: () => void;
}

export function SelectedUrlsDialog({ clips, onClose }: SelectedUrlsDialogProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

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

  const countLabel = `${clips.length} clip${clips.length === 1 ? "" : "s"} selected`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="selected-urls-title"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close selected URLs"
        tabIndex={-1}
        className="absolute inset-0 cursor-default bg-black/75"
      />

      <div className="animate-enter relative z-10 flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_24px_64px_rgb(0_0_0_/_0.5)]">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted">
              <Link2 aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="selected-urls-title" className="text-sm font-medium text-foreground">
                Selected URLs
              </h2>
              <p className="mt-0.5 text-xs text-muted">{countLabel}</p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close selected URLs"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
          >
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          <ol className="space-y-2.5">
            {clips.map((clip, index) => {
              const url = normalizeClipUrl(clip.url) ?? clip.url;

              return (
                <li
                  key={clip.id}
                  className="rounded-xl border border-border bg-surface-2 p-3"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                    <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg border border-border bg-black sm:w-60">
                      {clip.embedUrl ? (
                        <iframe
                          src={clip.embedUrl}
                          title={`Twitch clip player: ${clip.title}`}
                          className="h-full w-full"
                          loading="lazy"
                          allow="fullscreen; picture-in-picture"
                          allowFullScreen
                        />
                      ) : clip.thumbnailUrl ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open clip on Twitch: ${clip.title}`}
                          className="group relative block h-full w-full"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={clip.thumbnailUrl}
                            alt=""
                            className="h-full w-full object-cover opacity-70 transition-opacity group-hover:opacity-90"
                          />
                          <span className="absolute inset-0 flex items-center justify-center">
                            <span className="flex size-9 items-center justify-center rounded-full border border-white/30 bg-black/55 text-white">
                              <Play className="translate-x-px" fill="currentColor" aria-hidden="true" />
                            </span>
                          </span>
                        </a>
                      ) : (
                        <div className="flex h-full items-center justify-center px-3 text-center text-xs text-muted">
                          No video preview available
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium leading-5 text-foreground">
                            {clip.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted">
                            {clip.broadcasterName} · {clip.creatorName}
                          </p>
                        </div>
                        <span className="font-mono text-[11px] text-muted tabular-nums">
                          #{index + 1}
                        </span>
                      </div>
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 block break-all font-mono text-[11px] leading-5 text-accent underline-offset-2 transition-colors hover:text-accent-strong hover:underline"
                      >
                        {url}
                      </a>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4">
          <p className="flex items-center gap-2 text-xs leading-5 text-muted">
            <ExternalLink aria-hidden="true" />
            Standard Twitch URLs for your selected clips.
          </p>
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
  );
}
