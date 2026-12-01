import type { PpvStream } from '@/types/sports';

/**
 * Pure helpers for the sports UI. Deliberately free of any fetching so
 * client components can import them without pulling in lib/ppv/service.
 */

/** Just what the list UI needs - keeps the page payload small (the full
 *  stream objects carry iframe URLs and substreams we don't render). */
export type SportsListItem = Pick<
  PpvStream,
  | 'id'
  | 'name'
  | 'tag'
  | 'poster'
  | 'starts_at'
  | 'ends_at'
  | 'always_live'
  | 'category_name'
  | 'category_id'
  | 'viewers'
>;

export function slimStream(s: PpvStream): SportsListItem {
  return {
    id: s.id,
    name: s.name,
    tag: s.tag,
    poster: s.poster,
    starts_at: s.starts_at,
    ends_at: s.ends_at,
    always_live: s.always_live,
    category_name: s.category_name,
    category_id: s.category_id,
    viewers: s.viewers,
  };
}

export type StreamStatus = 'live' | 'upcoming' | 'ended';

export function streamStatus(s: SportsListItem, nowSec: number): StreamStatus {
  if (s.always_live === 1) return 'live';
  if (s.starts_at && s.ends_at && nowSec >= s.starts_at && nowSec <= s.ends_at) return 'live';
  if (s.starts_at > nowSec) return 'upcoming';
  return 'ended';
}

/** "Arsenal vs Chelsea" -> ['Arsenal', 'Chelsea']. Only splits on an
 *  explicit "vs"/"v" so names like "UFC 300 - Main Card" stay whole. */
export function parseMatchup(name: string): [string, string] | null {
  const m = name.match(/^(.{2,}?)\s+(?:vs\.?|v)\s+(.{2,})$/i);
  if (!m) return null;
  return [m[1].trim(), m[2].trim()];
}

/** Stable 0-359 hue per category name, so each sport keeps its own colour. */
export function categoryHue(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Whole local calendar days between now and a start time (0 = today). */
export function dayOffset(startsAtSec: number, nowMs: number): number {
  return Math.round(
    (startOfDay(new Date(startsAtSec * 1000)) - startOfDay(new Date(nowMs))) / 86_400_000,
  );
}

/** Local-time label such as "Today · 8:00 PM". Call only after mount. */
export function whenLabel(startsAtSec: number, nowMs: number): string {
  const d = new Date(startsAtSec * 1000);
  const t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const off = dayOffset(startsAtSec, nowMs);
  if (off === 0) return `Today · ${t}`;
  if (off === 1) return `Tomorrow · ${t}`;
  const day = d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  return `${day} · ${t}`;
}

export function elapsedLabel(startsAtSec: number, nowSec: number): string {
  const mins = Math.max(1, Math.floor((nowSec - startsAtSec) / 60));
  if (mins < 60) return `Started ${mins} min ago`;
  const h = Math.floor(mins / 60);
  return `Started ${h}h ${mins % 60}m ago`;
}
