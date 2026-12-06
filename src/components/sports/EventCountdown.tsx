'use client';

import { useEffect, useState } from 'react';

function Digits({ value }: { value: number }) {
  const s = String(value).padStart(2, '0');
  return (
    <span className="inline-flex gap-[0.12em]">
      {s.split('').map((d, i) => (
        // The key changes with the digit, so each change replays the flip.
        <span key={`${i}-${d}`} className="flip-digit">
          {d}
        </span>
      ))}
    </span>
  );
}

/**
 * Live-ticking countdown to an event's start time, shown on split-flap
 * tiles: "HH:MM:SS" when under a day away, with a day count beyond that.
 * Client-only (needs setInterval) - the card itself stays a plain
 * component and only this small piece opts into client rendering.
 */
export function EventCountdown({ startsAt }: { startsAt: number }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Nothing rendered until the first client tick, to avoid a
  // server/client mismatch (the server has no "now" to render from).
  if (now == null) return null;

  const diffMs = startsAt * 1000 - now;
  if (diffMs <= 0) return null; // already started - the page's own live/ended sections handle that

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return (
    <span
      className="inline-flex items-center gap-1 align-middle"
      aria-label={`${days} days ${hours} hours ${minutes} minutes ${seconds} seconds`}
    >
      {days > 0 && (
        <span className="mr-1 text-[0.85em] font-semibold">
          {days}d
        </span>
      )}
      <Digits value={hours} />
      <span aria-hidden="true">:</span>
      <Digits value={minutes} />
      <span aria-hidden="true">:</span>
      <Digits value={seconds} />
    </span>
  );
}
