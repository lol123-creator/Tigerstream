/**
 * Watch streaks, levels and badges. Everything is kept on this device
 * (localStorage), so there is nothing to sign in for.
 */

const DAYS_KEY = 'tigerstream:visit-days';
const SECTIONS_KEY = 'tigerstream:sections-visited';
const NIGHT_KEY = 'tigerstream:night-owl';

export function dayKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function parseDay(k: string): number {
  const [y, m, d] = k.split('-').map(Number);
  return Math.floor(Date.UTC(y, (m ?? 1) - 1, d ?? 1) / 86_400_000);
}

/** Consecutive days ending today (or yesterday - today isn't over yet). */
export function currentStreak(days: string[], today: string): number {
  const set = new Set(days.map(parseDay));
  let cursor = parseDay(today);
  if (!set.has(cursor)) cursor -= 1;
  let n = 0;
  while (set.has(cursor)) {
    n += 1;
    cursor -= 1;
  }
  return n;
}

export function bestStreak(days: string[]): number {
  const sorted = [...new Set(days.map(parseDay))].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run = i > 0 && sorted[i] === sorted[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

/** XP needed to reach level L is 50 * L * (L - 1). */
export function levelFor(xp: number): { level: number; into: number; need: number } {
  const level = Math.max(1, Math.floor((1 + Math.sqrt(1 + (8 * xp) / 100)) / 2));
  const floor = 50 * level * (level - 1);
  const ceil = 50 * (level + 1) * level;
  return { level, into: xp - floor, need: ceil - floor };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable
  }
}

export function readVisitDays(): string[] {
  const v = readJson<string[]>(DAYS_KEY, []);
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
}

/** Call on every page view: logs today, the section, and late-night visits. */
export function recordVisit(section: string, now: Date = new Date()) {
  const days = readVisitDays();
  const today = dayKey(now);
  if (!days.includes(today)) writeJson(DAYS_KEY, [...days, today].slice(-400));

  const sections = readJson<string[]>(SECTIONS_KEY, []);
  if (section && !sections.includes(section)) writeJson(SECTIONS_KEY, [...sections, section]);

  const h = now.getHours();
  if (h >= 0 && h < 5) writeJson(NIGHT_KEY, true);
}

export interface RawStats {
  days: string[];
  favorites: number;
  started: number;
  sections: number;
  nightOwl: boolean;
  gameWins: number;
}

export function readRawStats(extra: { favorites: number; started: number; gameWins: number }): RawStats {
  return {
    days: readVisitDays(),
    sections: readJson<string[]>(SECTIONS_KEY, []).length,
    nightOwl: readJson<boolean>(NIGHT_KEY, false),
    ...extra,
  };
}

export function xpFor(s: RawStats): number {
  return (
    new Set(s.days).size * 10 +
    s.favorites * 5 +
    s.started * 20 +
    s.sections * 5 +
    s.gameWins * 25 +
    (s.nightOwl ? 25 : 0)
  );
}

export interface Badge {
  id: string;
  name: string;
  desc: string;
  emoji: string;
  earned: (s: RawStats, streak: number, best: number) => boolean;
}

export const BADGES: Badge[] = [
  { id: 'hello', name: 'First steps', desc: 'Visit TigerStream', emoji: '👋', earned: (s) => s.days.length >= 1 },
  { id: 'started', name: 'Pressed play', desc: 'Start watching something', emoji: '▶️', earned: (s) => s.started >= 1 },
  { id: 'collector', name: 'Collector', desc: 'Save 10 titles to My List', emoji: '📚', earned: (s) => s.favorites >= 10 },
  { id: 'binge', name: 'Marathoner', desc: 'Start 10 titles', emoji: '🍿', earned: (s) => s.started >= 10 },
  { id: 'streak3', name: 'On a roll', desc: 'A 3-day streak', emoji: '🔥', earned: (_s, _c, b) => b >= 3 },
  { id: 'streak7', name: 'Week warrior', desc: 'A 7-day streak', emoji: '⚡', earned: (_s, _c, b) => b >= 7 },
  { id: 'streak30', name: 'Legend', desc: 'A 30-day streak', emoji: '👑', earned: (_s, _c, b) => b >= 30 },
  { id: 'explorer', name: 'Explorer', desc: 'Visit 6 different sections', emoji: '🧭', earned: (s) => s.sections >= 6 },
  { id: 'night', name: 'Night owl', desc: 'Visit between midnight and 5am', emoji: '🦉', earned: (s) => s.nightOwl },
  { id: 'puzzle', name: 'Sharp eye', desc: 'Win the daily poster puzzle', emoji: '🎯', earned: (s) => s.gameWins >= 1 },
];
