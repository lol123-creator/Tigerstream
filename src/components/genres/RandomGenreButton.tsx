'use client';

import { useRouter } from 'next/navigation';

export function RandomGenreButton({ hrefs }: { hrefs: string[] }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        if (hrefs.length === 0) return;
        router.push(hrefs[Math.floor(Math.random() * hrefs.length)]);
      }}
      className="glass inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold text-ink-1 transition hover:border-accent/50 hover:text-accent active:scale-95"
    >
      <span aria-hidden="true">🎲</span> Surprise me with a genre
    </button>
  );
}
