'use client';

import { useEffect, useState } from 'react';

/** Bump this string whenever you ship something worth announcing. */
const VERSION = '2026-12-a';
const KEY = 'tigerstream:whats-new';

const ITEMS: [string, string][] = [
  ['A new look', 'Glass panels, a colour for every section, and a claw-scratch intro.'],
  ['Trailer Reel', 'Swipe through trailers full-screen, one title at a time.'],
  ['Release calendar', 'See what’s coming and set a reminder with the bell.'],
  ['Ctrl + K', 'Search anything, or jump to a page, from anywhere. Press ? for all shortcuts.'],
  ['Spin the wheel', 'Can’t decide? Let a trending pick choose for you.'],
];

export const WHATS_NEW_EVENT = 'tigerstream:whats-new';

export function WhatsNew() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let seen = '';
    try {
      seen = localStorage.getItem(KEY) ?? '';
    } catch {
      // storage unavailable
    }
    const t = seen !== VERSION ? setTimeout(() => setOpen(true), 4500) : undefined;
    const onOpen = () => setOpen(true);
    window.addEventListener(WHATS_NEW_EVENT, onOpen);
    return () => {
      if (t) clearTimeout(t);
      window.removeEventListener(WHATS_NEW_EVENT, onOpen);
    };
  }, []);

  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(KEY, VERSION);
    } catch {
      // ignore
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[640] flex items-end justify-center bg-black/50 p-4 animate-fadeIn sm:items-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label="What's new" className="glass-strong w-full max-w-md rounded-3xl p-6">
        <p className="mb-1 text-sm font-semibold text-accent">What’s new</p>
        <h2 className="font-display mb-4 text-2xl font-bold text-ink-1">Fresh on TigerStream</h2>
        <ul className="mb-5 space-y-3">
          {ITEMS.map(([title, text]) => (
            <li key={title} className="flex gap-3">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
              <p className="text-sm text-ink-2">
                <span className="font-semibold text-ink-1">{title}.</span> {text}
              </p>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={close}
          className="sheen w-full rounded-xl bg-accent py-3 text-sm font-bold text-[#0A1F2B] transition hover:bg-accent-hover"
        >
          Let’s go
        </button>
      </div>
    </div>
  );
}
