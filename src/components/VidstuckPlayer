'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { PeachifyProgressStore } from '@/peachify';
import {
  getResumeSeconds,
  loadProgressStore,
  recordTimeupdate,
} from '@/lib/watch-progress';

/**
 * Vidstuck embed, per https://vidstuck.cc/documentation:
 *   Movie: https://vidstuck.cc/embed/movie/{tmdbId}
 *   TV:    https://vidstuck.cc/embed/tv/{tmdbId}/{season}/{episode}
 *
 * Options used: progress (start position in seconds - this is what
 * makes resume work), subtitle (language name, e.g. "english"), color
 * (hex without #), and for TV nextEpisode / episodeSelector /
 * autoplayNextEpisode.
 *
 * Progress arrives via postMessage as a JSON *string* (not an object):
 *   { id, type: "movie" | "tv" | "anime", progress (percent),
 *     timestamp (seconds), duration (seconds), season, episode }
 */
const ORIGIN = 'https://vidstuck.cc';
const ACCENT = '7FB8D9'; // site accent, hex without '#' as the player expects
const PUSH_INTERVAL_MS = 8000;

interface VidstuckPlayerProps {
  type: 'movie' | 'tv';
  mediaId: string | number;
  season?: number;
  episode?: number;
  title?: string;
  posterPath?: string;
  /** Profile's preferred subtitle language, e.g. "English". "Off" sends none. */
  subtitleLang?: string;
  autoResume?: boolean;
  onMediaData?: (store: PeachifyProgressStore) => void;
}

export function VidstuckPlayer({
  type,
  mediaId,
  season,
  episode,
  title,
  posterPath,
  subtitleLang = 'English',
  autoResume = true,
  onMediaData,
}: VidstuckPlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastPushRef = useRef(0);
  const recordedRef = useRef(false);

  const embedUrl = useMemo(() => {
    const base =
      type === 'movie'
        ? `${ORIGIN}/embed/movie/${mediaId}`
        : `${ORIGIN}/embed/tv/${mediaId}/${season ?? 1}/${episode ?? 1}`;

    const params = new URLSearchParams();
    params.set('color', ACCENT);

    if (subtitleLang && subtitleLang.toLowerCase() !== 'off') {
      params.set('subtitle', subtitleLang.toLowerCase());
    }

    if (type === 'tv') {
      params.set('nextEpisode', 'true');
      params.set('episodeSelector', 'true');
      params.set('autoplayNextEpisode', 'true');
    }

    if (autoResume && typeof window !== 'undefined') {
      const resume =
        type === 'tv'
          ? getResumeSeconds(type, mediaId, season, episode)
          : getResumeSeconds(type, mediaId);
      if (resume != null) params.set('progress', String(Math.floor(resume)));
    }

    return `${base}?${params.toString()}`;
  }, [type, mediaId, season, episode, subtitleLang, autoResume]);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      // The player may post from a nested frame, so accept either our
      // iframe's own window or the documented origin.
      const fromOurFrame = event.source === iframeRef.current?.contentWindow;
      if (!fromOurFrame && event.origin !== ORIGIN) return;

      let data: unknown = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== 'object') return;
      const d = data as Record<string, unknown>;

      const timestamp = Number(d.timestamp);
      const duration = Number(d.duration);
      if (d.id == null || !Number.isFinite(timestamp) || !Number.isFinite(duration) || duration <= 0) {
        return;
      }
      // A reading under a second isn't real progress yet - ignoring it
      // keeps a player-startup tick from overwriting a saved position.
      if (timestamp < 1) return;

      // "anime" isn't a TMDB media type, so fall back to the type this
      // page is actually playing instead of guessing from the payload.
      const reported = d.type === 'movie' || d.type === 'tv' ? d.type : type;
      const mediaType: 'movie' | 'tv' = reported;
      const id = d.type === 'anime' ? mediaId : (d.id as string | number);

      const s = Number(d.season);
      const e = Number(d.episode);

      recordTimeupdate({
        type: mediaType,
        id,
        currentTime: timestamp,
        duration,
        season: mediaType === 'tv' ? (Number.isFinite(s) ? s : season) : undefined,
        episode: mediaType === 'tv' ? (Number.isFinite(e) ? e : episode) : undefined,
        title,
        poster_path: posterPath,
      });
      recordedRef.current = true;

      const now = Date.now();
      if (now - lastPushRef.current >= PUSH_INTERVAL_MS) {
        lastPushRef.current = now;
        import('@/lib/cloud-sync')
          .then((m) => m.pushProgressSnapshot())
          .catch(() => {});
      }

      onMediaData?.(loadProgressStore());
    };

    window.addEventListener('message', handler);
    return () => {
      window.removeEventListener('message', handler);
      // Flush whatever was saved since the last throttled push, so
      // leaving the page doesn't drop the final few seconds.
      if (recordedRef.current) {
        import('@/lib/cloud-sync')
          .then((m) => m.pushProgressSnapshot())
          .catch(() => {});
      }
    };
  }, [onMediaData, title, posterPath, type, mediaId, season, episode]);

  return (
    <div className="relative w-full overflow-hidden rounded-xl bg-black pt-[56.25%]">
      <iframe
        ref={iframeRef}
        src={embedUrl}
        title={title || 'Video player'}
        className="absolute left-0 top-0 h-full w-full border-0"
        allowFullScreen
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
      />
    </div>
  );
}
