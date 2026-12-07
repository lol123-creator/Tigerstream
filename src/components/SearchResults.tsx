'use client';

import { useMemo, useState } from 'react';
import { MediaCard } from '@/components/MediaCard';
import type { MediaItem } from '@/types/media';

type Kind = 'all' | 'movie' | 'tv';
type Sort = 'relevance' | 'rating' | 'newest' | 'oldest';

function yearOf(i: MediaItem): number | null {
  const d = i.type === 'movie' ? i.release_date : i.first_air_date;
  const y = d ? Number(d.slice(0, 4)) : NaN;
  return Number.isFinite(y) ? y : null;
}

/** The search results with filters you can change instantly: type, year, rating and sort. */
export function SearchResults({ items }: { items: MediaItem[] }) {
  const [kind, setKind] = useState<Kind>('all');
  const [sort, setSort] = useState<Sort>('relevance');
  const [minRating, setMinRating] = useState(0);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const years = useMemo(() => {
    const ys = items.map(yearOf).filter((y): y is number => y !== null);
    if (ys.length === 0) return [] as number[];
    const min = Math.min(...ys);
    const max = Math.max(...ys);
    return Array.from({ length: max - min + 1 }, (_, i) => max - i);
  }, [items]);

  const shown = useMemo(() => {
    const f = from ? Number(from) : null;
    const t = to ? Number(to) : null;
    let list = items.filter((i) => {
      if (kind !== 'all' && i.type !== kind) return false;
      if (minRating > 0 && !(i.vote_average >= minRating)) return false;
      const y = yearOf(i);
      if (f !== null && (y === null || y < f)) return false;
      if (t !== null && (y === null || y > t)) return false;
      return true;
    });
    if (sort === 'rating') list = [...list].sort((a, b) => b.vote_average - a.vote_average);
    else if (sort === 'newest') list = [...list].sort((a, b) => (yearOf(b) ?? 0) - (yearOf(a) ?? 0));
    else if (sort === 'oldest') list = [...list].sort((a, b) => (yearOf(a) ?? 9999) - (yearOf(b) ?? 9999));
    return list;
  }, [items, kind, sort, minRating, from, to]);

  const active = kind !== 'all' || minRating > 0 || from !== '' || to !== '' || sort !== 'relevance';
  const reset = () => {
    setKind('all');
    setSort('relevance');
    setMinRating(0);
    setFrom('');
    setTo('');
  };

  const pill = (on: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
      on ? 'bg-accent text-[#0A1F2B] shadow-glow' : 'text-ink-2 hover:text-ink-1'
    }`;
  const select =
    'glass h-9 rounded-full bg-transparent px-3 text-sm text-ink-1 outline-none focus:border-accent/60 [&>option]:bg-surface-card';

  return (
    <div>
      <div className="glass sticky top-[4.5rem] z-40 mb-8 flex flex-wrap items-center gap-3 rounded-3xl p-3">
        <div className="glass flex items-center gap-1 rounded-full p-1" role="tablist" aria-label="Type">
          {(
            [
              ['all', 'All'],
              ['movie', 'Movies'],
              ['tv', 'TV'],
            ] as const
          ).map(([v, label]) => (
            <button key={v} type="button" role="tab" aria-selected={kind === v} onClick={() => setKind(v)} className={pill(kind === v)}>
              {label}
            </button>
          ))}
        </div>

        <div className="glass flex items-center gap-1 rounded-full p-1" role="group" aria-label="Minimum rating">
          {[0, 6, 7, 8].map((r) => (
            <button key={r} type="button" aria-pressed={minRating === r} onClick={() => setMinRating(r)} className={pill(minRating === r)}>
              {r === 0 ? 'Any rating' : `★ ${r}+`}
            </button>
          ))}
        </div>

        {years.length > 1 && (
          <div className="flex items-center gap-2 text-sm text-ink-3">
            <select value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From year" className={select}>
              <option value="">From</option>
              {[...years].reverse().map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <span aria-hidden="true">–</span>
            <select value={to} onChange={(e) => setTo(e.target.value)} aria-label="To year" className={select}>
              <option value="">To</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        )}

        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by" className={`${select} ml-auto`}>
          <option value="relevance">Best match</option>
          <option value="rating">Highest rated</option>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>

        {active && (
          <button type="button" onClick={reset} className="text-sm font-medium text-accent transition hover:underline">
            Reset
          </button>
        )}
      </div>

      <p className="mb-5 text-sm text-ink-3" aria-live="polite">
        Showing {shown.length} of {items.length}
      </p>

      {shown.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {shown.map((item) => (
            <div key={`${item.type}-${item.id}`} className="w-full">
              <MediaCard item={item} variant="grid" />
            </div>
          ))}
        </div>
      ) : (
        <div className="glass rounded-3xl p-10 text-center">
          <p className="font-display text-xl font-bold text-ink-1">Nothing matches those filters</p>
          <button type="button" onClick={reset} className="mt-4 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-[#0A1F2B] transition hover:bg-accent-hover">
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
