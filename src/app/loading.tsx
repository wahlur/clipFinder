export default function Loading() {
  return (
    <div>
      <div className="border-b border-border bg-surface">
        <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
            <div className="space-y-4">
              <div className="h-2.5 w-28 animate-pulse bg-surface-3" />
              <div className="h-10 w-full max-w-xl animate-pulse bg-surface-3" />
              <div className="h-10 w-2/3 max-w-md animate-pulse bg-surface-3" />
              <div className="h-3 w-full max-w-lg animate-pulse bg-surface-3" />
              <div className="h-3 w-4/5 max-w-md animate-pulse bg-surface-3" />
              <div className="mt-6 h-11 w-full max-w-xl border border-border bg-surface-2" />
            </div>
            <div className="h-56 border border-border bg-surface-2" />
          </div>
          <div className="mt-8 h-64 animate-pulse border border-border bg-surface" />
        </div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-8 w-48 animate-pulse bg-surface-3" />
        <div className="mt-6 h-28 animate-pulse border border-border bg-surface" />
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className="aspect-[4/3] animate-pulse border border-border bg-surface"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
