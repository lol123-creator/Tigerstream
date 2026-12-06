import Link from 'next/link';
import { GenreAtlas, type AtlasGenre } from '@/components/genres/GenreAtlas';
import { RandomGenreButton } from '@/components/genres/RandomGenreButton';
import { MediaRow } from '@/components/MediaRow';
import { PosterWall } from '@/components/genres/PosterWall';
import { getGenreIcon } from '@/lib/genreIcons';
import { genreLook, getMood, MOODS } from '@/lib/genreStyle';
import { MOVIE_CURATED_GENRES, TV_CURATED_GENRES } from '@/lib/tmdb/genres';
import {
  getDiscoverMovies,
  getDiscoverTv,
  getMovieGenres,
  getTvGenres,
} from '@/lib/tmdb/service';
import type { MediaItem } from '@/types/media';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Browse by Genre',
  description: 'Find something to watch by mood or genre.',
};

// Kid mode reads a cookie inside the discover helpers, so this renders per
// request; the underlying TMDB fetches are still cached.
export const dynamic = 'force-dynamic';

export default async function GenresPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; mood?: string }>;
}) {
  const { type: typeParam, mood: moodParam } = await searchParams;
  const type: 'movie' | 'tv' = typeParam === 'tv' ? 'tv' : 'movie';
  const mood = getMood(moodParam);

  const genreList = type === 'movie' ? await getMovieGenres() : await getTvGenres();
  const curated = type === 'movie' ? MOVIE_CURATED_GENRES : TV_CURATED_GENRES;

  // Posters for each tile (one cached discover call per genre).
  const posterLists = await Promise.all(
    genreList.map(async (g) => {
      try {
        const items: MediaItem[] =
          type === 'movie' ? await getDiscoverMovies(g.id, 1) : await getDiscoverTv(g.id, 1);
        return items
          .map((i) => i.poster_path)
          .filter((p): p is string => Boolean(p))
          .slice(0, 3);
      } catch {
        return [] as string[];
      }
    }),
  );
  const atlas: AtlasGenre[] = genreList.map((g, i) => ({ id: g.id, name: g.name, posters: posterLists[i] }));

  let moodMovies: MediaItem[] = [];
  let moodTv: MediaItem[] = [];
  if (mood) {
    [moodMovies, moodTv] = await Promise.all([
      getDiscoverMovies(mood.movie, 1).catch(() => [] as MediaItem[]),
      getDiscoverTv(mood.tv, 1).catch(() => [] as MediaItem[]),
    ]);
  }

  const base = type === 'tv' ? '/genres?type=tv' : '/genres';
  const typeHref = (t: 'movie' | 'tv') => (t === 'tv' ? '/genres?type=tv' : '/genres');
  const randomHrefs = atlas.map((g) => `/${type === 'movie' ? 'movies' : 'tv'}/genre/${g.id}`);

  return (
    <div className="theme-genres relative isolate pb-24">
      <div
        aria-hidden="true"
        data-lite-hide="true"
        className="genres-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[120vh]"
      />

      <PosterWall posters={atlas.flatMap((g) => g.posters)} />

      <div className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
        {/* Hero */}
        <header className="mb-12 max-w-3xl">
          <h1 className="font-display text-5xl font-bold leading-[0.98] tracking-tight text-white md:text-7xl">
            What are you
            <span className="anime-gradient-text block">in the mood for?</span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-ink-2">
            Pick a mood and we’ll line up something that fits, or dive into the atlas and explore every
            genre by its top posters.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="glass flex items-center gap-1 rounded-full p-1" role="tablist" aria-label="Movies or TV">
              {(['movie', 'tv'] as const).map((t) => (
                <Link
                  key={t}
                  href={typeHref(t)}
                  role="tab"
                  aria-selected={type === t}
                  className={`rounded-full px-5 py-1.5 text-sm font-semibold transition-all ${
                    type === t ? 'bg-accent text-[#0A1F2B] shadow-glow' : 'text-ink-2 hover:text-ink-1'
                  }`}
                >
                  {t === 'movie' ? 'Movies' : 'TV Shows'}
                </Link>
              ))}
            </div>
            <RandomGenreButton hrefs={randomHrefs} />
          </div>
        </header>

        {/* Moods */}
        <section aria-label="Pick a mood" className="mb-14">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-9">
            {MOODS.map((m) => {
              const on = mood?.slug === m.slug;
              return (
                <Link
                  key={m.slug}
                  href={`${base}${base.includes('?') ? '&' : '?'}mood=${m.slug}#mood-results`}
                  aria-current={on}
                  className={`group glass flex flex-col items-center gap-1.5 rounded-2xl px-3 py-4 text-center transition-all duration-300 hover:-translate-y-1 hover:border-accent/50 hover:shadow-glow ${
                    on ? 'border-accent/70 bg-accent/15 shadow-glow' : ''
                  }`}
                >
                  <span className="text-3xl transition-transform duration-300 group-hover:scale-125" aria-hidden="true">
                    {m.emoji}
                  </span>
                  <span className={`text-sm font-semibold leading-tight ${on ? 'text-accent' : 'text-ink-1'}`}>{m.label}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {mood && (
          <section id="mood-results" className="mb-16 scroll-mt-28">
            <div className="glass mb-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl px-6 py-5">
              <div className="flex items-center gap-4">
                <span className="text-4xl" aria-hidden="true">{mood.emoji}</span>
                <div>
                  <h2 className="font-display text-2xl font-bold text-ink-1">{mood.label}</h2>
                  <p className="text-sm text-ink-3">{mood.blurb}</p>
                </div>
              </div>
              <Link href={base} className="text-sm font-medium text-accent transition hover:underline">
                Clear mood
              </Link>
            </div>
            <MediaRow title="Movies for this mood" items={moodMovies.slice(0, 18)} />
            <MediaRow title="TV for this mood" items={moodTv.slice(0, 18)} />
          </section>
        )}

        {/* Atlas */}
        <section aria-label="All genres" className="mb-16">
          <h2 className="font-display mb-5 text-2xl font-bold tracking-tight text-ink-1 md:text-3xl">
            The genre atlas
            <span className="ml-3 text-base font-medium text-ink-3">{atlas.length} genres</span>
          </h2>
          <GenreAtlas genres={atlas} type={type} />
        </section>

        {/* Curated collections */}
        <section aria-label="Collections">
          <h2 className="font-display mb-5 text-2xl font-bold tracking-tight text-ink-1 md:text-3xl">
            Hand-picked collections
          </h2>
          <div className="flex flex-wrap gap-3">
            {curated.map((c) => {
              const look = genreLook(c.name);
              return (
                <Link
                  key={c.id}
                  href={`/${type === 'movie' ? 'movies' : 'tv'}/genre/${c.id}`}
                  className="group glass relative overflow-hidden rounded-full px-5 py-3 text-sm font-semibold text-ink-1 transition-all duration-300 hover:-translate-y-0.5 hover:border-transparent"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{ background: `linear-gradient(120deg, ${look.from}, ${look.to})` }}
                  />
                  <span className="mr-2" aria-hidden="true">{getGenreIcon(c.name)}</span>
                  {c.name}
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
