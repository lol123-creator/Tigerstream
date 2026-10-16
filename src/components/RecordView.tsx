'use client';

import { useEffect } from 'react';
import { recordView } from '@/lib/recently-viewed';
import type { MediaType } from '@/types/media';

/** Renders nothing - drop it into a detail page and it logs the visit
 *  to the Recently Viewed trail on mount. */
export function RecordView({
  id,
  type,
  title,
  posterPath,
}: {
  id: number;
  type: MediaType;
  title: string;
  posterPath: string;
}) {
  useEffect(() => {
    recordView({ id, type, title, poster_path: posterPath });
  }, [id, type, title, posterPath]);
  return null;
}
