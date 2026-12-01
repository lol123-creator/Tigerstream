'use client';

import Image from 'next/image';
import Link from 'next/link';
import { EventCountdown } from '@/components/sports/EventCountdown';
import { sportsWatchHref } from '@/lib/routes';
import {
  categoryHue,
  elapsedLabel,
  parseMatchup,
  whenLabel,
  type SportsListItem,
  type StreamStatus,
} from '@/lib/ppv/status';

interface MatchCardProps {
  stream: SportsListItem;
  status: StreamStatus;
  nowSec: number;
  /** Local-time text is only shown after mount so the first client render
   *  matches the server HTML (the server doesn't know the viewer's timezone). */
  mounted: boolean;
  reminded: boolean;
  onRemind: (id: number) => void;
}

export function MatchCard({ stream, status, nowSec, mounted, reminded, onRemind }: MatchCardProps) {
  const hue = categoryHue(stream.category_name);
  const match = parseMatchup(stream.name);
  const live = status === 'live';
  const upcoming = status === 'upcoming';
  const ended = status === 'ended';
  const channel = stream.always_live === 1;
  const viewers = Number(stream.viewers ?? 0);
  const secsToStart = stream.starts_at - nowSec;
  const showCountdown = mounted && upcoming && !channel && secsToStart <= 6 * 3600;

  const total = stream.ends_at - stream.starts_at;
  const progress =
    live && !channel && total > 0
      ? Math.min(100, Math.max(2, ((nowSec - stream.starts_at) / total) * 100))
      : null;

  return (
    <article className={`group relative ${ended ? 'opacity-60' : ''}`}>
      <Link
        href={sportsWatchHref(stream.id)}
        aria-label={`${live ? 'Watch live: ' : ''}${stream.name}`}
        className="absolute inset-0 z-10 rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />

      <div className="glass relative overflow-hidden rounded-3xl transition-[transform,box-shadow,border-color] duration-300 group-hover:-translate-y-1 group-hover:border-accent/50 group-hover:shadow-glow-lg">
        <div className="relative aspect-video overflow-hidden bg-surface-card">
          <Image
            src={stream.poster}
            alt=""
            fill
            unoptimized
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />

          {/* top-left status */}
          <div className="absolute left-3 top-3 flex items-center gap-2">
            {live && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
                </span>
                {channel ? '24/7' : 'LIVE'}
              </span>
            )}
            {upcoming && (
              <span className="glass rounded-full px-2.5 py-1 text-[11px] font-semibold text-ink-1">
                Upcoming
              </span>
            )}
          </div>

          {/* top-right: viewers or reminder bell */}
          <div className="absolute right-3 top-3 z-20 flex items-center gap-2">
            {live && viewers > 0 && (
              <span className="glass inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-ink-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                {viewers.toLocaleString('en-US')}
              </span>
            )}
            {upcoming && !channel && (
              <button
                type="button"
                onClick={() => onRemind(stream.id)}
                aria-pressed={reminded}
                aria-label={reminded ? 'Remove reminder' : 'Remind me when it starts'}
                title={reminded ? 'Reminder on' : 'Remind me'}
                className={`glass flex h-8 w-8 items-center justify-center rounded-full transition ${
                  reminded ? 'border-accent/60 text-accent' : 'text-ink-2 hover:text-accent'
                }`}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill={reminded ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
              </button>
            )}
          </div>

          {/* hover play */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <div className="flex h-14 w-14 scale-75 items-center justify-center rounded-full bg-accent shadow-glow transition-transform duration-300 group-hover:scale-100">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="#0A1F2B" className="translate-x-0.5" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>

          {/* bottom: sport chip + matchup */}
          <div className="absolute inset-x-4 bottom-3">
            <span
              className="mb-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                background: `hsl(${hue} 80% 55% / 0.22)`,
                color: `hsl(${hue} 95% 78%)`,
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: `hsl(${hue} 90% 65%)` }} />
              {stream.category_name}
            </span>
            {match ? (
              <p className="font-display line-clamp-2 text-xl font-bold leading-tight text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.6)]">
                {match[0]}
                <span className="mx-2 text-sm font-semibold text-accent">vs</span>
                {match[1]}
              </p>
            ) : (
              <p className="font-display line-clamp-2 text-xl font-bold leading-tight text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.6)]">
                {stream.name}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2 px-4 py-3">
          {live && progress !== null && (
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
              <div className="h-full rounded-full bg-gradient-to-r from-red-500 to-accent" style={{ width: `${progress}%` }} />
            </div>
          )}
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className={`min-w-0 truncate font-medium ${live ? 'text-red-400' : 'text-ink-2'}`}>
              {live &&
                (channel
                  ? 'Always live'
                  : mounted
                    ? elapsedLabel(stream.starts_at, nowSec)
                    : 'Live now')}
              {upcoming && (mounted ? whenLabel(stream.starts_at, nowSec * 1000) : 'Scheduled')}
              {ended && 'Ended'}
            </span>
            {showCountdown && (
              <span className="shrink-0 rounded-full bg-accent/15 px-2.5 py-1 font-semibold text-accent">
                in <EventCountdown startsAt={stream.starts_at} />
              </span>
            )}
            {!showCountdown && stream.tag && (
              <span className="shrink-0 truncate text-ink-4">{stream.tag}</span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
