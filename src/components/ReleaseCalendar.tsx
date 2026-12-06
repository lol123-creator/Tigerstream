'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useToast } from '@/components/ToastProvider';
import { addNotification } from '@/lib/notifications';
import { movieDetailHref, tvDetailHref } from '@/lib/routes';
import { tmdbImage } from '@/lib/tmdb-images';

export interface CalendarItem {
  id: number;
  type: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
  /** YYYY-MM-DD */
  date: string;
  overview: string;
}

const KEY = 'tigerstream:release-reminders';
type Kind = 'all' | 'movie' | 'tv';

function daysUntil(date: string, nowMs: number): number {
  const [y, m, d] = date.split('-').map(Number);
  const target = new Date(y, (m ?? 1) - 1, d ?? 1).getTime();
  const today = new Date(new Date(nowMs).getFullYear(), new Date(nowMs).getMonth(), new Date(nowMs).getDate()).getTime();
  return Math.round((target - today) / 86_400_000);
}

function dayLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

function monthLabel(date: string): string {
  const [y, m] = date.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function ReleaseCalendar({ items }: { items: CalendarItem[] }) {
  const { showToast } = useToast();
  const [kind, setKind] = useState<Kind>('all');
  const [reminders, setReminders] = useState<string[]>([]);
  const [now, setNow] = useState<number | null>(null);

  const keyOf = (i: CalendarItem) => `${i.type}-${i.id}`;

  // Load reminders after mount; announce any that came out since the last visit.
  useEffect(() => {
    const t = Date.now();
    setNow(t);
    let saved: string[] = [];
    try {
      const raw = localStorage.getItem(KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) saved = parsed.filter((x) => typeof x === 'string');
    } catch {
      // storage unavailable
    }
    const due = items.filter((i) => saved.includes(`${i.type}-${i.id}`) && daysUntil(i.date, t) <= 0);
    if (due.length > 0) {
      for (const d of due) {
        const when = daysUntil(d.date, t) === 0 ? 'today' : 'now';
        showToast(`${d.title} is out ${when}`, 'info');
        addNotification({
          id: `release-${d.type}-${d.id}`,
          title: `${d.title} is out ${when}`,
          body: d.type === 'movie' ? 'Movie' : 'TV',
          href: d.type === 'movie' ? movieDetailHref(d.id) : tvDetailHref(d.id),
        });
      }
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('New release', { body: due.map((d) => d.title).join(', ') });
        } catch {
          // some browsers need a service worker for notifications
        }
      }
      saved = saved.filter((k) => !due.some((d) => `${d.type}-${d.id}` === k));
      try {
        localStorage.setItem(KEY, JSON.stringify(saved));
      } catch {
        // ignore
      }
    }
    setReminders(saved);
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = useCallback(
    (item: CalendarItem) => {
      const k = `${item.type}-${item.id}`;
      setReminders((prev) => {
        const next = prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k];
        try {
          localStorage.setItem(KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      const wasOn = reminders.includes(k);
      showToast(wasOn ? 'Reminder removed' : `We’ll tell you when ${item.title} is out`, 'success');
      if (!wasOn && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        void Notification.requestPermission();
      }
    },
    [reminders, showToast],
  );

  const groups = useMemo(() => {
    const list = items
      .filter((i) => kind === 'all' || i.type === kind)
      .sort((a, b) => a.date.localeCompare(b.date));
    const months = new Map<string, Map<string, CalendarItem[]>>();
    for (const i of list) {
      const m = monthLabel(i.date);
      const days = months.get(m) ?? new Map<string, CalendarItem[]>();
      const arr = days.get(i.date) ?? [];
      arr.push(i);
      days.set(i.date, arr);
      months.set(m, days);
    }
    return months;
  }, [items, kind]);

  const pill = (on: boolean) =>
    `rounded-full px-5 py-1.5 text-sm font-semibold transition-all ${
      on ? 'bg-accent text-[#0A1F2B] shadow-glow' : 'text-ink-2 hover:text-ink-1'
    }`;

  return (
    <div>
      <div className="glass sticky top-[4.5rem] z-40 mb-10 flex flex-wrap items-center justify-between gap-3 rounded-3xl p-3">
        <div className="glass flex items-center gap-1 rounded-full p-1" role="tablist" aria-label="Type">
          {(
            [
              ['all', 'Everything'],
              ['movie', 'Movies'],
              ['tv', 'TV'],
            ] as const
          ).map(([v, label]) => (
            <button key={v} type="button" role="tab" aria-selected={kind === v} onClick={() => setKind(v)} className={pill(kind === v)}>
              {label}
            </button>
          ))}
        </div>
        <p className="px-2 text-sm text-ink-3">
          {reminders.length > 0 ? `${reminders.length} reminder${reminders.length === 1 ? '' : 's'} set` : 'Tap the bell to get a reminder'}
        </p>
      </div>

      {groups.size === 0 ? (
        <p className="glass rounded-3xl p-10 text-center text-sm text-ink-3">Nothing scheduled in this view yet.</p>
      ) : (
        <div className="space-y-14">
          {[...groups.entries()].map(([month, days]) => (
            <section key={month}>
              <h2 className="font-display mb-6 text-3xl font-bold tracking-tight text-ink-1">{month}</h2>
              <div className="space-y-8">
                {[...days.entries()].map(([date, list]) => {
                  const away = now === null ? null : daysUntil(date, now);
                  return (
                    <div key={date} className="grid gap-4 md:grid-cols-[170px_1fr]">
                      <div className="md:pt-2">
                        <p className="font-display text-lg font-bold text-ink-1">{dayLabel(date)}</p>
                        {away !== null && (
                          <p className={`text-sm font-medium ${away <= 0 ? 'text-accent' : 'text-ink-3'}`}>
                            {away <= 0 ? 'Out now' : away === 1 ? 'Tomorrow' : `In ${away} days`}
                          </p>
                        )}
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        {list.map((i) => {
                          const on = reminders.includes(keyOf(i));
                          return (
                            <article key={keyOf(i)} className="glass group relative flex gap-4 overflow-hidden rounded-3xl p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/50">
                              <Link
                                href={i.type === 'movie' ? movieDetailHref(i.id) : tvDetailHref(i.id)}
                                aria-label={i.title}
                                className="absolute inset-0 z-10 rounded-3xl"
                              />
                              <span className="relative h-32 w-[86px] shrink-0 overflow-hidden rounded-2xl bg-surface-card">
                                <Image src={tmdbImage(i.poster_path, 'w185')} alt="" fill sizes="86px" className="object-cover" />
                              </span>
                              <span className="min-w-0 flex-1 py-1 pr-10">
                                <span className="block text-xs font-semibold text-accent">{i.type === 'movie' ? 'Movie' : 'TV'}</span>
                                <span className="font-display line-clamp-2 block text-lg font-bold leading-tight text-ink-1">{i.title}</span>
                                <span className="mt-1 line-clamp-3 block text-xs leading-relaxed text-ink-3">{i.overview}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => toggle(i)}
                                aria-pressed={on}
                                aria-label={on ? 'Remove reminder' : 'Remind me'}
                                className={`glass absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full transition ${
                                  on ? 'border-accent/60 text-accent' : 'text-ink-2 hover:text-accent'
                                }`}
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                                </svg>
                              </button>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
