"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  FilterX,
  Info,
  Loader2,
  SearchX,
} from "lucide-react";
import type {
  Clip,
  DatePreset,
  SortOption,
} from "@/types/clip";
import type { ClipsRequest } from "@/types/api";
import { requestClips } from "@/lib/api/clips";
import {
  MAX_LOAD_ALL_PAGES,
  loadAllClipPages,
} from "@/lib/clips/load-all";
import {
  EMPTY_CLIP_SESSION,
  appendClipSession,
  createClipSession,
  nextPageRequest,
  type ClipSession,
} from "@/lib/clips/session";
import { getPresetRange, toUtcIso } from "@/utils/dates";
import {
  SORT_LABELS,
  collectSelectedClips,
  filterAndSortClips,
  summarizeChannels,
  toggleCollapsedGroup,
} from "@/utils/clips";
import { extractUsername, validateDateRange, validateUsername } from "@/utils/validation";
import { SearchIntro, SearchPanel } from "@/components/search/SearchPanel";
import { ClipSort } from "@/components/clips/ClipSort";
import { ClipFilters } from "@/components/clips/ClipFilters";
import { ClipGrid } from "@/components/clips/ClipGrid";
import { ClipTitleSearch } from "@/components/clips/ClipTitleSearch";
import { ClipPlayer } from "@/components/clips/ClipPlayer";
import { SelectedUrlsDialog } from "@/components/clips/SelectedUrlsDialog";
import { SelectionBar, type CopyNotice } from "@/components/clips/SelectionBar";
import {
  clipboardErrorMessage,
  clipboardSuccessMessage,
  copyClipUrls,
} from "@/utils/clipboard";

const MAX_CHANNELS = 9;
const PAGE_SIZE = 16;
/** Twitch returns up to 100 clips per page; larger pages reduce round trips. */
const LOAD_MORE_PAGE_SIZE = 100;
/** Reveal loaded clips in UI-sized batches instead of rendering the whole page. */
const LOAD_MORE_REVEAL_SIZE = 64;

const DEFAULT_RANGE = getPresetRange("7d");

/** Exact bounds of the search that produced the current session. */
interface ActiveSearch {
  channels: string[];
  start: string;
  end: string;
}

function messageForError(error: unknown): string {
  if (error instanceof Error && error.message.length > 0) return error.message;
  return "The clip search failed. Please try again.";
}

