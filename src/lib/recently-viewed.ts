'use client';

import type { MediaType } from '@/types/media';
import { getSignedInUserId } from './cloud-sync';
import { scopedStorageKey } from './profiles';

const BASE_KEY = 'tigerstream:recently-viewed';
const MAX_ITEMS = 20;

export interface RecentlyViewedEntry {
  id: number;
  type: MediaType;
  title: string;
  poster_path: string;
  viewedAt: number;
}

function key(): string {
  return scopedStorageKey(BASE_KEY, !!getSignedInUserId());
}

export function getRecentlyViewed(): RecentlyViewedEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key());
    const list: RecentlyViewedEntry[] = raw ? JSON.parse(raw) : [];
    return list.sort((a, b) => b.viewedAt - a.viewedAt);
  } catch {
    return [];
  }
}

/** Records that someone opened a title's detail page. Local-only by
 *  design - this is a lightweight "you looked at this" trail, not
 *  data worth syncing. Re-viewing a title just bumps it to the top. */
export function recordView(entry: Omit<RecentlyViewedEntry, 'viewedAt'>) {
  if (typeof window === 'undefined') return;
  try {
    const rest = getRecentlyViewed().filter((e) => !(e.id === entry.id && e.type === entry.type));
    const next = [{ ...entry, viewedAt: Date.now() }, ...rest].slice(0, MAX_ITEMS);
    localStorage.setItem(key(), JSON.stringify(next));
  } catch {
    // storage unavailable - nothing to do
  }
}
