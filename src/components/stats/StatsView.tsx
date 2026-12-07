'use client';

import { useEffect, useMemo, useState } from 'react';
import { useToast } from '@/components/ToastProvider';
import {
  BADGES,
  bestStreak,
  currentStreak,
  dayKey,
  levelFor,
  readRawStats,
  xpFor,
  type RawStats,
} from '@/lib/achievements';
import { getFavorites } from '@/lib/favorites-client';
import { loadProgressStore } from '@/lib/watch-progress';

const WEEKS = 18;

function Ring({ value, max, level }: { value: number; max: number; level: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, max === 0 ? 0 : value / max);
  return (
    <div className="relative flex h-36 w-36 items-center justify-center">
      <svg viewBox="0 0 120 120" className="h-36 w-36 -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="9" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="rgb(var(--accent-rgb))"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="absolute text-center">
        <p className="text-xs font-semibold text-ink-3">Level</p>
        <p className="font-display text-4xl font-bold leading-none text-ink-1">{level}</p>
      </div>
    </div>
  );
}

/** Your streak, level, badges and activity - all kept on this device. */
export function StatsView() {
  const { showToast } = useToast();
  const [raw, setRaw] = useState<RawStats | null>(null);

  useEffect(() => {
    let wins = 0;
    try {
      wins = (JSON.parse(localStorage.getItem('tigerstream:poster-game-stats') || '{}') as { wins?: number }).wins ?? 0;
    } catch {
      // ignore
    }
    let started = 0;
    try {
      started = Object.keys(loadProgressStore()).length;
    } catch {
      // ignore
    }
    setRaw(readRawStats({ favorites: getFavorites().length, started, gameWins: wins }));
  }, []);

  const data = useMemo(() => {
    if (!raw) return null;
    const today = dayKey();
    const streak = currentStreak(raw.days, today);
    const best = bestStreak(raw.days);
    const xp = xpFor(raw);
    const lvl = levelFor(xp);
    const have = new Set(raw.days);
    // Heatmap: columns are weeks, rows are weekdays, ending this week.
    const end = new Date();
    const start = new Date(end);
    start.setDate(end.getDate() - (WEEKS * 7 - 1) - end.getDay());
    const cols: { key: string; on: boolean; future: boolean }[][] = [];
    for (let w = 0; w < WEEKS; w++) {
      const col = [];
      for (let d = 0; d < 7; d++) {
        const cell = new Date(start);
        cell.setDate(start.getDate() + w * 7 + d);
        const k = dayKey(cell);
        col.push({ key: k, on: have.has(k), future: cell > end });
      }
      cols.push(col);
    }
    const earned = BADGES.map((b) => ({ b, ok: b.earned(raw, streak, best) }));
    return { streak, best, xp, lvl, cols, earned };
  }, [raw]);

  if (!data || !raw) {
    return <p className="glass rounded-3xl p-8 text-center text-sm text-ink-3">Loading your stats…</p>;
  }

  const earnedCount = data.earned.filter((e) => e.ok).length;

  const share = async () => {
    const text = `My TigerStream stats: Level ${data.lvl.level}, ${data.streak}-day streak 🔥, ${earnedCount}/${BADGES.length} badges. ${window.location.origin}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        showToast('Copied to your clipboard', 'success');
      }
    } catch {
      // dismissed
    }
  };

  return (
    <div className="space-y-8">
      <section className="glass flex flex-col items-center gap-8 rounded-3xl p-6 sm:flex-row sm:p-8">
        <Ring value={data.lvl.into} max={data.lvl.need} level={data.lvl.level} />
        <div className="grid flex-1 grid-cols-2 gap-4 text-center sm:grid-cols-4">
          {[
            ['🔥', data.streak, 'Day streak'],
            ['🏆', data.best, 'Best streak'],
            ['📅', new Set(raw.days).size, 'Days visited'],
            ['✨', data.xp, 'XP'],
          ].map(([icon, value, label]) => (
            <div key={String(label)} className="rounded-2xl bg-white/[0.04] px-3 py-4">
              <p className="text-xl" aria-hidden="true">{icon}</p>
              <p className="font-display text-3xl font-bold tabular-nums text-ink-1">{value}</p>
              <p className="text-xs text-ink-3">{label}</p>
            </div>
          ))}
        </div>
      </section>
      <p className="-mt-4 text-center text-xs text-ink-3">
        {data.lvl.need - data.lvl.into} XP to level {data.lvl.level + 1}. Earn XP by visiting daily, saving
        titles, watching and winning the daily puzzle.
      </p>

      <section className="glass rounded-3xl p-6">
        <h2 className="font-display mb-4 text-xl font-bold text-ink-1">Your activity</h2>
        <div className="overflow-x-auto">
          <div className="flex min-w-max gap-1.5" role="img" aria-label={`Days visited over the last ${WEEKS} weeks`}>
            {data.cols.map((col, i) => (
              <div key={i} className="flex flex-col gap-1.5">
                {col.map((c) => (
                  <span
                    key={c.key}
                    title={c.key}
                    className={`h-4 w-4 rounded-[5px] ${
                      c.future ? 'opacity-0' : c.on ? 'bg-accent shadow-glow' : 'bg-white/[0.08]'
                    }`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-ink-1">
            Badges <span className="text-base font-medium text-ink-3">{earnedCount} / {BADGES.length}</span>
          </h2>
          <button type="button" onClick={() => void share()} className="glass rounded-full px-4 py-2 text-xs font-semibold text-ink-1 transition hover:text-accent">
            Share my stats
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {data.earned.map(({ b, ok }) => (
            <div
              key={b.id}
              className={`glass rounded-2xl p-4 text-center transition ${ok ? 'border-accent/40' : 'opacity-50'}`}
            >
              <p className={`text-3xl ${ok ? '' : 'grayscale'}`} aria-hidden="true">{b.emoji}</p>
              <p className="mt-2 text-sm font-semibold text-ink-1">{b.name}</p>
              <p className="mt-0.5 text-xs text-ink-3">{b.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
