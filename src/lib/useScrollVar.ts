'use client';

import { useEffect, type RefObject } from 'react';
import { fxAllowed } from '@/lib/fx';

/** Writes the page scroll position (capped) into a CSS variable on `ref`,
 *  so CSS can drive parallax without any React re-renders. */
export function useScrollVar(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !fxAllowed()) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      el.style.setProperty('--scroll', String(Math.min(window.scrollY, 900)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref]);
}
