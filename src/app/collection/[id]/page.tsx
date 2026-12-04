import Image from 'next/image';
import Link from 'next/link';
import { MediaGrid } from '@/components/MediaGrid';
import { getCollection } from '@/lib/tmdb/service';
import { watchMovieHref } from '@/lib/routes';
import { tmdbImage } from '@/lib/tmdb-images';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const c = await getCollection(Number(id));
  return { title: c ? c.name : 'Collection' };
}

export default async function CollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const collection = await getCollection(Number(id));
  if (!collection || collection.movies.length === 0) notFound();

  const first = collection.movies[0];

  return (
    <div className="theme-cinema relative isolate pb-20">
      <div
        aria-hidden="true"
        data-lite-hide="true"
        className="cinema-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[110vh]"
      />

      <section className="relative min-h-[60vh] overflow-hidden">
        {collection.backdrop_path && (
          <Image
            src={tmdbImage(collection.backdrop_path, 'w1280')}
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-10 object-cover object-top"
            style={{
              filter: 'saturate(1.15) contrast(1.05)',
              maskImage: 'linear-gradient(to bottom, black 0%, black 70%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 70%, transparent 100%)',
            }}
          />
        )}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(8,8,12,0.95)_0%,rgba(8,8,12,0.65)_40%,transparent_75%)]" />

        <div className="relative mx-auto flex min-h-[60vh] max-w-7xl flex-col justify-end px-4 pb-12 pt-32 sm:px-6 [text-shadow:0_2px_18px_rgba(0,0,0,0.6)]">
          <p className="mb-4 inline-flex w-fit items-center rounded-full border border-accent/40 bg-accent/15 px-3.5 py-1.5 text-sm font-semibold text-accent">
            Collection · {collection.movies.length} films
          </p>
          <h1 className="font-display max-w-3xl text-5xl font-bold leading-[0.98] tracking-tight text-white md:text-7xl">
            {collection.name}
          </h1>
          {collection.overview && (
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-2">
              {collection.overview.slice(0, 320)}
              {collection.overview.length > 320 ? '…' : ''}
            </p>
          )}
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={watchMovieHref(first.id)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-accent to-[#ffe29a] px-7 py-3.5 text-sm font-bold text-[#1c1004] shadow-glow-lg transition hover:brightness-110 active:scale-95"
            >
              ▶ Start with {first.title}
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <h2 className="font-display mb-1 text-2xl font-bold tracking-tight text-ink-1 md:text-3xl">
          In release order
        </h2>
        <p className="mb-6 text-sm text-ink-3">Watch them in the order they came out.</p>
        <MediaGrid items={collection.movies} priorityCount={12} />
      </div>
    </div>
  );
}
