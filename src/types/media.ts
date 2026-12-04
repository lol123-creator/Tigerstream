/** A playable YouTube video for a title (trailer, teaser, clip...). */
export interface TrailerVideo {
  key: string;
  name: string;
  type: string;
  official: boolean;
}

export type MediaType = 'movie' | 'tv';

export interface Cast {
  id: number;
  name: string;
  character: string;
  profile_path?: string;
  order?: number;
}

export interface Movie {
  /** The franchise this movie belongs to, when TMDB has one. */
  collection?: { id: number; name: string };
  trailer_key?: string;
  /** US age rating such as PG-13 or TV-MA. */
  certification?: string;
  /** Ranked list of YouTube videos (best trailer first). */
  videos?: TrailerVideo[];
  id: number;
  type: 'movie';
  title: string;
  overview: string;
  poster_path: string;
  backdrop_path: string;
  release_date: string;
  runtime: number;
  vote_average: number;
  genres: string[];
  /** Raw TMDB genre ids, when the source endpoint provides them
   *  (most list endpoints do; some detail responses don't bother
   *  since `genres` already has resolved names). Used for server-side
   *  kid-mode content filtering - see @/lib/kid-mode. */
  genre_ids?: number[];
  tagline?: string;
  cast?: Cast[];
  original_language?: string;
  status?: 'Released' | 'Post Production' | 'In Production' | 'Planned' | 'Rumored';
  quality?: string;
  lastQualityUpdate?: number;
}

export interface Episode {
  season: number;
  episode: number;
  title: string;
  overview: string;
  runtime: number;
  still_path?: string;
}

export interface Season {
  season_number: number;
  name: string;
  episode_count: number;
  episodes: Episode[];
  poster_path?: string;
  air_date?: string;
}

export interface TvShow {
  trailer_key?: string;
  /** US age rating such as PG-13 or TV-MA. */
  certification?: string;
  /** Ranked list of YouTube videos (best trailer first). */
  videos?: TrailerVideo[];
  id: number;
  type: 'tv';
  title: string;
  overview: string;
  poster_path: string;
  backdrop_path: string;
  first_air_date: string;
  vote_average: number;
  genres: string[];
  /** See Movie.genre_ids - same purpose, kid-mode filtering. */
  genre_ids?: number[];
  seasons: Season[];
  tagline?: string;
  cast?: Cast[];
  original_language?: string;
  status?: 'Returning Series' | 'Planned' | 'In Production' | 'Ended' | 'Cancelled';
  quality?: string;
  lastQualityUpdate?: number;
}

export type MediaItem = Movie | TvShow;

export interface ContinueWatchingItem {
  id: number;
  type: MediaType;
  title: string;
  poster_path: string;
  progressPercent: number;
  href: string;
  subtitle?: string;
}
