'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { FavoriteButton } from '@/components/FavoriteButton';
import { useToast } from '@/components/ToastProvider';
import { movieDetailHref, tvDetailHref, watchMovieHref, watchTvHref } from '@/lib/routes';
import { fxAllowed } from '@/lib/fx';
import { tmdbImage } from '@/lib/tmdb-images';
import { useYouTubeBridge } from '@/lib/useYouTubeBridge';
import type { MediaItem } from '@/types/media';

type Kind = 'all' | 'movie' | 'tv';

/** Slides this far from the one on screen are emptied, so the feed can run forever. */
const WINDOW = 2;

function SlideBody({
  item,
  active,
  index,
  soundOn,
  autoNext,
  onSoundChange,
  onEnded,
}: {
  item: MediaItem;
  active: boolean;
  index: number;
  soundOn: boolean;
  autoNext: boolean;
  onSoundChange: (on: boolean) => void;
  onEnded: () => void;
}) {
  const key = 'trailer_key' in item ? item.trailer_key : undefined;
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const startedUnmuted = useRef(soundOn);
  const wasActive = useRef(false);
  // Fixed at the moment the slide becomes active; later sound changes go through
  // the player's mute/unmute command instead of reloading the iframe.
  if (active && !wasActive.current) startedUnmuted.current = soundOn;
  wasActive.current = active;

  const yt = useYouTubeBridge({
    onState: (s) => {
      if (s === 1) {
        setPlaying(true);
        setPaused(false);
        setNeedsTap(false);
      } else if (s === 2) {
        setPaused(true);
      } else if (s === 0 && autoNext) {
        onEnded();
      }
    },
    onError: () => {
      setPlaying(false);
      if (autoNext) onEnded();
    },
  });

  // Reset when this slide stops being the active one.
  useEffect(() => {
    if (!active) {
      setPlaying(false);
      setPaused(false);
      setNeedsTap(false);
    }
  }, [active]);

  // Browsers sometimes refuse to autoplay with sound: if nothing starts,
  // fall back to muted rather than leaving a frozen slide.
  useEffect(() => {
    if (!active || !key || playing) return;
    const t = setTimeout(() => {
      if (startedUnmuted.current) {
        setNeedsTap(true);
        onSoundChange(false);
      }
    }, 4500);
    return () => clearTimeout(t);
  }, [active, key, playing, onSoundChange]);

  // Keep the live player in step with the sound button.
  const { command } = yt;
  useEffect(() => {
    if (active && playing) command(soundOn ? 'unMute' : 'mute');
  }, [soundOn, active, playing, command]);

  const togglePause = () => {
    if (!playing) return;
    yt.command(paused ? 'playVideo' : 'pauseVideo');
  };

  const year = (item.type === 'movie' ? item.release_date : item.first_air_date)?.slice(0, 4);
  const watchHref = item.type === 'movie' ? watchMovieHref(item.id) : watchTvHref(item.id, 1, 1);
  const detailHref = item.type === 'movie' ? movieDetailHref(item.id) : tvDetailHref(item.id);
  const { showToast } = useToast();

  const share = async () => {
    const url = `${window.location.origin}${detailHref}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: item.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        showToast('Link copied', 'success');
      }
    } catch {
      // share sheet dismissed
    }
  };

  return (
    <>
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
            src={`https://www.youtube-nocookie.com/embed/${key}?autoplay=1&mute=${startedUnmuted.current ? 0 : 1}&controls=0&modestbranding=1${autoNext ? '' : `&loop=1&playlist=${key}`}&playsinline=1&rel=0&iv_load_policy=3&disablekb=1&enablejsapi=1`}
            allow="autoplay; encrypted-media"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[56.25vw] min-h-full w-full min-w-[177.78vh] -translate-x-1/2 -translate-y-1/2 scale-[1.12]"
          />
        </div>
      )}

      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(7,13,26,0.95)_0%,rgba(7,13,26,0.35)_45%,rgba(7,13,26,0.55)_100%)]" />

      {/* Tap the picture to pause or resume */}
      {active && (
        <button
          type="button"
          onClick={togglePause}
          aria-label={paused ? 'Resume trailer' : 'Pause trailer'}
          className="absolute inset-0 z-[1] cursor-pointer"
        >
          {paused && (
            <span className="glass absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-3xl text-white">
              ▶
            </span>
          )}
        </button>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] mx-auto flex max-w-5xl flex-col gap-4 px-5 pb-24 sm:px-8 sm:pb-16 [text-shadow:0_2px_18px_rgba(0,0,0,0.6)]">
        <p className="text-sm font-semibold text-accent">
          {item.type === 'movie' ? 'Movie' : 'TV series'}
          {year && <span className="ml-2 text-ink-2">{year}</span>}
          {item.vote_average > 0 && <span className="ml-3 text-ink-1">★ {item.vote_average.toFixed(1)}</span>}
        </p>
        <h2 className="font-display line-clamp-2 max-w-3xl text-4xl font-bold leading-[1.02] tracking-tight text-white md:text-6xl">
          {item.title}
        </h2>
        <p className="line-clamp-2 max-w-2xl text-sm leading-relaxed text-ink-2 md:text-base">{item.overview}</p>
        <div className="pointer-events-auto flex flex-wrap items-center gap-3">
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
          <button
            type="button"
            onClick={() => void share()}
            aria-label={`Share ${item.title}`}
            className="glass flex h-12 w-12 items-center justify-center rounded-full text-ink-1 transition hover:bg-white/15"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" />
              <path d="m16 6-4-4-4 4" />
              <path d="M12 2v14" />
            </svg>
          </button>
        </div>
      </div>

      {active && key && (
        <div className="absolute right-4 top-24 z-[3] flex flex-col items-center gap-2 sm:right-8">
          <button
            type="button"
            onClick={() => onSoundChange(!soundOn)}
            aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
            className="glass flex h-11 w-11 items-center justify-center rounded-full text-ink-1 transition hover:bg-white/15"
          >
            {soundOn ? '🔊' : '🔇'}
          </button>
          {needsTap && <span className="glass rounded-full px-3 py-1 text-[11px] text-ink-2">Tap for sound</span>}
        </div>
      )}
    </>
  );
}

