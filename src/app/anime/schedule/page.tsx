import Link from 'next/link';
import { MediaCard } from '@/components/MediaCard';
import { getAnimeAiringOnDate } from '@/lib/tmdb/service';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Anime Airing Schedule',
  description: 'Which anime have a new episode on each day this week.',
};

export const dynamic = 'force-dynamic';

function isoDay(offset: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

function label(offset: number): { top: string; bottom: string } {
  const d = new Date(isoDay(offset) + 'T12:00:00Z');
  const top = offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  const bottom = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return { top, bottom };
}

export default async function AnimeSchedulePage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const { day } = await searchParams;
  const offset = Math.min(6, Math.max(0, Number(day) || 0));
  const shows = await getAnimeAiringOnDate(isoDay(offset));
  const chosen = label(offset);

  return (
    <div className="theme-anime relative isolate pb-24">
      <div aria-hidden="true" data-lite-hide="true" className="anime-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[120vh]" />
      <div className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
        <Link href="/anime" className="glass mb-5 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink-1 transition hover:bg-white/15">
          ← Anime
        </Link>
        <h1 className="font-display mb-2 text-5xl font-bold leading-[0.98] tracking-tight md:text-7xl">
          <span className="anime-gradient-text">Airing schedule</span>
        </h1>
        <p className="mb-8 max-w-xl text-sm text-ink-3">New episodes by day, for the week ahead. Dates follow UTC, so a late-night broadcast can land a day earlier or later where you live.</p>

        <div className="glass sticky top-[4.5rem] z-40 mb-8 flex gap-2 overflow-x-auto rounded-3xl p-2" role="tablist" aria-label="Day">
          {Array.from({ length: 7 }, (_, i) => {
            const l = label(i);
            const on = i === offset;
            return (
              <Link
                key={i}
                href={i === 0 ? '/anime/schedule' : `/anime/schedule?day=${i}`}
                role="tab"
                aria-selected={on}
                className={`shrink-0 rounded-2xl px-5 py-2.5 text-center transition-all ${
                  on ? 'bg-gradient-to-r from-accent to-[#ffb36b] text-[#1a0612] shadow-glow' : 'text-ink-2 hover:bg-white/[0.07] hover:text-ink-1'
                }`}
              >
                <span className="block text-sm font-bold">{l.top}</span>
                <span className="block text-xs opacity-80">{l.bottom}</span>
              </Link>
            );
          })}
        </div>

        <h2 className="font-display mb-5 text-2xl font-bold text-ink-1">
          {chosen.top}, {chosen.bottom}
          <span className="ml-3 text-base font-medium text-ink-3">{shows.length} airing</span>
        </h2>

        {shows.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {shows.map((s) => (
              <div key={s.id} className="w-full">
                <MediaCard item={s} variant="grid" />
              </div>
            ))}
          </div>
        ) : (
          <p className="glass rounded-3xl p-10 text-center text-sm text-ink-3">No anime listed for this day yet. Try another day.</p>
        )}
      </div>
    </div>
  );
}
