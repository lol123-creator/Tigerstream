import Link from 'next/link';
import { ANIME_CATEGORIES } from '@/lib/tmdb/genres';

const VIBES: Record<string, { kanji: string; from: string; to: string; line: string }> = {
  'shonen-action': { kanji: '少年', from: '#ff5e3a', to: '#ff2d75', line: 'Power-ups, rivals and big fights' },
  'isekai-fantasy': { kanji: '異世界', from: '#7c5cff', to: '#22d3ee', line: 'Another world, new rules' },
  'slice-of-life': { kanji: '日常', from: '#ffb86b', to: '#ff6fb1', line: 'Warm, funny and easy to love' },
  'mecha-scifi': { kanji: '機械', from: '#2563eb', to: '#22d3ee', line: 'Giant robots and far futures' },
  'dark-mystery': { kanji: '闇', from: '#4c1d95', to: '#be185d', line: 'Twists, tension and the unknown' },
};

/** Big gradient tiles for the curated anime categories. */
export function VibeTiles() {
  return (
    <section aria-label="Browse by vibe" className="mb-12">
      <h2 className="font-display mb-4 text-xl font-bold tracking-tight text-ink-1 md:text-2xl">Pick your vibe</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        {ANIME_CATEGORIES.map((c, i) => {
          const v = VIBES[c.slug] ?? { kanji: '✦', from: '#7c5cff', to: '#ff4fa0', line: 'Curated picks' };
          return (
            <Link
              key={c.slug}
              href={`/anime?category=${c.slug}`}
              className={`group relative flex h-44 flex-col justify-end overflow-hidden rounded-3xl p-5 ring-1 ring-white/15 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_50px_var(--tile-glow)] ${
                i === 0 ? 'col-span-2 md:col-span-1' : ''
              }`}
              style={
                {
                  background: `linear-gradient(135deg, ${v.from}, ${v.to})`,
                  '--tile-glow': `${v.from}88`,
                } as React.CSSProperties
              }
            >
              <span
                aria-hidden="true"
                className="font-display pointer-events-none absolute -right-3 -top-4 select-none text-[7.5rem] font-bold leading-none text-white/25 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6"
              >
                {v.kanji}
              </span>
              <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <span className="relative">
                <span className="block font-display text-xl font-bold leading-tight text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.35)]">
                  {c.name}
                </span>
                <span className="mt-1 block text-xs font-medium text-white/85">{v.line}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
