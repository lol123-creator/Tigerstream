import { BrowseTitleList } from '@/components/BrowseTitleList';
import { GenreChips } from '@/components/GenreChips';
import { MediaGrid } from '@/components/MediaGrid';
import { MediaRow } from '@/components/MediaRow';
import { Pagination } from '@/components/Pagination';
import { SpotlightHero } from '@/components/SpotlightHero';
import { TopTenRow } from '@/components/TopTenRow';
import {
  getMovieGenres,
  getNowPlayingMovies,
  getPopularMoviesPage,
  getTopRatedMovies,
  getTrendingMovies,
} from '@/lib/tmdb/service';
import type { MediaItem } from '@/types/media';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Movies',
};

export const dynamic = 'force-dynamic';

function spotlight(items: MediaItem[]): MediaItem[] {
  return items
    .filter((i) => i.backdrop_path && i.poster_path && i.overview.length > 40)
    .slice(0, 5);
}

export default async function MoviesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const currentPage = Math.max(1, Number(pageParam) || 1);
  const first = currentPage === 1;

  const [genres, result, trending, nowPlaying, topRated] = await Promise.all([
    getMovieGenres(),
    getPopularMoviesPage(currentPage),
    first ? getTrendingMovies(1) : Promise.resolve([]),
    first ? getNowPlayingMovies(1) : Promise.resolve([]),
    first ? getTopRatedMovies(1) : Promise.resolve([]),
  ]);

  const { items: movies, totalPages } = result;
  const slides = spotlight(trending);

  return (
    <div className="theme-cinema relative isolate pb-16">
      <div
        aria-hidden="true"
        data-lite-hide="true"
        className="cinema-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[130vh]"
      />

      {first && slides.length > 0 && <SpotlightHero slides={slides} variant="cinema" />}

      <div className={`mx-auto max-w-7xl px-4 sm:px-6 ${first && slides.length > 0 ? 'mt-10' : 'pt-28'}`}>
        {first && (
          <div className="mb-10 space-y-2">
            <MediaRow title="Now Playing" items={nowPlaying.slice(0, 18)} />
            <TopTenRow title="Top 10 Rated Movies" items={topRated} />
          </div>
        )}

        <h1 className="font-display mb-1 text-4xl font-bold tracking-tight md:text-5xl">
          {first ? 'All movies' : 'Movies'}
        </h1>
        <p className="mb-6 text-sm text-ink-3">
          Page {currentPage} of {totalPages} · most popular first
        </p>

        <div className="glass sticky top-[4.5rem] z-40 mb-8 rounded-3xl p-3">
          <p className="mb-2 px-1 text-xs font-semibold text-ink-4">Browse by genre</p>
          <GenreChips type="movie" genres={genres} />
        </div>

        <BrowseTitleList heading="Movie Titles on This Page" items={movies} />
        <MediaGrid items={movies} priorityCount={18} />

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          buildHref={(p) => `/movies?page=${p}`}
        />
      </div>
    </div>
  );
}
