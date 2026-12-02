import { SportsBrowser } from '@/components/sports/SportsBrowser';
import { SportsHero } from '@/components/sports/SportsHero';
import {
  getAllPpvStreams,
  getFeaturedSport,
  getPpvCategories,
  isStreamLive,
} from '@/lib/ppv/service';
import { slimStream } from '@/lib/ppv/status';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sports',
  description: 'Watch live sports streams — football, basketball, MMA, and more.',
};

export const revalidate = 60;

export default async function SportsPage() {
  const [categories, allStreams, featured] = await Promise.all([
    getPpvCategories(),
    getAllPpvStreams(),
    getFeaturedSport(),
  ]);

  const others = allStreams
    .filter((s) => isStreamLive(s) && s.always_live !== 1 && s.id !== featured?.id)
    .sort((a, b) => (Number(b.viewers ?? 0) || 0) - (Number(a.viewers ?? 0) || 0))
    .slice(0, 3);

  return (
    <div className="theme-arena relative isolate pb-16">
      <div
        aria-hidden="true"
        data-lite-hide="true"
        className="arena-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[130vh]"
      />
      <div
        aria-hidden="true"
        data-lite-hide="true"
        className="arena-beams pointer-events-none absolute inset-x-0 top-0 -z-10 h-[80vh]"
      />
      {featured && <SportsHero stream={featured} others={others} />}

      <div id="events" className={`mx-auto max-w-7xl px-4 sm:px-6 ${featured ? 'pt-10' : 'pt-28'}`}>
        <h1 className="font-display mb-1 text-4xl font-bold tracking-tight md:text-5xl">Sports</h1>
        <p className="mb-8 text-sm text-ink-3">
          Live and upcoming events, refreshed every minute. Tap the bell on an upcoming event and we’ll
          remind you when it starts.
        </p>

        <SportsBrowser
          streams={allStreams.map(slimStream)}
          categories={categories.map((c) => ({ id: c.id, name: c.category, count: c.streams.length }))}
          serverNow={Math.floor(Date.now() / 1000)}
        />
      </div>
    </div>
  );
}
