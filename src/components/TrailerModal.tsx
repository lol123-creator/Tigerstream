'use client';

import { useCallback, useEffect, useState } from 'react';
import { useYouTubeBridge } from '@/lib/useYouTubeBridge';
import type { TrailerVideo } from '@/types/media';

interface TrailerModalProps {
  videos: TrailerVideo[];
  title: string;
  onClose: () => void;
}

/**
 * Cinema-style trailer player. Plays the best video first, lets you switch
 * between trailers / teasers / clips, auto-skips any video YouTube won't
 * embed, moves on to the next one when a video ends, and falls back to a
 * "Watch on YouTube" link if nothing is embeddable.
 */
export function TrailerModal({ videos, title, onClose }: TrailerModalProps) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const current = videos[index];

  const nextPlayable = useCallback(
    (from: number, skip: Set<string>, dir: 1 | -1 = 1) => {
      for (let i = from + dir; i >= 0 && i < videos.length; i += dir) {
        if (!skip.has(videos[i].key)) return i;
      }
      return -1;
    },
    [videos],
  );

  const bridge = useYouTubeBridge({
    onError: () => {
      if (!current) return;
      const skip = new Set(failed).add(current.key);
      setFailed(skip);
      const n = nextPlayable(index, skip);
      if (n !== -1) setIndex(n);
    },
    onState: (state) => {
      if (state === 0) {
        const n = nextPlayable(index, failed);
        if (n !== -1) setIndex(n);
      }
    },
  });

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        const n = nextPlayable(index, failed);
        if (n !== -1) setIndex(n);
      }
      if (e.key === 'ArrowLeft') {
        const n = nextPlayable(index, failed, -1);
        if (n !== -1) setIndex(n);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, nextPlayable, index, failed]);

  const allFailed = videos.length > 0 && videos.every((v) => failed.has(v.key));
  const origin = typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : '';

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 p-3 sm:p-6 animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Trailers for ${title}`}
    >
      <div
        className="glass-strong relative flex max-h-full w-full max-w-6xl flex-col gap-4 overflow-y-auto rounded-3xl p-4 sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display truncate text-xl font-bold text-ink-1 sm:text-2xl">{title}</h2>
            {current && (
              <p className="mt-0.5 truncate text-sm text-ink-3">
                {current.name}
                {current.official && <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent">Official</span>}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trailer"
            className="glass flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-1 transition hover:bg-white/15"
          >
            ✕
          </button>
        </div>

        <div className="relative w-full overflow-hidden rounded-2xl bg-black pt-[56.25%] shadow-2xl">
          {allFailed || !current ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
              <p className="font-display text-xl font-bold text-ink-1">This trailer can’t be played here</p>
              <p className="max-w-md text-sm text-ink-3">
                YouTube doesn’t allow these videos to be embedded. You can still watch them on YouTube.
              </p>
              {videos[0] && (
                <a
                  href={`https://www.youtube.com/watch?v=${videos[0].key}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-[#0A1F2B] transition hover:bg-accent-hover"
                >
                  Watch on YouTube
                </a>
              )}
            </div>
          ) : (
            <iframe
              key={current.key}
              ref={bridge.ref}
              onLoad={bridge.onLoad}
              title={`${title} — ${current.name}`}
              src={`https://www.youtube-nocookie.com/embed/${current.key}?autoplay=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&enablejsapi=1&origin=${origin}`}
              className="absolute inset-0 h-full w-full"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          )}
        </div>

        {videos.length > 1 && (
          <div>
            <p className="mb-2 px-1 text-xs font-semibold text-ink-4">
              {videos.length} videos · use ← → to switch
            </p>
            <div className="scrollbar-hide -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
              {videos.map((v, i) => {
                const bad = failed.has(v.key);
                const on = i === index && !allFailed;
                return (
                  <button
                    key={v.key}
                    type="button"
                    disabled={bad}
                    onClick={() => setIndex(i)}
                    className={`group w-44 shrink-0 text-left transition ${bad ? 'opacity-40' : ''}`}
                  >
                    <span
                      className={`relative block aspect-video overflow-hidden rounded-xl bg-surface-card ring-2 transition ${
                        on ? 'ring-accent' : 'ring-transparent group-hover:ring-white/30'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`https://i.ytimg.com/vi/${v.key}/mqdefault.jpg`}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-2 top-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        {bad ? 'Unavailable' : v.type}
                      </span>
                    </span>
                    <span className={`mt-1.5 line-clamp-2 text-xs ${on ? 'text-accent' : 'text-ink-2'}`}>{v.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
