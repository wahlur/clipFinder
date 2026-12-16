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
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-foreground bg-surface shadow-[0_-10px_28px_-22px_rgb(0_0_0_/_0.55)]"
      role="region"
      aria-label="Clip URL export"
    >
      <div className="animate-enter mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center border border-foreground bg-accent-fill font-mono text-sm font-semibold text-accent-fill-fg tabular-nums">
            {selectedCount}
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-foreground">
              <span className="tabular-nums">{selectedCount}</span> clip
              {selectedCount === 1 ? "" : "s"} selected
              <span className="text-muted"> / </span>
              <span className="tabular-nums text-muted">{loadedCount} loaded</span>
            </p>
            <p className="mt-1 hidden text-[11px] leading-4 text-muted sm:block">
              Copy standard Twitch URLs for your preferred batch downloader.
            </p>
            <div className="mt-1 min-h-4" aria-live="polite">
              {notice ? (
                <p className="flex items-start gap-1.5 text-[11px] leading-4 text-foreground">
                  {notice.tone === "success" ? (
                    <Check className="mt-0.5 size-3 shrink-0 text-accent" aria-hidden="true" />
                  ) : (
                    <AlertTriangle
                      className="mt-0.5 size-3 shrink-0 text-danger"
                      aria-hidden="true"
                    />
                  )}
                  <span>{notice.message}</span>
                </p>
              ) : (
                <p className="hidden font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-muted sm:block">
                  Selection stays intact while you sort, filter, group, or load more.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
          <button
            type="button"
            onClick={onCopySelected}
            disabled={!hasSelection || busy}
            className="cf-btn cf-btn-primary h-9 flex-1 px-3.5 text-xs sm:flex-none"
          >
            <Copy className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Copy selected URLs</span>
            <span className="sm:hidden">Copy selected</span>
          </button>
          <button
            type="button"
            onClick={onCopyLoaded}
            disabled={busy}
            className="cf-btn cf-btn-secondary h-9 flex-1 px-3.5 text-xs sm:flex-none"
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
              className="flex size-9 shrink-0 items-center justify-center border border-border-strong bg-surface text-muted transition-colors hover:border-danger hover:text-danger"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
