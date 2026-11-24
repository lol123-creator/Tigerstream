"use client"

import { useEffect, useMemo, useRef, useState } from 'react'
import type { PeachifyProgressStore } from '@/peachify'
import {
  loadProgressStore,
  recordFromMediaData,
  recordTimeupdate,
} from '@/lib/watch-progress'

/**
 * VideasyPlayer - embeds the new Videasy player (videasy.xyz).
 *
 * URL format, per https://videasy.xyz/videasy-api:
 *   Movie: https://videasy.xyz/embed/movie/{tmdbId}
 *   TV:    https://videasy.xyz/embed/tv/{tmdbId}/{season}/{episode}
 *
 * That page documents the URL format only - no resume, autoplay or
 * next-episode options, and no postMessage events. So this embed gets
 * a plain URL (nothing undocumented is appended), and progress saving
 * is best-effort: if the player does post progress messages the
 * listener below picks them up in either known shape (MEDIA_DATA or
 * PLAYER_EVENT), otherwise nothing is saved for this player. Resume
 * is not possible without a documented start-time option.
 */
const ORIGIN = 'https://videasy.xyz'
const PUSH_INTERVAL_MS = 8000

export function VideasyPlayer({
  type,
  mediaId,
  season,
  episode,
  title,
  posterPath,
  onMediaData,
}: {
  type: 'movie' | 'tv'
  mediaId: string | number
  season?: number
  episode?: number
  title?: string
  posterPath?: string
  // Accepted so WatchLayout's props stay uniform across players; the
  // new Videasy embed documents no autoplay/resume option to map them to.
  autoPlay?: boolean
  autoResume?: boolean
  onMediaData?: (store: PeachifyProgressStore) => void
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [showControls, setShowControls] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const lastPushRef = useRef(0)

  const resetHideTimer = () => {
    setShowControls(true)
    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
    hideTimeoutRef.current = setTimeout(() => {
      if (!isFullscreen) setShowControls(false)
    }, 3000)
  }

  const embedUrl = useMemo(
    () =>
      type === 'movie'
        ? `${ORIGIN}/embed/movie/${mediaId}`
        : `${ORIGIN}/embed/tv/${mediaId}/${season ?? 1}/${episode ?? 1}`,
    [type, mediaId, season, episode],
  )

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      // Accept messages from the iframe's own window, or from the
      // documented origin - the player may post from a nested frame.
      const fromOurFrame = event.source === iframeRef.current?.contentWindow
      if (!fromOurFrame && event.origin !== ORIGIN) return

      if (event.data?.type === 'MEDIA_DATA') {
        try {
          const merged = recordFromMediaData(event.data.data)
          onMediaData?.(merged)
        } catch {
          // Corrupt payload - ignore rather than risk clobbering storage.
        }
        return
      }

      if (event.data?.type === 'PLAYER_EVENT') {
        const p = event.data.data
        if (!p) return
        if (p.event !== 'timeupdate' && p.event !== 'pause' && p.event !== 'ended') return
        if (p.tmdbId == null) return
        if (p.mediaType !== 'movie' && p.mediaType !== 'tv') return
        if (!Number.isFinite(p.currentTime) || !Number.isFinite(p.duration)) return

        recordTimeupdate({
          type: p.mediaType,
          id: p.tmdbId,
          currentTime: p.currentTime,
          duration: p.duration,
          season: p.season,
          episode: p.episode,
          title,
          poster_path: posterPath,
        })

        const now = Date.now()
        if (p.event !== 'timeupdate' || now - lastPushRef.current >= PUSH_INTERVAL_MS) {
          lastPushRef.current = now
          import('@/lib/cloud-sync')
            .then((m) => m.pushProgressSnapshot())
            .catch(() => {})
        }

        onMediaData?.(loadProgressStore())
      }
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [onMediaData, title, posterPath])

  useEffect(() => {
    const handleFsChange = () => {
      const fullscreen = !!document.fullscreenElement
      setIsFullscreen(fullscreen)
      if (fullscreen) setShowControls(true)
    }
    const handleVisibility = () => {
      if (!document.hidden) setShowControls(true)
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange)
      document.removeEventListener('visibilitychange', handleVisibility)
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
    }
  }, [])

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setShowControls(true)
        setIsFullscreen(false)
      }
    }
    window.addEventListener('pageshow', handlePageShow)
    return () => window.removeEventListener('pageshow', handlePageShow)
  }, [])

  const containerClass = isFullscreen
    ? 'fixed inset-0 w-screen h-screen bg-black z-20 flex items-center justify-center'
    : 'relative w-full pt-[56.25%] overflow-hidden rounded-xl bg-black'

  return (
    <div
      ref={containerRef}
      className={containerClass}
      onMouseMove={resetHideTimer}
      onTouchStart={resetHideTimer}
    >
      {(showControls || isFullscreen) && (
        <button
          type="button"
          onClick={() => {
            if (document.fullscreenElement) {
              document.exitFullscreen()
            } else if (containerRef.current && containerRef.current.requestFullscreen) {
              containerRef.current.requestFullscreen()
            }
          }}
          className="absolute top-2 right-2 z-10 rounded bg-black/50 px-2 py-1 text-sm text-white hover:bg-black/70"
          aria-label="Enter fullscreen"
        >
          ⛶
        </button>
      )}
      <iframe
        ref={iframeRef}
        src={embedUrl}
        title={title || 'Video player'}
        className="absolute top-0 left-0 w-full h-full border-0"
        allowFullScreen
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        referrerPolicy="origin"
      />
    </div>
  )
}

