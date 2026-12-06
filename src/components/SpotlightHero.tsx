'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { storeReturnPath } from '@/components/BackButton';
import { movieDetailHref, tvDetailHref, watchMovieHref, watchTvHref } from '@/lib/routes';
import { tmdbImage } from '@/lib/tmdb-images';
import { useScrollVar } from '@/lib/useScrollVar';
import type { MediaItem } from '@/types/media';

type Variant = 'cinema' | 'series';

const AUTO_MS = 7000;

const LOOK: Record<
  Variant,
  { word: string; label: string; grade: string; cta: string; light: string; textOnCta: string }
> = {
  cinema: {
    word: 'CINEMA',
    label: 'Now showing',
    grade: 'from-[#f5b544]/20 via-transparent to-[#7a2d12]/30',
    cta: 'from-accent to-[#ffe29a]',
    light: 'bg-[radial-gradient(45%_60%_at_78%_0%,rgba(255,236,190,0.24),transparent_70%)]',
    textOnCta: 'text-[#1c1004]',
  },
  series: {
    word: 'SERIES',
    label: 'Binge-worthy',
    grade: 'from-[#6d5cff]/25 via-transparent to-[#22d3ee]/15',
    cta: 'from-accent to-[#7de3ff]',
    light: 'bg-[radial-gradient(45%_60%_at_80%_100%,rgba(125,227,255,0.2),transparent_70%)]',
    textOnCta: 'text-[#070718]',
  },
};

function ScoreRing({ score }: { score: number }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 60);
    return () => clearTimeout(t);
  }, []);
  const pct = Math.max(0, Math.min(10, score)) * 10;
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative flex h-14 w-14 items-center justify-center" aria-label={`Rated ${score.toFixed(1)} out of 10`}>
      <svg viewBox="0 0 44 44" className="h-14 w-14 -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="3.5" />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke="rgb(var(--accent-rgb))"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={on ? c * (1 - pct / 100) : c}
          style={{ transition: 'stroke-dashoffset 1.3s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <span className="absolute font-display text-sm font-bold text-white">{score.toFixed(1)}</span>
    </div>
  );
}

/** Full-bleed spotlight for the Movies and TV pages. Same engine as the
 *  anime hero, with its own grading, giant word and edge decoration. */
