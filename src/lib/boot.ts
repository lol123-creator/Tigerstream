/**
 * Start-up coordination. A tiny script in <head> (see app/layout.tsx) marks
 * the page as "booting" before anything is painted, which shows a plain
 * navy cover. The intro and the profile picker each call bootDone() as soon
 * as they are actually on screen (or know they have nothing to show); the
 * cover lifts only when both have, so the home page is never visible
 * before them.
 */
export type BootPart = 'splash' | 'gate';

export function bootDone(part: BootPart) {
  if (typeof document === 'undefined') return;
  const el = document.documentElement;
  const left = (el.dataset.bootPending ?? '')
    .split(',')
    .filter((p) => p && p !== part);
  if (left.length > 0) {
    el.dataset.bootPending = left.join(',');
  } else {
    delete el.dataset.bootPending;
    el.dataset.boot = 'ready';
  }
}
