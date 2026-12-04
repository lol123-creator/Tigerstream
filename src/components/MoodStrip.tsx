import Link from 'next/link';
import { MOODS } from '@/lib/genreStyle';

/** One-tap moods under the home hero. Each opens the genre page's matching shelf. */
export function MoodStrip() {
  return (
    <section aria-label="Pick a mood" className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
      <h2 className="font-display mb-3 text-xl font-bold tracking-tight text-ink-1 md:text-2xl">
        What’s the mood?
      </h2>
      <div className="scrollbar-hide -mx-1 flex gap-3 overflow-x-auto px-1 py-1">
        {MOODS.map((m) => (
          <Link
            key={m.slug}
            href={`/genres?mood=${m.slug}#mood-results`}
            className="group glass flex shrink-0 items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-semibold text-ink-1 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-glow"
          >
            <span className="text-xl transition-transform duration-300 group-hover:scale-125" aria-hidden="true">
              {m.emoji}
            </span>
            {m.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
