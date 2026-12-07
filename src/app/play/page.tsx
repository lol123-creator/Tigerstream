import { PosterGame } from '@/components/game/PosterGame';
import { localDayNumber } from '@/lib/game';
import { getDailyPuzzleMovie } from '@/lib/tmdb/service';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Daily Poster Puzzle',
  description: 'Guess the movie from a blurred poster. One puzzle a day, six guesses.',
};

export const dynamic = 'force-dynamic';

export default async function PlayPage() {
  // One puzzle per (server) day, the same for everybody; each player's
  // progress and streak are kept in their own browser, keyed to this day.
  const day = localDayNumber(new Date());
  const movie = await getDailyPuzzleMovie(day);

  return (
    <div className="theme-cinema relative isolate pb-24">
      <div aria-hidden="true" data-lite-hide="true" className="cinema-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[110vh]" />
      <div className="mx-auto max-w-3xl px-4 pt-28 text-center sm:px-6">
        <h1 className="font-display text-4xl font-bold tracking-tight md:text-6xl">
          <span className="anime-gradient-text">Poster puzzle</span>
        </h1>
        <p className="mx-auto mb-8 mt-3 max-w-md text-sm text-ink-3">
          Guess the movie from a blurred poster. Every wrong guess clears the picture and gives you a hint. One
          puzzle a day.
        </p>

        {movie && movie.poster_path ? (
          <PosterGame
            day={day}
            answer={{
              id: movie.id,
              title: movie.title,
              year: movie.release_date?.slice(0, 4) ?? '',
              genres: movie.genres ?? [],
              overview: movie.overview ?? '',
              runtime: movie.runtime ?? null,
              poster_path: movie.poster_path,
            }}
          />
        ) : (
          <p className="glass rounded-3xl p-8 text-sm text-ink-3">Today’s puzzle isn’t available right now. Try again soon.</p>
        )}
      </div>
    </div>
  );
}
