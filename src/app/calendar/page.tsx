import { ReleaseCalendar, type CalendarItem } from '@/components/ReleaseCalendar';
import { getComingSoon } from '@/lib/tmdb/service';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Release Calendar',
  description: 'Upcoming movies and TV shows, with reminders.',
};

export const revalidate = 3600;

export default async function CalendarPage() {
  const upcoming = await getComingSoon(3);

  const items: CalendarItem[] = upcoming
    .map((i) => ({
      id: i.id,
      type: i.type,
      title: i.title,
      poster_path: i.poster_path,
      date: (i.type === 'movie' ? i.release_date : i.first_air_date) ?? '',
      overview: i.overview ?? '',
    }))
    .filter((i) => /^\d{4}-\d{2}-\d{2}$/.test(i.date));

  return (
    <div className="theme-series relative isolate pb-24">
      <div
        aria-hidden="true"
        data-lite-hide="true"
        className="series-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[110vh]"
      />
      <div className="mx-auto max-w-6xl px-4 pt-28 sm:px-6">
        <h1 className="font-display mb-2 text-4xl font-bold tracking-tight md:text-6xl">
          <span className="anime-gradient-text">Release calendar</span>
        </h1>
        <p className="mb-8 max-w-xl text-sm text-ink-3">
          What’s coming to cinemas and screens, day by day. Set a reminder with the bell and we’ll tell you
          the next time you open the site once it’s out.
        </p>
        <ReleaseCalendar items={items} />
      </div>
    </div>
  );
}
