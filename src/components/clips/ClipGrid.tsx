"use client";

import { memo, useMemo } from "react";
import { ChevronDown, ChevronsDown, Loader2, X } from "lucide-react";
import type { Clip } from "@/types/clip";
import { groupClipsByBroadcaster, groupClipsByWeek } from "@/utils/clips";
import { formatViews } from "@/utils/dates";
import { ClipCard } from "./ClipCard";
import { ClipGridSkeleton } from "./ClipSkeleton";

const GRID_CLASS =
  "grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:gap-5 xl:grid-cols-4";

interface ClipGridProps {
  clips: Clip[];
  groupByChannel: boolean;
  groupByWeek: boolean;
  collapsedGroups: ReadonlySet<string>;
  selectedIds: ReadonlySet<string>;
  loading: boolean;
  loadingMore: boolean;
  loadingAll: boolean;
  remoteHasMore: boolean;
  visibleCount: number;
  totalCount: number;
  onToggle: (id: string) => void;
  onOpen: (clip: Clip) => void;
  onToggleGroup: (key: string) => void;
  onLoadMore: () => void;
  onLoadAll: () => void;
  onStopLoadAll: () => void;
}

function ClipGridComponent({
  clips,
  groupByChannel,
  groupByWeek,
  collapsedGroups,
  selectedIds,
  loading,
  loadingMore,
  loadingAll,
  remoteHasMore,
  visibleCount,
  totalCount,
  onToggle,
  onOpen,
  onToggleGroup,
  onLoadMore,
  onLoadAll,
  onStopLoadAll,
}: ClipGridProps) {
  const groups = useMemo(
    () =>
      groupByChannel && !loading && clips.length > 0
        ? groupClipsByBroadcaster(clips)
        : [],
    [clips, groupByChannel, loading],
  );

  const weekGroups = useMemo(
    () =>
      groupByWeek && !loading && clips.length > 0
        ? groupClipsByWeek(clips)
        : [],
    [clips, groupByWeek, loading],
  );

  if (loading) {
    return <ClipGridSkeleton count={8} />;
  }

  if (clips.length === 0) {
    return null;
  }

  const renderCard = (clip: Clip, index: number, rank?: number) => (
    <ClipCard
      key={clip.id}
      clip={clip}
      selected={selectedIds.has(clip.id)}
      index={index}
      rank={rank}
      onToggle={onToggle}
      onOpen={onOpen}
    />
  );

  const hasMore = visibleCount < totalCount || remoteHasMore;

  return (
    <div>
      {groupByWeek ? (
        <div className="space-y-8">
          {weekGroups.map((group, index) => {
            const collapsed = collapsedGroups.has(group.key);
            const panelId = `week-panel-${index}`;

            return (
              <section
                key={group.key}
                aria-label={`Top clips from ${group.label}`}
              >
                <h3 className="mb-3">
                  <button
                    type="button"
                    onClick={() => onToggleGroup(group.key)}
                    aria-expanded={!collapsed}
                    aria-controls={collapsed ? undefined : panelId}
                    title="Calendar week (Monday–Sunday, UTC)"
                    className="flex w-full items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-left transition-colors hover:bg-surface-2"
                  >
                    <span className="sr-only">
                      {collapsed ? "Expand" : "Collapse"} clips for this week.
                    </span>
                    <ChevronDown
                      className={`text-muted transition-transform duration-150 ${
                        collapsed ? "-rotate-90" : ""
                      }`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium leading-5 text-foreground">
                        {group.label}
                      </span>
                      <span className="block text-xs text-muted">
                        Week · top clips by views
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-xs text-muted tabular-nums">
                      {group.clips.length} clip
                      {group.clips.length === 1 ? "" : "s"}
                      <span className="hidden sm:inline">
                        {" "}
                        · top {formatViews(group.topViews)} views
                      </span>
                    </span>
                  </button>
                </h3>
                {collapsed ? (
                  <p className="rounded-lg border border-dashed border-border px-4 py-3 text-xs text-muted">
                    {group.clips.length} clip
                    {group.clips.length === 1 ? "" : "s"} hidden. Expand to view
                    them.
                  </p>
                ) : (
                  <div id={panelId} className={GRID_CLASS}>
                    {group.clips.map((clip, cardIndex) =>
                      renderCard(clip, cardIndex, cardIndex + 1),
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : groupByChannel ? (
        <div className="space-y-8">
          {groups.map((group, index) => {
            const collapsed = collapsedGroups.has(group.key);
            const panelId = `channel-panel-${index}`;

            return (
              <section
                key={group.key}
                aria-label={`Clips from ${group.broadcasterName}`}
              >
                <h3 className="mb-3">
                  <button
                    type="button"
                    onClick={() => onToggleGroup(group.key)}
                    aria-expanded={!collapsed}
                    aria-controls={collapsed ? undefined : panelId}
                    className="flex w-full items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-left transition-colors hover:bg-surface-2"
                  >
                    <span className="sr-only">
                      {collapsed ? "Expand" : "Collapse"} clips from this channel.
                    </span>
                    <ChevronDown
                      className={`text-muted transition-transform duration-150 ${
                        collapsed ? "-rotate-90" : ""
                      }`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium leading-5 text-foreground">
                        {group.broadcasterName}
                      </span>
                      <span className="block text-xs text-muted">Channel</span>
                    </span>
                    <span
                      className="shrink-0 text-xs text-muted tabular-nums"
                      title="Currently visible clips from this channel"
                    >
                      {group.clips.length} shown
                    </span>
                  </button>
                </h3>
                {collapsed ? (
                  <p className="rounded-lg border border-dashed border-border px-4 py-3 text-xs text-muted">
                    {group.clips.length} clip
                    {group.clips.length === 1 ? "" : "s"} hidden. Expand to view
                    them.
                  </p>
                ) : (
                  <div id={panelId} className={GRID_CLASS}>
                    {group.clips.map((clip, cardIndex) => renderCard(clip, cardIndex))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className={GRID_CLASS}>
          {clips.map((clip, index) => renderCard(clip, index))}
        </div>
      )}

      <div className="mt-10 flex flex-col items-center gap-3 border-t border-border pt-6">
        {hasMore ? (
          <div className="flex flex-wrap items-center justify-center gap-2">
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
                  Load more clips
                  <ChevronDown aria-hidden="true" />
                </>
              )}
            </button>
            {loadingAll ? (
              <>
                <button
                  type="button"
                  disabled
                  className="cf-btn cf-btn-primary h-10 px-4 text-[13px] disabled:opacity-80"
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
                className="cf-btn cf-btn-primary h-10 px-4 text-[13px]"
              >
                <ChevronsDown aria-hidden="true" />
                Load all clips
              </button>
            )}
          </div>
        ) : (
          <p className="text-xs text-muted">
            No further pages reported by Twitch for this search
          </p>
        )}
        <p className="text-xs text-muted" aria-live="polite">
          Showing{" "}
          <span className="font-medium text-foreground tabular-nums">
            {clips.length}
          </span>{" "}
          of{" "}
          <span className="font-medium text-foreground tabular-nums">
            {totalCount}
          </span>{" "}
          filtered clips
        </p>
      </div>
    </div>
  );
}

export const ClipGrid = memo(ClipGridComponent);
