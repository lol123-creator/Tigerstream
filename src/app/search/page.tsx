import { SearchResults } from '@/components/SearchResults';
import { searchMedia } from '@/lib/tmdb/service';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Search',
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? '';
  const results = await searchMedia(query);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-24 sm:px-6">
      <h1 className="font-display mb-2 text-4xl font-bold tracking-tight md:text-5xl">Search</h1>
      {query ? (
        <p className="mb-8 text-ink-3">
          {results.length} result{results.length !== 1 ? 's' : ''} for &ldquo;{query}&rdquo;. Narrow them down
          with the filters below.
        </p>
      ) : (
        <p className="mb-8 text-ink-3">
          Press <kbd className="rounded border border-glass-border px-1.5 text-xs">Ctrl</kbd> +{' '}
          <kbd className="rounded border border-glass-border px-1.5 text-xs">K</kbd> to search from anywhere.
        </p>
      )}

      {results.length > 0 ? (
        <SearchResults items={results} />
      ) : query ? (
        <p className="text-ink-3">No titles matched your search.</p>
      ) : null}
    </div>
  );
}
