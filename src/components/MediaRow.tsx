import { MediaCard } from '@/components/MediaCard';
import { ScrollRow } from '@/components/ScrollRow';
import { RevealOnScroll } from '@/components/RevealOnScroll';
import type { ReactNode } from 'react';
import type { MediaItem } from '@/types/media';

interface MediaRowProps {
  title: string;
  items: MediaItem[];
  titleAddon?: ReactNode;
}

export function MediaRow({ title, items, titleAddon }: MediaRowProps) {
  if (items.length === 0) return null;

  return (
    <RevealOnScroll>
      <ScrollRow title={title} titleAddon={titleAddon}>
        {items.map((item, i) => (
          <MediaCard
            key={`${title}-${item.type}-${item.id}-${i}`}
            item={item}
            priority={i < 4}
          />
        ))}
      </ScrollRow>
    </RevealOnScroll>
  );
}
