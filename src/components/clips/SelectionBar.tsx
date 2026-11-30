"use client";

import { AlertTriangle, Check, Copy, ListChecks, X } from "lucide-react";

export interface CopyNotice {
  tone: "success" | "error";
  message: string;
}

interface SelectionBarProps {
  selectedCount: number;
  loadedCount: number;
  busy: boolean;
  notice: CopyNotice | null;
  onCopySelected: () => void;
  onCopyLoaded: () => void;
  onClear: () => void;
}

export function SelectionBar({
  selectedCount,
  loadedCount,
  busy,
  notice,
  onCopySelected,
  onCopyLoaded,
  onClear,
}: SelectionBarProps) {
  if (loadedCount === 0) return null;

  const hasSelection = selectedCount > 0;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-6 sm:pb-5"
      role="region"
      aria-label="Clip URL export"
    >
      <div className="animate-enter mx-auto w-full max-w-4xl border border-[var(--cf-inverse-bg)] bg-[var(--cf-inverse-bg)] px-3 py-3 text-[var(--cf-inverse-fg)] sm:px-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center border border-[var(--cf-inverse-border)] text-[var(--cf-inverse-fg)]">
              <Check className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                <span className="tabular-nums">{selectedCount}</span> clip
                {selectedCount === 1 ? "" : "s"} selected
                <span className="text-[var(--cf-inverse-muted)]"> · </span>
                <span className="tabular-nums text-[var(--cf-inverse-soft)]">
                  {loadedCount}
                </span>{" "}
                loaded
              </p>
              <p className="mt-0.5 text-[11px] leading-4 text-[var(--cf-inverse-muted)]">
                Copy standard Twitch URLs for your preferred batch downloader.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onCopySelected}
              disabled={!hasSelection || busy}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[2px] border border-[var(--cf-inverse-button-bg)] bg-[var(--cf-inverse-button-bg)] px-3 text-xs font-medium text-[var(--cf-inverse-button-fg)] transition-colors hover:bg-[var(--cf-inverse-button-hover)] disabled:cursor-not-allowed disabled:border-[var(--cf-inverse-border)] disabled:bg-transparent disabled:text-[var(--cf-inverse-disabled)] sm:flex-none sm:px-4"
            >
              <Copy className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Copy selected URLs</span>
              <span className="sm:hidden">Copy selected</span>
            </button>
            <button
              type="button"
              onClick={onCopyLoaded}
              disabled={busy}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[2px] border border-[var(--cf-inverse-border)] px-3 text-xs font-medium text-[var(--cf-inverse-soft)] transition-colors hover:border-[var(--cf-inverse-border-strong)] hover:text-[var(--cf-inverse-fg)] disabled:cursor-not-allowed disabled:border-[var(--cf-inverse-border)] disabled:text-[var(--cf-inverse-disabled)] sm:flex-none"
            >
              <ListChecks className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Copy all loaded URLs</span>
              <span className="sm:hidden">Copy all</span>
            </button>
            {hasSelection ? (
              <button
                type="button"
                onClick={onClear}
                aria-label="Clear selection"
                title="Clear selection"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-[2px] border border-[var(--cf-inverse-border)] text-[var(--cf-inverse-soft)] transition-colors hover:border-[var(--cf-inverse-border-strong)] hover:text-[var(--cf-inverse-fg)]"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-2 min-h-4" aria-live="polite">
          {notice ? (
            <p className="flex items-start gap-1.5 text-[11px] leading-4 text-[var(--cf-inverse-fg)]">
              {notice.tone === "success" ? (
                <Check className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle
                  className="mt-0.5 size-3 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>{notice.message}</span>
            </p>
          ) : (
            <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--cf-inverse-muted)]">
              Selection stays intact while you sort, filter, group, or load more.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
