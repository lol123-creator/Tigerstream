'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { tmdbImage } from '@/lib/tmdb-images';
import { movieDetailHref, tvDetailHref } from '@/lib/routes';
import { storeReturnPath } from '@/components/BackButton';

/**
 * Command palette: press Ctrl/Cmd + K (or "/") anywhere, or click the
 * search field in the nav. Type to search titles, or jump straight to a
 * page / toggle Lite Mode / get a random pick. Replaces the old inline
 * search dropdown; "View all results" still goes to /search.
 */

const OPEN_EVENT = 'tigerstream:palette';
const RECENT_KEY = 'tigerstream:recent-searches';

/** "movie: dune" / "tv: severance" narrow the results to one kind. */
function parseQuery(q: string): { term: string; only: 'movie' | 'tv' | null } {
  const m = q.match(/^\s*(movies?|film|m|tv|shows?|series|t):\s*(.*)$/i);
  if (!m) return { term: q.trim(), only: null };
  const k = m[1].toLowerCase();
  const isMovie = k === 'm' || k === 'film' || k.startsWith('movie');
  return { term: m[2].trim(), only: isMovie ? 'movie' : 'tv' };
}
const LITE_KEY = 'tigerstream:lite-mode';

interface SearchResult {
  id: number;
  type: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
  release_date?: string;
  first_air_date?: string;
}

interface Row {
  key: string;
  label: string;
  hint: string;
  poster?: string | null;
  run: () => void;
}

export function PaletteTrigger() {
  const [isMac, setIsMac] = useState<boolean | null>(null);
  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform ?? navigator.userAgent));
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      aria-label="Search or jump to a page"
      className="ml-auto flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-glass-border bg-white/[0.05] px-3.5 text-left text-sm text-ink-3 transition hover:border-accent/50 sm:max-w-xs"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
        <circle cx="11" cy="11" r="7" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <span className="min-w-0 flex-1 truncate">Search or jump to…</span>
      {isMac !== null && (
        <kbd className="hidden shrink-0 rounded-md border border-glass-border bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-ink-3 sm:inline">
          {isMac ? '⌘' : 'Ctrl'} K
        </kbd>
      )}
    </button>
  );
}

