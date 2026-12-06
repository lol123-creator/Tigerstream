
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { tmdbImage } from "@/lib/tmdb-images";
import type { MediaItem } from "@/types/media";
import { watchMovieHref, watchTvHref } from "@/lib/routes";
import { TrailerModal } from "@/components/TrailerModal";
import { BackButton } from "@/components/BackButton";
import { useYouTubeBridge } from "@/lib/useYouTubeBridge";
import { fxAllowed, posterTint } from "@/lib/fx";

interface DetailHeroProps {
  item: MediaItem;
  playLabel?: string;
  playHref?: string;
  disablePlay?: boolean;
}

const PLACEHOLDER = "https://placehold.co/1280x720/1a1a20/666?text=No+Image";
const PLACEHOLDER_POSTER = "https://placehold.co/500x750/1a1a20/666?text=No+Image";

export function DetailHero({
  item,
  playLabel = "Play",
  playHref,
  disablePlay = false,
}: DetailHeroProps) {
  const defaultPlay =
    item.type === "movie"
      ? watchMovieHref(item.id)
      : watchTvHref(item.id, 1, item.seasons[0]?.episodes[0]?.episode ?? 1);

  const finalHref = playHref ?? defaultPlay;
  const isDisabled = disablePlay || !finalHref;
  const trailerKey = "trailer_key" in item ? item.trailer_key : undefined;
  const videos =
    "videos" in item && item.videos && item.videos.length > 0
      ? item.videos
      : trailerKey
        ? [{ key: trailerKey, name: "Trailer", type: "Trailer", official: false }]
        : [];
  const [showTrailer, setShowTrailer] = useState(false);

  // Netflix-style ambient trailer: after a short pause a muted, looping
  // trailer fades in over the backdrop - but only when it will actually
  // play (not Lite Mode, Data Saver or reduced motion) and only once
  // YouTube confirms playback started, so a blocked embed never shows a
  // black box.
  const [tint, setTint] = useState<string | null>(null);
  useEffect(() => {
    if (!item.poster_path || !fxAllowed()) return;
    let alive = true;
    void posterTint(tmdbImage(item.poster_path, "w185")).then((c) => alive && setTint(c));
    return () => {
      alive = false;
    };
  }, [item.poster_path]);

  const [ambientOn, setAmbientOn] = useState(false);
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const ambient = useYouTubeBridge({
    onState: (st) => {
      if (st === 1) setAmbientPlaying(true);
    },
    onError: () => {
      setAmbientOn(false);
      setAmbientPlaying(false);
    },
  });

  useEffect(() => {
    if (!trailerKey) return;
    const lite = document.documentElement.dataset.lite === "true";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (lite || reduced || saveData) return;
    const t = setTimeout(() => setAmbientOn(true), 2500);
    return () => clearTimeout(t);
  }, [trailerKey]);

  // Both images fall back to a placeholder on load failure - a stale
  // TMDB path, CDN hiccup, or missing artwork - instead of leaving a
  // broken icon with no background behind it.
  const [backdropSrc, setBackdropSrc] = useState(() =>
    tmdbImage(item.backdrop_path, "original"),
  );
  const [posterSrc, setPosterSrc] = useState(() =>
    tmdbImage(item.poster_path, "w500"),
  );

  return (
    <section
      // min-height instead of a fixed height: a fixed h-[…] + overflow-
      // hidden was clipping the title/poster whenever the content
      // needed more room than that fixed height allowed (a two-line
      // title, a short viewport, etc). min-height guarantees a floor
      // but lets the section grow to fit its content instead of
      // cutting it off.
      className="relative min-h-[52vh] overflow-hidden bg-surface pt-16 sm:min-h-[60vh] md:min-h-[70vh]"
    >
      <Image
        src={backdropSrc}
        alt=""
        fill
        className="object-cover object-top"
        style={{
          filter: 'saturate(1.1) contrast(1.05)',
          // Fades the bottom ~22% to transparent so the image blends
          // into the section instead of ending in a hard rectangular
          // edge - the surface-card tone behind it is close enough to
          // the page gradient's dark end that this reads as a real
          // blend rather than a visible seam.
          maskImage: 'linear-gradient(to bottom, black 0%, black 72%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 72%, transparent 100%)',
        }}
        priority
        sizes="100vw"
        onError={() => setBackdropSrc(PLACEHOLDER)}
      />

      {tint && (
        <div
          aria-hidden="true"
          data-lite-hide="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
          style={{ background: `radial-gradient(75% 95% at 12% 100%, rgb(${tint} / 0.42), transparent 70%), radial-gradient(50% 60% at 95% 0%, rgb(${tint} / 0.2), transparent 70%)` }}
        />
      )}

      {ambientOn && trailerKey && !showTrailer && (
        <div
          className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-1000 ${
            ambientPlaying ? "opacity-100" : "opacity-0"
          }`}
          style={{
            maskImage: "linear-gradient(to bottom, black 0%, black 72%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 72%, transparent 100%)",
          }}
          data-lite-hide="true"
        >
          <iframe
            ref={ambient.ref}
            onLoad={ambient.onLoad}
            title=""
            aria-hidden="true"
            tabIndex={-1}
            src={`https://www.youtube-nocookie.com/embed/${trailerKey}?autoplay=1&mute=1&controls=0&modestbranding=1&loop=1&playlist=${trailerKey}&playsinline=1&rel=0&iv_load_policy=3&disablekb=1&enablejsapi=1`}
            allow="autoplay; encrypted-media"
            className="absolute left-1/2 top-1/2 h-[56.25vw] min-h-full w-full min-w-[177.78vh] -translate-x-1/2 -translate-y-1/2 scale-[1.15]"
          />
        </div>
      )}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to top, #0B1220 0%, rgba(11,18,32,0.55) 28%, rgba(11,18,32,0.1) 55%, transparent 75%)',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-surface/50 via-transparent to-transparent" />
      {/* Extra scrim right under the nav so the Back button and top of
          the title stay legible against busy backdrop art. */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/50 to-transparent" />

      {/* Back button now overlays the hero directly (full-bleed image
          starting at the true top of the page, matching how the
          homepage Hero behaves) instead of sitting in its own block
          above the hero, which was the dark empty band between the
          nav and the image. */}
      <div className="relative px-4 pt-4 sm:px-6">
        <BackButton />
      </div>

      <div className="relative mx-auto flex min-h-[calc(52vh-4rem)] max-w-7xl flex-wrap items-end gap-6 px-4 pb-12 pt-10 sm:min-h-[calc(60vh-4rem)] sm:px-6 md:min-h-[calc(70vh-4rem)] md:gap-10">
        <div className="relative hidden h-64 w-44 shrink-0 overflow-hidden rounded-2xl ring-1 ring-glass-border shadow-2xl sm:block md:h-80 md:w-52">
          <Image
            src={posterSrc}
            alt={item.title}
            fill
            className="object-cover"
            sizes="208px"
            onError={() => setPosterSrc(PLACEHOLDER_POSTER)}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-end [text-shadow:0_1px_14px_rgba(0,0,0,0.55)]">
          <h1 className="font-display text-4xl font-bold tracking-tight text-white md:text-6xl">
            {item.title}
          </h1>
          {"tagline" in item && item.tagline && (
            <p className="mt-1 text-ink-2 italic">{item.tagline}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-3">
            <span className="text-accent font-medium">
              ★ {item.vote_average.toFixed(1)}
            </span>
            {"certification" in item && item.certification && (
              <span
                className="rounded-md border border-white/40 px-1.5 py-0.5 text-xs font-semibold text-ink-1"
                title="Age rating"
              >
                {item.certification}
              </span>
            )}
            {item.genres.map((g) => (
              <span key={g}>{g}</span>
            ))}
            {item.type === "movie" ? (
              <span>{item.runtime} min</span>
            ) : (
              <span>
                {item.seasons.length} season
                {item.seasons.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-2 md:text-base">
            {item.overview}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {isDisabled ? (
              <div className="inline-flex w-fit items-center gap-2 rounded-xl bg-accent/50 px-8 py-3 font-semibold text-[#0A1F2B]/70 cursor-not-allowed">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
                {playLabel}
              </div>
            ) : (
              <Link
                href={finalHref}
                className="inline-flex w-fit items-center gap-2 rounded-xl bg-accent px-8 py-3 font-semibold text-[#0A1F2B] transition hover:bg-accent-hover"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
                {playLabel}
              </Link>
            )}
            {videos.length > 0 && (
              <button
                onClick={() => setShowTrailer(true)}
                className="inline-flex w-fit items-center gap-2 glass rounded-xl px-6 py-3 font-semibold text-white transition hover:bg-white/15"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m22 8-6 4 6 4V8Z" />
                  <rect x="2" y="6" width="14" height="12" rx="2" />
                </svg>
                Watch Trailer
                {videos.length > 1 && (
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs font-semibold">{videos.length}</span>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {showTrailer && (
        <TrailerModal videos={videos} title={item.title} onClose={() => setShowTrailer(false)} />
      )}

      {ambientOn && ambientPlaying && !showTrailer && (
        <button
          type="button"
          onClick={() => {
            const next = !muted;
            setMuted(next);
            ambient.command(next ? "mute" : "unMute");
          }}
          aria-label={muted ? "Turn trailer sound on" : "Turn trailer sound off"}
          className="glass absolute bottom-6 right-4 z-20 flex h-11 w-11 items-center justify-center rounded-full text-ink-1 transition hover:bg-white/15 sm:right-8"
          data-lite-hide="true"
        >
          {muted ? "🔇" : "🔊"}
        </button>
      )}
    </section>
  );
}
