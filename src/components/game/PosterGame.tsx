'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useToast } from '@/components/ToastProvider';
import { burst } from '@/lib/fx';
import {
  BLUR_STEPS,
  EMPTY_STATS,
  MAX_GUESSES,
  maskTitle,
  puzzleNumber,
  recordResult,
  shareText,
  titlePattern,
  type GameStats,
} from '@/lib/game';
import { movieDetailHref } from '@/lib/routes';
import { tmdbImage } from '@/lib/tmdb-images';

export interface PuzzleAnswer {
  id: number;
  title: string;
  year: string;
  genres: string[];
  overview: string;
  runtime: number | null;
  poster_path: string;
}

interface Suggestion {
  id: number;
  title: string;
  release_date?: string;
}

interface Saved {
  day: number;
  results: ('wrong' | 'skip' | 'right')[];
  names: string[];
}

const SAVE_KEY = 'tigerstream:poster-game';
const STATS_KEY = 'tigerstream:poster-game-stats';

/** `day` is the server's puzzle day, so everyone shares one puzzle per UTC day and saved progress lines up with it. */
export function PosterGame({ answer, day }: { answer: PuzzleAnswer; day: number }) {
  const { showToast } = useToast();
  const [results, setResults] = useState<('wrong' | 'skip' | 'right')[]>([]);
  const [names, setNames] = useState<string[]>([]);
  const [stats, setStats] = useState<GameStats>(EMPTY_STATS);
  const [q, setQ] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [picked, setPicked] = useState<Suggestion | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const won = results.includes('right');
  const lost = !won && results.length >= MAX_GUESSES;
  const done = won || lost;
  const wrongs = results.filter((r) => r !== 'right').length;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null') as Saved | null;
      if (saved && saved.day === day) {
        setResults(saved.results);
        setNames(saved.names);
      }
      const st = JSON.parse(localStorage.getItem(STATS_KEY) || 'null') as GameStats | null;
      if (st) setStats(st);
    } catch {
      // storage unavailable - the game still works for this visit
    }
  }, [day]);

  useEffect(() => {
    if (picked || q.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal });
        const data = await res.json();
        const list: (Suggestion & { type?: string })[] = Array.isArray(data) ? data : [];
        setSuggestions(list.filter((m) => m.type === 'movie').slice(0, 6));
      } catch {
        // aborted
      }
    }, 220);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, picked]);

  const save = useCallback(
    (r: typeof results, n: string[], dayNo: number) => {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ day: dayNo, results: r, names: n } satisfies Saved));
      } catch {
        // ignore
      }
    },
    [],
  );

  const finish = useCallback(
    (r: typeof results, dayNo: number) => {
      const isWin = r.includes('right');
      setStats((prev) => {
        const next = recordResult(prev, dayNo, isWin);
        try {
          localStorage.setItem(STATS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [],
  );

  const submit = (skip = false) => {
    if (done) return;
    if (!skip && !picked) return;
    const correct = !skip && picked!.id === answer.id;
    const r: typeof results = [...results, correct ? 'right' : skip ? 'skip' : 'wrong'];
    const n = [...names, skip ? 'Skipped' : picked!.title];
    setResults(r);
    setNames(n);
    save(r, n, day);
    setQ('');
    setPicked(null);
    setSuggestions([]);
    if (correct || r.length >= MAX_GUESSES) finish(r, day);
    if (correct && boxRef.current) burst(boxRef.current);
  };

  const share = async () => {
    const text = shareText(puzzleNumber(day), results, won, `${window.location.origin}/play`);
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        showToast('Result copied. Paste it anywhere!', 'success');
      }
    } catch {
      // dismissed
    }
  };

  const blur = done ? 0 : BLUR_STEPS[Math.min(wrongs, BLUR_STEPS.length - 1)];
  const hints: string[] = [];
  if (wrongs >= 1 || done) hints.push(`Released in ${answer.year}`);
  if (wrongs >= 2 || done) hints.push(`Genre: ${answer.genres.slice(0, 3).join(', ') || 'unknown'}`);
  if (wrongs >= 3 || done) hints.push(`“${maskTitle(answer.overview.slice(0, 140), answer.title)}…”`);
  if (wrongs >= 4 || done) hints.push(`Title: ${titlePattern(answer.title)}`);

  return (
    <div className="mx-auto max-w-xl">
      <div ref={boxRef} className="glass relative mx-auto aspect-[2/3] w-64 max-w-full overflow-hidden rounded-3xl sm:w-72">
        <Image
          src={tmdbImage(answer.poster_path, 'w500')}
          alt={done ? answer.title : 'Mystery poster'}
          fill
          sizes="288px"
          priority
          className="object-cover transition-[filter] duration-700"
          style={{ filter: `blur(${blur}px) saturate(1.1)`, transform: blur > 0 ? 'scale(1.15)' : undefined }}
        />
        {!done && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 text-center text-xs font-semibold text-ink-1">
            Guess {results.length + 1} of {MAX_GUESSES}
          </div>
        )}
      </div>

      <ul className="mt-5 flex justify-center gap-2" aria-label="Your guesses so far">
        {Array.from({ length: MAX_GUESSES }, (_, i) => {
          const r = results[i];
          return (
            <li
              key={i}
              title={names[i]}
              className={`h-3 w-10 rounded-full ${
                r === 'right' ? 'bg-emerald-400' : r === 'wrong' ? 'bg-red-500' : r === 'skip' ? 'bg-amber-400' : 'bg-white/15'
              }`}
            />
          );
        })}
      </ul>

      {hints.length > 0 && (
        <ul className="mt-5 space-y-2">
          {hints.map((h) => (
            <li key={h} className="glass rounded-2xl px-4 py-2.5 text-sm text-ink-2">
              {h}
            </li>
          ))}
        </ul>
      )}

      {!done ? (
        <div className="mt-6">
          <div className="relative">
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPicked(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit();
              }}
              placeholder="Type a movie title…"
              aria-label="Your guess"
              className="glass h-12 w-full rounded-2xl px-4 text-ink-1 outline-none placeholder:text-ink-3 focus:border-accent/60"
            />
            {suggestions.length > 0 && (
              <ul className="glass-strong absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl p-1.5">
                {suggestions.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setPicked(s);
                        setQ(s.title);
                        setSuggestions([]);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm text-ink-1 transition hover:bg-white/10"
                    >
                      <span className="truncate">{s.title}</span>
                      <span className="shrink-0 text-xs text-ink-3">{s.release_date?.slice(0, 4)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              onClick={() => submit()}
              disabled={!picked}
              className="sheen flex-1 rounded-xl bg-accent py-3 text-sm font-bold text-[#0A1F2B] transition hover:bg-accent-hover disabled:opacity-40"
            >
              Guess
            </button>
            <button
              type="button"
              onClick={() => submit(true)}
              className="glass rounded-xl px-5 py-3 text-sm font-medium text-ink-2 transition hover:text-ink-1"
            >
              Skip
            </button>
          </div>
        </div>
      ) : (
        <div className="glass mt-6 rounded-3xl p-5 text-center">
          <p className="font-display text-2xl font-bold text-ink-1">{won ? 'You got it!' : 'Not this time'}</p>
          <p className="mt-1 text-sm text-ink-2">
            It was <span className="font-semibold text-accent">{answer.title}</span> ({answer.year})
          </p>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="font-display text-xl font-bold text-ink-1">{stats.streak}</p>
              <p className="text-xs text-ink-3">Streak</p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-ink-1">{stats.best}</p>
              <p className="text-xs text-ink-3">Best</p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-ink-1">{stats.played ? Math.round((stats.wins / stats.played) * 100) : 0}%</p>
              <p className="text-xs text-ink-3">Win rate</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => void share()} className="sheen rounded-xl bg-accent px-6 py-3 text-sm font-bold text-[#0A1F2B] transition hover:bg-accent-hover">
              Share result
            </button>
            <Link href={movieDetailHref(answer.id)} className="glass rounded-xl px-6 py-3 text-sm font-medium text-ink-1 transition hover:bg-white/15">
              View the movie
            </Link>
          </div>
          <p className="mt-4 text-xs text-ink-4">A new puzzle arrives at midnight.</p>
        </div>
      )}
    </div>
  );
}
