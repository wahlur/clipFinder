"use client";

import { useRef } from "react";
import { Search, X } from "lucide-react";

interface ClipTitleSearchProps {
  query: string;
  resultCount: number;
  totalCount: number;
  onChange: (query: string) => void;
}

export function ClipTitleSearch({
  query,
  resultCount,
  totalCount,
  onChange,
}: ClipTitleSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const hasQuery = query.trim().length > 0;

  return (
    <div className="mt-4 rounded-xl border border-border bg-surface px-4 py-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id="clip-title-search"
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            aria-label="Filter clips by title"
            value={query}
            onChange={(event) => onChange(event.target.value)}
            placeholder="Type a title to filter clips…"
            className="cf-input h-10 pl-9 pr-10 text-[13px]"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                onChange("");
                inputRef.current?.focus();
              }}
              aria-label="Clear title search"
              title="Clear title search"
              className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
            >
              <X aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {hasQuery ? (
          <p className="shrink-0 text-xs text-muted" aria-live="polite">
            <span className="font-medium text-foreground tabular-nums">
              {resultCount}
            </span>{" "}
            of <span className="tabular-nums">{totalCount}</span> clips
          </p>
        ) : null}
      </div>
    </div>
  );
}
