import Image from 'next/image';
import Link from 'next/link';
import { getGenreIcon } from '@/lib/genreIcons';
import { genreLook } from '@/lib/genreStyle';
import { tmdbImage } from '@/lib/tmdb-images';

interface GenreBannerProps {
  name: string;
  type: 'movie' | 'tv';
  posters: string[];
  page: number;
  totalPages: number;
}

/** Header for a single genre page: gradient, big emoji, poster fan. */
export function GenreBanner({ name, type, posters, page, totalPages }: GenreBannerProps) {
  const look = genreLook(name);
  const rot = [-10, 3, 12];
  return (
    <header
      className="relative isolate mb-8 overflow-hidden rounded-3xl p-6 ring-1 ring-white/15 sm:p-10"
      style={{ background: `linear-gradient(120deg, ${look.from}, ${look.to})` }}
    >
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/45 via-black/10 to-transparent" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-8 -left-4 -z-10 select-none text-[12rem] leading-none opacity-20"
      >
        {getGenreIcon(name)}
      </span>

      <Link
        href={`/genres${type === 'tv' ? '?type=tv' : ''}`}
        className="glass mb-5 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/15"
      >
        ← All genres
      </Link>
      <h1 className="font-display max-w-xl text-4xl font-bold leading-[1.02] tracking-tight text-white [text-shadow:0_2px_16px_rgba(0,0,0,0.35)] md:text-6xl">
        {name}
        <span className="block text-2xl font-semibold text-white/80 md:text-3xl">
          {type === 'movie' ? 'Movies' : 'TV Shows'}
        </span>
      </h1>
      <p className="mt-3 text-sm text-white/80">
        Most popular first · page {page} of {totalPages}
      </p>

      {posters.length > 0 && (
        <div className="absolute bottom-0 right-6 hidden items-end md:flex" aria-hidden="true">
          {posters.slice(0, 3).map((p, i) => (
            <div
              key={p}
              className="relative -ml-6 h-48 w-32 translate-y-6 overflow-hidden rounded-xl shadow-2xl ring-1 ring-white/30 first:ml-0 lg:h-60 lg:w-40"
              style={{ transform: `translateY(${[28, 10, 32][i]}px) rotate(${rot[i]}deg)` }}
            >
              <Image src={tmdbImage(p, 'w342')} alt="" fill sizes="160px" className="object-cover" />
            </div>
          ))}
        </div>
      )}
    </header>
  );
}
