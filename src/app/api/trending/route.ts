import { NextResponse } from 'next/server';
import { getTrendingToday } from '@/lib/tmdb/service';

export const revalidate = 3600;

/** Small trending list for the command palette's empty state. */
export async function GET() {
  try {
    const items = (await getTrendingToday()).slice(0, 8).map((i) => ({
      id: i.id,
      type: i.type,
      title: i.title,
      poster_path: i.poster_path,
      release_date: i.type === 'movie' ? i.release_date : undefined,
      first_air_date: i.type === 'tv' ? i.first_air_date : undefined,
    }));
    return NextResponse.json(items);
  } catch {
    return NextResponse.json([]);
  }
}
