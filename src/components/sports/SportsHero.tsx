import Image from 'next/image';
import Link from 'next/link';
import { isStreamLive } from '@/lib/ppv/service';
import { parseMatchup } from '@/lib/ppv/status';
import { sportsWatchHref } from '@/lib/routes';
import { EventCountdown } from '@/components/sports/EventCountdown';
import type { PpvStream } from '@/types/sports';

interface SportsHeroProps {
  stream: PpvStream;
  /** Other live events, shown in the "Also live" panel (up to 3). */
  others?: PpvStream[];
}

export function SportsHero({ stream, others = [] }: SportsHeroProps) {
  const live = isStreamLive(stream);
  const match = parseMatchup(stream.name);
  const viewers = Number(stream.viewers ?? 0);

  return (
    <section className="relative min-h-[62vh] w-full overflow-hidden md:min-h-[72vh]">
      <Image
        src={stream.poster}
        alt=""
        fill
        priority
        unoptimized
        className="object-cover object-center"
        style={{
          filter: 'saturate(1.1) contrast(1.05)',
          maskImage: 'linear-gradient(to bottom, black 0%, black 78%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 78%, transparent 100%)',
        }}
        sizes="100vw"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to right, #0B1220 0%, rgba(11,18,32,0.82) 26%, rgba(11,18,32,0.3) 52%, transparent 70%), linear-gradient(to top, #0B1220 0%, transparent 40%)',
        }}
      />

      <div className="relative mx-auto flex min-h-[62vh] max-w-7xl flex-col justify-end gap-10 px-4 pb-14 pt-32 sm:px-6 md:min-h-[72vh] lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl [text-shadow:0_1px_14px_rgba(0,0,0,0.55)]">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            {live ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-red-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-lg">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
                </span>
                LIVE NOW
              </span>
            ) : (
              <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-accent">
                Up next
                {stream.starts_at > 0 && (
                  <span className="text-ink-1">
                    · <EventCountdown startsAt={stream.starts_at} />
                  </span>
                )}
              </span>
            )}
            <span className="glass rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-1">
              {stream.category_name}
            </span>
            {live && viewers > 0 && (
              <span className="glass rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-1">
                {viewers.toLocaleString('en-US')} watching
              </span>
            )}
          </div>

          {match ? (
            <h2 className="font-display text-5xl font-bold leading-[0.95] tracking-tight text-white md:text-7xl">
              <span className="block">{match[0]}</span>
              <span className="my-2 flex items-center gap-3 text-xl font-semibold text-accent md:text-2xl">
                <span className="h-px w-10 bg-accent/60" />
                vs
                <span className="h-px w-24 bg-accent/60" />
              </span>
              <span className="block">{match[1]}</span>
            </h2>
          ) : (
            <h2 className="font-display text-4xl font-bold leading-[1.02] tracking-tight text-white md:text-6xl">
              {stream.name}
            </h2>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={sportsWatchHref(stream.id)}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-7 py-3.5 text-sm font-semibold text-[#0A1F2B] transition hover:bg-accent-hover hover:shadow-glow-lg active:scale-95"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
              {live ? 'Watch live' : 'View event'}
            </Link>
            <a
              href="#events"
              className="glass inline-flex items-center rounded-xl px-7 py-3.5 text-sm font-medium text-ink-1 transition hover:bg-white/15 active:scale-95"
            >
              Browse all events
            </a>
          </div>
        </div>

        {others.length > 0 && (
          <aside className="glass hidden w-full max-w-sm shrink-0 rounded-3xl p-4 lg:block" aria-label="Also live">
            <p className="mb-3 flex items-center gap-2 px-1 font-display text-lg font-bold text-ink-1">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
              </span>
              Also live
            </p>
            <ul className="space-y-2">
              {others.map((o) => (
                <li key={o.id}>
                  <Link
                    href={sportsWatchHref(o.id)}
                    className="group flex items-center gap-3 rounded-2xl p-2 transition hover:bg-white/[0.08]"
                  >
                    <span className="relative h-14 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-card">
                      <Image src={o.poster} alt="" fill unoptimized sizes="96px" className="object-cover" />
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-sm font-medium text-ink-1 transition group-hover:text-accent">
                        {o.name}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-ink-3">
                        {o.category_name}
                        {Number(o.viewers ?? 0) > 0 && ` · ${Number(o.viewers).toLocaleString('en-US')} watching`}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </section>
  );
}
