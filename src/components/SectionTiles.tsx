import Link from 'next/link';

const TILES = [
  { href: '/movies', title: 'Movies', line: 'Blockbusters to hidden gems', glyph: '🎬', from: '#f5b544', to: '#c2410c' },
  { href: '/tv', title: 'TV Shows', line: 'Series worth binging', glyph: '📺', from: '#8b7cff', to: '#22d3ee' },
  { href: '/anime', title: 'Anime', line: 'Spotlights and seasonal picks', glyph: '✦', from: '#ff4fa0', to: '#7c5cff' },
  { href: '/sports', title: 'Sports', line: 'Live now and coming up', glyph: '🏟️', from: '#ff6238', to: '#1e40af' },
  { href: '/genres', title: 'Genres', line: 'Find something for your mood', glyph: '🧭', from: '#2dd4bf', to: '#a855f7' },
];

/** Five doors into the site, each in its own section colour. */
export function SectionTiles() {
  return (
    <nav aria-label="Browse sections" className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {TILES.map((t, i) => (
          <Link
            key={t.href}
            href={t.href}
            className={`group relative isolate flex h-28 flex-col justify-end overflow-hidden rounded-2xl p-4 ring-1 ring-white/15 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_40px_var(--tile-glow)] ${
              i === 0 ? 'col-span-2 md:col-span-1' : ''
            }`}
            style={
              {
                background: `linear-gradient(135deg, ${t.from}, ${t.to})`,
                '--tile-glow': `${t.from}77`,
              } as React.CSSProperties
            }
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-2 -top-3 select-none text-6xl opacity-40 transition-transform duration-500 group-hover:scale-125 group-hover:-rotate-6"
            >
              {t.glyph}
            </span>
            <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/45 to-transparent" />
            <span className="font-display text-lg font-bold leading-tight text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.4)]">
              {t.title}
            </span>
            <span className="text-xs font-medium text-white/85">{t.line}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
