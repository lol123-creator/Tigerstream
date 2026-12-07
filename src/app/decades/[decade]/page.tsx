import Link from 'next/link';
import { MediaGrid } from '@/components/MediaGrid';
import { Pagination } from '@/components/Pagination';
import { DECADES, getDecade } from '@/lib/decades';
import { getMoviesByDecade } from '@/lib/tmdb/service';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ decade: string }> }): Promise<Metadata> {
  const { decade } = await params;
  const d = getDecade(decade);
  return { title: d ? `Movies of the ${d.label}` : 'Decades' };
}

export default async function DecadePage({
  params,
  searchParams,
}: {
  params: Promise<{ decade: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { decade } = await params;
  const { page } = await searchParams;
  const d = getDecade(decade);
  if (!d) notFound();
  const currentPage = Math.max(1, Number(page) || 1);
  const { items, totalPages } = await getMoviesByDecade(d.start, currentPage);

  return (
    <div className="theme-cinema relative isolate pb-24">
      <div aria-hidden="true" data-lite-hide="true" className="cinema-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[110vh]" />
      <div className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <header
          className="relative isolate mb-8 overflow-hidden rounded-3xl p-6 ring-1 ring-white/15 sm:p-10"
          style={{ background: `linear-gradient(120deg, ${d.from}, ${d.to})` }}
        >
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/45 via-black/10 to-transparent" />
          <span aria-hidden="true" className="font-display pointer-events-none absolute -bottom-10 right-4 -z-10 select-none text-[12rem] font-bold leading-none text-white/15">
            {d.label}
          </span>
          <Link href="/decades" className="glass mb-5 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/15">
            ← All decades
          </Link>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white md:text-6xl">Movies of the {d.label}</h1>
          <p className="mt-2 text-sm text-white/80">{d.line} · most popular first</p>
        </header>

        <nav className="scrollbar-hide mb-8 flex gap-2 overflow-x-auto" aria-label="Decades">
          {DECADES.map((x) => (
            <Link
              key={x.start}
              href={`/decades/${x.start}`}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
                x.start === d.start ? 'bg-accent text-[#0A1F2B] shadow-glow' : 'glass text-ink-2 hover:text-ink-1'
              }`}
            >
              {x.label}
            </Link>
          ))}
        </nav>

        <MediaGrid items={items} priorityCount={12} />
        <Pagination currentPage={currentPage} totalPages={totalPages} buildHref={(p) => `/decades/${d.start}?page=${p}`} />
      </div>
    </div>
  );
}
