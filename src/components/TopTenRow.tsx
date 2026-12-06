import { MediaCard } from '@/components/MediaCard';
import { RevealOnScroll } from '@/components/RevealOnScroll';
import { ScrollRow } from '@/components/ScrollRow';
import type { ReactNode } from 'react';
import type { MediaItem } from '@/types/media';

interface TopTenRowProps {
  title?: string;
  items: MediaItem[];
  titleAddon?: ReactNode;
}

/** A ranked row: big outlined numerals tucked behind each poster. */
export function TopTenRow({ title = 'Top 10 This Week', items, titleAddon }: TopTenRowProps) {
  const top = items.slice(0, 10);
  if (top.length === 0) return null;

  return (
    <RevealOnScroll>
      <ScrollRow title={title} titleAddon={titleAddon}>
        {top.map((item, i) => (
          <div key={`${item.type}-${item.id}`} className="flex shrink-0 snap-start items-end">
            <span
              aria-hidden="true"
              className="font-display pointer-events-none -mr-5 select-none text-[6.5rem] font-bold leading-[0.8] tracking-tighter bg-gradient-to-b from-accent/40 to-transparent bg-clip-text text-transparent [-webkit-text-stroke:2px_rgb(var(--accent-rgb)/0.55)] sm:text-[7.5rem]"
            >
              {i + 1}
            </span>
            <MediaCard item={item} priority={i < 3} />
          </div>
        ))}
      </ScrollRow>
    </RevealOnScroll>
  );
}
