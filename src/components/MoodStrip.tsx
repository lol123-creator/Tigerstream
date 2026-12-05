import Link from 'next/link';
import { ScrollRow } from '@/components/ScrollRow';
import { SpinWheelButton } from '@/components/SpinWheel';
import { MOODS } from '@/lib/genreStyle';

/**
 * One-tap moods under the home hero. Uses the same scroller as every other
 * row, so it has arrow buttons, click-and-drag and touch swipe (a plain
 * overflow strip has no scrollbar on desktop, so a mouse couldn't move it).
 */
export function MoodStrip() {
  return (
    <ScrollRow title="What’s the mood?" className="mb-6" titleAddon={<SpinWheelButton />}>
      {MOODS.map((m) => (
        <Link
          key={m.slug}
          href={`/genres?mood=${m.slug}#mood-results`}
          draggable={false}
          className="group glass flex shrink-0 snap-start items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-semibold text-ink-1 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-glow"
        >
          <span className="text-xl transition-transform duration-300 group-hover:scale-125" aria-hidden="true">
            {m.emoji}
          </span>
          {m.label}
        </Link>
      ))}
    </ScrollRow>
  );
}
