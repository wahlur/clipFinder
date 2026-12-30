export function ClipSkeleton() {
  return (
    <div
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface"
      aria-hidden="true"
    >
      <div className="cf-skeleton aspect-video border-b border-border" />
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="cf-skeleton h-3 w-24 rounded" />
          <div className="cf-skeleton h-3 w-10 rounded" />
        </div>
        <div className="cf-skeleton h-4 w-11/12 rounded" />
        <div className="cf-skeleton h-4 w-2/3 rounded" />
        <div className="cf-skeleton h-3 w-1/2 rounded" />
        <div className="flex justify-between border-t border-border pt-3">
          <div className="cf-skeleton h-3 w-14 rounded" />
          <div className="cf-skeleton h-3 w-12 rounded" />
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
