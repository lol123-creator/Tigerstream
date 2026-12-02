import { SportsBrowser } from '@/components/sports/SportsBrowser';
import { getAllPpvStreams, getPpvCategories, getPpvCategory } from '@/lib/ppv/service';
import { slimStream } from '@/lib/ppv/status';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const category = await getPpvCategory(Number(id));
  return { title: category ? category.category : 'Sports' };
}

export default async function SportsCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const categoryId = Number(id);
  const [categories, category, allStreams] = await Promise.all([
    getPpvCategories(),
    getPpvCategory(categoryId),
    getAllPpvStreams(),
  ]);

  if (!category) notFound();

  return (
    <div className="theme-arena relative isolate pb-16">
      <div
        aria-hidden="true"
        data-lite-hide="true"
        className="arena-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[130vh]"
      />
      <div
        aria-hidden="true"
        data-lite-hide="true"
        className="arena-beams pointer-events-none absolute inset-x-0 top-0 -z-10 h-[80vh]"
      />
    <div className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
      <h1 className="font-display mb-1 text-4xl font-bold tracking-tight md:text-5xl">{category.category}</h1>
      <p className="mb-8 text-sm text-ink-3">
        {category.streams.length} {category.streams.length === 1 ? 'event' : 'events'} · switch sport anytime with the pills below
      </p>

      <SportsBrowser
        streams={allStreams.map(slimStream)}
        categories={categories.map((c) => ({ id: c.id, name: c.category, count: c.streams.length }))}
        serverNow={Math.floor(Date.now() / 1000)}
        initialCategory={categoryId}
      />
    </div>
    </div>
  );
}
