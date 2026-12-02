import { NextResponse } from 'next/server';
import { rankVideos } from '@/lib/tmdb/videos';
import type { TmdbVideo } from '@/lib/tmdb/types';

/**
 * Lazy trailer lookup for MediaCard's hover preview. Deliberately NOT
 * baked into the list/grid endpoints in service.ts - those don't request
 * video data at all, and adding it there would make every browse/row
 * response carry video data for items almost nobody hovers. This fetches
 * on demand, only for a card someone's actually hovering.
 *
 * Videos are ranked (official trailer first, then teasers/clips) and we
 * ask TMDB for English plus language-neutral uploads, so far fewer titles
 * come back with no trailer at all.
 */
export const revalidate = 86400; // trailers essentially never change once posted

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get('id'));
  const type = searchParams.get('type');

  if (!id || (type !== 'movie' && type !== 'tv')) {
    return NextResponse.json({ error: 'invalid params' }, { status: 400 });
  }

  const key = process.env.TMDB_API_KEY;
  if (!key) return NextResponse.json({ key: null, videos: [] });

  try {
    const isBearer = key.startsWith('eyJ');
    const params = new URLSearchParams({ language: 'en-US', include_video_language: 'en,null' });
    if (!isBearer) params.set('api_key', key);
    const res = await fetch(`https://api.themoviedb.org/3/${type}/${id}/videos?${params}`, {
      headers: isBearer ? { Authorization: `Bearer ${key}` } : undefined,
      next: { revalidate },
    });
    if (!res.ok) return NextResponse.json({ key: null, videos: [] });

    const data = (await res.json()) as { results?: TmdbVideo[] };
    // Hover previews only want real trailers/teasers, not clips.
    const videos = rankVideos(data.results);
    const preview = videos.find((v) => v.type === 'Trailer') ?? videos.find((v) => v.type === 'Teaser');
    return NextResponse.json({ key: preview?.key ?? videos[0]?.key ?? null, videos });
  } catch {
    return NextResponse.json({ key: null, videos: [] });
  }
}
