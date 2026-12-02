import Image from 'next/image';
import Link from 'next/link';
import { getGenreIcon } from '@/lib/genreIcons';
import { genreLook } from '@/lib/genreStyle';
import { tmdbImage } from '@/lib/tmdb-images';

export interface AtlasGenre {
  id: number | string;
  name: string;
  /** Up to three poster paths for the fan. */
  posters: string[];
}

/** Bento mosaic: every genre is a gradient tile with a fan of its top posters. */
export function GenreAtlas({ genres, type }: { genres: AtlasGenre[]; type: 'movie' | 'tv' }) {
  return (
    <div className="grid auto-rows-[190px] grid-cols-2 gap-4 [grid-auto-flow:dense] md:grid-cols-4 lg:grid-cols-6">
      {genres.map((g, i) => {
        const look = genreLook(g.name);
        const big = i % 8 === 0;
        const wide = i % 8 === 5;
        const span = big ? 'col-span-2 row-span-2' : wide ? 'col-span-2' : '';
        const posterW = big ? 'w-28 sm:w-32' : 'w-16 sm:w-20';
        const shown = g.posters.slice(0, big ? 3 : 2);
        const rot = [-9, 2, 11];
        const lift = [20, 8, 24];

        return (
          <Link
            key={g.id}
            href={`/${type === 'movie' ? 'movies' : 'tv'}/genre/${g.id}`}
            className={`group relative isolate overflow-hidden rounded-3xl ring-1 ring-white/15 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_50px_var(--tile-glow)] ${span}`}
            style={
              {
                background: `linear-gradient(135deg, ${look.from}, ${look.to})`,
                '--tile-glow': `${look.from}88`,
              } as React.CSSProperties
            }
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute select-none opacity-25 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6 ${
                big ? '-left-3 -top-3 text-[9rem]' : '-left-2 -top-2 text-7xl'
              }`}
            >
              {getGenreIcon(g.name)}
            </span>

            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

            {shown.length > 0 && (
              <div
                className="absolute bottom-0 right-3 flex items-end transition-transform duration-500 group-hover:-translate-y-3"
                aria-hidden="true"
              >
                {shown.map((p, k) => (
                  <div
                    key={p}
                    className={`relative ${posterW} -ml-5 aspect-[2/3] overflow-hidden rounded-xl shadow-2xl ring-1 ring-white/30 first:ml-0`}
                    style={{ transform: `translateY(${lift[k]}px) rotate(${rot[k]}deg)` }}
                  >
                    <Image src={tmdbImage(p, 'w185')} alt="" fill sizes="130px" className="object-cover" />
                  </div>
                ))}
              </div>
            )}

            <div className="absolute inset-x-0 top-0 p-4 sm:p-5">
              <span
                className={`font-display block max-w-[60%] font-bold leading-tight text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.4)] ${
                  big ? 'text-3xl' : 'text-lg sm:text-xl'
                }`}
              >
                {g.name}
              </span>
              <span className="mt-1 inline-block text-xs font-semibold text-white/85 transition-transform group-hover:translate-x-1">
                Explore →
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
