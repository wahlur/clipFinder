"use client";

import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronsDown,
  Copy,
  Link2,
  ListChecks,
  Loader2,
  X,
} from "lucide-react";

export interface CopyNotice {
  tone: "success" | "error";
  message: string;
}

interface SelectionBarProps {
  selectedCount: number;
  loadedCount: number;
  busy: boolean;
  notice: CopyNotice | null;
  hasMore: boolean;
  loadingMore: boolean;
  loadingAll: boolean;
  onCopySelected: () => void;
  onShowSelected: () => void;
  onCopyLoaded: () => void;
  onClear: () => void;
  onLoadMore: () => void;
  onLoadAll: () => void;
  onStopLoadAll: () => void;
}

export function SelectionBar({
  selectedCount,
  loadedCount,
  busy,
  notice,
  hasMore,
  loadingMore,
  loadingAll,
  onCopySelected,
  onShowSelected,
  onCopyLoaded,
  onClear,
  onLoadMore,
  onLoadAll,
  onStopLoadAll,
}: SelectionBarProps) {
  if (loadedCount === 0) return null;

  const hasSelection = selectedCount > 0;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface shadow-[0_-8px_24px_rgb(0_0_0_/_0.18)]"
      role="region"
      aria-label="Clip URL export"
    >
      <div className="animate-enter flex w-full flex-col gap-3 px-4 py-4 sm:px-6 xl:flex-row xl:items-center xl:justify-between xl:gap-4 xl:px-8">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4 xl:min-w-0 xl:flex-1 xl:justify-start">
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
                      notice.tone === "error"
                        ? "text-danger"
                        : "text-muted-strong"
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
                    Selection stays intact while you sort, filter, group, or load
                    more.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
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
              onClick={onShowSelected}
              disabled={!hasSelection}
              className="cf-btn cf-btn-secondary h-10 flex-1 px-4 text-[13px] sm:flex-none"
            >
              <Link2 aria-hidden="true" />
              <span className="hidden sm:inline">Show selected URLs</span>
              <span className="sm:hidden">Show URLs</span>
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

        <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border pt-3 sm:flex-nowrap xl:border-l xl:border-t-0 xl:pl-4 xl:pt-0">
          {hasMore ? (
            <>
              <button
                type="button"
                onClick={onLoadMore}
                disabled={loadingMore || loadingAll}
                className="cf-btn cf-btn-secondary h-10 px-4 text-[13px]"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="animate-spin" aria-hidden="true" />
                    Loading more clips…
                  </>
                ) : (
                  <>
                    <ChevronDown aria-hidden="true" />
                    Load more clips
                  </>
                )}
              </button>

              {loadingAll ? (
                <>
                  <button
                    type="button"
                    disabled
                    className="cf-btn cf-btn-secondary h-10 px-4 text-[13px] disabled:opacity-80"
                  >
                    <Loader2 className="animate-spin" aria-hidden="true" />
                    Loading all clips…
                  </button>
                  <button
                    type="button"
                    onClick={onStopLoadAll}
                    className="cf-btn cf-btn-secondary h-10 px-4 text-[13px]"
                  >
                    <X aria-hidden="true" />
                    Stop
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onLoadAll}
                  disabled={loadingMore}
                  className="cf-btn cf-btn-secondary h-10 px-4 text-[13px]"
                >
                  <ChevronsDown aria-hidden="true" />
                  Load all clips
                </button>
              )}
            </>
          ) : (
            <span className="text-xs text-muted">All clips loaded</span>
          )}
        </div>
      </div>
    </div>
  );
}
