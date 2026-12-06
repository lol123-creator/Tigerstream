'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { FavoriteButton } from '@/components/FavoriteButton';
import { movieDetailHref, tvDetailHref, watchMovieHref, watchTvHref } from '@/lib/routes';
import { fxAllowed } from '@/lib/fx';
import { tmdbImage } from '@/lib/tmdb-images';
import { useYouTubeBridge } from '@/lib/useYouTubeBridge';
import type { MediaItem } from '@/types/media';

const keyCache = new Map<string, string | null>();

function Slide({
  item,
  active,
  index,
  total,
}: {
  item: MediaItem;
  active: boolean;
  index: number;
  total: number;
}) {
  const [key, setKey] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const yt = useYouTubeBridge({
    onState: (s) => {
      if (s === 1) setPlaying(true);
    },
    onError: () => {
      setKey(null);
      setPlaying(false);
    },
  });

  // Only the slide on screen loads and plays its trailer.
  useEffect(() => {
    if (!active) {
      setKey(null);
      setPlaying(false);
      setMuted(true);
      return;
    }
    const id = `${item.type}-${item.id}`;
    let alive = true;
    (async () => {
      let k = keyCache.get(id);
      if (k === undefined) {
        try {
          const res = await fetch(`/api/trailer?id=${item.id}&type=${item.type}`);
          const data = res.ok ? await res.json() : { key: null };
          k = data.key ?? null;
        } catch {
          k = null;
        }
        keyCache.set(id, k ?? null);
      }
      if (alive && k) setKey(k);
    })();
    return () => {
      alive = false;
    };
  }, [active, item.id, item.type]);

  const year = (item.type === 'movie' ? item.release_date : item.first_air_date)?.slice(0, 4);
  const watchHref = item.type === 'movie' ? watchMovieHref(item.id) : watchTvHref(item.id, 1, 1);
  const detailHref = item.type === 'movie' ? movieDetailHref(item.id) : tvDetailHref(item.id);

  return (
    <section
      data-reel-slide
      className="relative h-[100svh] w-full snap-start snap-always overflow-hidden bg-surface"
      aria-label={item.title}
    >
      <Image
        src={tmdbImage(item.backdrop_path, 'w1280')}
        alt=""
        fill
        sizes="100vw"
        priority={index < 2}
        className="object-cover"
        style={{ filter: 'saturate(1.15)' }}
      />

      {active && key && (
        <div className={`absolute inset-0 overflow-hidden transition-opacity duration-700 ${playing ? 'opacity-100' : 'opacity-0'}`}>
          <iframe
            ref={yt.ref}
            onLoad={yt.onLoad}
            title={`${item.title} trailer`}
            src={`https://www.youtube-nocookie.com/embed/${key}?autoplay=1&mute=1&controls=0&modestbranding=1&loop=1&playlist=${key}&playsinline=1&rel=0&iv_load_policy=3&disablekb=1&enablejsapi=1`}
            allow="autoplay; encrypted-media"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[56.25vw] min-h-full w-full min-w-[177.78vh] -translate-x-1/2 -translate-y-1/2 scale-[1.12]"
          />
        </div>
      )}

      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(7,13,26,0.95)_0%,rgba(7,13,26,0.35)_45%,rgba(7,13,26,0.55)_100%)]" />

      <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-5xl flex-col gap-4 px-5 pb-24 sm:px-8 sm:pb-16 [text-shadow:0_2px_18px_rgba(0,0,0,0.6)]">
        <p className="text-sm font-semibold text-accent">
          {item.type === 'movie' ? 'Movie' : 'TV series'}
          {year && <span className="ml-2 text-ink-2">{year}</span>}
          {item.vote_average > 0 && <span className="ml-3 text-ink-1">★ {item.vote_average.toFixed(1)}</span>}
        </p>
        <h2 className="font-display line-clamp-2 max-w-3xl text-4xl font-bold leading-[1.02] tracking-tight text-white md:text-6xl">
          {item.title}
        </h2>
        <p className="line-clamp-2 max-w-2xl text-sm leading-relaxed text-ink-2 md:text-base">{item.overview}</p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={watchHref}
            className="sheen inline-flex items-center gap-2 rounded-xl bg-accent px-7 py-3.5 text-sm font-bold text-[#0A1F2B] transition hover:bg-accent-hover"
          >
            ▶ Watch now
          </Link>
          <Link href={detailHref} className="glass rounded-xl px-6 py-3.5 text-sm font-medium text-ink-1 transition hover:bg-white/15">
            Details
          </Link>
          <FavoriteButton
            entry={{
              id: item.id,
              type: item.type,
              title: item.title,
              poster_path: item.poster_path,
              vote_average: item.vote_average,
              release_date: item.type === 'movie' ? item.release_date : undefined,
              first_air_date: item.type === 'tv' ? item.first_air_date : undefined,
            }}
          />
        </div>
      </div>

      {active && key && playing && (
        <button
          type="button"
          onClick={() => {
            const next = !muted;
            setMuted(next);
            yt.command(next ? 'mute' : 'unMute');
          }}
          aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
          className="glass absolute right-4 top-24 z-10 flex h-11 w-11 items-center justify-center rounded-full text-ink-1 transition hover:bg-white/15 sm:right-8"
        >
          {muted ? '🔇' : '🔊'}
        </button>
      )}

      <p className="absolute right-5 top-1/2 hidden -translate-y-1/2 rotate-90 text-xs font-semibold text-ink-3 sm:block">
        {index + 1} / {total}
      </p>
    </section>
  );
}

/** Full-screen vertical feed of trailers. Swipe, scroll, or use the arrow keys. */
export function TrailerReel({ items }: { items: MediaItem[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio > 0.6) {
            const i = Number((e.target as HTMLElement).dataset.i);
            if (!Number.isNaN(i)) setActive(i);
          }
        }
      },
      { root, threshold: [0.6] },
    );
    root.querySelectorAll('[data-reel-slide]').forEach((el, i) => {
      (el as HTMLElement).dataset.i = String(i);
      obs.observe(el);
    });
    return () => obs.disconnect();
  }, [items.length]);

  const go = useCallback((delta: number) => {
    const root = scroller.current;
    if (!root) return;
    const slides = root.querySelectorAll<HTMLElement>('[data-reel-slide]');
    const i = Math.min(slides.length - 1, Math.max(0, active + delta));
    slides[i]?.scrollIntoView({ behavior: fxAllowed() ? 'smooth' : 'auto' });
  }, [active]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        go(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  return (
    <div ref={scroller} className="reel-scroll h-[100svh] overflow-y-scroll">
      {items.map((item, i) => (
        <Slide key={`${item.type}-${item.id}`} item={item} active={i === active} index={i} total={items.length} />
      ))}
    </div>
  );
}
