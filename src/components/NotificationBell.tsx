'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { clearInbox, INBOX_EVENT, markAllRead, readInbox, type InboxItem } from '@/lib/notifications';

function ago(ms: number): string {
  const m = Math.floor((Date.now() - ms) / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/** Bell in the nav with everything your reminders have fired. */
export function NotificationBell() {
  const [items, setItems] = useState<InboxItem[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = () => setItems(readInbox());
    load();
    window.addEventListener(INBOX_EVENT, load);
    window.addEventListener('storage', load);
    return () => {
      window.removeEventListener(INBOX_EVENT, load);
      window.removeEventListener('storage', load);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const unread = items.filter((i) => !i.read).length;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open && unread > 0) setTimeout(markAllRead, 1500);
        }}
        aria-label={`Notifications${unread ? `, ${unread} new` : ''}`}
        aria-expanded={open}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-glass-border bg-white/[0.04] text-ink-2 transition hover:border-accent/40 hover:text-accent"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="glass-strong animate-dropdown-in absolute right-0 top-full z-50 mt-3 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between px-4 py-3">
            <p className="font-display text-base font-bold text-ink-1">Notifications</p>
            {items.length > 0 && (
              <button type="button" onClick={clearInbox} className="text-xs font-medium text-ink-3 transition hover:text-accent">
                Clear all
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="px-4 pb-6 pt-2 text-sm text-ink-3">
              Nothing yet. Set a reminder with the bell on the calendar or sports pages and it will show up here.
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto px-2 pb-2">
              {items.map((n) => {
                const inner = (
                  <>
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-accent'}`} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink-1">{n.title}</span>
                      {n.body && <span className="block truncate text-xs text-ink-3">{n.body}</span>}
                      <span className="block text-[11px] text-ink-4">{ago(n.at)}</span>
                    </span>
                  </>
                );
                return (
                  <li key={n.id}>
                    {n.href ? (
                      <Link href={n.href} onClick={() => setOpen(false)} className="flex gap-3 rounded-xl px-3 py-2.5 transition hover:bg-white/[0.07]">
                        {inner}
                      </Link>
                    ) : (
                      <div className="flex gap-3 rounded-xl px-3 py-2.5">{inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
