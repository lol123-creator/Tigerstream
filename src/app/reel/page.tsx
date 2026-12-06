import { TrailerReel } from '@/components/reel/TrailerReel';
import { getReelBatch } from '@/lib/tmdb/service';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Trailer Reel',
  description: 'Swipe through trailers of what’s trending, one title at a time. It never runs out.',
};

export const dynamic = 'force-dynamic';

export default async function ReelPage() {
  const { items, hasMore } = await getReelBatch(1, 'all');
  return (
    <div className="theme-series bg-surface">
      <TrailerReel initialItems={items} initialHasMore={hasMore} />
    </div>
  );
}
