'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MatchCard } from '@/components/sports/MatchCard';
import { useToast } from '@/components/ToastProvider';
import { addNotification } from '@/lib/notifications';
import { sportsWatchHref } from '@/lib/routes';
import { dayOffset, streamStatus, type SportsListItem } from '@/lib/ppv/status';

export interface SportsCategoryChip {
  id: number;
  name: string;
  count: number;
}

interface SportsBrowserProps {
  streams: SportsListItem[];
  categories: SportsCategoryChip[];
  /** Server render time (unix seconds) so the first client render matches the HTML. */
  serverNow: number;
  initialCategory?: number | null;
}

type When = 'all' | 'today' | 'tomorrow' | 'week';

const REMIND_KEY = 'tigerstream:sport-reminders';

const WHEN_TABS: { value: When; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'week', label: 'This week' },
];

export function SportsBrowser({ streams, categories, serverNow, initialCategory = null }: SportsBrowserProps) {
  const { showToast } = useToast();
  const [now, setNow] = useState(serverNow);
  const [mounted, setMounted] = useState(false);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<number | null>(initialCategory);
  const [liveOnly, setLiveOnly] = useState(false);
  const [when, setWhen] = useState<When>('all');
  const [reminders, setReminders] = useState<number[]>([]);
  const fired = useRef<Set<number>>(new Set());

  // Mount: switch on local-time rendering, load saved reminders, tick the clock.
  useEffect(() => {
    setMounted(true);
    setNow(Math.floor(Date.now() / 1000));
    try {
      const raw = localStorage.getItem(REMIND_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) setReminders(parsed.filter((n) => typeof n === 'number'));
    } catch {
      // storage unavailable - reminders just won't persist
    }
    const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 20_000);
    return () => clearInterval(id);
  }, []);

  const persist = useCallback((next: number[]) => {
    try {
      localStorage.setItem(REMIND_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const toggleRemind = useCallback(
    (id: number) => {
      setReminders((prev) => {
        const on = prev.includes(id);
        const next = on ? prev.filter((x) => x !== id) : [...prev, id];
        persist(next);
        return next;
      });
      const isOn = reminders.includes(id);
      showToast(isOn ? 'Reminder removed' : 'We’ll remind you when it starts', 'success');
      if (!isOn && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        void Notification.requestPermission();
      }
    },
    [persist, reminders, showToast],
  );

  // Fire reminders as events start (toast, plus a system notification if allowed).
  useEffect(() => {
    if (reminders.length === 0) return;
    const due = streams.filter(
      (s) =>
        reminders.includes(s.id) &&
        !fired.current.has(s.id) &&
        s.starts_at <= now + 60 &&
        s.starts_at > now - 900,
    );
    if (due.length === 0) return;
    for (const s of due) {
      fired.current.add(s.id);
      showToast(`${s.name} is starting now`, 'info');
      addNotification({
        id: `sport-${s.id}`,
        title: `${s.name} is starting now`,
        body: s.category_name,
        href: sportsWatchHref(s.id),
      });
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('Starting now', { body: s.name });
        } catch {
          // some browsers only allow notifications from a service worker
        }
      }
    }
    setReminders((prev) => {
      const next = prev.filter((id) => !due.some((d) => d.id === id));
      persist(next);
      return next;
    });
  }, [now, reminders, streams, showToast, persist]);

  /* ── stats (always from the full list) ── */
  const stats = useMemo(() => {
    let liveCount = 0;
    let soon = 0;
    let viewers = 0;
    for (const s of streams) {
      const st = streamStatus(s, now);
      if (st === 'live' && s.always_live !== 1) {
        liveCount += 1;
        viewers += Number(s.viewers ?? 0) || 0;
      }
      if (st === 'upcoming' && s.starts_at - now <= 3 * 3600) soon += 1;
    }
    return { liveCount, soon, viewers };
  }, [streams, now]);

  const liveByCat = useMemo(() => {
    const m = new Set<number>();
    for (const s of streams) {
      if (streamStatus(s, now) === 'live' && s.always_live !== 1) m.add(s.category_id);
    }
    return m;
  }, [streams, now]);

  /* ── filtering + grouping ── */
  const { live, channels, upcomingGroups, ended, total } = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const pool = streams.filter((s) => {
      if (cat != null && s.category_id !== cat) return false;
      if (needle && !`${s.name} ${s.category_name} ${s.tag ?? ''}`.toLowerCase().includes(needle)) return false;
      return true;
    });

    const nowMs = now * 1000;
    const liveEvents: SportsListItem[] = [];
    const ch: SportsListItem[] = [];
    const up: SportsListItem[] = [];
    const en: SportsListItem[] = [];

    for (const s of pool) {
      const st = streamStatus(s, now);
      if (st === 'live') (s.always_live === 1 ? ch : liveEvents).push(s);
      else if (st === 'upcoming') up.push(s);
      else en.push(s);
    }

    const offOf = (s: SportsListItem) => (mounted ? dayOffset(s.starts_at, nowMs) : 0);
    const liveShown = when === 'tomorrow' ? [] : liveEvents;
    const chShown = when === 'all' ? ch : [];
    const upFiltered = up.filter((s) => {
      if (when === 'all' || !mounted) return true;
      const off = offOf(s);
      if (when === 'today') return off <= 0;
      if (when === 'tomorrow') return off === 1;
      return off <= 6;
    });
    const upShown = liveOnly ? [] : upFiltered.sort((a, b) => a.starts_at - b.starts_at);
    const enShown = liveOnly || when !== 'all' ? [] : en.sort((a, b) => b.starts_at - a.starts_at).slice(0, 6);

    liveShown.sort((a, b) => (Number(b.viewers ?? 0) || 0) - (Number(a.viewers ?? 0) || 0));

    // Day groups only after mount (they depend on the viewer's timezone).
    const groups: { title: string; items: SportsListItem[] }[] = [];
    if (!mounted) {
      if (upShown.length) groups.push({ title: 'Upcoming', items: upShown });
    } else {
      const map = new Map<string, SportsListItem[]>();
      for (const s of upShown) {
        let title: string;
        if (s.starts_at - now <= 3 * 3600) title = 'Starting soon';
        else {
          const off = dayOffset(s.starts_at, nowMs);
          if (off <= 0) title = 'Later today';
          else if (off === 1) title = 'Tomorrow';
          else if (off <= 6)
            title = new Date(s.starts_at * 1000).toLocaleDateString([], { weekday: 'long' });
          else title = 'Later';
        }
        const arr = map.get(title) ?? [];
        arr.push(s);
        map.set(title, arr);
      }
      for (const [title, items] of map) groups.push({ title, items });
    }

    return {
      live: liveShown,
      channels: chShown,
      upcomingGroups: groups,
      ended: enShown,
      total: liveShown.length + chShown.length + upShown.length + enShown.length,
    };
  }, [streams, q, cat, liveOnly, when, now, mounted]);

  const resetFilters = () => {
    setQ('');
    setCat(null);
    setLiveOnly(false);
    setWhen('all');
  };

  const filtersActive = q !== '' || cat != null || liveOnly || when !== 'all';

  const card = (s: SportsListItem) => (
    <MatchCard
      key={s.id}
      stream={s}
      status={streamStatus(s, now)}
      nowSec={now}
      mounted={mounted}
      reminded={reminders.includes(s.id)}
      onRemind={toggleRemind}
    />
  );

  const pill = (on: boolean) =>
    `shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
      on
        ? 'border border-accent bg-accent text-[#0A1F2B] shadow-glow'
        : 'glass text-ink-2 hover:border-accent/40 hover:text-ink-1'
    }`;

  return (
    <div>
      {/* Stats */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Live now" value={stats.liveCount} live={stats.liveCount > 0} />
        <Stat label="Starting in 3 hours" value={stats.soon} />
        <Stat label="Watching right now" value={stats.viewers.toLocaleString('en-US')} />
        <Stat label="Sports" value={categories.length} />
      </div>

      {/* Sticky toolbar */}
      <div className="glass sticky top-[4.5rem] z-40 -mx-2 mb-8 space-y-3 rounded-3xl p-3 sm:mx-0">
        <div className="flex flex-wrap items-center gap-3">
          <label className="glass flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-full px-4 sm:max-w-sm">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-ink-3">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search teams, events or sports…"
              className="min-w-0 flex-1 bg-transparent text-sm text-ink-1 outline-none placeholder:text-ink-3"
              aria-label="Search sports events"
            />
            {q && (
              <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="text-ink-3 hover:text-ink-1">
                ✕
              </button>
            )}
          </label>

          <button
            type="button"
            onClick={() => setLiveOnly((v) => !v)}
            aria-pressed={liveOnly}
            className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-all ${
              liveOnly
                ? 'border border-red-400/60 bg-red-500/20 text-red-300'
                : 'glass text-ink-2 hover:text-ink-1'
            }`}
          >
            <span className="relative flex h-2 w-2">
              <span className={`absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75 ${liveOnly ? 'animate-ping' : ''}`} />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
            </span>
            Live only
          </button>

          <div className="glass flex items-center gap-1 rounded-full p-1" role="tablist" aria-label="When">
            {WHEN_TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={when === t.value}
                onClick={() => setWhen(t.value)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  when === t.value ? 'bg-accent text-[#0A1F2B]' : 'text-ink-2 hover:text-ink-1'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="scrollbar-hide -mx-1 flex gap-2 overflow-x-auto px-1 py-0.5">
          <button type="button" onClick={() => setCat(null)} className={pill(cat == null)}>
            All sports
          </button>
          {categories.map((c) => (
            <button key={c.id} type="button" onClick={() => setCat(c.id)} className={pill(cat === c.id)}>
              {liveByCat.has(c.id) && (
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-red-500 align-middle" aria-label="live" />
              )}
              {c.name}
              <span className={`ml-1.5 text-xs ${cat === c.id ? 'text-[#0A1F2B]/60' : 'text-ink-4'}`}>{c.count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {total === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <p className="font-display text-xl font-bold text-ink-1">Nothing matches right now</p>
          <p className="mt-2 text-sm text-ink-3">
            {filtersActive ? 'Try a different sport or clear your filters.' : 'No sports streams are available. Check back soon.'}
          </p>
          {filtersActive && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-[#0A1F2B] transition hover:bg-accent-hover"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-12">
          {live.length > 0 && (
            <Section title="Live now" count={live.length} live>
              {live.map(card)}
            </Section>
          )}
          {upcomingGroups.map((g) => (
            <Section key={g.title} title={g.title} count={g.items.length}>
              {g.items.map(card)}
            </Section>
          ))}
          {channels.length > 0 && (
            <Section title="24/7 channels" count={channels.length}>
              {channels.map(card)}
            </Section>
          )}
          {ended.length > 0 && (
            <Section title="Recently ended" count={ended.length}>
              {ended.map(card)}
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, live }: { label: string; value: number | string; live?: boolean }) {
  return (
    <div className="glass rounded-2xl px-4 py-3">
      <p className="flex items-center gap-2 font-display text-2xl font-bold tabular-nums text-ink-1">
        {live && (
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
          </span>
        )}
        {value}
      </p>
      <p className="mt-0.5 text-xs text-ink-3">{label}</p>
    </div>
  );
}

function Section({
  title,
  count,
  live,
  children,
}: {
  title: string;
  count: number;
  live?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-4 flex items-center gap-3 font-display text-2xl font-bold tracking-tight text-ink-1">
        {live && (
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
          </span>
        )}
        {title}
        <span className="text-sm font-medium text-ink-4">{count}</span>
      </h2>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  );
}
