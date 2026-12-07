'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMemo, useCallback, useState, useEffect, useRef } from 'react';
import { SITE_NAME } from '@/lib/brand';
import { LiteModeToggle } from '@/components/LiteModeToggle';
import { AuthButton } from '@/components/AuthButton';
import { Logo } from '@/components/Logo';
import { PaletteTrigger } from '@/components/CommandPalette';
import { NotificationBell } from '@/components/NotificationBell';


// Core content categories - always visible in the top bar.
const PRIMARY_LINKS = [
  { label: 'Movies', href: '/movies', icon: 'film' },
  { label: 'TV Shows', href: '/tv', icon: 'tv' },
  { label: 'Anime', href: '/anime', icon: 'sparkle' },
  { label: 'Sports', href: '/sports', icon: 'trophy' },
];

// Everything else - tucked into the "More" dropdown on desktop. All
// shown together with PRIMARY_LINKS in the single mobile menu panel.
const MORE_LINKS = [
  { label: 'Trailer Reel', href: '/reel', icon: 'film' },
  { label: 'Decades', href: '/decades', icon: 'history' },
  { label: 'Poster Puzzle', href: '/play', icon: 'sparkle' },
  { label: 'My Stats', href: '/stats', icon: 'trophy' },
  { label: 'Genres', href: '/genres', icon: 'grid' },
  { label: 'My List', href: '/favorites', icon: 'bookmark' },
  { label: 'Release Calendar', href: '/calendar', icon: 'history' },
  { label: 'Watch Later', href: '/watchlater', icon: 'watchlater' },
  { label: 'History', href: '/history', icon: 'history' },
  { label: 'Status', href: '/status', icon: 'status' },
  { label: 'Settings', href: '/settings', icon: 'settings' },
];

const ALL_LINKS = [...PRIMARY_LINKS, ...MORE_LINKS];

