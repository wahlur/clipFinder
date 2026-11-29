"use client";

import { ArrowUpDown, ChevronDown, UsersRound } from "lucide-react";
import type { SortOption } from "@/types/clip";
import { SORT_LABELS } from "@/utils/clips";

const SORT_ORDER: SortOption[] = [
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
  groupByCreator: boolean;
  onSortChange: (sort: SortOption) => void;
  onToggleGroup: () => void;
}

export function ClipSort({
  sort,
  groupByCreator,
  onSortChange,
  onToggleGroup,
}: ClipSortProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label
        htmlFor="clip-sort"
        className="cf-label inline-flex items-center gap-1.5"
      >
        <ArrowUpDown className="size-3.5 text-foreground" aria-hidden="true" />
        Sort
      </label>
      <div className="relative">
        <select
          id="clip-sort"
          value={sort}
          onChange={(event) => onSortChange(event.target.value as SortOption)}
          className="cf-input h-9 w-auto appearance-none pl-3 pr-8 text-xs font-medium"
        >
          {SORT_ORDER.map((value) => (
            <option key={value} value={value}>
              {SORT_LABELS[value]}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
      </div>

      <button
        type="button"
        aria-pressed={groupByCreator}
        onClick={onToggleGroup}
        className="cf-chip h-9 px-3 text-xs"
      >
        <UsersRound className="size-3.5" aria-hidden="true" />
        Group by creator
      </button>
    </div>
  );
}
