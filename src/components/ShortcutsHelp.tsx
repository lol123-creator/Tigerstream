'use client';

import { useEffect, useState } from 'react';

const GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: 'Anywhere',
    items: [
      ['Ctrl / ⌘ + K', 'Search or jump to a page'],
      ['/', 'Open search'],
      ['?', 'Show this sheet'],
      ['Esc', 'Close dialogs'],
    ],
  },
  {
    title: 'Home, Movies, TV and Anime',
    items: [
      ['←  →', 'Change the spotlight slide'],
      ['Hover a poster', 'Preview its trailer'],
    ],
  },
  {
    title: 'Watching',
    items: [
      ['N', 'Next episode'],
      ['← →  (in the trailer)', 'Switch trailer'],
    ],
  },
  {
    title: 'TV mode',
    items: [
      ['Arrow keys', 'Move between items'],
      ['Enter', 'Open'],
      ['Backspace', 'Go back'],
    ],
  },
];

/** Press "?" anywhere to see every keyboard shortcut. */
export function ShortcutsHelp() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.key === '?' && !typing && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[650] flex items-center justify-center bg-black/60 p-4 animate-fadeIn"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" className="glass-strong max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-ink-1">Keyboard shortcuts</h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="glass flex h-9 w-9 items-center justify-center rounded-full text-ink-1 transition hover:bg-white/15"
          >
            ✕
          </button>
        </div>
        <div className="space-y-5">
          {GROUPS.map((g) => (
            <section key={g.title}>
              <h3 className="mb-2 text-xs font-semibold text-ink-4">{g.title}</h3>
              <ul className="space-y-1.5">
                {g.items.map(([keys, what]) => (
                  <li key={keys} className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-ink-2">{what}</span>
                    <kbd className="shrink-0 rounded-md border border-glass-border bg-white/[0.06] px-2 py-0.5 text-xs font-medium text-ink-1">
                      {keys}
                    </kbd>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
