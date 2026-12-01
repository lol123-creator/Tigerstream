'use client';
import React, { useEffect, useRef, useState } from 'react';

import Image from 'next/image';
import Link from 'next/link';
import { tmdbImage } from '@/lib/tmdb-images';
import type { MediaItem } from '@/types/media';
import { storeReturnPath } from '@/components/BackButton';
import { FavoriteButton } from '@/components/FavoriteButton';
import { WatchLaterButton } from '@/components/WatchLaterButton';
import { movieDetailHref, tvDetailHref } from '@/lib/routes';
import { isRecentRelease } from '@/lib/date-utils';
import { recordView } from '@/lib/recently-viewed';

interface MediaCardProps {
  item: MediaItem;
  priority?: boolean;
  variant?: 'row' | 'grid';
}

const HOVER_DELAY_MS = 1200;
const trailerCache = new Map<string, string | null>();

export const MediaCard = React.memo(function MediaCard({ item, priority, variant = 'row' }: MediaCardProps) {
  const href =
    item.type === 'movie' ? movieDetailHref(item.id) : tvDetailHref(item.id);

  const releaseDateStr = item.type === 'movie' ? item.release_date : item.first_air_date;

  const rawYear = releaseDateStr ? new Date(releaseDateStr).getFullYear() : NaN;
  const year = Number.isFinite(rawYear) ? rawYear : null;

  const hasRating = typeof item.vote_average === 'number' && item.vote_average > 0;

  const releaseTime = releaseDateStr ? new Date(releaseDateStr).getTime() : NaN;
  const isUpcoming = Number.isFinite(releaseTime) && releaseTime > Date.now();
  const isNew = !isUpcoming && isRecentRelease(releaseDateStr);

  const [imgSrc, setImgSrc] = useState(() => tmdbImage(item.poster_path, 'w342'));
  const [failed, setFailed] = useState(false);

  const cacheKey = `${item.type}-${item.id}`;
  const [trailerKey, setTrailerKey] = useState<string | null>(() => trailerCache.get(cacheKey) ?? null);
  const [showTrailer, setShowTrailer] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHoverTimer = () => {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  };

  const handleMouseEnter = () => {
    if (typeof document !== 'undefined' && document.documentElement.dataset.lite === 'true') {
      return;
    }
    if (isUpcoming) return;
    clearHoverTimer();
    hoverTimer.current = setTimeout(async () => {
      const cached = trailerCache.get(cacheKey);
      if (cached !== undefined) {
        if (cached) setShowTrailer(true);
        return;
      }
      try {
        const res = await fetch(`/api/trailer?id=${item.id}&type=${item.type}`);
        const data = res.ok ? await res.json() : { key: null };
        trailerCache.set(cacheKey, data.key ?? null);
        setTrailerKey(data.key ?? null);
        if (data.key) setShowTrailer(true);
      } catch {
        trailerCache.set(cacheKey, null);
      }
    }, HOVER_DELAY_MS);
  };

  const handleMouseLeave = () => {
    clearHoverTimer();
    setShowTrailer(false);
  };

  useEffect(() => clearHoverTimer, []);

  return (
    <Link
      href={href}
      onClick={storeReturnPath}
      // Logs the visit to the Recently Viewed trail. Capture phase and a
      // separate prop so it never interferes with storeReturnPath above.
      onClickCapture={() =>
        recordView({ id: item.id, type: item.type, title: item.title, poster_path: item.poster_path })
      }
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      // Frameless: the poster is the card. The only glass is the small
      // info panel that appears on hover, so a grid of 20+ cards stays cheap.
      className={`group relative block rounded-xl hover:z-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
        variant === 'row'
          ? 'shrink-0 snap-start'
          : 'w-full'
      }`}
      style={
        variant === 'row'
          ? { width: 'clamp(140px, 18vw, 200px)' }
          : undefined
      }
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-surface-card ring-1 ring-glass-border transition-[transform,box-shadow] duration-300 ease-out group-hover:-translate-y-1 group-hover:shadow-glow-lg group-hover:ring-accent/60">
        <Image
          src={imgSrc}
          alt={item.title}
          fill
          sizes="(max-width: 640px) 35vw, (max-width: 1024px) 18vw, 200px"
          priority={priority}
          onError={() => {
            if (!failed) {
              setFailed(true);
              setImgSrc(`https://placehold.co/500x750/141d2e/4f5d72?text=No+Image`);
            }
          }}
          className={`object-cover transition-transform duration-500 group-hover:scale-105 ${
            showTrailer ? 'opacity-0' : ''
          } ${isUpcoming ? 'grayscale-[0.3] brightness-75' : ''}`}
        />

        {showTrailer && trailerKey && (
          <iframe
            src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&mute=1&controls=0&modestbranding=1&loop=1&playlist=${trailerKey}&playsinline=1`}
            title=""
            className="absolute inset-0 h-full w-full scale-125 border-0"
            allow="autoplay; encrypted-media"
            tabIndex={-1}
          />
        )}

        {(() => {
          const favEntry = { id: item.id, type: item.type, title: item.title, poster_path: item.poster_path, vote_average: item.vote_average, release_date: item.type === "movie" ? item.release_date : undefined, first_air_date: item.type === "tv" ? item.first_air_date : undefined };
          return (
            <>
              <FavoriteButton entry={favEntry} variant="card" />
              <WatchLaterButton entry={favEntry} variant="card" />
            </>
          );
        })()}

        {isUpcoming ? (
          <span className="absolute top-2 right-2 z-10 rounded-md border border-glass-border bg-black/75 px-2 py-0.5 text-[11px] font-semibold text-ink-1">
            Coming soon
          </span>
        ) : (
          isNew && (
            <span className="absolute top-2 right-2 z-10 rounded-md bg-accent px-2 py-0.5 text-[11px] font-bold text-[#0A1F2B]">
              New
            </span>
          )
        )}

        {hasRating && !showTrailer && !isUpcoming && (
          <span className="absolute bottom-2 left-2 rounded-md bg-black/70 px-1.5 py-0.5 text-xs font-semibold text-accent transition-opacity duration-200 group-hover:opacity-0">
            ★ {item.vote_average.toFixed(1)}
          </span>
        )}

        {!showTrailer && !isUpcoming && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <div className="flex h-12 w-12 scale-75 items-center justify-center rounded-full bg-accent shadow-glow transition-transform duration-300 group-hover:scale-100">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#0A1F2B" className="translate-x-0.5">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>
        )}

        <div
          className={`absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/60 via-transparent to-transparent p-2 transition-opacity duration-300 ${
            showTrailer ? 'opacity-0' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <div className="glass rounded-xl p-2.5">
          <p className="text-sm font-semibold text-white leading-snug line-clamp-2">
            {item.title}
          </p>
          <p className="mt-1 truncate text-xs text-ink-2">
            {isUpcoming && releaseDateStr
              ? `Releases ${new Date(releaseDateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
              : (
                <>
                  {year}
                  {year && hasRating && <span className="mx-1.5 text-ink-4">·</span>}
                  {hasRating && <span className="text-accent">★ {item.vote_average.toFixed(1)}</span>}
                  {item.original_language && (
                    <>
                      <span className="mx-1.5 text-ink-4">·</span>
                      {item.original_language.toUpperCase()}
                    </>
                  )}
                  {item.genres && item.genres.length > 0 && (
                    <>
                      <span className="mx-1.5 text-ink-4">·</span>
                      {item.genres[0]}
                    </>
                  )}
                </>
              )}
          </p>
          </div>
        </div>

        {showTrailer && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-black/70 px-2 py-1 text-[10px] font-medium text-ink-1">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5 6 9H2v6h4l5 4V5Z" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
            Muted preview
          </div>
        )}
      </div>
      <p className="mt-2.5 truncate px-0.5 text-sm font-medium text-ink-1 transition-colors duration-200 group-hover:text-accent">
        {item.title}
      </p>
      <p className="truncate px-0.5 text-xs text-ink-3">
        {item.type === 'movie' ? 'Movie' : 'TV'}{year ? ` · ${year}` : ''}
      </p>
    </Link>
  );
});