const PAGES: { label: string; href: string }[] = [
  { label: 'Home', href: '/' },
  { label: 'Movies', href: '/movies' },
  { label: 'TV Shows', href: '/tv' },
  { label: 'Anime', href: '/anime' },
  { label: 'Sports', href: '/sports' },
  { label: 'Genres', href: '/genres' },
  { label: 'My List', href: '/favorites' },
  { label: 'Watch Later', href: '/watchlater' },
  { label: 'History', href: '/history' },
  { label: 'Trailer Reel', href: '/reel' },
  { label: 'Browse by Decade', href: '/decades' },
  { label: 'Poster Puzzle', href: '/play' },
  { label: 'My Stats', href: '/stats' },
  { label: 'Anime Airing Schedule', href: '/anime/schedule' },
  { label: 'Release Calendar', href: '/calendar' },
  { label: 'Settings', href: '/settings' },
  { label: 'Status', href: '/status' },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const [recents, setRecents] = useState<string[]>([]);
  const [trending, setTrending] = useState<SearchResult[]>([]);
  const trendingLoaded = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const close = useCallback(() => setOpen(false), []);

  // Open: Ctrl/Cmd+K, "/" (outside inputs), or the nav trigger's event.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if ((e.target as HTMLElement | null)?.isContentEditable) return;
        e.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    document.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  // Reset + focus whenever it opens.
  useEffect(() => {
    if (!open) return;
    setQ('');
    setResults([]);
    setActive(0);
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) setRecents(parsed.filter((x) => typeof x === 'string').slice(0, 6));
    } catch {
      // storage unavailable
    }
    if (!trendingLoaded.current) {
      trendingLoaded.current = true;
      fetch('/api/trending')
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => Array.isArray(d) && setTrending(d))
        .catch(() => {});
    }
    const t = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(t);
  }, [open]);

  // Debounced title search (same /api/search the old dropdown used).
  useEffect(() => {
    if (!open) return;
    const { term: trimmed, only } = parseQuery(q);
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch('/api/search?q=' + encodeURIComponent(trimmed), {
          signal: ctrl.signal,
        });
        const data = await res.json();
        const list: SearchResult[] = Array.isArray(data) ? data : [];
        setResults(only ? list.filter((r) => r.type === only) : list);
      } catch {
        // aborted or network error
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, open]);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router],
  );

  const saveRecent = useCallback((term: string) => {
    const t = term.trim();
    if (t.length < 2) return;
    setRecents((prev) => {
      const next = [t, ...prev.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 6);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleLite = useCallback(() => {
    const on = document.documentElement.dataset.lite !== 'true';
    document.documentElement.dataset.lite = on ? 'true' : 'false';
    try {
      localStorage.setItem(LITE_KEY, on ? '1' : '0');
    } catch {
      // storage unavailable - still applies for this session
    }
    setOpen(false);
  }, []);

  const rows = useMemo<{ title: string; items: Row[] }[]>(() => {
    const { term: trimmed } = parseQuery(q);
    const lower = trimmed.toLowerCase();
    const yearOf = (r: SearchResult) => {
      const d = r.release_date || r.first_air_date;
      return d ? ` · ${new Date(d).getFullYear()}` : '';
    };

    const titleRows: Row[] = results.slice(0, 6).map((r) => ({
      key: `t-${r.type}-${r.id}`,
      label: r.title,
      hint: (r.type === 'movie' ? 'Movie' : 'TV') + yearOf(r),
      poster: r.poster_path ?? '',
      run: () => {
        storeReturnPath();
        saveRecent(trimmed);
        go(r.type === 'movie' ? movieDetailHref(r.id) : tvDetailHref(r.id));
      },
    }));

    const actions: Row[] = [
      {
        key: 'a-surprise',
        label: 'Surprise me',
        hint: 'Random trending pick',
        run: () => {
          setOpen(false);
          window.location.href = '/surprise';
        },
      },
      {
        key: 'a-spin',
        label: 'Spin the wheel',
        hint: 'Let a trending pick choose',
        run: () => {
          setOpen(false);
          window.dispatchEvent(new Event('tigerstream:spin'));
        },
      },
      {
        key: 'a-new',
        label: 'What’s new',
        hint: 'See the latest updates',
        run: () => {
          setOpen(false);
          window.dispatchEvent(new Event('tigerstream:whats-new'));
        },
      },
      {
        key: 'a-lite',
        label: 'Toggle Lite Mode',
        hint: 'Blur and motion off for slow devices',
        run: toggleLite,
      },
    ];
    const pages: Row[] = PAGES.map((p) => ({
      key: `p-${p.href}`,
      label: p.label,
      hint: 'Go to page',
      run: () => go(p.href),
    }));

    const matches = (r: Row) => !lower || r.label.toLowerCase().includes(lower);
    const out: { title: string; items: Row[] }[] = [];

    if (trimmed.length === 0 && !q.trim()) {
      if (recents.length > 0) {
        out.push({
          title: 'Recent searches',
          items: recents.map((term) => ({
            key: `r-${term}`,
            label: term,
            hint: 'Search again',
            run: () => {
              setQ(term);
              inputRef.current?.focus();
            },
          })),
        });
      }
      if (trending.length > 0) {
        out.push({
          title: 'Trending now',
          items: trending.slice(0, 6).map((r) => ({
            key: `tr-${r.type}-${r.id}`,
            label: r.title,
            hint: (r.type === 'movie' ? 'Movie' : 'TV') + yearOf(r),
            poster: r.poster_path ?? '',
            run: () => {
              storeReturnPath();
              go(r.type === 'movie' ? movieDetailHref(r.id) : tvDetailHref(r.id));
            },
          })),
        });
      }
    }
    if (titleRows.length > 0) out.push({ title: 'Titles', items: titleRows });
    if (trimmed.length >= 2) {
      out.push({
        title: 'Search',
        items: [
          {
            key: 'all',
            label: `Search all results for “${trimmed}”`,
            hint: 'Enter',
            run: () => {
              saveRecent(trimmed);
              go('/search?q=' + encodeURIComponent(trimmed));
            },
          },
        ],
      });
    }
    const cmd = [...actions, ...pages].filter(matches);
    if (cmd.length > 0) out.push({ title: trimmed ? 'Pages and actions' : 'Jump to', items: cmd });
    return out;
  }, [q, results, go, toggleLite, saveRecent, recents, trending]);

  const flat = useMemo(() => rows.flatMap((g) => g.items), [rows]);

  useEffect(() => {
    setActive(0);
  }, [q, results.length]);

  // Keep the highlighted row in view while arrowing.
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, Math.max(flat.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      flat[active]?.run();
    }
  };

  if (!open) return null;

  let idx = -1;

  return (
    <div
      className="fixed inset-0 z-[700] flex items-start justify-center bg-black/60 px-3 pt-[10vh] animate-fadeIn"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search and commands"
        onKeyDown={onKeyDown}
        className="glass-strong w-full max-w-xl overflow-hidden rounded-3xl"
      >
        <div className="flex items-center gap-3 border-b border-line px-5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-ink-3">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search titles, or type a command… (try movie: or tv:)"
            autoComplete="off"
            spellCheck={false}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-ink-1 outline-none placeholder:text-ink-3"
          />
          {loading && (
            <span className="block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-glass-border border-t-accent" />
          )}
          <kbd className="hidden shrink-0 rounded-md border border-glass-border bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-ink-3 sm:inline">
            Esc
          </kbd>
        </div>

        <ul id="palette-list" ref={listRef} role="listbox" className="max-h-[55vh] overflow-y-auto p-2">
          {flat.length === 0 && (
            <li className="px-3 py-8 text-center text-sm text-ink-3">
              {q.trim().length >= 2 && !loading ? 'No matches.' : 'Start typing to search…'}
            </li>
          )}
          {rows.map((group) => (
            <li key={group.title} role="presentation">
              <p className="px-3 pb-1 pt-3 text-xs font-semibold text-ink-4">{group.title}</p>
              <ul role="presentation">
                {group.items.map((row) => {
                  idx += 1;
                  const i = idx;
                  const isActive = i === active;
                  return (
                    <li
                      key={row.key}
                      data-idx={i}
                      role="option"
                      aria-selected={isActive}
                      onMouseMove={() => setActive(i)}
                      onClick={() => row.run()}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                        isActive ? 'bg-accent/20 text-ink-1' : 'text-ink-2'
                      }`}
                    >
                      {row.poster !== undefined && (
                        <span className="relative h-12 w-8 shrink-0 overflow-hidden rounded-md bg-white/10">
                          <Image
                            src={tmdbImage(row.poster || null, 'w92')}
                            alt=""
                            fill
                            sizes="32px"
                            className="object-cover"
                          />
                        </span>
                      )}
                      <span className="min-w-0 flex-1 truncate font-medium">{row.label}</span>
                      <span className="shrink-0 text-xs text-ink-3">{row.hint}</span>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-4 border-t border-line px-5 py-2.5 text-xs text-ink-4">
          <span><kbd className="rounded border border-glass-border px-1">↑</kbd> <kbd className="rounded border border-glass-border px-1">↓</kbd> move</span>
          <span><kbd className="rounded border border-glass-border px-1">↵</kbd> open</span>
          <span className="ml-auto hidden sm:inline">Press / anywhere to search</span>
        </div>
      </div>
    </div>
  );
}
