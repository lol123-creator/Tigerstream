'use client';

import { useEffect } from 'react';

export const TV_KEY = 'tigerstream:tv-mode';
export const TV_EVENT = 'tigerstream:tv-mode-changed';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function isTyping(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el as HTMLElement).isContentEditable;
}

function candidates(): HTMLElement[] {
  const dialog = document.querySelector('[role="dialog"]');
  const root: ParentNode = dialog ?? document;
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && cs.pointerEvents !== 'none';
  });
}

function move(dir: 'up' | 'down' | 'left' | 'right') {
  const all = candidates();
  if (all.length === 0) return;
  const current = document.activeElement as HTMLElement | null;
  if (!current || current === document.body || !all.includes(current)) {
    // Nothing focused yet: start at the first thing on screen.
    const first = all.find((el) => el.getBoundingClientRect().top >= 0) ?? all[0];
    first.focus({ preventScroll: true });
    first.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    return;
  }
  const a = current.getBoundingClientRect();
  const ax = a.left + a.width / 2;
  const ay = a.top + a.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const el of all) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const dx = r.left + r.width / 2 - ax;
    const dy = r.top + r.height / 2 - ay;
    const primary = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
    if (primary <= 4) continue;
    const cross = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
    const score = primary + cross * 2.5;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  if (best) {
    best.focus({ preventScroll: true });
    best.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
  }
}

/**
 * TV / console mode: big focus rings plus D-pad (arrow key) navigation
 * between links and buttons, and Backspace to go back. Turn it on in
 * Settings, or open any page with ?tv=1 (?tv=0 turns it off).
 */
export function TvMode() {
  useEffect(() => {
    const apply = () => {
      let on = false;
      try {
        on = localStorage.getItem(TV_KEY) === '1';
      } catch {
        // storage unavailable
      }
      document.documentElement.dataset.tv = on ? 'true' : 'false';
    };

    try {
      const q = new URLSearchParams(window.location.search).get('tv');
      if (q === '1') localStorage.setItem(TV_KEY, '1');
      if (q === '0') localStorage.setItem(TV_KEY, '0');
    } catch {
      // ignore
    }
    apply();
    window.addEventListener(TV_EVENT, apply);

    const onKey = (e: KeyboardEvent) => {
      if (document.documentElement.dataset.tv !== 'true') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const typing = isTyping(document.activeElement);

      if (e.key === 'Backspace' && !typing) {
        e.preventDefault();
        history.back();
        return;
      }
      if (typing) return;
      const map: Record<string, 'up' | 'down' | 'left' | 'right'> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      };
      const dir = map[e.key];
      if (!dir) return;
      e.preventDefault();
      move(dir);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener(TV_EVENT, apply);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return null;
}
