import { Suspense } from 'react';
import { ContinueWatchingRow } from '@/components/ContinueWatchingRow';
import { RecentlyViewedRow } from '@/components/RecentlyViewedRow';
import { FavoritesRow } from '@/components/FavoritesRow';
import { BecauseYouWatched } from '@/components/BecauseYouWatched';
import { Hero, type HeroSlide } from '@/components/Hero';
import { MediaRow } from '@/components/MediaRow';
import { GenreFilterRow } from '@/components/GenreFilterRow';
import { TopTenRow } from '@/components/TopTenRow';
import { SportsRow } from '@/components/sports/SportsRow';
import { SectionTiles } from '@/components/SectionTiles';
import { MoodStrip } from '@/components/MoodStrip';
import { seasonalShelf } from '@/lib/seasonal';
import { HomeMoreRows } from '@/components/HomeMoreRows';
import { HomeMoreRowsSkeleton } from '@/components/HomeMoreRowsSkeleton';
import { getHomeSportsRow } from '@/lib/ppv/service';
import { HOME_ROW_SIZE } from '@/lib/tmdb/service';
import {
  getComingSoon,
  getNewMovies,
  getNewTvSeries,
  getDiscoverMovies,
  getHiddenGems,
  getTrendingThisWeek,
  getTrendingToday,
} from '@/lib/tmdb/service';

/**
 * Render on-demand instead of at build time.
 *
 * This page mixes live external data (PPV sports feed, TMDB trending)
 * inside a top-level Promise.all + a nested Suspense boundary, which
 * triggers a stack-overflow bug in Next 15.5.x's static-generation
 * worker ("Generating static pages" step). Forcing dynamic rendering
 * skips that codepath entirely; the underlying fetch() calls still use
 * their own `revalidate` windows, so response caching is unaffected.
 */
export const dynamic = 'force-dynamic';

function row<T>(items: T[]): T[] {
  return items.slice(0, HOME_ROW_SIZE);
}

export default async function HomePage() {
  const shelf = seasonalShelf();
  const [trendingToday, trendingWeek, newMovies, newTv, comingSoon, sportsRow, hiddenGems, seasonal] =
    await Promise.all([
      getTrendingToday(),
      getTrendingThisWeek(),
      getNewMovies(3),
      getNewTvSeries(3),
      getComingSoon(2),
      getHomeSportsRow(16),
      getHiddenGems(),
      shelf ? getDiscoverMovies(shelf.genres, 1).catch(() => []) : Promise.resolve([]),
    ]);

  const heroSlides: HeroSlide[] = trendingToday.slice(0, 6).map((t) => ({
    item: t,
    badge: t.type === 'movie' ? 'Hot Movie Today' : 'Hot Series Today',
  }));

  return (
    <>
      <Hero slides={heroSlides} />
      <div className="relative z-10 -mt-8 space-y-2 pb-16">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -top-40 -z-10 h-96 bg-ambient-glow opacity-90"
        />
        <SectionTiles />
        <MoodStrip />
        <FavoritesRow />
        <ContinueWatchingRow />
        <RecentlyViewedRow />
        <BecauseYouWatched />
        <div style={{contentVisibility:'auto', containIntrinsicSize:'auto 300px'}}><SportsRow title={sportsRow.title} streams={sportsRow.streams} /></div>
        <div style={{contentVisibility:'auto', containIntrinsicSize:'auto 300px'}}><GenreFilterRow title="Hot Right Now" items={row(trendingToday)} /></div>
        <TopTenRow title="Top 10 This Week" items={trendingWeek} />
        <MediaRow title="New Movies" items={row(newMovies)} />
        <MediaRow title="New TV Series" items={row(newTv)} />
        {shelf && seasonal.length > 0 && <MediaRow title={shelf.title} items={row(seasonal)} />}
        {hiddenGems.length > 0 && <MediaRow title="Hidden gems" items={row(hiddenGems)} />}
        {comingSoon.length > 0 && (
          <MediaRow title="Coming Soon" items={row(comingSoon)} />
        )}

        <Suspense fallback={<HomeMoreRowsSkeleton />}>
          <HomeMoreRows />
        </Suspense>
      </div>
    </>
  );
}
