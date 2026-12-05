import type { TitleReview } from '@/lib/tmdb/service';

/** What other viewers thought. Long reviews fold away so the page stays tidy. */
export function ReviewsSection({ reviews }: { reviews: TitleReview[] }) {
  if (reviews.length === 0) return null;
  return (
    <section aria-label="Reviews" className="mx-auto mt-12 max-w-7xl px-4 sm:px-6">
      <h2 className="font-display mb-5 text-xl font-bold tracking-tight text-ink-1 md:text-2xl">
        What people are saying
      </h2>
      <div className="grid gap-4 md:grid-cols-2">
        {reviews.map((r) => {
          const long = r.content.length > 380;
          const lead = long ? `${r.content.slice(0, 380).trimEnd()}…` : r.content;
          return (
            <article key={r.id} className="glass rounded-3xl p-5">
              <header className="mb-3 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/20 text-sm font-bold text-accent">
                    {r.author.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-1">{r.author}</p>
                    <p className="text-xs text-ink-4">
                      {new Date(r.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
                {r.rating != null && (
                  <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-xs font-bold text-[#0A1F2B]">
                    {r.rating}/10
                  </span>
                )}
              </header>
              {long ? (
                <details className="group text-sm leading-relaxed text-ink-2">
                  <summary className="cursor-pointer list-none">
                    <span className="whitespace-pre-line group-open:hidden">{lead}</span>
                    <span className="mt-2 block text-xs font-semibold text-accent group-open:hidden">Read more</span>
                  </summary>
                  <p className="whitespace-pre-line">{r.content}</p>
                </details>
              ) : (
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-2">{r.content}</p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
