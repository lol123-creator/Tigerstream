import { rankVideos } from '@/lib/tmdb/videos';
import {
  movies as fallbackMovies,
  tvShows as fallbackTvShows,
  getMovie as fallbackGetMovie,
  getTvShow as fallbackGetTvShow,
  searchCatalog as fallbackSearch,
} from '@/lib/catalog';
import type { MediaItem, Movie, TvShow } from '@/types/media';
import { isTmdbEnabled, tmdbFetch } from './client';
import { dedupeById, fetchPaged } from './fetch-pages';
import { MOVIE_GENRES, TV_GENRES, type Genre } from './genres';
import { featured as fallbackFeatured } from '@/lib/catalog';
import { filterKidSafe, isDetailBlockedForKid, kidDiscoverParams } from '@/lib/kid-mode';
import {
  mapMovieDetail,
  mapMovieSummary,
  mapSearchResult,
  mapTrendingItem,
  mapTvDetail,
  mapTvHeroDetail,
  mapTvSummary,
} from './mappers';
import type {
  TmdbMovieDetail,
  TmdbPaginated,
  TmdbMovieSummary,
  TmdbSeasonDetail,
  TmdbTrendingResult,
  TmdbTvDetail,
  TmdbTvSummary,
  TmdbVideo,
  TmdbSearchResult,
  TmdbPersonDetail,
  TmdbPersonCombinedCredits,
} from './types';

export const BROWSE_PAGE_COUNT = 15;
export const PAGE_SIZE = 20;

const HOME_ROW_SIZE = 14;

export { HOME_ROW_SIZE };

async function fetchMoviePopularPage(page: number): Promise<Movie[]> {
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/movie/popular', {
    page,
  });
  return data.results.map((m) => mapMovieSummary(m));
}

async function fetchTvPopularPage(page: number): Promise<TvShow[]> {
  const data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>('/tv/popular', { page });
  return data.results.map((t) => mapTvSummary(t));
}

async function fetchMovieTopRatedPage(page: number): Promise<Movie[]> {
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/movie/top_rated', {
    page,
  });
  return data.results.map((m) => mapMovieSummary(m));
}

async function fetchTvTopRatedPage(page: number): Promise<TvShow[]> {
  const data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>('/tv/top_rated', { page });
  return data.results.map((t) => mapTvSummary(t));
}

async function fetchDiscoverMoviePage(
  page: number,
  genreIds: string,
): Promise<Movie[]> {
  const kidParams = await kidDiscoverParams('movie');
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/discover/movie', {
    with_genres: genreIds,
    sort_by: 'popularity.desc',
    page,
    ...kidParams,
  });
  return data.results.map((m) => mapMovieSummary(m));
}

async function fetchDiscoverTvPage(page: number, genreIds: string): Promise<TvShow[]> {
  const kidParams = await kidDiscoverParams('tv');
  const data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>('/discover/tv', {
    with_genres: genreIds,
    sort_by: 'popularity.desc',
    page,
    ...kidParams,
  });
  return data.results.map((t) => mapTvSummary(t));
}

async function fetchTrendingMoviePage(page: number): Promise<Movie[]> {
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>(
    '/trending/movie/week',
    { page },
  );
  return data.results.map((m) => mapMovieSummary(m));
}

async function fetchTrendingTvPage(page: number): Promise<TvShow[]> {
  const data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>('/trending/tv/week', {
    page,
  });
  return data.results.map((t) => mapTvSummary(t));
}

async function fetchNowPlayingPage(page: number): Promise<Movie[]> {
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/movie/now_playing', {
    page,
  });
  return data.results.map((m) => mapMovieSummary(m));
}

const HOT_REVALIDATE = 1800;

export async function getTrendingToday(): Promise<MediaItem[]> {
  if (!isTmdbEnabled()) return [];
  const data = await tmdbFetch<TmdbPaginated<TmdbTrendingResult>>(
    '/trending/all/day',
    {},
    HOT_REVALIDATE,
  );
  const items = data.results
    .map(mapTrendingItem)
    .filter((x): x is MediaItem => x != null);
  return filterKidSafe(dedupeById(items));
}

export async function getTrendingThisWeek(): Promise<MediaItem[]> {
  if (!isTmdbEnabled()) return [];
  const data = await tmdbFetch<TmdbPaginated<TmdbTrendingResult>>('/trending/all/week');
  const items = data.results
    .map(mapTrendingItem)
    .filter((x): x is MediaItem => x != null);
  return filterKidSafe(dedupeById(items));
}

async function fetchNewMoviesPage(page: number): Promise<Movie[]> {
  const today = new Date().toISOString().slice(0, 10);
  const kidParams = await kidDiscoverParams('movie');
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>(
    '/discover/movie',
    {
      sort_by: 'primary_release_date.desc',
      'primary_release_date.lte': today,
      'vote_count.gte': '25',
      region: 'US',
      page,
      ...kidParams,
    },
    HOT_REVALIDATE,
  );
  return data.results.map((m) => mapMovieSummary(m));
}

