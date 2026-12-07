import Link from 'next/link';
import { AnimeHero } from '@/components/anime/AnimeHero';
import { AnimeMarquee } from '@/components/anime/AnimeMarquee';
import { VibeTiles } from '@/components/anime/VibeTiles';
import { MediaGrid } from '@/components/MediaGrid';
import { MediaRow } from '@/components/MediaRow';
import { Pagination } from '@/components/Pagination';
import { TopTenRow } from '@/components/TopTenRow';
import { ANIME_CATEGORIES, getAnimeCategory } from '@/lib/tmdb/genres';
import {
  getAnimeMovies,
  getAnimeTvShows,
  getAnimeMoviesPage,
  getAnimeTvPage,
  getTopRatedAnime,
  getNewAnime,
  getGhibliFilms,
  getAnimeCategoryCombined,
} from '@/lib/tmdb/service';
import type { MediaItem } from '@/types/media';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Anime',
  description: 'Browse anime movies and TV shows.',
};

/**
 * Render on-demand instead of at build time.
 *
 * This page fetches live external data (TMDB anime listings)
 * which triggers a stack-overflow bug in Next 15.5.x's static-generation
 * worker ("Generating static pages" step). Forcing dynamic rendering
 * skips that codepath entirely; the underlying fetch() calls still use
 * their own `revalidate` windows, so response caching is unaffected.
 */
export const dynamic = 'force-dynamic';

type Tab = 'all' | 'movies' | 'shows';

/** Small gradient kanji tag shown beside a row title. */
function Kanji({ text }: { text: string }) {
  return (
    <span className="anime-kanji select-none font-display text-lg font-bold" aria-hidden="true">
      {text}
    </span>
  );
}

function spotlightSlides(topRated: MediaItem[], fresh: MediaItem[]): MediaItem[] {
  const ok = (i: MediaItem) => Boolean(i.backdrop_path && i.poster_path && i.overview.length > 40);
  const picks = [...topRated.filter(ok).slice(0, 3), ...fresh.filter(ok).slice(0, 3)];
  const seen = new Set<number>();
  const out: MediaItem[] = [];
  for (const p of picks) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
    if (out.length === 5) break;
  }
  return out;
}

