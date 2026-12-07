import { StatsView } from '@/components/stats/StatsView';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Stats',
  description: 'Your watch streak, level and badges.',
};

export default function StatsPage() {
  return (
    <div className="theme-genres relative isolate pb-24">
      <div aria-hidden="true" data-lite-hide="true" className="genres-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[110vh]" />
      <div className="mx-auto max-w-5xl px-4 pt-28 sm:px-6">
        <h1 className="font-display mb-2 text-4xl font-bold tracking-tight md:text-6xl">
          <span className="anime-gradient-text">Your stats</span>
        </h1>
        <p className="mb-8 max-w-xl text-sm text-ink-3">
          Kept on this device only. Come back every day to grow your streak and unlock badges.
        </p>
        <StatsView />
      </div>
    </div>
  );
}
