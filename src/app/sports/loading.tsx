export default function Loading() {
  return (
    <div className="pb-16">
      <div className="skeleton-shimmer h-[56vh] w-full" />
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <div className="skeleton-shimmer mb-2 h-10 w-44 rounded-xl" />
        <div className="skeleton-shimmer mb-8 h-4 w-80 max-w-full rounded-lg" />
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton-shimmer h-[72px] rounded-2xl" />
          ))}
        </div>
        <div className="skeleton-shimmer mb-8 h-24 rounded-3xl" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton-shimmer aspect-[4/3] rounded-3xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
