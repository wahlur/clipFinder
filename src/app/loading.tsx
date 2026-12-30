export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-16">
        <div className="space-y-4">
          <div className="cf-skeleton h-4 w-36 rounded" />
          <div className="cf-skeleton h-12 w-full max-w-xl rounded" />
          <div className="cf-skeleton h-12 w-2/3 max-w-md rounded" />
          <div className="cf-skeleton h-4 w-full max-w-lg rounded" />
          <div className="cf-skeleton h-4 w-4/5 max-w-md rounded" />
        </div>
        <div className="cf-skeleton h-72 rounded-2xl" />
      </div>
      <div className="mt-12 border-t border-border pt-6">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="space-y-2">
              <div className="cf-skeleton h-3 w-16 rounded" />
              <div className="cf-skeleton h-4 w-24 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
