"use client";

import { memo, useMemo } from "react";
import { ChevronDown, Loader2, Tv } from "lucide-react";
import type { Clip } from "@/types/clip";
import { groupClipsByBroadcaster } from "@/utils/clips";
import { ClipCard } from "./ClipCard";
import { ClipGridSkeleton } from "./ClipSkeleton";

const GRID_CLASS =
  "grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:gap-5 xl:grid-cols-4";

interface ClipGridProps {
  clips: Clip[];
  groupByChannel: boolean;
  collapsedGroups: ReadonlySet<string>;
  selectedIds: ReadonlySet<string>;
  loading: boolean;
  loadingMore: boolean;
  remoteHasMore: boolean;
  visibleCount: number;
  totalCount: number;
  onToggle: (id: string) => void;
  onOpen: (clip: Clip) => void;
  onToggleGroup: (key: string) => void;
  onLoadMore: () => void;
}

function ClipGridComponent({
  clips,
  groupByChannel,
  collapsedGroups,
  selectedIds,
  loading,
  loadingMore,
  remoteHasMore,
  visibleCount,
  totalCount,
  onToggle,
  onOpen,
  onToggleGroup,
  onLoadMore,
}: ClipGridProps) {
  // Grouping is only recomputed when the displayed clips or the mode change,
  // not on every selection or parent render.
  const groups = useMemo(
    () =>
      groupByChannel && !loading && clips.length > 0
        ? groupClipsByBroadcaster(clips)
        : [],
    [clips, groupByChannel, loading],
  );

  if (loading) {
    return <ClipGridSkeleton count={8} />;
  }

  if (clips.length === 0) {
    return null;
  }

  const renderCard = (clip: Clip) => (
    <ClipCard
      key={clip.id}
      clip={clip}
      selected={selectedIds.has(clip.id)}
      onToggle={onToggle}
      onOpen={onOpen}
    />
  );

  const hasMore = visibleCount < totalCount || remoteHasMore;

  return (
    <div>
      {groupByChannel ? (
        <div className="space-y-8">
          {groups.map((group, index) => {
            const collapsed = collapsedGroups.has(group.key);
            const panelId = `channel-panel-${index}`;

            return (
              <section
                key={group.key}
                aria-label={`Clips from ${group.broadcasterName}`}
              >
                <h3 className="mb-3 flex flex-wrap items-center gap-2.5 border-b border-border pb-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleGroup(group.key)}
                    aria-expanded={!collapsed}
                    aria-controls={collapsed ? undefined : panelId}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span className="sr-only">
                      {collapsed ? "Expand" : "Collapse"} clips from this channel.
                    </span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-muted transition-transform duration-150 ${
                        collapsed ? "-rotate-90" : ""
                      }`}
                      aria-hidden="true"
                    />
                    <span className="flex size-6 shrink-0 items-center justify-center border border-border bg-surface text-foreground">
                      <Tv className="size-3" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 truncate text-[13px] font-semibold text-foreground">
                      {group.broadcasterName}
                    </span>
                    <span
                      className="shrink-0 border border-border bg-surface px-1.5 py-0.5 text-[10px] font-normal text-muted tabular-nums"
                      title="Currently visible clips from this channel"
                    >
                      {group.clips.length} shown
                    </span>
                  </button>
                </h3>
                {collapsed ? (
                  <p className="text-[11px] text-muted">
                    {group.clips.length} clip{group.clips.length === 1 ? "" : "s"} hidden.
                    Expand to view them.
                  </p>
                ) : (
                  <div id={panelId} className={GRID_CLASS}>
                    {group.clips.map(renderCard)}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className={GRID_CLASS}>{clips.map(renderCard)}</div>
      )}

      <div className="mt-6 flex flex-col items-center gap-3 border-t border-border pt-5">
        {hasMore ? (
          <button
            type="button"
            onClick={onLoadMore}
            disabled={loadingMore}
            className="cf-btn cf-btn-secondary h-9 px-4 text-xs"
          >
            {loadingMore ? (
              <>
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                Loading more clips…
              </>
            ) : (
              <>
                Load more clips
                <ChevronDown className="size-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        ) : (
          <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">
            No further pages reported by Twitch for this search
          </p>
        )}
        <p
          className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted"
          aria-live="polite"
        >
          Showing{" "}
          <span className="text-foreground tabular-nums">{clips.length}</span> of{" "}
          <span className="text-foreground tabular-nums">{totalCount}</span> filtered
          clips
        </p>
      </div>
    </div>
  );
}

export const ClipGrid = memo(ClipGridComponent);
