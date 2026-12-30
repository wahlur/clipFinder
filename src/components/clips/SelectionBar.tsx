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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface shadow-[0_-8px_24px_rgb(0_0_0_/_0.18)]"
      role="region"
      aria-label="Clip URL export"
    >
      <div className="animate-enter mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-start gap-3">
          {hasSelection ? (
            <span className="cf-live-dot mt-2" aria-hidden="true" />
          ) : null}
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">
              <span className="tabular-nums">{selectedCount}</span> clip
              {selectedCount === 1 ? "" : "s"} selected
              <span className="font-normal text-muted">
                {" "}
                · <span className="tabular-nums">{loadedCount}</span> loaded
              </span>
            </p>
            <p className="mt-1 hidden text-xs text-muted sm:block">
              Copy standard Twitch URLs for your preferred batch downloader.
            </p>
            <div className="mt-1 min-h-4" aria-live="polite">
              {notice ? (
                <p
                  className={`flex items-start gap-1.5 text-xs leading-5 ${
                    notice.tone === "error" ? "text-danger" : "text-muted-strong"
                  }`}
                >
                  {notice.tone === "success" ? (
                    <Check className="mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-0.5" aria-hidden="true" />
                  )}
                  <span>{notice.message}</span>
                </p>
              ) : (
                <p className="hidden text-xs text-muted sm:block">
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
            className="cf-btn cf-btn-primary h-10 flex-1 px-4 text-[13px] sm:flex-none"
          >
            <Copy aria-hidden="true" />
            <span className="hidden sm:inline">Copy selected URLs</span>
            <span className="sm:hidden">Copy selected</span>
          </button>
          <button
            type="button"
            onClick={onCopyLoaded}
            disabled={busy}
            className="cf-btn cf-btn-secondary h-10 flex-1 px-4 text-[13px] sm:flex-none"
          >
            <ListChecks aria-hidden="true" />
            <span className="hidden sm:inline">Copy all loaded URLs</span>
            <span className="sm:hidden">Copy all</span>
          </button>
          {hasSelection ? (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear selection"
              title="Clear selection"
              className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border-strong bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
            >
              <X aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
