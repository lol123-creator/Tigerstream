import { BrowseTitleList } from '@/components/BrowseTitleList';
import { GenreChips } from '@/components/GenreChips';
import { MediaGrid } from '@/components/MediaGrid';
import { Pagination } from '@/components/Pagination';
import {
  getPopularTvPage,
  getTvGenres,
} from '@/lib/tmdb/service';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'TV Shows',
};

export const revalidate = 3600;

export default async function TvPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const currentPage = Math.max(1, Number(pageParam) || 1);

  const [genres, result] = await Promise.all([
    getTvGenres(),
    getPopularTvPage(currentPage),
  ]);

  const { items: tvShows, totalPages } = result;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-24 sm:px-6">
      <h1 className="font-display mb-2 text-4xl font-bold tracking-tight md:text-5xl">TV Shows</h1>
      <p className="mb-6 text-sm text-ink-3">
        Page {currentPage} of {totalPages} — browse all series below
      </p>

      {/* top-16 matches the navbar's fixed h-16 exactly, so this sits
          flush underneath it with no gap and no overlap. Lighter/more
          translucent than before (was glass-strong) to actually read
          as frosted glass matching the nav, instead of a solid opaque
          bar. */}
      <div className="sticky top-16 z-40 -mx-4 mb-8 border-b border-line glass px-4 py-3 sm:-mx-6 sm:px-6">
        <p className="mb-3 text-xs font-semibold text-ink-4">
          Browse by genre
        </p>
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
  );
}