/**
 * One stable <section> per title. The player and artwork only mount while the
 * slide is near the viewer, but the section itself never gets replaced, so
 * scroll position and snapping stay exact however long the feed grows.
 */
function Slide(props: {
  item: MediaItem;
  active: boolean;
  near: boolean;
  index: number;
  soundOn: boolean;
  autoNext: boolean;
  onSoundChange: (on: boolean) => void;
  onEnded: () => void;
}) {
  const { near, ...rest } = props;
  return (
    <section
      data-reel-slide
      className="relative h-[100svh] w-full snap-start snap-always overflow-hidden bg-surface"
      aria-label={props.item.title}
    >
      {near && <SlideBody {...rest} />}
    </section>
  );
}

/** Endless full-screen vertical feed of trailers. Swipe, scroll, or use ↑ ↓ / J K. */
export function TrailerReel({
  initialItems,
  initialHasMore,
}: {
  initialItems: MediaItem[];
  initialHasMore: boolean;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<Kind>('all');
  const [items, setItems] = useState<MediaItem[]>(initialItems);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const seen = useRef(new Set(initialItems.map((i) => `${i.type}-${i.id}`)));

  const load = useCallback(
    async (nextPage: number, k: Kind, reset = false) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/reel?page=${nextPage}&type=${k}`);
        const data = res.ok ? await res.json() : { items: [], hasMore: false };
        const incoming: MediaItem[] = Array.isArray(data.items) ? data.items : [];
        if (reset) seen.current = new Set();
        const fresh = incoming.filter((i) => {
          const key = `${i.type}-${i.id}`;
          if (seen.current.has(key)) return false;
          seen.current.add(key);
          return true;
        });
        setItems((prev) => (reset ? fresh : [...prev, ...fresh]));
        setPage(nextPage);
        setHasMore(Boolean(data.hasMore) && incoming.length > 0);
      } catch {
        setHasMore(false);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // Keep topping up as the viewer nears the end.
  useEffect(() => {
    if (loading || !hasMore) return;
    if (active >= items.length - 4) void load(page + 1, kind);
  }, [active, items.length, loading, hasMore, page, kind, load]);

  // Which slide is on screen, taken straight from the scroll position so it
  // can't go stale when slides mount and unmount.
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = root.clientHeight || 1;
      const i = Math.max(0, Math.min(items.length - 1, Math.round(root.scrollTop / h)));
      setActive((prev) => (prev === i ? prev : i));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    root.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      root.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [items.length]);

  const go = useCallback(
    (delta: number) => {
      const root = scroller.current;
      if (!root) return;
      const i = Math.min(items.length - 1, Math.max(0, active + delta));
      root.scrollTo({ top: i * root.clientHeight, behavior: fxAllowed() ? 'smooth' : 'auto' });
    },
    [active, items.length],
  );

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
      } else if (e.key === 'm') {
        setSoundOn((s) => !s);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const changeKind = (k: Kind) => {
    if (k === kind) return;
    setKind(k);
    setActive(0);
    setItems([]);
    setHasMore(true);
    scroller.current?.scrollTo({ top: 0 });
    void load(1, k, true);
  };

  const chip = (on: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
      on ? 'bg-accent text-[#0A1F2B]' : 'text-ink-2 hover:text-ink-1'
    }`;

  return (
    <div className="relative">
      {/* Controls */}
      <div className="pointer-events-none fixed inset-x-0 top-[4.5rem] z-30 flex justify-center px-3">
        <div className="pointer-events-auto glass flex items-center gap-1 rounded-full p-1" role="tablist" aria-label="Reel filter">
          {(
            [
              ['all', 'For you'],
              ['movie', 'Movies'],
              ['tv', 'TV'],
            ] as const
          ).map(([v, label]) => (
            <button key={v} type="button" role="tab" aria-selected={kind === v} onClick={() => changeKind(v)} className={chip(kind === v)}>
              {label}
            </button>
          ))}
          <span className="mx-1 h-5 w-px bg-white/15" aria-hidden="true" />
          <button
            type="button"
            role="switch"
            aria-checked={autoNext}
            onClick={() => setAutoNext((v) => !v)}
            title="Move to the next trailer automatically when one ends"
            className={chip(autoNext)}
          >
            Auto-next
          </button>
        </div>
      </div>

      <div ref={scroller} className="reel-scroll h-[100svh] overflow-y-scroll">
        {items.map((item, i) => (
          <Slide
            key={`${item.type}-${item.id}`}
            item={item}
            active={i === active}
            near={Math.abs(i - active) <= WINDOW}
            index={i}
            soundOn={soundOn}
            autoNext={autoNext}
            onSoundChange={setSoundOn}
            onEnded={() => go(1)}
          />
        ))}
        {items.length === 0 && (
          <section className="flex h-[100svh] snap-start items-center justify-center text-sm text-ink-3">
            {loading ? 'Loading trailers…' : 'No trailers found right now.'}
          </section>
        )}
        {loading && items.length > 0 && (
          <section className="flex h-[40svh] snap-start items-center justify-center text-sm text-ink-3">
            <span className="mr-3 inline-block h-4 w-4 animate-spin rounded-full border-2 border-glass-border border-t-accent" />
            Finding more trailers…
          </section>
        )}
      </div>

      {/* Next / previous */}
      <div className="fixed bottom-6 right-4 z-30 hidden flex-col gap-2 sm:flex sm:right-8">
        <button type="button" onClick={() => go(-1)} aria-label="Previous trailer" className="glass flex h-11 w-11 items-center justify-center rounded-full text-ink-1 transition hover:bg-white/15">
          ↑
        </button>
        <button type="button" onClick={() => go(1)} aria-label="Next trailer" className="glass flex h-11 w-11 items-center justify-center rounded-full text-ink-1 transition hover:bg-white/15">
          ↓
        </button>
      </div>
    </div>
  );
}
