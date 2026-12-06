import { TrailerReel } from '@/components/reel/TrailerReel';
import { getTrendingThisWeek, getTrendingToday } from '@/lib/tmdb/service';
import type { MediaItem } from '@/types/media';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Trailer Reel',
  description: 'Swipe through trailers of what’s trending, one title at a time.',
};

export const revalidate = 1800;

export default async function ReelPage() {
  const [today, week] = await Promise.all([getTrendingToday(), getTrendingThisWeek()]);
  const seen = new Set<string>();
  const items: MediaItem[] = [];
  for (const i of [...today, ...week]) {
    const k = `${i.type}-${i.id}`;
    if (seen.has(k) || !i.backdrop_path) continue;
    seen.add(k);
    items.push(i);
    if (items.length === 16) break;
  }

  return (
    <div className="theme-series bg-surface">
      <TrailerReel items={items} />
    </div>
  );
}