async function fetchNewTvPage(page: number): Promise<TvShow[]> {
  const today = new Date().toISOString().slice(0, 10);
  const kidParams = await kidDiscoverParams('tv');
  const data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>(
    '/discover/tv',
    {
      sort_by: 'first_air_date.desc',
      'first_air_date.lte': today,
      'vote_count.gte': '25',
      page,
      ...kidParams,
    },
    HOT_REVALIDATE,
  );
  return data.results.map((t) => mapTvSummary(t));
}

export async function getNewMovies(pages = 3): Promise<Movie[]> {
  if (!isTmdbEnabled()) return fallbackMovies;
  return filterKidSafe(dedupeById(await fetchPaged(pages, fetchNewMoviesPage)));
}

export async function getNewTvSeries(pages = 3): Promise<TvShow[]> {
  if (!isTmdbEnabled()) return fallbackTvShows;
  return filterKidSafe(dedupeById(await fetchPaged(pages, fetchNewTvPage)));
}

// ADD this block anywhere in src/lib/tmdb/service.ts - right after
// getNewTvSeries is a natural spot. Doesn't replace anything existing,
// just adds three new pieces: two page-fetchers and one exported
// function, following the exact same pattern as getNewMovies/getNewTv
// right above it.

async function fetchComingSoonMoviePage(page: number): Promise<Movie[]> {
  const today = new Date().toISOString().slice(0, 10);
  const kidParams = await kidDiscoverParams('movie');
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>(
    '/discover/movie',
    {
      sort_by: 'primary_release_date.asc',
      'primary_release_date.gte': today,
      region: 'US',
      page,
      ...kidParams,
    },
    HOT_REVALIDATE,
  );
  return data.results.map((m) => mapMovieSummary(m));
}

async function fetchComingSoonTvPage(page: number): Promise<TvShow[]> {
  const today = new Date().toISOString().slice(0, 10);
  const kidParams = await kidDiscoverParams('tv');
  const data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>(
    '/discover/tv',
    {
      sort_by: 'first_air_date.asc',
      'first_air_date.gte': today,
      page,
      ...kidParams,
    },
    HOT_REVALIDATE,
  );
  return data.results.map((t) => mapTvSummary(t));
}

/**
 * Movies + TV combined, nearest release date first - powers the
 * homepage's "Coming Soon" row and is what actually puts unreleased
 * titles (with a future release date) in front of users at all, so
 * MediaCard's "Coming Soon" badge has something to attach to. None of
 * the other homepage rows (trending/popular/top-rated/now-playing)
 * ever surface unreleased titles - they're all driven by real
 * engagement data unreleased content doesn't have yet.
 */
export async function getComingSoon(pages = 2): Promise<MediaItem[]> {
  if (!isTmdbEnabled()) return [];
  const [movies, shows] = await Promise.all([
    fetchPaged(pages, fetchComingSoonMoviePage),
    fetchPaged(pages, fetchComingSoonTvPage),
  ]);
  const combined = dedupeById([...movies, ...shows]).sort((a, b) => {
    const da = a.type === 'movie' ? a.release_date : a.first_air_date;
    const db = b.type === 'movie' ? b.release_date : b.first_air_date;
    return (da || '').localeCompare(db || '');
  });
  return filterKidSafe(combined);
}

function pickHeroCandidate(items: MediaItem[]): MediaItem | undefined {
  return (
    items.find((i) => i.backdrop_path && i.overview.length > 40) ??
    items.find((i) => i.backdrop_path) ??
    items[0]
  );
}

export async function getFeaturedHero(): Promise<{
  item: MediaItem;
  badge: string;
}> {
  // today/newMovies/newTv are already kid-filtered by the functions
  // above, so whatever gets picked as the hero here is automatically
  // safe too - no separate check needed.
  const [today, newMovies, newTv] = await Promise.all([
    getTrendingToday(),
    getNewMovies(1),
    getNewTvSeries(1),
  ]);

  const pick =
    pickHeroCandidate(today) ??
    pickHeroCandidate(newMovies) ??
    pickHeroCandidate(newTv);

  if (!pick) {
    return { item: fallbackFeatured, badge: 'Featured' };
  }

  let badge = 'Trending Today';
  if (today.some((t) => t.id === pick.id && t.type === pick.type)) {
    badge = pick.type === 'movie' ? 'Hot Movie Today' : 'Hot Series Today';
  } else if (newMovies.some((m) => m.id === pick.id)) {
    badge = 'New Movie';
  } else if (newTv.some((t) => t.id === pick.id)) {
    badge = 'New Series';
  }

  try {
    if (pick.type === 'movie') {
      const full = await getMovieById(pick.id);
      if (full) return { item: full, badge };
    } else {
      const data = await tmdbFetch<TmdbTvDetail>(`/tv/${pick.id}`, {}, HOT_REVALIDATE);
      return { item: mapTvHeroDetail(data), badge };
    }
  } catch {
    // use list metadata
  }

  return { item: pick, badge };
}