function NavIcon({ name }: { name: string }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  switch (name) {
    case 'film':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M7 4v16M17 4v16M3 9h4M17 9h4M3 15h4M17 15h4" />
        </svg>
      );
    case 'tv':
      return (
        <svg {...common}>
          <rect x="3" y="6" width="18" height="13" rx="2" />
          <path d="M8 21h8M12 3 8 6M16 3l-4 3" />
        </svg>
      );
    case 'sparkle':
      return (
        <svg {...common}>
          <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" />
        </svg>
      );
    case 'trophy':
      return (
        <svg {...common}>
          <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
          <path d="M8 6H5a2 2 0 0 0 2 4M16 6h3a2 2 0 0 1-2 4" />
          <path d="M12 13v3M9 20h6M9.5 20c0-2 .8-3 2.5-3s2.5 1 2.5 3" />
        </svg>
      );
    case 'grid':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'bookmark':
      return (
        <svg {...common}>
          <path d="M6 4h12v17l-6-4-6 4V4Z" />
        </svg>
      );
    case 'watchlater':
      return (
        <svg {...common}>
          <path d="M6 4h12v17l-6-4-6 4V4Z" />
          <path d="M9.5 9h4M11.5 7v4" />
        </svg>
      );
    case 'history':
      return (
        <svg {...common}>
          <path d="M3 12a9 9 0 1 0 3-6.7" />
          <path d="M3 4v5h5" />
          <path d="M12 7v5l3 3" />
        </svg>
      );
    case 'status':
      return (
        <svg {...common}>
          <path d="M3 12h4l2-7 4 14 2-7h6" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
        </svg>
      );
    case 'chevron-down':
      return (
        <svg {...common}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    default:
      return null;
  }
}

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  const isWatch =
    pathname.startsWith('/watch') || pathname.startsWith('/sports/watch');

  const activeMap = useMemo(() => {
    const m: Record<string, boolean> = {};
    for (const { href } of ALL_LINKS) {
      m[href] = href === '/' ? pathname === '/' : pathname.startsWith(href);
    }
    return m;
  }, [pathname]);

  const isActive = useCallback(
    (href: string) => activeMap[href] ?? false,
    [activeMap]
  );

  const moreActive = MORE_LINKS.some(({ href }) => isActive(href));

  // The bar sits clear over the hero artwork at the top of a page and
  // turns solid once you scroll, so it never fights the poster art.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the "More" dropdown on an outside click.
  useEffect(() => {
    if (!moreOpen) return;
    const onClick = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [moreOpen]);

  const solid = isWatch || scrolled;

  return (
    <>
      {/*
        Fixed, deterministic height (h-16 = 4rem) - several pages use
        `sticky top-16` for their own filter bars to sit flush under
        the nav. Keep this explicit so that seam never comes back.
        The bar is a floating glass pill; it gets the stronger glass
        once you scroll. Lite Mode flattens it to a solid fill.
      */}
      <header
        className="fixed inset-x-0 top-0 z-50 h-16 px-3 pt-2 sm:px-6"
      >
        <nav
          className={`${solid ? 'glass-strong' : 'glass'} mx-auto flex h-12 max-w-7xl items-center gap-4 rounded-full px-4 transition-colors duration-300 sm:px-5`}
        >
          <Link
            href="/"
            aria-label={`${SITE_NAME} home`}
            className="font-brand flex shrink-0 items-center gap-2 text-[17px] font-semibold tracking-tight text-ink-1"
          >
            <Logo />
          </Link>

          <div className="ml-2 hidden items-center gap-1 md:flex">
            {PRIMARY_LINKS.map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                className={`relative px-3 py-2 text-sm font-medium transition-colors ${
                  isActive(href) ? 'text-ink-1' : 'text-ink-3 hover:text-ink-1'
                }`}
              >
                {label}
                {isActive(href) && (
                  <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-accent" />
                )}
              </Link>
            ))}

            <div className="relative" ref={moreRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((o) => !o)}
                aria-expanded={moreOpen}
                className={`relative flex items-center gap-1 px-3 py-2 text-sm font-medium transition-colors ${
                  moreActive ? 'text-ink-1' : 'text-ink-3 hover:text-ink-1'
                }`}
              >
                More
                <span className={`transition-transform duration-200 ${moreOpen ? 'rotate-180' : ''}`}>
                  <NavIcon name="chevron-down" />
                </span>
                {moreActive && (
                  <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-accent" />
                )}
              </button>

              {moreOpen && (
                <div className="animate-dropdown-in absolute left-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl glass-strong p-1.5">
                  {MORE_LINKS.map(({ label, href, icon }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMoreOpen(false)}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive(href)
                          ? 'bg-accent/15 text-accent'
                          : 'text-ink-2 hover:bg-white/[0.06] hover:text-ink-1'
                      }`}
                    >
                      <NavIcon name={icon} />
                      {label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <PaletteTrigger />

          <div className="hidden items-center gap-2 md:flex">
            <a
              href="/surprise"
              title="Jump to a random trending pick"
              className="flex h-9 items-center gap-1.5 rounded-full border border-glass-border bg-white/[0.04] px-3 text-xs font-medium text-ink-2 transition-colors hover:border-accent/40 hover:text-accent"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="4" />
                <circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="16" cy="8" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="8" cy="16" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="16" cy="16" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
              </svg>
              <span className="hidden lg:inline">Surprise me</span>
            </a>

            <NotificationBell />
            <LiteModeToggle />
            <AuthButton />
          </div>

          <div className="md:hidden">
            <NotificationBell />
          </div>

          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-2 transition hover:bg-white/[0.08] hover:text-ink-1 md:hidden"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={`h-5 w-5 transition-transform duration-200 ${menuOpen ? 'rotate-90' : ''}`}>
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </nav>
      </header>

      {menuOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/60 animate-fadeIn md:hidden"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {menuOpen && (
        <div className="fixed inset-x-3 top-[4.5rem] z-[60] max-h-[calc(100vh-6rem)] overflow-y-auto glass-strong rounded-2xl md:hidden">
          <div className="p-2">
            {PRIMARY_LINKS.map(({ label, href, icon }, i) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                style={{ animation: `heroRise 0.3s ease-out ${i * 0.03}s both` }}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                  isActive(href)
                    ? 'bg-accent/15 text-accent'
                    : 'text-ink-2 hover:bg-white/[0.06] hover:text-ink-1'
                }`}
              >
                <NavIcon name={icon} />
                {label}
              </Link>
            ))}
            <a
              href="/surprise"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-ink-2 transition hover:bg-white/[0.06] hover:text-ink-1"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="4" />
                <circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="16" cy="8" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="8" cy="16" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="16" cy="16" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
              </svg>
              Surprise me
            </a>
          </div>

          <div className="border-t border-glass-border p-2">
            <p className="px-4 pb-1 pt-2 text-xs font-semibold text-ink-4">
              More
            </p>
            {MORE_LINKS.map(({ label, href, icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                  isActive(href)
                    ? 'bg-accent/15 text-accent'
                    : 'text-ink-2 hover:bg-white/[0.06] hover:text-ink-1'
                }`}
              >
                <NavIcon name={icon} />
                {label}
              </Link>
            ))}
          </div>

          <div className="border-t border-glass-border p-2">
            <LiteModeToggle variant="inline" />
          </div>
          <AuthButton variant="inline" onNavigate={() => setMenuOpen(false)} />
        </div>
      )}
    </>
  );
}