export default async function AnimePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string; category?: string }>;
}) {
  const { tab: tabParam, page: pageParam, category: categoryParam } = await searchParams;
  const tab: Tab = tabParam === 'movies' ? 'movies' : tabParam === 'shows' ? 'shows' : 'all';
  const currentPage = Math.max(1, Number(pageParam) || 1);
  const category = tab === 'all' ? getAnimeCategory(categoryParam ?? '') : undefined;
  const isOverview = tab === 'all' && !category;

  /* ── Data fetching ── */
  let gridItems: MediaItem[] = [];
  let totalPages = 1;
  let overview:
    | {
        slides: MediaItem[];
        newAnime: MediaItem[];
        ghibli: MediaItem[];
        topRated: MediaItem[];
        movies: MediaItem[];
        shows: MediaItem[];
      }
    | null = null;

  if (tab === 'movies') {
    const result = await getAnimeMoviesPage(currentPage);
    gridItems = result.items;
    totalPages = result.totalPages;
  } else if (tab === 'shows') {
    const result = await getAnimeTvPage(currentPage);
    gridItems = result.items;
    totalPages = result.totalPages;
  } else if (category) {
    gridItems = await getAnimeCategoryCombined(category.movieGenres, category.tvGenres);
  } else {
    const [newAnime, ghibli, topRated, movies, shows] = await Promise.all([
      getNewAnime(1),
      getGhibliFilms(1),
      getTopRatedAnime(1),
      getAnimeMovies(2),
      getAnimeTvShows(2),
    ]);
    overview = { slides: spotlightSlides(topRated, newAnime), newAnime, ghibli, topRated, movies, shows };
  }

  function tabHref(t: Tab) {
    return t === 'all' ? '/anime' : `/anime?tab=${t}`;
  }

  const tabs: { label: string; value: Tab }[] = [
    { label: 'All', value: 'all' },
    { label: 'Movies', value: 'movies' },
    { label: 'Shows', value: 'shows' },
  ];

  const chip = (on: boolean) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
      on
        ? 'bg-accent/20 text-accent ring-1 ring-accent/40'
        : 'text-ink-3 hover:bg-white/[0.08] hover:text-ink-1'
    }`;

  return (
    <div className="theme-anime relative isolate pb-16">
      {/* Pink / violet / cyan light behind the whole page */}
      <div
        aria-hidden="true"
        data-lite-hide="true"
        className="anime-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[130vh]"
      />

      {overview && overview.slides.length > 0 && (
        <>
          <AnimeHero slides={overview.slides} />
          <AnimeMarquee />
        </>
      )}

      <div
        className={`mx-auto max-w-7xl px-4 sm:px-6 ${
          overview && overview.slides.length > 0 ? 'mt-10' : 'pt-28'
        }`}
      >
        {!isOverview && (
          <>
            <h1 className="font-display anime-gradient-text mb-1 text-4xl font-bold tracking-tight md:text-6xl">
              {category ? category.name : tab === 'movies' ? 'Anime Movies' : 'Anime Shows'}
            </h1>
            <p className="mb-6 text-sm text-ink-3">
              {category
                ? 'Curated anime picks in this vibe.'
                : 'Everything we have, most popular first.'}
            </p>
          </>
        )}

        {/* Tabs + vibe chips */}
        <div className="glass sticky top-[4.5rem] z-40 mb-8 rounded-3xl p-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="glass flex items-center gap-1 rounded-full p-1" role="tablist" aria-label="Anime type">
              {tabs.map(({ label, value }) => (
                <a
                  key={value}
                  href={tabHref(value)}
                  role="tab"
                  aria-selected={tab === value && !category}
                  className={`rounded-full px-5 py-1.5 text-sm font-semibold transition-all ${
                    tab === value && !category
                      ? 'bg-gradient-to-r from-accent to-[#ffb36b] text-[#1a0612] shadow-glow'
                      : 'text-ink-2 hover:text-ink-1'
                  }`}
                >
                  {label}
                </a>
              ))}
            </div>

            <Link href="/anime/schedule" className="glass inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold text-ink-1 transition hover:border-accent/50 hover:text-accent">
              <span aria-hidden="true">📅</span> Airing schedule
            </Link>

            {tab === 'all' && (
              <div className="scrollbar-hide flex min-w-0 flex-1 gap-1.5 overflow-x-auto">
                <Link href="/anime" className={chip(!category)}>
                  Overview
                </Link>
                {ANIME_CATEGORIES.map((c) => (
                  <Link key={c.slug} href={`/anime?category=${c.slug}`} className={chip(category?.slug === c.slug)}>
                    {c.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        {overview ? (
          <>
            <VibeTiles />
            <div className="space-y-2">
              {overview.newAnime.length > 0 && (
                <MediaRow title="New This Season" titleAddon={<Kanji text="今期" />} items={overview.newAnime.slice(0, 18)} />
              )}
              {overview.topRated.length > 0 && (
                <TopTenRow title="Top 10 Anime" titleAddon={<Kanji text="人気" />} items={overview.topRated} />
              )}
              {overview.ghibli.length > 0 && (
                <MediaRow title="Studio Ghibli Collection" titleAddon={<Kanji text="ジブリ" />} items={overview.ghibli.slice(0, 18)} />
              )}
              <MediaRow title="Popular Anime Movies" titleAddon={<Kanji text="映画" />} items={overview.movies.slice(0, 18)} />
              <MediaRow title="Popular Anime Shows" titleAddon={<Kanji text="連載" />} items={overview.shows.slice(0, 18)} />
            </div>
          </>
        ) : category ? (
          <MediaGrid items={gridItems} priorityCount={12} />
        ) : (
          <>
            {currentPage > 1 && (
              <p className="mb-4 text-sm text-ink-3">
                Page {currentPage} of {totalPages}
              </p>
            )}
            <MediaGrid items={gridItems} priorityCount={18} />
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              buildHref={(p) => `/anime?tab=${tab}&page=${p}`}
            />
          </>
        )}
      </div>
    </div>
  );
}
