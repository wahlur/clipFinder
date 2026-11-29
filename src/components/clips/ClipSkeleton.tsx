export function ClipSkeleton() {
  return (
    <div
      className="flex flex-col overflow-hidden border border-border bg-surface"
      aria-hidden="true"
    >
      <div className="aspect-video animate-pulse bg-surface-3" />
      <div className="space-y-2.5 p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="h-2.5 w-24 animate-pulse bg-surface-3" />
          <div className="h-2.5 w-10 animate-pulse bg-surface-3" />
        </div>
        <div className="h-3.5 w-11/12 animate-pulse bg-surface-3" />
        <div className="h-3.5 w-2/3 animate-pulse bg-surface-3" />
        <div className="h-2.5 w-1/2 animate-pulse bg-surface-3" />
        <div className="flex justify-between border-t border-border pt-2.5">
          <div className="h-2.5 w-14 animate-pulse bg-surface-3" />
          <div className="h-2.5 w-12 animate-pulse bg-surface-3" />
        </div>
      </div>
    </div>
  );
}

export function ClipGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:gap-5 xl:grid-cols-4"
      aria-label="Loading clips"
      role="status"
    >
      {Array.from({ length: count }, (_, index) => (
        <ClipSkeleton key={index} />
      ))}
      <span className="sr-only">Loading clips…</span>
    </div>
  );
}
