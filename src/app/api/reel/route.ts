import { NextResponse } from 'next/server';
import { getReelBatch, type ReelKind } from '@/lib/tmdb/service';

export const revalidate = 1800;

/** More trailers for the Trailer Reel: /api/reel?page=2&type=movie|tv|all */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get('page')) || 1;
  const t = searchParams.get('type');
  const kind: ReelKind = t === 'movie' || t === 'tv' ? t : 'all';
  try {
    const { items, hasMore } = await getReelBatch(page, kind);
    return NextResponse.json({ items, hasMore });
  } catch {
    return NextResponse.json({ items: [], hasMore: false });
  }
}