function isAbort(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

export function ClipExplorer() {
  const [channels, setChannels] = useState<string[]>([""]);
  const [channelErrors, setChannelErrors] = useState<Record<number, string>>({});
  const [preset, setPreset] = useState<DatePreset>("7d");
  const [dateRange, setDateRange] = useState(DEFAULT_RANGE);
  const [dateError, setDateError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  const [hasSearched, setHasSearched] = useState(false);
  const [session, setSession] = useState<ClipSession>(EMPTY_CLIP_SESSION);
  const [activeSearch, setActiveSearch] = useState<ActiveSearch | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingAll, setLoadingAll] = useState(false);
  const [paginationError, setPaginationError] = useState<string | null>(null);
  const [paginationNotice, setPaginationNotice] = useState<string | null>(null);

  const [sort, setSort] = useState<SortOption>("most-viewed");
  const [titleQuery, setTitleQuery] = useState("");
  const [groupByChannel, setGroupByChannel] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    () => new Set(),
  );
  const [activeChannelIds, setActiveChannelIds] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [playerClip, setPlayerClip] = useState<Clip | null>(null);
  const [copyNotice, setCopyNotice] = useState<CopyNotice | null>(null);
  const [copying, setCopying] = useState(false);
  const [showSelectedUrls, setShowSelectedUrls] = useState(false);

  const searchController = useRef<AbortController | null>(null);
  const loadMoreController = useRef<AbortController | null>(null);
  const loadAllRunRef = useRef(0);
  const resultsRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    return () => {
      searchController.current?.abort();
      loadMoreController.current?.abort();
    };
  }, []);

  const clips = session.clips;
  const searchMeta = session.meta;

  const channelSummaries = useMemo(
    () => summarizeChannels(session.channels, clips),
    [session.channels, clips],
  );

  const groupByWeek = sort === "top-weekly";

  const handleSortChange = useCallback((next: SortOption) => {
    setSort(next);
    if (next === "top-weekly") setGroupByChannel(false);
  }, []);

  const filteredClips = useMemo(
    () => filterAndSortClips(clips, activeChannelIds, sort, titleQuery),
    [clips, activeChannelIds, sort, titleQuery],
  );

  const visibleClips = useMemo(
    () => filteredClips.slice(0, visibleCount),
    [filteredClips, visibleCount],
  );

  // Selected clips keep the current visible order, then any selected clips
  // hidden by a channel filter follow in loaded order. Copying never changes
  // the selection itself.
  const selectedClips = useMemo(() => {
    const visibleSelected = filteredClips.filter((clip) =>
      selectedIds.has(clip.id),
    );
    const visibleIds = new Set(visibleSelected.map((clip) => clip.id));
    const hiddenSelected = collectSelectedClips(clips, selectedIds).filter(
      (clip) => !visibleIds.has(clip.id),
    );
    return [...visibleSelected, ...hiddenSelected];
  }, [clips, filteredClips, selectedIds]);

  const resolvedChannelCount = channelSummaries.filter(
    (channel) => channel.id !== null,
  ).length;
  const channelsWithClips = channelSummaries.filter(
    (channel) => channel.loadedCount > 0,
  ).length;
  const emptyChannelCount = channelSummaries.filter(
    (channel) => channel.state === "empty" && channel.loadedCount === 0,
  ).length;
  const unavailableChannelCount = channelSummaries.filter(
    (channel) => channel.state === "failed" || channel.state === "invalid",
  ).length;
  const channelsWithMore = channelSummaries.filter(
    (channel) => channel.hasMore,
  ).length;
  const remoteHasMore = channelsWithMore > 0;
  const activeChannelCount = activeChannelIds.length;

  const handleChannelChange = useCallback((index: number, value: string) => {
    setChannels((prev) => prev.map((entry, i) => (i === index ? value : entry)));
    setChannelErrors((prev) => {
      if (!(index in prev)) return prev;
      const next = { ...prev };
      delete next[index];
      return next;
    });
    setFormError(null);
  }, []);

  const handleAddChannel = useCallback(() => {
    setChannels((prev) => (prev.length >= MAX_CHANNELS ? prev : [...prev, ""]));
    setFormError(null);
  }, []);

  const handleRemoveChannel = useCallback((index: number) => {
    setChannels((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
    setChannelErrors({});
    setFormError(null);
  }, []);

  const handlePresetChange = useCallback((next: DatePreset) => {
    setPreset(next);
    setDateError(null);
    setFormError(null);
    if (next !== "custom") {
      setDateRange(getPresetRange(next));
    }
  }, []);

  const handleDateChange = useCallback((field: "start" | "end", value: string) => {
    setDateRange((prev) => ({ ...prev, [field]: value }));
    setPreset("custom");
    setDateError(null);
    setFormError(null);
  }, []);

  const handleSearch = useCallback(() => {
    const nonEmpty = channels
      .map((raw, index) => ({ raw, index, username: extractUsername(raw) }))
      .filter((entry) => entry.username.length > 0);

    if (nonEmpty.length === 0) {
      setChannelErrors({});
      setFormError("Add at least one Twitch channel to search.");
      return;
    }

    const errors: Record<number, string> = {};
    const seen = new Map<string, number>();

    for (const entry of nonEmpty) {
      const validation = validateUsername(entry.raw);
      if (validation) {
        errors[entry.index] = validation;
        continue;
      }

      const key = entry.username.toLowerCase();
      const firstIndex = seen.get(key);
      if (firstIndex !== undefined) {
        errors[entry.index] = "This channel is already in the list.";
        errors[firstIndex] = "This channel is already in the list.";
      } else {
        seen.set(key, entry.index);
      }
    }

    const nextDateError = validateDateRange(dateRange.start, dateRange.end);
    setChannelErrors(errors);
    setDateError(nextDateError);

    if (Object.keys(errors).length > 0 || nextDateError) {
      setFormError("Fix the highlighted fields before searching.");
      return;
    }

    const startedAt = toUtcIso(dateRange.start, false);
    const endedAt = toUtcIso(dateRange.end, true);

    if (!startedAt || !endedAt) {
      setFormError("Enter valid dates before searching.");
      return;
    }

    const requested = Array.from(seen.keys());
    const payload: ClipsRequest = {
      channels: requested,
      start: startedAt,
      end: endedAt,
    };

    // A new search starts from a clean slate: no clips, cursors, channel
    // state, selections, grouping, or pagination feedback from the old search.
    setFormError(null);
    setSearchError(null);
    setPaginationError(null);
    setPaginationNotice(null);
    setSearching(true);
    setPlayerClip(null);
    setCopyNotice(null);
    setHasSearched(true);
    setSession(EMPTY_CLIP_SESSION);
    setActiveSearch(null);
    setActiveChannelIds([]);
    setSelectedIds(new Set());
    setShowSelectedUrls(false);
    setCollapsedGroups(new Set());
    setVisibleCount(PAGE_SIZE);
    setSort("most-viewed");
    setTitleQuery("");
    setGroupByChannel(false);
    setLoadingAll(false);
    setLoadingMore(false);

    loadAllRunRef.current += 1;
    searchController.current?.abort();
    loadMoreController.current?.abort();
    loadMoreController.current = null;

    const controller = new AbortController();
    searchController.current = controller;

    void (async () => {
      try {
        const response = await requestClips(payload, controller.signal);
        const nextSession = createClipSession(response);
        const resolvedIds = nextSession.channels
          .filter((channel) => channel.id !== null)
          .map((channel) => channel.id as string);

        setSession(nextSession);
        setActiveSearch({
          channels: requested,
          start: startedAt,
          end: endedAt,
        });
        setActiveChannelIds(resolvedIds);
        setSearching(false);

        window.requestAnimationFrame(() => {
          resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      } catch (error) {
        if (isAbort(error)) return;

        // The previous session was already cleared, so a failed search cannot
        // leave older clips or selections mixed with the new attempt.
        setSearching(false);
        setSearchError(messageForError(error));
        setFormError(messageForError(error));
      } finally {
        if (searchController.current === controller) {
          searchController.current = null;
        }
      }
    })();
  }, [channels, dateRange]);

  const handleLoadMore = useCallback(() => {
    if (visibleCount < filteredClips.length) {
      setVisibleCount((count) => count + PAGE_SIZE);
      return;
    }

    if (loadingMore || loadingAll || searching || !activeSearch) return;

    const nextPage = nextPageRequest(session.channels);
    if (Object.keys(nextPage.cursors).length === 0) return;

    const payload: ClipsRequest = {
      channels: nextPage.channels,
      start: activeSearch.start,
      end: activeSearch.end,
      cursors: nextPage.cursors,
      pageSize: LOAD_MORE_PAGE_SIZE,
    };

    loadMoreController.current?.abort();
    const controller = new AbortController();
    loadMoreController.current = controller;

    setLoadingMore(true);
    setPaginationError(null);
    setPaginationNotice(null);

    void (async () => {
      try {
        const response = await requestClips(payload, controller.signal);
        const updated = appendClipSession(session, response);
        setSession(updated);
        setVisibleCount(
          (count) =>
            count +
            Math.min(
              Math.max(PAGE_SIZE, updated.lastPageAdded),
              LOAD_MORE_REVEAL_SIZE,
            ),
        );

        const failureNames = response.meta.failedChannels.map(
          (failure) => failure.name,
        );
        const parts = [
          updated.lastPageAdded > 0
            ? `Loaded ${updated.lastPageAdded} new clip${
                updated.lastPageAdded === 1 ? "" : "s"
              }.`
            : "The latest pages returned no new clips.",
        ];

        if (failureNames.length > 0) {
          parts.push(
            `Could not load another page for ${failureNames.join(
              ", ",
            )}. Loaded results are unchanged.`,
          );
        }

        setPaginationNotice(parts.join(" "));
      } catch (error) {
        if (!isAbort(error)) {
          setPaginationError(messageForError(error));
        }
      } finally {
        setLoadingMore(false);
        if (loadMoreController.current === controller) {
          loadMoreController.current = null;
        }
      }
    })();
  }, [
    activeSearch,
    filteredClips.length,
    loadingAll,
    loadingMore,
    searching,
    session,
    visibleCount,
  ]);

  const handleLoadAll = useCallback(() => {
    if (loadingMore || loadingAll || searching || !activeSearch) return;

    const startPage = nextPageRequest(session.channels);

    setPaginationError(null);

    if (Object.keys(startPage.cursors).length === 0) {
      const wasHidden = visibleCount < filteredClips.length;
      setVisibleCount(filteredClips.length);
      setPaginationNotice(
        wasHidden
          ? `Showing all ${clips.length} loaded clips.`
          : "No more healthy pages are available to load.",
      );
      return;
    }

    loadMoreController.current?.abort();
    const controller = new AbortController();
    loadMoreController.current = controller;
    const runId = ++loadAllRunRef.current;

    setLoadingAll(true);
    setPaginationNotice("Loading all clips…");
    // Reveal every clip that is already loaded while the remaining pages arrive.
    setVisibleCount((count) => Math.max(count, clips.length));

    void (async () => {
      try {
        const result = await loadAllClipPages({
          session,
          start: activeSearch.start,
          end: activeSearch.end,
          pageSize: LOAD_MORE_PAGE_SIZE,
          signal: controller.signal,
          requestPage: (payload, signal) => requestClips(payload, signal),
          onPage: (updated) => {
            if (loadAllRunRef.current !== runId) return;

            setSession(updated);
            setVisibleCount(updated.clips.length);
            setPaginationNotice(
              `Loading all clips… ${updated.clips.length} loaded so far.`,
            );
          },
        });

        if (loadAllRunRef.current !== runId) return;

        setSession(result.session);
        setVisibleCount(result.session.clips.length);

        const parts: string[] = [];
        const addedLabel = `${result.clipsAdded} new clip${
          result.clipsAdded === 1 ? "" : "s"
        }`;

        if (result.stopReason === "aborted") {
          parts.push(
            `Stopped loading all clips at ${result.session.clips.length} loaded.`,
          );
        } else if (result.stopReason === "page-limit") {
          parts.push(
            `Loaded ${addedLabel} (${result.pagesLoaded} page${
              result.pagesLoaded === 1 ? "" : "s"
            }). Reached the ${MAX_LOAD_ALL_PAGES}-page safety limit; click Load all clips again to continue.`,
          );
        } else if (result.stopReason === "no-progress") {
          parts.push(
            `Loaded ${addedLabel}, then stopped because the next page returned no new clips.`,
          );
        } else {
          parts.push(
            `Loaded all available clips: ${addedLabel}, ${result.session.clips.length} loaded.`,
          );
        }

        if (result.failedChannels.length > 0) {
          parts.push(
            `Could not load every page for ${result.failedChannels.join(
              ", ",
            )}. Loaded results are unchanged.`,
          );
        }

        setPaginationNotice(parts.join(" "));
      } catch (error) {
        if (loadAllRunRef.current !== runId) return;
        if (!isAbort(error)) {
          setPaginationError(messageForError(error));
        }
      } finally {
        if (loadAllRunRef.current === runId) {
          setLoadingAll(false);
          if (loadMoreController.current === controller) {
            loadMoreController.current = null;
          }
        }
      }
    })();
  }, [
    activeSearch,
    clips.length,
    filteredClips.length,
    loadingAll,
    loadingMore,
    searching,
    session,
    visibleCount,
  ]);

  const handleStopLoadAll = useCallback(() => {
    if (!loadingAll) return;

    loadAllRunRef.current += 1;
    loadMoreController.current?.abort();
    loadMoreController.current = null;
    setLoadingAll(false);
    setPaginationNotice(`Stopped loading all clips at ${clips.length} loaded.`);
  }, [clips.length, loadingAll]);

  const handleToggleClip = useCallback((id: string) => {
    setCopyNotice(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSelectVisible = useCallback(() => {
    setCopyNotice(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const clip of visibleClips) next.add(clip.id);
      return next;
    });
  }, [visibleClips]);

  const handleSelectLoaded = useCallback(() => {
    setCopyNotice(null);
    setSelectedIds(new Set(clips.map((clip) => clip.id)));
  }, [clips]);

  const handleClearSelection = useCallback(() => {
    setCopyNotice(null);
    setShowSelectedUrls(false);
    setSelectedIds(new Set());
  }, []);

  const handleToggleChannel = useCallback((id: string) => {
    setActiveChannelIds((prev) =>
      prev.includes(id) ? prev.filter((channel) => channel !== id) : [...prev, id],
    );
  }, []);

  const handleSelectAllChannels = useCallback(() => {
    setActiveChannelIds(
      channelSummaries
        .filter((channel) => channel.id !== null)
        .map((channel) => channel.id as string),
    );
  }, [channelSummaries]);

  const handleDeselectAllChannels = useCallback(() => {
    setActiveChannelIds([]);
  }, []);

  const handleToggleGroup = useCallback((key: string) => {
    setCollapsedGroups((prev) => toggleCollapsedGroup(prev, key));
  }, []);

  const handleOpenClip = useCallback((clip: Clip) => {
    setPlayerClip(clip);
  }, []);

  const handleClosePlayer = useCallback(() => {
    setPlayerClip(null);
  }, []);

  const copyUrls = useCallback(
    async (urls: string[], scope: "selected" | "loaded") => {
      setCopying(true);
      setCopyNotice(null);

      const result = await copyClipUrls(urls);

      setCopying(false);
      setCopyNotice({
        tone: result.ok ? "success" : "error",
        message: result.ok
          ? clipboardSuccessMessage(result.count, scope)
          : clipboardErrorMessage(result.code, scope),
      });
    },
    [],
  );

  const handleCopySelected = useCallback(() => {
    if (selectedClips.length === 0) {
      setCopyNotice({
        tone: "error",
        message: clipboardErrorMessage("empty", "selected"),
      });
      return;
    }

    void copyUrls(
      selectedClips.map((clip) => clip.url),
      "selected",
    );
  }, [copyUrls, selectedClips]);

  const handleShowSelectedUrls = useCallback(() => {
    setShowSelectedUrls(true);
  }, []);

  const handleCloseSelectedUrls = useCallback(() => {
    setShowSelectedUrls(false);
  }, []);

  const handleCopyLoaded = useCallback(() => {
    if (clips.length === 0) {
      setCopyNotice({
        tone: "error",
        message: clipboardErrorMessage("empty", "loaded"),
      });
      return;
    }

    void copyUrls(
      clips.map((clip) => clip.url),
      "loaded",
    );
  }, [clips, copyUrls]);

  const resultCountLabel = `${filteredClips.length} clip${
    filteredClips.length === 1 ? "" : "s"
  }`;

  const searchFailed =
    hasSearched && !searching && clips.length === 0 && searchError !== null;
  const titleFilter = titleQuery.trim();

  const completenessNote =
    hasSearched && !searching && clips.length > 0
      ? remoteHasMore
        ? `Another page is available for ${channelsWithMore} channel${
            channelsWithMore === 1 ? "" : "s"
          }. Load more keeps your selection and channel filters.`
        : "No further pages are reported by Twitch for this search. Twitch's clip history can still be incomplete."
      : null;

  return (
    <div
      id="top"
      className={`relative ${clips.length > 0 ? "pb-64 sm:pb-56 xl:pb-40" : ""}`}
    >
      <div id="search" className="relative scroll-mt-16">
        <div className="w-full px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-x-10 lg:gap-y-8 xl:grid-cols-[340px_minmax(0,1fr)]">
            <div className="min-w-0 lg:col-start-2 lg:row-start-1">
              <SearchIntro />
            </div>

            <aside className="min-w-0 lg:sticky lg:top-20 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
              <SearchPanel
                channels={channels}
                channelErrors={channelErrors}
                canAddChannel={channels.length < MAX_CHANNELS}
                dateRange={dateRange}
                preset={preset}
                dateError={dateError}
                formError={formError}
                searching={searching}
                onChannelChange={handleChannelChange}
                onAddChannel={handleAddChannel}
                onRemoveChannel={handleRemoveChannel}
                onPresetChange={handlePresetChange}
                onDateChange={handleDateChange}
                onSearch={handleSearch}
              />
            </aside>

            <section
              id="results"
              ref={resultsRef}
              className="min-w-0 scroll-mt-20 pb-12 sm:pb-16 lg:col-start-2 lg:row-start-2"
              aria-labelledby="results-heading"
            >
          {searchMeta.failedChannels.length > 0 && !searching ? (
            <div className="mb-6 flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-warning">
                  <AlertTriangle aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Some channels could not be searched
                  </p>
                  <ul className="mt-1 space-y-0.5 text-xs text-muted">
                    {searchMeta.failedChannels.map((issue) => (
                      <li key={issue.name}>
                        <span className="font-medium text-foreground">{issue.name}</span>:{" "}
                        {issue.message}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSearch}
                className="cf-btn cf-btn-secondary h-9 shrink-0 self-start px-3 text-xs"
              >
                Retry failed channels
              </button>
            </div>
          ) : null}

          <div className="border-b border-border pb-6">
            <div className="min-w-0">
              <p className="text-xs text-muted">Results</p>

              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2
                  id="results-heading"
                  className="flex items-center gap-3 text-[28px] font-medium leading-tight text-foreground sm:text-[34px]"
                >
                  {searching ? (
                    <>
                      <Loader2 className="animate-spin text-muted" aria-hidden="true" />
                      Searching clips…
                    </>
                  ) : hasSearched ? (
                    searchFailed ? (
                      "Search failed"
                    ) : (
                      resultCountLabel
                    )
                  ) : (
                    "Ready to search"
                  )}
                </h2>
                {!searching && hasSearched && !searchFailed ? (
                  <span className="text-sm text-muted">
                    from {activeChannelCount} channel
                    {activeChannelCount === 1 ? "" : "s"}
                  </span>
                ) : null}
              </div>

              <p className="mt-2 max-w-2xl text-xs leading-5 text-muted">
                {searching
                  ? "Resolving channels and combining results. Failed channels will not hide successful ones."
                  : !hasSearched
                    ? "Pick channels and a date range to pull live clip data from the official Twitch API."
                    : searchFailed
                      ? "No clips were loaded. This attempt did not complete, and earlier results were not kept."
                      : `${clips.length} clip${clips.length === 1 ? "" : "s"} loaded · ${channelsWithClips} of ${resolvedChannelCount} channel${resolvedChannelCount === 1 ? "" : "s"} with clips · ${activeChannelCount} filter${activeChannelCount === 1 ? "" : "s"} active`}
              </p>

              {hasSearched && !searching && !searchFailed ? (
                <ul
                  aria-label="Search summary"
                  className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted"
                >
                  <li>
                    <span className="font-medium text-foreground tabular-nums">
                      {channelsWithClips}
                    </span>{" "}
                    with clips
                  </li>
                  {emptyChannelCount > 0 ? (
                    <li>
                      <span className="font-medium text-foreground tabular-nums">
                        {emptyChannelCount}
                      </span>{" "}
                      empty
                    </li>
                  ) : null}
                  {unavailableChannelCount > 0 ? (
                    <li>
                      <span className="font-medium text-foreground tabular-nums">
                        {unavailableChannelCount}
                      </span>{" "}
                      unavailable
                    </li>
                  ) : null}
                  {channelsWithMore > 0 ? (
                    <li>
                      <span className="font-medium text-foreground tabular-nums">
                        {channelsWithMore}
                      </span>{" "}
                      with more pages
                    </li>
                  ) : null}
                  <li>Sort: {SORT_LABELS[sort]}</li>
                  {titleFilter ? <li>Title: “{titleFilter}”</li> : null}
                  {groupByChannel ? <li>Grouped by channel</li> : null}
                  {groupByWeek ? <li>Grouped by week</li> : null}
                </ul>
              ) : null}

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                {hasSearched && !searchMeta.isDemo && !searchFailed ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="cf-live-dot" aria-hidden="true" />
                    Live Twitch data
                  </span>
                ) : null}
                {remoteHasMore ? (
                  <span className="text-muted-strong">More clips available</span>
                ) : hasSearched && !searching && clips.length > 0 ? (
                  <span>No further pages</span>
                ) : null}
              </div>

              {!searching && searchMeta.note ? (
                <p className="mt-3 flex max-w-2xl items-start gap-2 text-xs leading-5 text-muted">
                  <Info className="mt-0.5" aria-hidden="true" />
                  {searchMeta.note}
                </p>
              ) : null}

              {completenessNote ? (
                <p className="mt-2 flex max-w-2xl items-start gap-2 text-xs leading-5 text-muted">
                  <Info className="mt-0.5" aria-hidden="true" />
                  {completenessNote}
                </p>
              ) : null}
            </div>
          </div>

          {clips.length > 0 ? (
            <div className="mt-8 rounded-2xl border border-border bg-surface p-5">
              <ClipFilters
                channels={channelSummaries}
                activeChannelIds={activeChannelIds}
                selectedCount={selectedIds.size}
                visibleCount={visibleClips.length}
                loadedCount={clips.length}
                onToggleChannel={handleToggleChannel}
                onSelectAllChannels={handleSelectAllChannels}
                onDeselectAllChannels={handleDeselectAllChannels}
                onSelectVisible={handleSelectVisible}
                onSelectLoaded={handleSelectLoaded}
                onClearSelection={handleClearSelection}
              />
            </div>
          ) : null}

          <div className="mt-6">
            <ClipSort
              sort={sort}
              groupByChannel={groupByChannel}
              groupDisabled={groupByWeek}
              onSortChange={handleSortChange}
              onToggleGroup={() => setGroupByChannel((value) => !value)}
            />
          </div>

          {paginationNotice ? (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-border bg-surface p-3.5 text-xs leading-5 text-muted"
            >
              <Info className="mt-0.5" aria-hidden="true" />
              <span>{paginationNotice}</span>
            </div>
          ) : null}

          {paginationError ? (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-danger/40 bg-surface p-3.5 text-xs leading-5 text-muted"
            >
              <AlertTriangle className="mt-0.5 text-danger" aria-hidden="true" />
              <span>{paginationError}</span>
            </div>
          ) : null}

          {clips.length > 0 && !searching ? (
            <ClipTitleSearch
              query={titleQuery}
              resultCount={filteredClips.length}
              totalCount={clips.length}
              onChange={setTitleQuery}
            />
          ) : null}

          <div className="mt-8">
            {searching ? (
              <ClipGrid
                clips={[]}
                groupByChannel={false}
                groupByWeek={false}
                collapsedGroups={collapsedGroups}
                selectedIds={selectedIds}
                loading
                remoteHasMore={false}
                visibleCount={0}
                totalCount={0}
                onToggle={handleToggleClip}
                onOpen={handleOpenClip}
                onToggleGroup={handleToggleGroup}
              />
            ) : !hasSearched ? (
              <div className="rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center sm:px-10 sm:py-16">
                <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-surface-2 text-muted">
                  <SearchX aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-xl font-medium text-foreground">
                  Search live Twitch clips
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                  Add up to nine channels, choose a date range, and run a search. Results
                  are fetched from Twitch by the server using app-only credentials.
                </p>
                <a
                  href="#search"
                  className="cf-btn cf-btn-primary mt-6 h-11 px-5 text-sm"
                >
                  Choose channels
                </a>
              </div>
            ) : searchFailed ? (
              <div className="rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center sm:px-10 sm:py-16">
                <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-surface-2 text-muted">
                  <AlertTriangle aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-xl font-medium text-foreground">
                  The search did not complete
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                  No results were loaded. Review the message above, adjust the channels
                  or dates, and run the search again. Results from an earlier search are
                  never mixed into this one.
                </p>
                <button
                  type="button"
                  onClick={handleSearch}
                  className="cf-btn cf-btn-secondary mt-6 h-11 px-5 text-sm"
                >
                  Try the search again
                </button>
              </div>
            ) : clips.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center sm:px-10 sm:py-16">
                <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-surface-2 text-muted">
                  <SearchX aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-xl font-medium text-foreground">
                  No clips found in this range
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                  Try a wider date range, add more channels, or check that the channel
                  names are spelled correctly. Twitch can also cap how far back clip
                  pagination reaches.
                </p>
                <a
                  href="#search"
                  className="cf-btn cf-btn-secondary mt-6 h-11 px-5 text-sm"
                >
                  Adjust your search
                </a>
              </div>
            ) : filteredClips.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center sm:px-10 sm:py-16">
                <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-surface-2 text-muted">
                  <FilterX aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-xl font-medium text-foreground">
                  {titleFilter
                    ? "No clips match this title search"
                    : activeChannelCount === 0
                      ? "No channels selected"
                      : "No clips match these channels"}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                  {titleFilter
                    ? `No loaded clip titles match “${titleFilter}”. Try a different phrase or clear the title search. Your selected clips are still kept.`
                    : "Every loaded clip is hidden by the channel filter. Your selected clips are still kept."}
                </p>
                {titleFilter ? (
                  <button
                    type="button"
                    onClick={() => setTitleQuery("")}
                    className="cf-btn cf-btn-secondary mt-6 h-11 px-5 text-sm"
                  >
                    Clear title search
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSelectAllChannels}
                    className="cf-btn cf-btn-secondary mt-6 h-11 px-5 text-sm"
                  >
                    Show all channels
                  </button>
                )}
              </div>
            ) : (
              <ClipGrid
                clips={visibleClips}
                groupByChannel={groupByChannel}
                groupByWeek={groupByWeek}
                collapsedGroups={collapsedGroups}
                selectedIds={selectedIds}
                loading={false}
                remoteHasMore={remoteHasMore}
                visibleCount={visibleClips.length}
                totalCount={filteredClips.length}
                onToggle={handleToggleClip}
                onOpen={handleOpenClip}
                onToggleGroup={handleToggleGroup}
              />
            )}
          </div>
            </section>
          </div>
        </div>
      </div>

      {clips.length > 0 ? (
        <SelectionBar
          selectedCount={selectedIds.size}
          loadedCount={clips.length}
          busy={copying}
          notice={copyNotice}
          hasMore={visibleCount < filteredClips.length || remoteHasMore}
          loadingMore={loadingMore}
          loadingAll={loadingAll}
          onCopySelected={handleCopySelected}
          onShowSelected={handleShowSelectedUrls}
          onCopyLoaded={handleCopyLoaded}
          onClear={handleClearSelection}
          onLoadMore={handleLoadMore}
          onLoadAll={handleLoadAll}
          onStopLoadAll={handleStopLoadAll}
        />
      ) : null}

      {showSelectedUrls && selectedClips.length > 0 ? (
        <SelectedUrlsDialog
          clips={selectedClips}
          onClose={handleCloseSelectedUrls}
        />
      ) : null}

      {playerClip ? (
        <ClipPlayer
          clip={playerClip}
          selected={selectedIds.has(playerClip.id)}
          onClose={handleClosePlayer}
          onToggleSelected={() => handleToggleClip(playerClip.id)}
        />
      ) : null}
    </div>
  );
}
