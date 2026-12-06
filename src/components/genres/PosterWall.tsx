import Image from 'next/image';
import { tmdbImage } from '@/lib/tmdb-images';

/** A slowly drifting wall of posters, used as a backdrop behind a page header. */
export function PosterWall({ posters }: { posters: string[] }) {
  const unique = [...new Set(posters)].slice(0, 28);
  if (unique.length < 8) return null;

  const cols = 7;
  const columns: string[][] = Array.from({ length: cols }, () => []);
  unique.forEach((p, i) => columns[i % cols].push(p));

  return (
    <div
      aria-hidden="true"
      data-lite-hide="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 flex h-[95vh] justify-center gap-4 overflow-hidden opacity-[0.17] [mask-image:linear-gradient(to_bottom,black_25%,transparent_100%)]"
    >
      {columns.map((col, c) => {
        const list = [...col, ...col];
        return (
          <div
            key={c}
            className="flex w-40 shrink-0 flex-col gap-4"
            style={{
              animation: `${c % 2 ? 'wallDown' : 'wallUp'} ${70 + c * 6}s linear infinite`,
              marginTop: c % 2 ? '-12vh' : '0',
            }}
          >
            {list.map((p, i) => (
              <div key={`${p}-${i}`} className="relative aspect-[2/3] w-full overflow-hidden rounded-xl">
                <Image src={tmdbImage(p, 'w185')} alt="" fill sizes="160px" className="object-cover" />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
