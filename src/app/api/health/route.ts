import { NextResponse } from 'next/server';
import { isTmdbEnabled, tmdbFetch } from '@/lib/tmdb/client';

export const dynamic = 'force-dynamic';
export const maxDuration = 15;

type State = 'up' | 'down' | 'unconfigured';

interface Check {
  name: string;
  group: 'core' | 'player';
  state: State;
  ms: number;
  detail: string;
}

type Result = { state: State; detail: string };

const TIMEOUT_MS = 6000;
// Some sites reject requests with no browser-like user agent outright,
// which would read as "down" when they're perfectly fine.
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

/**
 * Requests a URL and decides if it's reachable. `strict` = must be a
 * 2xx (right for services we call with real credentials, like
 * Supabase). Not strict = any answer under 500 counts as up, since a
 * player site replying 403/405 to a server-side request (bot
 * protection) is still very much alive.
 */
async function reach(
  url: string,
  opts: { headers?: Record<string, string>; strict?: boolean } = {},
): Promise<Result> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': BROWSER_UA, ...opts.headers },
      signal: controller.signal,
      cache: 'no-store',
      redirect: 'follow',
    });
    res.body?.cancel().catch(() => {});
    const up = opts.strict ? res.ok : res.status < 500;
    return { state: up ? 'up' : 'down', detail: `HTTP ${res.status}` };
  } finally {
    clearTimeout(timer);
  }
}

async function timed(
  name: string,
  group: Check['group'],
  fn: () => Promise<Result>,
): Promise<Check> {
  const start = Date.now();
  try {
    const result = await fn();
    return { name, group, ...result, ms: Date.now() - start };
  } catch (err) {
    const timedOut = err instanceof Error && err.name === 'AbortError';
    return {
      name,
      group,
      state: 'down',
      detail: timedOut ? 'Timed out' : 'Unreachable',
      ms: Date.now() - start,
    };
  }
}

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const checks = await Promise.all([
    // Uses the site's own TMDB client, so this tests exactly what
    // every page uses - same key, same auth - instead of re-guessing it.
    timed('TMDB', 'core', async () => {
      if (!isTmdbEnabled()) return { state: 'unconfigured', detail: 'No API key set' };
      await tmdbFetch('/configuration', {}, 1);
      return { state: 'up', detail: 'API responding' };
    }),
    // Supabase's health endpoint rejects requests without the apikey header.
    timed('Supabase', 'core', async () => {
      if (!supabaseUrl || !supabaseKey) {
        return { state: 'unconfigured', detail: 'Not configured' };
      }
      return reach(`${supabaseUrl}/auth/v1/health`, {
        headers: { apikey: supabaseKey },
        strict: true,
      });
    }),
    timed('Vidstuck', 'player', () => reach('https://vidstuck.cc')),
    timed('CinemaOS', 'player', () => reach('https://cinemaos.tech')),
    timed('Videasy', 'player', () => reach('https://videasy.xyz')),
  ]);

  const coreDown = checks.some((c) => c.group === 'core' && c.state === 'down');
  const playerDown = checks.some((c) => c.group === 'player' && c.state === 'down');

  return NextResponse.json(
    {
      status: coreDown ? 'down' : playerDown ? 'degraded' : 'ok',
      checkedAt: new Date().toISOString(),
      checks,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
