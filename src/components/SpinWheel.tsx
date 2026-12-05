'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { movieDetailHref, tvDetailHref, watchMovieHref, watchTvHref } from '@/lib/routes';
import { tmdbImage } from '@/lib/tmdb-images';

export const SPIN_EVENT = 'tigerstream:spin';

interface Pick {
  id: number;
  type: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
}

const COLORS = ['#2563eb', '#7c5cff', '#0ea5a4', '#ec4899', '#f59e0b', '#ef4444', '#22c55e', '#06b6d4'];

function polar(cx: number, cy: number, r: number, deg: number) {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function slice(i: number, n: number) {
  const step = 360 / n;
  const [x1, y1] = polar(100, 100, 96, i * step);
  const [x2, y2] = polar(100, 100, 96, (i + 1) * step);
  return `M100 100 L${x1} ${y1} A96 96 0 0 1 ${x2} ${y2} Z`;
}

/** Can't decide? Spin for a random trending pick. Open from the button or the command palette. */
export function SpinWheel() {
  const [open, setOpen] = useState(false);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<Pick | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(SPIN_EVENT, onOpen);
    return () => window.removeEventListener(SPIN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open || loaded.current) return;
    loaded.current = true;
    fetch('/api/trending')
      .then((r) => (r.ok ? r.json() : []))
      .then((d: Pick[]) => Array.isArray(d) && setPicks(d.slice(0, 8)))
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const spin = useCallback(() => {
    if (spinning || picks.length === 0) return;
    const n = picks.length;
    const step = 360 / n;
    const k = Math.floor(Math.random() * n);
    const jitter = (Math.random() - 0.5) * step * 0.7;
    // The pointer is at the top; rotate so slice k's centre ends up there.
    const target = 360 * 6 + (360 - (k * step + step / 2 + jitter));
    setWinner(null);
    setSpinning(true);
    setRotation((r) => r - (r % 360) + target);
    window.setTimeout(() => {
      setSpinning(false);
      setWinner(picks[k]);
    }, 4200);
  }, [spinning, picks]);

  if (!open) return null;

  const n = picks.length;
  const step = n > 0 ? 360 / n : 0;

  return (
    <div
      className="fixed inset-0 z-[660] flex items-center justify-center bg-black/70 p-4 animate-fadeIn"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div role="dialog" aria-modal="true" aria-label="Spin the wheel" className="glass-strong w-full max-w-md rounded-3xl p-6 text-center">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-ink-1">Spin the wheel</h2>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="glass flex h-9 w-9 items-center justify-center rounded-full text-ink-1 transition hover:bg-white/15">
            ✕
          </button>
        </div>
        <p className="mb-4 text-sm text-ink-3">Can’t decide? Let a trending pick choose for you.</p>

        {n === 0 ? (
          <p className="py-16 text-sm text-ink-3">Loading picks…</p>
        ) : (
          <div className="relative mx-auto w-72 max-w-full">
            <div className="absolute left-1/2 top-[-6px] z-10 h-0 w-0 -translate-x-1/2 border-x-[10px] border-t-[18px] border-x-transparent border-t-white drop-shadow" aria-hidden="true" />
            <svg
              viewBox="0 0 200 200"
              className="w-full drop-shadow-2xl"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 4.2s cubic-bezier(0.12, 0.8, 0.12, 1)' : 'none',
              }}
              aria-hidden="true"
            >
              {picks.map((p, i) => (
                <g key={p.id}>
                  <path d={slice(i, n)} fill={COLORS[i % COLORS.length]} stroke="#070D1A" strokeWidth="1.2" />
                  <text
                    x="100"
                    y="100"
                    fill="#fff"
                    fontSize="7.2"
                    fontWeight="700"
                    textAnchor="end"
                    dominantBaseline="middle"
                    transform={`rotate(${i * step + step / 2 - 90} 100 100) translate(0 0)`}
                    style={{ paintOrder: 'stroke', stroke: 'rgba(0,0,0,0.45)', strokeWidth: 1.2 }}
                  >
                    <tspan x="176">{p.title.length > 16 ? `${p.title.slice(0, 15)}…` : p.title}</tspan>
                  </text>
                </g>
              ))}
              <circle cx="100" cy="100" r="9" fill="#070D1A" stroke="#fff" strokeWidth="2" />
            </svg>
          </div>
        )}

        {winner ? (
          <div className="mt-5 flex items-center gap-4 text-left" style={{ animation: 'heroRise 0.4s ease-out both' }}>
            <span className="relative h-28 w-[75px] shrink-0 overflow-hidden rounded-2xl ring-1 ring-white/20">
              <Image src={tmdbImage(winner.poster_path, 'w185')} alt="" fill sizes="75px" className="object-cover" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-accent">Tonight’s pick</p>
              <p className="font-display line-clamp-2 text-xl font-bold leading-tight text-ink-1">{winner.title}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href={winner.type === 'movie' ? watchMovieHref(winner.id) : watchTvHref(winner.id, 1, 1)}
                  onClick={() => setOpen(false)}
                  className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-[#0A1F2B] transition hover:bg-accent-hover"
                >
                  ▶ Watch
                </Link>
                <Link
                  href={winner.type === 'movie' ? movieDetailHref(winner.id) : tvDetailHref(winner.id)}
                  onClick={() => setOpen(false)}
                  className="glass rounded-xl px-4 py-2 text-sm font-medium text-ink-1 transition hover:bg-white/15"
                >
                  Details
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5 h-[0px]" />
        )}

        <button
          type="button"
          onClick={spin}
          disabled={spinning || n === 0}
          className="mt-5 w-full rounded-xl bg-gradient-to-r from-accent to-[#a9c8ff] py-3 text-sm font-bold text-[#0A1F2B] shadow-glow-lg transition hover:brightness-110 disabled:opacity-50"
        >
          {spinning ? 'Spinning…' : winner ? 'Spin again' : 'Spin!'}
        </button>
      </div>
    </div>
  );
}

export function SpinWheelButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(SPIN_EVENT))}
      className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink-1 transition hover:border-accent/50 hover:text-accent"
    >
      <span aria-hidden="true">🎡</span> Spin the wheel
    </button>
  );
}
