'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  movieDetailHref,
  tvDetailHref,
  watchMovieHref,
  watchTvHref,
} from '@/lib/routes';
import { tmdbImage } from '@/lib/tmdb-images';
import { storeReturnPath } from '@/components/BackButton';
import { fxAllowed } from '@/lib/fx';
import { useScrollVar } from '@/lib/useScrollVar';
import { useYouTubeBridge } from '@/lib/useYouTubeBridge';
import type { MediaItem } from '@/types/media';

export interface HeroSlide {
  item: MediaItem;
  badge: string;
}

interface HeroProps {
  slides: HeroSlide[];
}

const AUTO_MS = 6000;

// Remembers trailer lookups so flipping back to a slide is instant.
const trailerCache = new Map<string, string | null>();

export function Hero({ slides }: HeroProps) {
  const rootRef = useRef<HTMLElement>(null);
  useScrollVar(rootRef);
  const [current, setCurrent] = useState(0);
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const [trailerPlaying, setTrailerPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const yt = useYouTubeBridge({
    onState: (st) => {
      if (st === 1) setTrailerPlaying(true);
    },
    onError: () => {
      setTrailerKey(null);
      setTrailerPlaying(false);
    },
  });
  const [hovered, setHovered] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(null);

  const next = useCallback(() => {
    setCurrent((i) => (i + 1) % slides.length);
  }, [slides.length]);

  const prev = useCallback(() => {
    setCurrent((i) => (i - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const goTo = useCallback((i: number) => {
    setCurrent(i);
  }, []);

  /* Auto-rotate */
  useEffect(() => {
    if (hovered || trailerPlaying || slides.length <= 1) return;
    timerRef.current = setTimeout(next, AUTO_MS);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [current, hovered, trailerPlaying, next, slides.length]);

  /* Keyboard arrows */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  /* Preload adjacent slides after initial paint */
  useEffect(() => {
    if (slides.length <= 2) return;
    const nextIndex = (current + 1) % slides.length;
    const prevIndex = (current - 1 + slides.length) % slides.length;
    const preload = (idx: number) => {
      if (idx === current) return;
      const img = new window.Image();
      img.src = tmdbImage(slides[idx].item.backdrop_path, 'w1280');
    };
    const t = setTimeout(() => {
      preload(nextIndex);
      preload(prevIndex);
    }, 800);
    return () => clearTimeout(t);
  }, [current, slides]);

  // After a slide has settled for a few seconds, quietly start its trailer
  // behind the text (never in Lite Mode / Data Saver / reduced motion).
  useEffect(() => {
    setTrailerKey(null);
    setTrailerPlaying(false);
    setMuted(true);
    const slide = slides[current];
    if (!slide || !fxAllowed()) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    const id = `${slide.item.type}-${slide.item.id}`;
    let alive = true;
    const t = setTimeout(async () => {
      let key = trailerCache.get(id);
      if (key === undefined) {
        try {
          const res = await fetch(`/api/trailer?id=${slide.item.id}&type=${slide.item.type}`);
          const data = res.ok ? await res.json() : { key: null };
          key = data.key ?? null;
        } catch {
          key = null;
        }
        trailerCache.set(id, key ?? null);
      }
      if (alive && key) setTrailerKey(key);
    }, 3000);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [current, slides]);

  if (slides.length === 0) return null;

  const item = slides[current].item;
  const badge = slides[current].badge;
  const watchHref =
    item.type === 'movie' ? watchMovieHref(item.id) : watchTvHref(item.id, 1, 1);
  const detailHref =
    item.type === 'movie' ? movieDetailHref(item.id) : tvDetailHref(item.id);

  const dateStr = item.type === 'movie' ? item.release_date : item.first_air_date;
  const rawYear = dateStr ? new Date(dateStr).getFullYear() : NaN;
  const year = Number.isFinite(rawYear) ? rawYear : null;
  const hasRating = typeof item.vote_average === 'number' && item.vote_average > 0;

  return (
    <section
      ref={rootRef}
      className="group/hero relative min-h-[72vh] w-full overflow-hidden md:min-h-[88vh]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Backdrops crossfade. The bottom ~20% of each fades to
          transparent so the artwork melts into the page below. */}
      {slides.map((s, i) => (
        <div
          key={s.item.id}
          className="hero-parallax absolute inset-0 overflow-hidden transition-opacity duration-700 ease-in-out"
          style={{
            opacity: i === current ? 1 : 0,
            maskImage: 'linear-gradient(to bottom, black 0%, black 80%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 80%, transparent 100%)',
          }}
        >
          <div
            className="absolute inset-0"
            style={i === current ? { animation: 'kenburns 12s ease-out forwards' } : undefined}
          >
            <Image
              src={tmdbImage(s.item.backdrop_path, 'w1280')}
              alt=""
              fill
              priority={i === 0}
              className="object-cover object-top"
              style={{ filter: 'saturate(1.1) contrast(1.05)' }}
              sizes="100vw"
            />
          </div>
          <div className="absolute inset-0 bg-hero-gradient" />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(to right, #0B1220 0%, rgba(11,18,32,0.78) 24%, rgba(11,18,32,0.25) 46%, transparent 62%)',
            }}
          />
        </div>
      ))}

      {/* Content - one staggered entrance per slide */}
      <div className="hero-fade relative mx-auto flex max-w-7xl flex-col justify-end px-4 pb-20 pt-32 sm:px-6 md:pb-28">
        <div key={item.id} className="max-w-2xl [text-shadow:0_1px_14px_rgba(0,0,0,0.55)]">
          <p
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-accent"
            style={{ animation: 'heroRise 0.5s ease-out both' }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            {badge}
          </p>
          <h1
            className="font-display text-5xl font-bold leading-[1.02] tracking-tight text-ink-1 md:text-7xl"
            style={{ animation: 'heroRise 0.55s ease-out 0.08s both' }}
          >
            {item.title}
          </h1>
          <p
            className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-2"
            style={{ animation: 'heroRise 0.5s ease-out 0.16s both' }}
          >
            {hasRating && (
              <span className="font-semibold text-accent">★ {item.vote_average.toFixed(1)}</span>
            )}
            {year && <span>{year}</span>}
            <span>{item.type === 'movie' ? 'Movie' : 'TV series'}</span>
            {item.genres.slice(0, 3).map((g) => (
              <span key={g} className="text-ink-3">{g}</span>
            ))}
          </p>
          <p
            className="mt-5 max-w-xl text-base leading-relaxed text-ink-2"
            style={{ animation: 'heroRise 0.5s ease-out 0.22s both' }}
          >
            {item.overview?.slice(0, 220)}{item.overview && item.overview.length > 220 ? '…' : ''}
          </p>
          <div
            className="mt-8 flex flex-wrap gap-3"
            style={{ animation: 'heroRise 0.5s ease-out 0.3s both' }}
          >
            <Link
              href={watchHref}
              className="sheen inline-flex items-center gap-2 rounded-lg bg-accent px-7 py-3.5 text-sm font-semibold text-[#0A1F2B] transition hover:bg-accent-hover hover:shadow-glow-lg active:scale-95"
            >
              <PlayIcon />
              Watch now
            </Link>
            <Link
              href={detailHref}
              onClick={storeReturnPath}
              className="inline-flex items-center rounded-lg glass px-7 py-3.5 text-sm font-medium text-ink-1 transition hover:bg-white/15 active:scale-95"
            >
              Details
            </Link>
          </div>
        </div>
      </div>

      {trailerKey && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-1000 ${trailerPlaying ? 'opacity-100' : 'opacity-0'}`}
          style={{
            maskImage: 'linear-gradient(to bottom, black 0%, black 80%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 80%, transparent 100%)',
          }}
          data-lite-hide="true"
        >
          <iframe
            ref={yt.ref}
            onLoad={yt.onLoad}
            title=""
            tabIndex={-1}
            src={`https://www.youtube-nocookie.com/embed/${trailerKey}?autoplay=1&mute=1&controls=0&modestbranding=1&loop=1&playlist=${trailerKey}&playsinline=1&rel=0&iv_load_policy=3&disablekb=1&enablejsapi=1`}
            allow="autoplay; encrypted-media"
            className="absolute left-1/2 top-1/2 h-[56.25vw] min-h-full w-full min-w-[177.78vh] -translate-x-1/2 -translate-y-1/2 scale-[1.15]"
          />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(to right, #0B1220 0%, rgba(11,18,32,0.78) 24%, rgba(11,18,32,0.25) 46%, transparent 62%), linear-gradient(to top, #0B1220 0%, transparent 45%)' }} />
        </div>
      )}

      {trailerKey && trailerPlaying && (
        <button
          type="button"
          onClick={() => {
            const next = !muted;
            setMuted(next);
            yt.command(next ? 'mute' : 'unMute');
          }}
          aria-label={muted ? 'Turn trailer sound on' : 'Turn trailer sound off'}
          className="glass absolute bottom-16 right-4 z-20 flex h-11 w-11 items-center justify-center rounded-full text-ink-1 transition hover:bg-white/15 sm:right-8 md:bottom-24"
          data-lite-hide="true"
        >
          {muted ? '🔇' : '🔊'}
        </button>
      )}

      {/* Left arrow */}
      {slides.length > 1 && (
        <button
          type="button"
          onClick={prev}
          aria-label="Previous slide"
          className="absolute left-2 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full glass text-white opacity-0 transition hover:bg-white/15 focus-visible:opacity-100 group-hover/hero:opacity-100 md:left-6"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}

      {/* Right arrow */}
      {slides.length > 1 && (
        <button
          type="button"
          onClick={next}
          aria-label="Next slide"
          className="absolute right-2 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full glass text-white opacity-0 transition hover:bg-white/15 focus-visible:opacity-100 group-hover/hero:opacity-100 md:right-6"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M9 18l6-6-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}

      {/* Slide timer - one segment per slide. Finished slides are full,
          the active one fills over AUTO_MS (and holds full while the
          pointer is over the hero, matching the paused rotation). */}
      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-7 z-20 mx-auto flex max-w-7xl gap-1.5 px-4 sm:px-6 md:bottom-10">
          {slides.map((s, i) => (
            <button
              key={s.item.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === current}
              className="group/seg h-5 w-10 md:w-14"
            >
              <span className="relative block h-[3px] w-full overflow-hidden rounded-full bg-white/20 transition group-hover/seg:bg-white/35">
                {i < current && <span className="absolute inset-0 bg-accent" />}
                {i === current && (
                  <span
                    key={`${current}-${hovered}`}
                    className="absolute inset-0 origin-left bg-accent"
                    style={
                      hovered || slides.length <= 1
                        ? undefined
                        : { animation: `heroProgress ${AUTO_MS}ms linear forwards` }
                    }
                  />
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function PlayIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}
