'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

interface ScrollRowProps {
  title: string;
  children: ReactNode;
  className?: string;
  /** Optional controls (e.g. genre chips) shown between the header and the row. */
  toolbar?: ReactNode;
  /** Small decoration shown right after the title (e.g. a kanji tag). */
  titleAddon?: ReactNode;
}

function ChevronLeft() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// 5px was too tight - ordinary clicks (especially on trackpads, or a
// slightly imprecise mouse click) often include a couple pixels of
// incidental movement, which was getting misclassified as a real drag
// and silently suppressing the click that followed. 10px still catches
// intentional drags quickly while giving normal clicks enough slack.
const DRAG_THRESHOLD = 10;

export function ScrollRow({ title, children, className, toolbar, titleAddon }: ScrollRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const isDragging = useRef(false);
  const didDrag = useRef(false);
  const dragStartX = useRef(0);
  const dragStartPageX = useRef(0);
  const dragScrollLeft = useRef(0);

  const rafId = useRef<number | null>(null);
  const pendingX = useRef<number | null>(null);

  const updateArrows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    updateArrows();
    el.addEventListener('scroll', updateArrows, { passive: true });
    const observer = new ResizeObserver(updateArrows);
    observer.observe(el);
    return () => {
      el.removeEventListener('scroll', updateArrows);
      observer.disconnect();
    };
  }, [updateArrows, children]);

  useEffect(() => {
    return () => {
      if (rafId.current != null) cancelAnimationFrame(rafId.current);
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('mouseup', onWindowMouseUp);
    };
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth * 0.9, 280);
    el.scrollBy({ left: direction === 'left' ? -distance : distance, behavior: 'smooth' });
  };

  const applyPendingScroll = useCallback(() => {
    rafId.current = null;
    const el = scrollerRef.current;
    if (!el || pendingX.current == null) return;
    const walk = (pendingX.current - dragStartX.current) * 1.5;
    el.scrollLeft = dragScrollLeft.current - walk;
  }, []);

  const onMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const target = e.target as HTMLElement;
    if (target.closest('button, input, textarea, select')) return;
    const el = scrollerRef.current;
    if (!el) return;
    isDragging.current = true;
    didDrag.current = false;
    dragStartX.current = e.pageX - el.offsetLeft;
    dragStartPageX.current = e.pageX;
    dragScrollLeft.current = el.scrollLeft;
    el.style.scrollBehavior = 'auto';
    el.style.cursor = 'grabbing';
    el.style.userSelect = 'none';

    window.addEventListener('mousemove', onWindowMouseMove);
    window.addEventListener('mouseup', onWindowMouseUp);
  };

  const onWindowMouseMove = (e: MouseEvent) => {
    if (!isDragging.current) return;
    const el = scrollerRef.current;
    if (!el) return;
    if (!didDrag.current) {
      if (Math.abs(e.pageX - dragStartPageX.current) > DRAG_THRESHOLD) {
        didDrag.current = true;
        el.style.outline = '2px solid rgba(255,255,255,0.05)';
        el.style.outlineOffset = '-2px';
        el.style.willChange = 'scroll-position';
        el.style.pointerEvents = 'none';
      }
    }
    pendingX.current = e.pageX - el.offsetLeft;
    if (rafId.current == null) {
      rafId.current = requestAnimationFrame(applyPendingScroll);
    }
  };

  const onWindowMouseUp = () => {
    stopDrag();
    window.removeEventListener('mousemove', onWindowMouseMove);
    window.removeEventListener('mouseup', onWindowMouseUp);
  };

  const stopDrag = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    if (rafId.current != null) {
      cancelAnimationFrame(rafId.current);
      rafId.current = null;
    }
    pendingX.current = null;
    const el = scrollerRef.current;
    if (el) {
      el.style.scrollBehavior = '';
      el.style.cursor = '';
      el.style.userSelect = '';
      el.style.outline = '';
      el.style.outlineOffset = '';
      el.style.willChange = '';
      el.style.pointerEvents = '';
    }
    if (didDrag.current) {
      const el = scrollerRef.current;
      if (!el) return;
      const controller = new AbortController();
      const suppress = (ev: Event) => {
        ev.preventDefault();
        ev.stopPropagation();
      };
      el.addEventListener('click', suppress, { capture: true, once: true, signal: controller.signal });
      setTimeout(() => { try { controller.abort(); } catch {} }, 300);
    }
  };

  // Roving keyboard navigation: once a card inside this row has focus
  // (via normal Tab), Left/Right arrow moves focus to the previous/next
  // card and scrolls it into view - the same pattern Netflix-style rows
  // use, instead of Tab alone being the only way to move between many
  // cards in a horizontally-scrolling row. Tab itself is left untouched
  // (still moves focus out of the row normally); this only intercepts
  // the arrow keys, and only while focus is actually on a card inside
  // this specific row.
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const el = scrollerRef.current;
    if (!el) return;

    const active = document.activeElement as HTMLElement | null;
    if (!active || !el.contains(active)) return;
    const current = active.closest('a,button') as HTMLElement | null;
    if (!current) return;

    const focusable = Array.from(el.querySelectorAll<HTMLElement>('a,button')).filter(
      (node) => node.tabIndex !== -1 && !node.hasAttribute('disabled'),
    );
    const idx = focusable.indexOf(current);
    if (idx === -1) return;

    const next = focusable[e.key === 'ArrowRight' ? idx + 1 : idx - 1];
    if (!next) return;

    e.preventDefault();
    next.focus();
    next.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
  };

  return (
    <section className={className ?? 'mb-10'}>
      <div className="mb-4 flex items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-xl font-bold tracking-tight text-ink-1 md:text-2xl">{title}</h2>
          {titleAddon}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => scroll('left')} disabled={!canScrollLeft} aria-label={`Scroll ${title} left`} className="flex h-9 w-9 items-center justify-center rounded-full glass text-ink-1 transition-all duration-200 enabled:hover:border-accent/40 enabled:hover:bg-accent/15 enabled:hover:text-accent enabled:hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-20"><ChevronLeft /></button>
          <button type="button" onClick={() => scroll('right')} disabled={!canScrollRight} aria-label={`Scroll ${title} right`} className="flex h-9 w-9 items-center justify-center rounded-full glass text-ink-1 transition-all duration-200 enabled:hover:border-accent/40 enabled:hover:bg-accent/15 enabled:hover:text-accent enabled:hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-20"><ChevronRight /></button>
        </div>
      </div>

      {toolbar && <div className="mb-4 px-4 sm:px-6">{toolbar}</div>}

      <div className="group/row relative">
        {canScrollLeft && (
          <button type="button" onClick={() => scroll('left')} aria-label={`Scroll ${title} left`} className="absolute left-0 top-0 z-10 hidden h-full w-12 items-center justify-center bg-gradient-to-r from-surface via-surface/80 to-transparent opacity-0 transition hover:opacity-100 group-hover/row:opacity-100 md:flex lg:w-14">
            <span className="flex h-10 w-10 items-center justify-center rounded-full glass text-white transition-colors hover:bg-accent/80"><ChevronLeft /></span>
          </button>
        )}
        {canScrollRight && (
          <button type="button" onClick={() => scroll('right')} aria-label={`Scroll ${title} right`} className="absolute right-0 top-0 z-10 hidden h-full w-12 items-center justify-center bg-gradient-to-l from-surface via-surface/80 to-transparent opacity-0 transition hover:opacity-100 group-hover/row:opacity-100 md:flex lg:w-14">
            <span className="flex h-10 w-10 items-center justify-center rounded-full glass text-white transition-colors hover:bg-accent/80"><ChevronRight /></span>
          </button>
        )}

        <div
          ref={scrollerRef}
          onMouseDown={onMouseDown}
          onDragStart={(e) => e.preventDefault()}
          onKeyDown={onKeyDown}
          draggable={false}
          className="scrollbar-hide flex cursor-grab gap-3 overflow-x-auto px-4 pb-2 pt-5 -mt-5 active:cursor-grabbing sm:gap-4 sm:px-6"
        >
          {children}
        </div>
      </div>
    </section>
  );
}
