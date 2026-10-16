'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ScrollRow } from '@/components/ScrollRow';
import { getRecentlyViewed, type RecentlyViewedEntry } from '@/lib/recently-viewed';
import { loadProgressStore } from '@/lib/watch-progress';
import { movieDetailHref, tvDetailHref } from '@/lib/routes';
import { tmdbImage } from '@/lib/tmdb-images';

/** Titles you opened but never started watching - anything already in
 *  Continue Watching is left out, since that row already covers it. */
export function RecentlyViewedRow() {
  const [items, setItems] = useState<RecentlyViewedEntry[]>([]);

  useEffect(() => {
    const started = new Set(Object.keys(loadProgressStore()));
    setItems(getRecentlyViewed().filter((e) => !started.has(`${e.type}-${e.id}`)).slice(0, 14));
  }, []);

  if (items.length === 0) return null;

  return (
    <ScrollRow title="Recently Viewed">
      {items.map((e) => (
        <Link
          key={`${e.type}-${e.id}`}
          href={e.type === 'movie' ? movieDetailHref(e.id) : tvDetailHref(e.id)}
          className="group block shrink-0 snap-start focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          style={{ width: 'clamp(120px, 15vw, 170px)' }}
        >
          <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-surface-card">
            <Image
              src={tmdbImage(e.poster_path, 'w342')}
              alt={e.title}
              fill
              sizes="170px"
              className="object-cover transition duration-300 group-hover:scale-105"
            />
          </div>
          <p className="mt-2 truncate text-sm font-medium text-ink-1 group-hover:text-white">{e.title}</p>
        </Link>
      ))}
    </ScrollRow>
  );
}
