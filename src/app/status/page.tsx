'use client';

import { useCallback, useEffect, useState } from 'react';

type State = 'up' | 'down' | 'unconfigured';

interface Check {
  name: string;
  group: 'core' | 'player';
  state: State;
  ms: number;
  detail: string;
}

interface Health {
  status: 'ok' | 'degraded' | 'down';
  checkedAt: string;
  checks: Check[];
}

const BANNER = {
  ok: {
    text: 'All systems operational',
    box: 'border-green-500/20 bg-green-500/10',
    dot: 'bg-green-400',
    label: 'text-green-300',
  },
  degraded: {
    text: 'Tigerstream is up, but some players are unreachable',
    box: 'border-amber-500/20 bg-amber-500/10',
    dot: 'bg-amber-400',
    label: 'text-amber-300',
  },
  down: {
    text: 'Tigerstream is having trouble',
    box: 'border-red-500/20 bg-red-500/10',
    dot: 'bg-red-400',
    label: 'text-red-300',
  },
} as const;

const DOT: Record<State, string> = {
  up: 'bg-green-400',
  down: 'bg-red-400',
  unconfigured: 'bg-white/30',
};

function Group({ title, note, checks }: { title: string; note?: string; checks: Check[] }) {
  if (checks.length === 0) return null;
  return (
    <section className="mb-6">
      <h2 className="mb-1 text-sm font-semibold tracking-wide text-ink-3">{title}</h2>
      {note && <p className="mb-3 text-xs text-ink-4">{note}</p>}
      <ul className="space-y-2">
        {checks.map((c) => (
          <li
            key={c.name}
            className="flex items-center justify-between rounded-xl border border-glass-border bg-white/[0.03] px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[c.state]}`} />
              <span className="text-sm font-medium text-white">{c.name}</span>
            </div>
            <div className="text-right">
              <p className="text-xs text-ink-3">{c.detail}</p>
              {c.state !== 'unconfigured' && <p className="text-[11px] text-ink-4">{c.ms}ms</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function StatusPage() {
  const [data, setData] = useState<Health | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const res = await fetch('/api/health', { cache: 'no-store', signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
      setFailed(false);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setFailed(true);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    const interval = setInterval(() => load(controller.signal), 60000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [load]);

  const banner = data ? BANNER[data.status] : null;

  return (
    <div className="mx-auto max-w-2xl px-4 pb-16 pt-24 sm:px-6">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">Status</h1>
          <p className="mt-1 text-sm text-ink-3">
            Live checks on the services Tigerstream depends on. Refreshes every minute.
          </p>
        </div>
        <button
          type="button"
          onClick={() => load()}
          disabled={loading}
          className="shrink-0 rounded-full border border-glass-border bg-white/5 px-4 py-2 text-xs font-medium text-ink-2 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
        >
          {loading ? 'Checking...' : 'Refresh'}
        </button>
      </div>

      {failed && !data && (
        <p className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          Couldn&apos;t run the status check. Press Refresh to try again.
        </p>
      )}

      {!data && !failed && (
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-shimmer h-14 rounded-xl" />
          ))}
        </div>
      )}

      {data && banner && (
        <>
          <div className={`mb-6 flex items-center gap-3 rounded-2xl border px-4 py-3 ${banner.box}`}>
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${banner.dot}`} />
            <p className={`text-sm font-medium ${banner.label}`}>{banner.text}</p>
          </div>

          <Group
            title="Core services"
            checks={data.checks.filter((c) => c.group === 'core')}
          />
          <Group
            title="Players"
            note="Green means the player's site is answering, not that a specific title will play."
            checks={data.checks.filter((c) => c.group === 'player')}
          />

          <p className="mt-2 text-center text-xs text-ink-4">
            Last checked {new Date(data.checkedAt).toLocaleTimeString()}
            {failed && ' - latest refresh failed, showing the previous result'}
          </p>
        </>
      )}

      <p className="mt-10 text-center text-xs text-ink-4">
        If a player shows red, that source is down on its end. Switch to another player on the
        watch page.
      </p>
    </div>
  );
}
