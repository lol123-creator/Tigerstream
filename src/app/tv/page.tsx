import { BrowseTitleList } from '@/components/BrowseTitleList';
import { GenreChips } from '@/components/GenreChips';
import { MediaGrid } from '@/components/MediaGrid';
import { MediaRow } from '@/components/MediaRow';
import { Pagination } from '@/components/Pagination';
import { SpotlightHero } from '@/components/SpotlightHero';
import { TopTenRow } from '@/components/TopTenRow';
import {
  getNewTvSeries,
  getPopularTvPage,
  getTopRatedTv,
  getTrendingTv,
  getTvGenres,
} from '@/lib/tmdb/service';
import type { MediaItem } from '@/types/media';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'TV Shows',
};

export const revalidate = 3600;

function spotlight(items: MediaItem[]): MediaItem[] {
  return items
    .filter((i) => i.backdrop_path && i.poster_path && i.overview.length > 40)
    .slice(0, 5);
}

export default async function TvPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const currentPage = Math.max(1, Number(pageParam) || 1);
  const first = currentPage === 1;

  const [genres, result, trending, fresh, topRated] = await Promise.all([
    getTvGenres(),
    getPopularTvPage(currentPage),
    first ? getTrendingTv(1) : Promise.resolve([]),
    first ? getNewTvSeries(1) : Promise.resolve([]),
    first ? getTopRatedTv(1) : Promise.resolve([]),
  ]);

  const { items: tvShows, totalPages } = result;
  const slides = spotlight(trending);

  return (
    <div className="theme-series relative isolate pb-16">
      <div
        aria-hidden="true"
        data-lite-hide="true"
        className="series-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[130vh]"
      />

      {first && slides.length > 0 && <SpotlightHero slides={slides} variant="series" />}

      <div className={`mx-auto max-w-7xl px-4 sm:px-6 ${first && slides.length > 0 ? 'mt-10' : 'pt-28'}`}>
        {first && (
          <div className="mb-10 space-y-2">
            <MediaRow title="New Series" items={fresh.slice(0, 18)} />
            <TopTenRow title="Top 10 Rated Series" items={topRated} />
          </div>
        )}

        <h1 className="font-display mb-1 text-4xl font-bold tracking-tight md:text-5xl">
          {first ? 'All shows' : 'TV Shows'}
        </h1>
        <p className="mb-6 text-sm text-ink-3">
          Page {currentPage} of {totalPages} · most popular first
        </p>

        <div className="glass sticky top-[4.5rem] z-40 mb-8 rounded-3xl p-3">
          <p className="mb-2 px-1 text-xs font-semibold text-ink-4">Browse by genre</p>
          <GenreChips type="tv" genres={genres} />
        </div>

        <BrowseTitleList heading="TV Show Titles on This Page" items={tvShows} />
        <MediaGrid items={tvShows} priorityCount={18} />

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          buildHref={(p) => `/tv?page=${p}`}
        />
      </div>
    </div>
  );
}
