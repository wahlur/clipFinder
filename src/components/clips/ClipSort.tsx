"use client";

import { ArrowUpDown, ChevronDown, Tv } from "lucide-react";
import type { SortOption } from "@/types/clip";
import { SORT_LABELS } from "@/utils/clips";

const SORT_ORDER: SortOption[] = [
  "top-weekly",
  "newest",
  "oldest",
  "most-viewed",
  "least-viewed",
  "channel-asc",
  "channel-desc",
  "creator-asc",
  "creator-desc",
];

interface ClipSortProps {
  sort: SortOption;
  groupByChannel: boolean;
  groupDisabled?: boolean;
  onSortChange: (sort: SortOption) => void;
  onToggleGroup: () => void;
}

export function ClipSort({
  sort,
  groupByChannel,
  groupDisabled = false,
  onSortChange,
  onToggleGroup,
}: ClipSortProps) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div>
        <label
          htmlFor="clip-sort"
          className="mb-1.5 flex items-center gap-1.5 font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-muted"
        >
          <ArrowUpDown className="size-3 text-accent" aria-hidden="true" />
          Sort
        </label>
        <div className="relative">
          <select
            id="clip-sort"
            value={sort}
            onChange={(event) => onSortChange(event.target.value as SortOption)}
            className="cf-input h-10 w-auto min-w-44 appearance-none pr-9 text-xs font-medium"
          >
            {SORT_ORDER.map((value) => (
              <option key={value} value={value}>
                {SORT_LABELS[value]}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
        </div>
      </div>

      <button
        type="button"
        aria-pressed={groupByChannel}
        disabled={groupDisabled}
        onClick={onToggleGroup}
        title={
          groupDisabled
            ? "Switch to another sort to group by channel"
            : undefined
        }
        className="cf-chip h-10 px-4 text-[11px]"
      >
        <Tv className="size-3.5" aria-hidden="true" />
        Group by channel
      </button>
    </div>
  );
}