export function SpotlightHero({ slides, variant }: { slides: MediaItem[]; variant: Variant }) {
  const look = LOOK[variant];
  const rootRef = useRef<HTMLElement>(null);
  useScrollVar(rootRef);
  const [current, setCurrent] = useState(0);
  const [hovered, setHovered] = useState(false);
  const n = slides.length;

  const next = useCallback(() => setCurrent((i) => (i + 1) % n), [n]);
  const prev = useCallback(() => setCurrent((i) => (i - 1 + n) % n), [n]);

  useEffect(() => {
    if (hovered || n <= 1) return;
    const t = setTimeout(next, AUTO_MS);
    return () => clearTimeout(t);
  }, [current, hovered, next, n]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  if (n === 0) return null;

  const item = slides[current];
  const watchHref = item.type === 'movie' ? watchMovieHref(item.id) : watchTvHref(item.id, 1, 1);
  const detailHref = item.type === 'movie' ? movieDetailHref(item.id) : tvDetailHref(item.id);
  const dateStr = item.type === 'movie' ? item.release_date : item.first_air_date;
  const rawYear = dateStr ? new Date(dateStr).getFullYear() : NaN;
  const year = Number.isFinite(rawYear) ? rawYear : null;

  return (
    <section
      ref={rootRef}
      className="group/hero relative isolate min-h-[80vh] w-full overflow-hidden md:min-h-[88vh]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {slides.map((s, i) => (
        <div
          key={s.id}
          className="hero-parallax absolute inset-0 -z-10 transition-opacity duration-1000 ease-in-out"
          style={{
            opacity: i === current ? 1 : 0,
            maskImage: 'linear-gradient(to bottom, black 0%, black 80%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 80%, transparent 100%)',
          }}
        >
          <div
            className="absolute inset-0"
            style={i === current ? { animation: 'kenburns 14s ease-out forwards' } : undefined}
          >
            <Image
              src={tmdbImage(s.backdrop_path, 'w1280')}
              alt=""
              fill
              priority={i === 0}
              sizes="100vw"
              className="object-cover object-top"
              style={{ filter: 'saturate(1.2) contrast(1.08)' }}
            />
          </div>
        </div>
      ))}

      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(8,8,12,0.95)_0%,rgba(8,8,12,0.75)_30%,rgba(8,8,12,0.2)_62%,transparent_80%)]" />
      <div className={`absolute inset-0 -z-10 bg-gradient-to-tr ${look.grade}`} />
      <div className={`absolute inset-0 -z-10 ${look.light}`} data-lite-hide="true" />
      {variant === 'series' && <div className="scanlines absolute inset-0 -z-10" data-lite-hide="true" />}

      <span
        aria-hidden="true"
        data-lite-hide="true"
        className="outline-word font-display pointer-events-none absolute -right-4 top-24 -z-10 hidden select-none text-[13rem] font-bold leading-none tracking-tighter lg:block"
      >
        {look.word}
      </span>

      <div className="hero-fade relative mx-auto flex min-h-[80vh] max-w-7xl items-end justify-between gap-10 px-4 pb-24 pt-32 sm:px-6 md:min-h-[88vh] md:pb-28">
        <div key={item.id} className="max-w-2xl [text-shadow:0_2px_18px_rgba(0,0,0,0.6)]">
          <p
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/15 px-3.5 py-1.5 text-sm font-semibold text-accent"
            style={{ animation: 'heroRise 0.5s ease-out both' }}
          >
            <span aria-hidden="true">●</span> {look.label}
          </p>
          <h1
            className="font-display line-clamp-3 text-5xl font-bold leading-[0.95] tracking-tight text-white md:text-7xl lg:text-8xl"
            style={{ animation: 'heroRise 0.55s ease-out 0.08s both' }}
          >
            {item.title}
          </h1>

          <div
            className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3"
            style={{ animation: 'heroRise 0.5s ease-out 0.16s both' }}
          >
            {item.vote_average > 0 && <ScoreRing score={item.vote_average} />}
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink-1">
              {year && <span className="font-semibold">{year}</span>}
              <span className="text-ink-3">{item.type === 'movie' ? 'Movie' : 'Series'}</span>
              {item.genres.slice(0, 3).map((g) => (
                <span key={g} className="glass rounded-full px-3 py-1 text-xs font-medium">
                  {g}
                </span>
              ))}
            </div>
          </div>

          <p
            className="mt-5 max-w-xl text-base leading-relaxed text-ink-2"
            style={{ animation: 'heroRise 0.5s ease-out 0.22s both' }}
          >
            {item.overview?.slice(0, 230)}
            {item.overview && item.overview.length > 230 ? '…' : ''}
          </p>

          <div className="mt-8 flex flex-wrap gap-3" style={{ animation: 'heroRise 0.5s ease-out 0.3s both' }}>
            <Link
              href={watchHref}
              className={`sheen inline-flex items-center gap-2 rounded-xl bg-gradient-to-r ${look.cta} ${look.textOnCta} px-8 py-4 text-sm font-bold shadow-glow-lg transition hover:brightness-110 active:scale-95`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
              Watch now
            </Link>
            <Link
              href={detailHref}
              onClick={storeReturnPath}
              className="glass inline-flex items-center rounded-xl px-8 py-4 text-sm font-medium text-ink-1 transition hover:bg-white/15 active:scale-95"
            >
              Details
            </Link>
          </div>
        </div>

        <div className="relative hidden h-[440px] w-[290px] shrink-0 md:block lg:mr-24 lg:h-[500px] lg:w-[333px]">
          {slides.map((s, i) => {
            const rel = (i - current + n) % n;
            const pos =
              rel === 0
                ? 'z-30 translate-x-0 translate-y-0 rotate-[3deg] scale-100 opacity-100'
                : rel === 1
                  ? 'z-20 translate-x-[16%] -translate-y-[3%] rotate-[9deg] scale-[0.93] opacity-70'
                  : rel === 2
                    ? 'z-10 translate-x-[32%] -translate-y-[6%] rotate-[15deg] scale-[0.86] opacity-40'
                    : 'z-0 translate-x-[40%] rotate-[20deg] scale-75 opacity-0 pointer-events-none';
            return (
              <button
                key={s.id}
                type="button"
                tabIndex={rel === 0 || rel > 2 ? -1 : 0}
                aria-label={rel === 0 ? s.title : `Show ${s.title}`}
                onClick={() => (rel === 0 ? undefined : setCurrent(i))}
                className={`absolute inset-0 overflow-hidden rounded-3xl ring-1 ring-white/20 shadow-[0_25px_60px_rgba(0,0,0,0.55)] transition-all duration-700 ease-out ${pos} ${
                  rel === 0
                    ? 'cursor-default hover:[transform:perspective(900px)_rotateY(-8deg)_rotateX(4deg)_scale(1.03)]'
                    : 'cursor-pointer hover:opacity-90'
                }`}
              >
                <Image src={tmdbImage(s.poster_path, 'w500')} alt="" fill sizes="333px" className="object-cover" />
                {rel === 0 && (
                  <span className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/25" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {variant === 'cinema' && <div className="filmstrip absolute inset-x-0 bottom-0 z-10" aria-hidden="true" data-lite-hide="true" />}

      {n > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            aria-label="Previous"
            className="glass absolute left-3 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-white opacity-0 transition hover:bg-white/15 focus-visible:opacity-100 group-hover/hero:opacity-100 md:flex"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next"
            className="glass absolute right-3 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-white opacity-0 transition hover:bg-white/15 focus-visible:opacity-100 group-hover/hero:opacity-100 md:flex"
          >
            ›
          </button>

          <div className="absolute inset-x-0 bottom-9 z-20 mx-auto flex max-w-7xl gap-1.5 px-4 sm:px-6">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurrent(i)}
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
                      style={hovered ? undefined : { animation: `heroProgress ${AUTO_MS}ms linear forwards` }}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