export async function getPopularMovies(pages = BROWSE_PAGE_COUNT): Promise<Movie[]> {
  if (!isTmdbEnabled()) return fallbackMovies;
  return filterKidSafe(dedupeById(await fetchPaged(pages, fetchMoviePopularPage)));
}

export async function getPopularTv(pages = BROWSE_PAGE_COUNT): Promise<TvShow[]> {
  if (!isTmdbEnabled()) return fallbackTvShows;
  return filterKidSafe(dedupeById(await fetchPaged(pages, fetchTvPopularPage)));
}

export async function getTopRatedMovies(pages = 5): Promise<Movie[]> {
  if (!isTmdbEnabled()) return fallbackMovies;
  return filterKidSafe(dedupeById(await fetchPaged(pages, fetchMovieTopRatedPage)));
}

export async function getTopRatedTv(pages = 5): Promise<TvShow[]> {
  if (!isTmdbEnabled()) return fallbackTvShows;
  return filterKidSafe(dedupeById(await fetchPaged(pages, fetchTvTopRatedPage)));
}

export async function getTrendingMovies(pages = 3): Promise<Movie[]> {
  if (!isTmdbEnabled()) return fallbackMovies;
  return filterKidSafe(dedupeById(await fetchPaged(pages, fetchTrendingMoviePage)));
}

export async function getTrendingTv(pages = 3): Promise<TvShow[]> {
  if (!isTmdbEnabled()) return fallbackTvShows;
  return filterKidSafe(dedupeById(await fetchPaged(pages, fetchTrendingTvPage)));
}

export async function getNowPlayingMovies(pages = 3): Promise<Movie[]> {
  if (!isTmdbEnabled()) return fallbackMovies;
  return filterKidSafe(dedupeById(await fetchPaged(pages, fetchNowPlayingPage)));
}

export async function getDiscoverMovies(
  genreIds: string | number,
  pages = 3,
): Promise<Movie[]> {
  const ids = String(genreIds);
  if (!isTmdbEnabled()) return fallbackMovies;
  return filterKidSafe(
    dedupeById(await fetchPaged(pages, (p) => fetchDiscoverMoviePage(p, ids))),
  );
}

export async function getDiscoverTv(
  genreIds: string | number,
  pages = 3,
): Promise<TvShow[]> {
  const ids = String(genreIds);
  if (!isTmdbEnabled()) return fallbackTvShows;
  return filterKidSafe(
    dedupeById(await fetchPaged(pages, (p) => fetchDiscoverTvPage(p, ids))),
  );
}

export async function getMoviesByGenre(
  genreId: number | string,
  pages = BROWSE_PAGE_COUNT,
): Promise<Movie[]> {
  return getDiscoverMovies(genreId, pages);
}

export async function getTvByGenre(
  genreId: number | string,
  pages = BROWSE_PAGE_COUNT,
): Promise<TvShow[]> {
  return getDiscoverTv(genreId, pages);
}

export async function getMovieGenres(): Promise<Genre[]> {
  if (!isTmdbEnabled()) return MOVIE_GENRES;
  try {
    const data = await tmdbFetch<{ genres: Genre[] }>('/genre/movie/list');
    return data.genres.length ? data.genres : MOVIE_GENRES;
  } catch {
    return MOVIE_GENRES;
  }
}

export async function getTvGenres(): Promise<Genre[]> {
  if (!isTmdbEnabled()) return TV_GENRES;
  try {
    const data = await tmdbFetch<{ genres: Genre[] }>('/genre/tv/list');
    return data.genres.length ? data.genres : TV_GENRES;
  } catch {
    return TV_GENRES;
  }
}

/** @deprecated use getDiscoverMovies('28,12') */
export async function getActionAdventureMovies(): Promise<MediaItem[]> {
  return getDiscoverMovies('28,12', 3);
}

