'use client';

import { useMemo, useState } from 'react';
import { MediaCard } from '@/components/MediaCard';
import { ScrollRow } from '@/components/ScrollRow';
import type { MediaItem } from '@/types/media';

interface GenreFilterRowProps {
  title: string;
  items: MediaItem[];
}

/** A normal media row with glass genre chips that filter it in place. */
export function GenreFilterRow({ title, items }: GenreFilterRowProps) {
  const [active, setActive] = useState('All');

  // Most common genres in this row first, capped so the bar stays tidy.
  const genres = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      for (const g of item.genres ?? []) counts.set(g, (counts.get(g) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([g]) => g);
  }, [items]);

  const shown = active === 'All' ? items : items.filter((i) => i.genres?.includes(active));

  if (items.length === 0) return null;

  const chip = (on: boolean) =>
    `shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
      on
        ? 'border border-accent bg-accent text-[#0A1F2B] shadow-glow'
        : 'glass text-ink-2 hover:border-accent/40 hover:text-ink-1'
    }`;

  return (
    <ScrollRow
      title={title}
      toolbar={
        genres.length > 0 ? (
          <div className="scrollbar-hide -mx-1 flex gap-2 overflow-x-auto px-1 py-1" role="tablist" aria-label={`${title} genres`}>
            {['All', ...genres].map((g) => (
              <button
                key={g}
                type="button"
                role="tab"
                aria-selected={active === g}
                onClick={() => setActive(g)}
                className={chip(active === g)}
              >
                {g}
              </button>
            ))}
          </div>
        ) : null
      }
    >
      {shown.length === 0 ? (
        <p className="py-10 text-sm text-ink-3">Nothing in this genre right now.</p>
      ) : (
        shown.map((item, i) => (
          <MediaCard key={`${title}-${active}-${item.type}-${item.id}`} item={item} priority={i < 4} />
        ))
      )}
    </ScrollRow>
  );
}
