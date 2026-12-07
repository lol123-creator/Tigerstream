import Image from 'next/image';
import Link from 'next/link';
import { DECADES } from '@/lib/decades';
import { getMoviesByDecade } from '@/lib/tmdb/service';
import { tmdbImage } from '@/lib/tmdb-images';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Browse by Decade',
  description: 'Time-travel through the movies of every decade.',
};

export const dynamic = 'force-dynamic';

export default async function DecadesPage() {
  const posters = await Promise.all(
    DECADES.map(async (d) => {
      const { items } = await getMoviesByDecade(d.start, 1);
      return items.filter((m) => m.poster_path).slice(0, 3).map((m) => m.poster_path as string);
    }),
  );

  return (
    <div className="theme-cinema relative isolate pb-24">
      <div aria-hidden="true" data-lite-hide="true" className="cinema-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[110vh]" />
      <div className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
        <h1 className="font-display mb-3 text-5xl font-bold leading-[0.98] tracking-tight md:text-7xl">
          Time <span className="anime-gradient-text">machine</span>
        </h1>
        <p className="mb-10 max-w-xl text-base text-ink-2">Pick a decade and see what everyone was watching.</p>

        <div className="grid auto-rows-[220px] grid-cols-1 gap-4 [grid-auto-flow:dense] sm:grid-cols-2 lg:grid-cols-4">
          {DECADES.map((d, i) => {
            const big = i === 0 || i === 5;
            return (
              <Link
                key={d.start}
                href={`/decades/${d.start}`}
                className={`group relative isolate overflow-hidden rounded-3xl ring-1 ring-white/15 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_50px_var(--tile-glow)] ${
                  big ? 'sm:col-span-2' : ''
                }`}
                style={
                  {
                    background: `linear-gradient(135deg, ${d.from}, ${d.to})`,
                    '--tile-glow': `${d.from}88`,
                  } as React.CSSProperties
                }
              >
                <span
                  aria-hidden="true"
                  className="font-display pointer-events-none absolute -bottom-6 -left-2 select-none text-[9rem] font-bold leading-none text-white/20 transition-transform duration-500 group-hover:scale-105"
                >
                  {String(d.start).slice(2)}
                </span>
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <div className="absolute bottom-0 right-4 flex items-end transition-transform duration-500 group-hover:-translate-y-3" aria-hidden="true">
                  {posters[i].map((p, k) => (
                    <div
                      key={p}
                      className="relative -ml-5 aspect-[2/3] w-20 overflow-hidden rounded-xl shadow-2xl ring-1 ring-white/30 first:ml-0 sm:w-24"
                      style={{ transform: `translateY(${[22, 8, 26][k]}px) rotate(${[-9, 2, 10][k]}deg)` }}
                    >
                      <Image src={tmdbImage(p, 'w185')} alt="" fill sizes="100px" className="object-cover" />
                    </div>
                  ))}
                </div>
                <div className="absolute inset-x-0 top-0 p-5">
                  <p className="font-display text-3xl font-bold text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.4)]">{d.label}</p>
                  <p className="mt-0.5 text-sm font-medium text-white/85">{d.line}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