export async function searchMedia(query: string): Promise<MediaItem[]> {
  const q = query.trim();
  if (!q) return [];
  if (!isTmdbEnabled()) return fallbackSearch(q);

  const pages = await Promise.all(
    [1, 2, 3].map((page) =>
      tmdbFetch<TmdbPaginated<TmdbSearchResult>>('/search/multi', {
        query: q,
        include_adult: 'false',
        page,
      }).catch(() => ({ results: [] as TmdbSearchResult[] })),
    ),
  );

  const seen = new Set<string>();
  const items = pages
    .flatMap((p) => p.results)
    .map(mapSearchResult)
    .filter((x): x is MediaItem => {
      if (x == null) return false;
      const k = `${x.type}-${x.id}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 60);

  return filterKidSafe(items);
}

export async function getMovieById(id: number): Promise<Movie | null> {
  if (!isTmdbEnabled()) return fallbackGetMovie(id) ?? null;
  try {
    const data = await tmdbFetch<TmdbMovieDetail>(
      `/movie/${id}`,
      { append_to_response: "credits,videos,release_dates", include_video_language: "en,null" },
    );
    const movie = mapMovieDetail(data, data.credits?.cast);
    if (await isDetailBlockedForKid(movie.genres)) return null;
    return movie;
  } catch {
    return fallbackGetMovie(id) ?? null;
  }
}

/**
 * Recommendations (not "similar") tend to be a better "if you liked
 * this, watch that" signal than TMDB's /similar endpoint, which mostly
 * matches on shared keywords/genres rather than actual audience overlap.
 * Falls back to /similar if a title is too new/obscure to have
 * recommendation data yet.
 */
export async function getSimilarMovies(id: number, limit = 14): Promise<Movie[]> {
  if (!isTmdbEnabled()) return [];
  try {
    let data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>(
      `/movie/${id}/recommendations`,
    );
    if (data.results.length === 0) {
      data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>(`/movie/${id}/similar`);
    }
    const items = dedupeById(data.results.map((m) => mapMovieSummary(m))).slice(0, limit);
    return filterKidSafe(items);
  } catch {
    return [];
  }
}

async function fetchSeason(
  tvId: number,
  seasonNumber: number,
): Promise<TmdbSeasonDetail | null> {
  try {
    return await tmdbFetch<TmdbSeasonDetail>(
      `/tv/${tvId}/season/${seasonNumber}`,
    );
  } catch {
    return null;
  }
}

export async function getTvShowById(id: number): Promise<TvShow | null> {
  if (!isTmdbEnabled()) return fallbackGetTvShow(id) ?? null;

  try {
    const show = await tmdbFetch<TmdbTvDetail>(
      `/tv/${id}`,
      { append_to_response: "credits,videos,content_ratings", include_video_language: "en,null" },
    );
    const seasonNumbers = show.seasons
      .filter((s) => s.season_number > 0 && s.episode_count > 0)
      .map((s) => s.season_number)
      .slice(0, 20);

    const seasonDetails = (
      await Promise.all(seasonNumbers.map((n) => fetchSeason(id, n)))
    ).filter((s): s is TmdbSeasonDetail => s != null);

    const tvShow = mapTvDetail(show, seasonDetails, show.credits?.cast);
    if (await isDetailBlockedForKid(tvShow.genres)) return null;
    return tvShow;
  } catch {
    return fallbackGetTvShow(id) ?? null;
  }
}

export async function getSimilarTv(id: number, limit = 14): Promise<TvShow[]> {
  if (!isTmdbEnabled()) return [];
  try {
    let data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>(
      `/tv/${id}/recommendations`,
    );
    if (data.results.length === 0) {
      data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>(`/tv/${id}/similar`);
    }
    const items = dedupeById(data.results.map((t) => mapTvSummary(t))).slice(0, limit);
    return filterKidSafe(items);
  } catch {
    return [];
  }
}

export interface PersonProfile {
  id: number;
  name: string;
  biography: string;
  profile_path: string | null;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  known_for_department: string | null;
}

export interface PersonCredits {
  movies: Movie[];
  tvShows: TvShow[];
}

export async function getPersonById(id: number): Promise<PersonProfile | null> {
  if (!isTmdbEnabled()) return null;
  try {
    const data = await tmdbFetch<TmdbPersonDetail>(`/person/${id}`);
    return {
      id: data.id,
      name: data.name,
      biography: data.biography,
      profile_path: data.profile_path,
      birthday: data.birthday,
      deathday: data.deathday,
      place_of_birth: data.place_of_birth,
      known_for_department: data.known_for_department,
    };
  } catch {
    return null;
  }
}

export async function getPersonCredits(id: number): Promise<PersonCredits> {
  if (!isTmdbEnabled()) return { movies: [], tvShows: [] };
  try {
    const data = await tmdbFetch<TmdbPersonCombinedCredits>(
      `/person/${id}/combined_credits`,
    );
    const movies = data.cast
      .filter((c) => c.media_type === 'movie' && c.title)
      .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
      .map((c) =>
        mapMovieSummary({
          id: c.id,
          title: c.title ?? 'Untitled',
          overview: '',
          poster_path: c.poster_path,
          backdrop_path: c.backdrop_path,
          release_date: c.release_date ?? '',
          vote_average: c.vote_average ?? 0,
          original_language: c.original_language,
        }),
      );
    const tvShows = data.cast
      .filter((c) => c.media_type === 'tv' && c.name)
      .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
      .map((c) =>
        mapTvSummary({
          id: c.id,
          name: c.name ?? 'Untitled',
          overview: '',
          poster_path: c.poster_path,
          backdrop_path: c.backdrop_path,
          first_air_date: c.first_air_date ?? '',
          vote_average: c.vote_average ?? 0,
        }),
      );
    return {
      movies: dedupeById(movies),
      tvShows: dedupeById(tvShows),
    };
  } catch {
    return { movies: [], tvShows: [] };
  }
}

export interface WatchTvContext {
  showTitle: string;
  episodeTitle: string;
  posterPath?: string;
  next?: { season: number; episode: number; title: string };
}

export async function getWatchTvContext(
  showId: number,
  season: number,
  episode: number,
): Promise<WatchTvContext | null> {
  if (!isTmdbEnabled()) {
    const show = fallbackGetTvShow(showId);
    if (!show) return null;
    const s = show.seasons.find((x) => x.season_number === season);
    const ep = s?.episodes.find((e) => e.episode === episode);
    if (!ep) return null;
    const idx = s!.episodes.findIndex((e) => e.episode === episode);
    const nextEp = s!.episodes[idx + 1];
    const nextSeason = !nextEp
      ? show.seasons[show.seasons.findIndex((x) => x.season_number === season) + 1]
      : null;
    // ---- RETURN #1 (the fallback/no-TMDB branch) ----
    return {
      showTitle: show.title,
      episodeTitle: ep.title,
      posterPath: show.poster_path,
      next: nextEp
        ? { season, episode: nextEp.episode, title: nextEp.title }
        : nextSeason?.episodes[0]
          ? {
              season: nextSeason.season_number,
              episode: nextSeason.episodes[0].episode,
              title: nextSeason.episodes[0].title,
            }
          : undefined,
    };
  }

  try {
    const [showDetail, seasonData] = await Promise.all([
      tmdbFetch<TmdbTvDetail>(`/tv/${showId}`),
      fetchSeason(showId, season),
    ]);
    if (!seasonData) return null;

    const current = seasonData.episodes.find((e) => e.episode_number === episode);
    if (!current) return null;

    const idx = seasonData.episodes.findIndex((e) => e.episode_number === episode);
    const nextInSeason = seasonData.episodes[idx + 1];

    let next: WatchTvContext['next'];
    if (nextInSeason) {
      next = {
        season,
        episode: nextInSeason.episode_number,
        title: nextInSeason.name,
      };
    } else {
      const seasons = showDetail.seasons
        .filter((s) => s.season_number > 0)
        .sort((a, b) => a.season_number - b.season_number);
      const si = seasons.findIndex((s) => s.season_number === season);
      const nextSeasonNum = seasons[si + 1]?.season_number;
      if (nextSeasonNum != null) {
        const nextSeason = await fetchSeason(showId, nextSeasonNum);
        const first = nextSeason?.episodes[0];
        if (first) {
          next = {
            season: nextSeasonNum,
            episode: first.episode_number,
            title: first.name,
          };
        }
      }
    }

    // ---- RETURN #2 (the main TMDB-backed branch) ----
    return {
      showTitle: showDetail.name,
      episodeTitle: current.name,
      posterPath: showDetail.poster_path || undefined,
      next,
    };
  } catch {
    return null;
  }
}

const ANIME_MOVIE_PARAMS = {
  with_genres: '16',
  with_keywords: '210024',
  sort_by: 'popularity.desc',
} as const;

const ANIME_TV_PARAMS = {
  with_genres: '16',
  with_keywords: '210024',
  sort_by: 'popularity.desc',
} as const;

async function fetchAnimeMoviePage(page: number): Promise<Movie[]> {
  const kidParams = await kidDiscoverParams('movie');
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/discover/movie', {
    ...ANIME_MOVIE_PARAMS,
    page,
    ...kidParams,
  });
  return data.results.map(mapMovieSummary);
}

async function fetchAnimeTvPage(page: number): Promise<TvShow[]> {
  const kidParams = await kidDiscoverParams('tv');
  const data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>('/discover/tv', {
    ...ANIME_TV_PARAMS,
    page,
    ...kidParams,
  });
  return data.results.map(mapTvSummary);
}

export async function getAnimeMovies(pages = 3): Promise<Movie[]> {
  if (!isTmdbEnabled()) return fallbackMovies;
  return filterKidSafe(dedupeById(await fetchPaged(pages, fetchAnimeMoviePage)));
}

export async function getAnimeTvShows(pages = 3): Promise<TvShow[]> {
  if (!isTmdbEnabled()) return fallbackTvShows;
  return filterKidSafe(dedupeById(await fetchPaged(pages, fetchAnimeTvPage)));
}

async function fetchTopRatedAnimeMoviePage(page: number): Promise<Movie[]> {
  const kidParams = await kidDiscoverParams('movie');
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/discover/movie', {
    ...ANIME_MOVIE_PARAMS,
    sort_by: 'vote_average.desc',
    'vote_count.gte': '50',
    page,
    ...kidParams,
  });
  return data.results.map((m) => mapMovieSummary(m));
}

async function fetchTopRatedAnimeTvPage(page: number): Promise<TvShow[]> {
  const kidParams = await kidDiscoverParams('tv');
  const data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>('/discover/tv', {
    ...ANIME_TV_PARAMS,
    sort_by: 'vote_average.desc',
    'vote_count.gte': '50',
    page,
    ...kidParams,
  });
  return data.results.map((t) => mapTvSummary(t));
}

/** Combined movies + shows, sorted by rating - a real "best of" list. */
export async function getTopRatedAnime(pages = 2): Promise<MediaItem[]> {
  if (!isTmdbEnabled()) return [];
  const [movies, shows] = await Promise.all([
    fetchPaged(pages, fetchTopRatedAnimeMoviePage),
    fetchPaged(pages, fetchTopRatedAnimeTvPage),
  ]);
  const combined = dedupeById([...movies, ...shows]).sort(
    (a, b) => b.vote_average - a.vote_average,
  );
  return filterKidSafe(combined);
}

async function fetchNewAnimeMoviePage(page: number): Promise<Movie[]> {
  const today = new Date().toISOString().slice(0, 10);
  const kidParams = await kidDiscoverParams('movie');
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/discover/movie', {
    ...ANIME_MOVIE_PARAMS,
    sort_by: 'primary_release_date.desc',
    'primary_release_date.lte': today,
    'vote_count.gte': '5',
    page,
    ...kidParams,
  });
  return data.results.map((m) => mapMovieSummary(m));
}

async function fetchNewAnimeTvPage(page: number): Promise<TvShow[]> {
  const today = new Date().toISOString().slice(0, 10);
  const kidParams = await kidDiscoverParams('tv');
  const data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>('/discover/tv', {
    ...ANIME_TV_PARAMS,
    sort_by: 'first_air_date.desc',
    'first_air_date.lte': today,
    'vote_count.gte': '5',
    page,
    ...kidParams,
  });
  return data.results.map((t) => mapTvSummary(t));
}

/** Combined movies + shows, most recently released first. */
export async function getNewAnime(pages = 2): Promise<MediaItem[]> {
  if (!isTmdbEnabled()) return [];
  const [movies, shows] = await Promise.all([
    fetchPaged(pages, fetchNewAnimeMoviePage),
    fetchPaged(pages, fetchNewAnimeTvPage),
  ]);
  const combined = dedupeById([...movies, ...shows]).sort((a, b) => {
    const da = a.type === 'movie' ? a.release_date : a.first_air_date;
    const db = b.type === 'movie' ? b.release_date : b.first_air_date;
    return (db || '').localeCompare(da || '');
  });
  return filterKidSafe(combined);
}

/** Studio Ghibli's TMDB production company id. */
const GHIBLI_COMPANY_ID = '10342';

async function fetchGhibliMoviePage(page: number): Promise<Movie[]> {
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/discover/movie', {
    with_companies: GHIBLI_COMPANY_ID,
    sort_by: 'release_date.desc',
    page,
  });
  return data.results.map((m) => mapMovieSummary(m));
}

export async function getGhibliFilms(pages = 2): Promise<Movie[]> {
  if (!isTmdbEnabled()) return [];
  // Ghibli's catalog is already family-friendly enough that the usual
  // kid-mode genre exclusions would just be a no-op here - skipped
  // rather than adding dead weight to the query.
  return dedupeById(await fetchPaged(pages, fetchGhibliMoviePage));
}

/**
 * Combined movies + shows for a curated anime category (see
 * ANIME_CATEGORIES in genres.ts) - reuses the existing generic
 * getDiscoverMovies/getDiscoverTv rather than duplicating fetch logic.
 * Both of those are already kid-filtered internally, so this is too.
 */
export async function getAnimeCategoryCombined(
  movieGenres: string,
  tvGenres: string,
  pages = 2,
): Promise<MediaItem[]> {
  if (!isTmdbEnabled()) return [];
  const [movies, shows] = await Promise.all([
    getDiscoverMovies(movieGenres, pages),
    getDiscoverTv(tvGenres, pages),
  ]);
  return dedupeById([...movies, ...shows]).sort(
    (a, b) => b.vote_average - a.vote_average,
  );
}

export async function getAnimeMoviesPage(page = 1): Promise<PagedResult<Movie>> {
  if (!isTmdbEnabled()) {
    return { items: fallbackMovies.slice(0, PAGE_SIZE), totalPages: 1, currentPage: 1 };
  }
  const kidParams = await kidDiscoverParams('movie');
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/discover/movie', {
    ...ANIME_MOVIE_PARAMS,
    page,
    ...kidParams,
  });
  return {
    items: await filterKidSafe(dedupeById(data.results.map(mapMovieSummary))),
    totalPages: Math.min(data.total_pages ?? 1, 500),
    currentPage: page,
  };
}

export async function getAnimeTvPage(page = 1): Promise<PagedResult<TvShow>> {
  if (!isTmdbEnabled()) {
    return { items: fallbackTvShows.slice(0, PAGE_SIZE), totalPages: 1, currentPage: 1 };
  }
  const kidParams = await kidDiscoverParams('tv');
  const data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>('/discover/tv', {
    ...ANIME_TV_PARAMS,
    page,
    ...kidParams,
  });
  return {
    items: await filterKidSafe(dedupeById(data.results.map(mapTvSummary))),
    totalPages: Math.min(data.total_pages ?? 1, 500),
    currentPage: page,
  };
}

export async function getMovieTitle(id: number): Promise<string | null> {
  const movie = await getMovieById(id);
  return movie?.title ?? null;
}

export interface PagedResult<T> {
  items: T[];
  totalPages: number;
  currentPage: number;
}

export async function getPopularMoviesPage(page = 1): Promise<PagedResult<Movie>> {
  if (!isTmdbEnabled()) {
    return { items: fallbackMovies.slice(0, PAGE_SIZE), totalPages: 1, currentPage: 1 };
  }
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/movie/popular', { page });
  return {
    items: await filterKidSafe(dedupeById(data.results.map(mapMovieSummary))),
    totalPages: Math.min(data.total_pages ?? 1, 500),
    currentPage: page,
  };
}

export async function getPopularTvPage(page = 1): Promise<PagedResult<TvShow>> {
  if (!isTmdbEnabled()) {
    return { items: fallbackTvShows.slice(0, PAGE_SIZE), totalPages: 1, currentPage: 1 };
  }
  const data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>('/tv/popular', { page });
  return {
    items: await filterKidSafe(dedupeById(data.results.map(mapTvSummary))),
    totalPages: Math.min(data.total_pages ?? 1, 500),
    currentPage: page,
  };
}

export async function getMoviesByGenrePage(
  genreId: number | string,
  page = 1,
): Promise<PagedResult<Movie>> {
  if (!isTmdbEnabled()) {
    return { items: fallbackMovies.slice(0, PAGE_SIZE), totalPages: 1, currentPage: 1 };
  }
  const kidParams = await kidDiscoverParams('movie');
  const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/discover/movie', {
    with_genres: String(genreId),
    sort_by: 'popularity.desc',
    page,
    ...kidParams,
  });
  return {
    items: await filterKidSafe(dedupeById(data.results.map(mapMovieSummary))),
    totalPages: Math.min(data.total_pages ?? 1, 500),
    currentPage: page,
  };
}

export async function getTvByGenrePage(
  genreId: number | string,
  page = 1,
): Promise<PagedResult<TvShow>> {
  if (!isTmdbEnabled()) {
    return { items: fallbackTvShows.slice(0, PAGE_SIZE), totalPages: 1, currentPage: 1 };
  }
  const kidParams = await kidDiscoverParams('tv');
  const data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>('/discover/tv', {
    with_genres: String(genreId),
    sort_by: 'popularity.desc',
    page,
    ...kidParams,
  });
  return {
    items: await filterKidSafe(dedupeById(data.results.map(mapTvSummary))),
    totalPages: Math.min(data.total_pages ?? 1, 500),
    currentPage: page,
  };
}

export interface MovieCollection {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  /** In release order, oldest first. */
  movies: Movie[];
}

/** A franchise (e.g. "The Dark Knight Collection") with its films in order. */
export async function getCollection(id: number): Promise<MovieCollection | null> {
  if (!isTmdbEnabled()) return null;
  try {
    const data = await tmdbFetch<{
      id: number;
      name: string;
      overview: string;
      poster_path: string | null;
      backdrop_path: string | null;
      parts: TmdbMovieSummary[];
    }>(`/collection/${id}`);
    const movies = (data.parts ?? [])
      .filter((p) => p.release_date)
      .sort((a, b) => a.release_date.localeCompare(b.release_date))
      .map((p) => mapMovieSummary(p));
    return {
      id: data.id,
      name: data.name,
      overview: data.overview ?? '',
      poster_path: data.poster_path,
      backdrop_path: data.backdrop_path,
      movies: await filterKidSafe(movies),
    };
  } catch {
    return null;
  }
}

export interface TitleReview {
  id: string;
  author: string;
  rating: number | null;
  content: string;
  created_at: string;
}

/** Community reviews that TMDB already has for a title (no accounts needed). */
export async function getReviews(type: 'movie' | 'tv', id: number, limit = 4): Promise<TitleReview[]> {
  if (!isTmdbEnabled()) return [];
  try {
    const data = await tmdbFetch<{
      results: {
        id: string;
        author: string;
        content: string;
        created_at: string;
        author_details?: { rating?: number | null };
      }[];
    }>(`/${type}/${id}/reviews`);
    return (data.results ?? [])
      .filter((r) => r.content && r.content.trim().length > 40)
      .slice(0, limit)
      .map((r) => ({
        id: r.id,
        author: r.author || 'Anonymous',
        rating: r.author_details?.rating ?? null,
        content: r.content.replace(/\r\n/g, '\n').trim(),
        created_at: r.created_at,
      }));
  } catch {
    return [];
  }
}

/** Highly rated movies that most people haven't seen: strong score, modest vote count. */
export async function getHiddenGems(): Promise<Movie[]> {
  if (!isTmdbEnabled()) return [];
  try {
    const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/discover/movie', {
      sort_by: 'vote_average.desc',
      'vote_average.gte': 7.4,
      'vote_count.gte': 300,
      'vote_count.lte': 2500,
      include_adult: 'false',
      page: 1,
    });
    return await filterKidSafe(data.results.map((m) => mapMovieSummary(m)));
  } catch {
    return [];
  }
}

/** Deterministic shuffle so a given reel page is stable (cacheable) but varied. */
function seededShuffle<T>(list: T[], seed: number): T[] {
  const a = [...list];
  let x = seed * 9301 + 49297;
  for (let i = a.length - 1; i > 0; i--) {
    x = (x * 9301 + 49297) % 233280;
    const j = Math.floor((x / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type ReelKind = 'all' | 'movie' | 'tv';

/**
 * One "page" of the Trailer Reel. Mixes trending, popular and top-rated
 * titles, keeps only the ones that actually have a playable trailer (so
 * the feed never shows a dead slide), and puts the trailer key on each
 * item so the client doesn't need a second request per slide. Page N+1 is
 * always different from page N, so the reel can keep going.
 */
export async function getReelBatch(
  page: number,
  kind: ReelKind = 'all',
): Promise<{ items: MediaItem[]; hasMore: boolean }> {
  if (!isTmdbEnabled()) return { items: [], hasMore: false };
  const MAX_PAGE = 40;
  const p = Math.min(Math.max(1, page), MAX_PAGE);

  const wantMovie = kind !== 'tv';
  const wantTv = kind !== 'movie';
  const per = kind === 'all' ? 6 : 12;
  const safe = <T,>(fn: () => Promise<T[]>) => fn().catch(() => [] as T[]);

  const movieSources = wantMovie
    ? [
        safe(() => fetchTrendingMoviePage(p)),
        safe(async () => (await getPopularMoviesPage(p)).items),
        safe(async () =>
          (await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/movie/top_rated', { page: p })).results.map((m) =>
            mapMovieSummary(m),
          ),
        ),
      ]
    : [];
  const tvSources = wantTv
    ? [
        safe(() => fetchTrendingTvPage(p)),
        safe(async () => (await getPopularTvPage(p)).items),
        safe(async () =>
          (await tmdbFetch<TmdbPaginated<TmdbTvSummary>>('/tv/top_rated', { page: p })).results.map((t) =>
            mapTvSummary(t),
          ),
        ),
      ]
    : [];

  const lists = await Promise.all([...movieSources, ...tvSources]);
  const seen = new Set<string>();
  const candidates: MediaItem[] = [];
  lists.forEach((list, li) => {
    for (const item of seededShuffle(list as MediaItem[], p * 31 + li).slice(0, per)) {
      const k = `${item.type}-${item.id}`;
      if (seen.has(k) || !item.backdrop_path || !item.poster_path) continue;
      seen.add(k);
      candidates.push(item);
    }
  });

  const safeCandidates = await filterKidSafe(candidates as Movie[]);
  const withTrailers = await Promise.all(
    (safeCandidates as MediaItem[]).map(async (item) => {
      try {
        const data = await tmdbFetch<{ results: TmdbVideo[] }>(`/${item.type}/${item.id}/videos`, {
          language: 'en-US',
          include_video_language: 'en,null',
        });
        const ranked = rankVideos(data.results);
        const best = ranked.find((v) => v.type === 'Trailer') ?? ranked.find((v) => v.type === 'Teaser');
        return best ? ({ ...item, trailer_key: best.key } as MediaItem) : null;
      } catch {
        return null;
      }
    }),
  );

  return {
    items: seededShuffle(
      withTrailers.filter((x): x is MediaItem => x !== null),
      p * 7 + 3,
    ),
    hasMore: p < MAX_PAGE,
  };
}

/** Popular movies from one decade, e.g. 1990 for the 1990s. */
export async function getMoviesByDecade(
  decadeStart: number,
  page = 1,
): Promise<{ items: Movie[]; totalPages: number }> {
  if (!isTmdbEnabled()) return { items: [], totalPages: 1 };
  try {
    const kidParams = await kidDiscoverParams('movie');
    const data = await tmdbFetch<TmdbPaginated<TmdbMovieSummary>>('/discover/movie', {
      sort_by: 'popularity.desc',
      'primary_release_date.gte': `${decadeStart}-01-01`,
      'primary_release_date.lte': `${decadeStart + 9}-12-31`,
      'vote_count.gte': 150,
      include_adult: 'false',
      page,
      ...kidParams,
    });
    return {
      items: await filterKidSafe(data.results.map((m) => mapMovieSummary(m))),
      totalPages: Math.min(data.total_pages ?? 1, 500),
    };
  } catch {
    return { items: [], totalPages: 1 };
  }
}

/** Anime series with an episode airing on a given date (YYYY-MM-DD). */
export async function getAnimeAiringOnDate(date: string): Promise<TvShow[]> {
  if (!isTmdbEnabled()) return [];
  try {
    const kidParams = await kidDiscoverParams('tv');
    const data = await tmdbFetch<TmdbPaginated<TmdbTvSummary>>('/discover/tv', {
      ...ANIME_TV_PARAMS,
      'air_date.gte': date,
      'air_date.lte': date,
      page: 1,
      ...kidParams,
    });
    return data.results.map((t) => mapTvSummary(t));
  } catch {
    return [];
  }
}

/** One title picked for today's poster puzzle (the same for everyone on the same day). */
export async function getDailyPuzzleMovie(day: number): Promise<Movie | null> {
  const pool = (await getTopRatedMovies(4)).filter((m) => m.poster_path && m.release_date);
  if (pool.length === 0) return null;
  // Spread picks out so neighbouring days don't feel related.
  const pick = pool[(day * 37 + 11) % pool.length];
  return getMovieById(pick.id);
}
