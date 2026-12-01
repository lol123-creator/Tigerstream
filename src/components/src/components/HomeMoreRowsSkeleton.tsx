/** Lightweight skeleton shown while below-fold rows stream in. */
export function HomeMoreRowsSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 3 }).map((_, i) => (
        <section key={i} className="mb-10 px-4 sm:px-6">
          <div className="mb-4 skeleton-shimmer h-6 w-44 rounded-lg" />
          <div className="flex gap-3 overflow-hidden">
            {Array.from({ length: 6 }).map((__, j) => (
              <div key={j} className="aspect-[2/3] w-[clamp(140px,18vw,200px)] skeleton-shimmer shrink-0 rounded-xl" />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}