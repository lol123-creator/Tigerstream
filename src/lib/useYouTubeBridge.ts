'use client';

import { useCallback, useEffect, useRef } from 'react';

interface BridgeOptions {
  /** -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued */
  onState?: (state: number) => void;
  /** 2 bad id, 5 html5 error, 100 removed, 101/150 embedding disabled */
  onError?: (code: number) => void;
}

/**
 * Talks to a YouTube embed through postMessage (needs enablejsapi=1 on the
 * iframe URL) without loading the full IFrame API script. Lets us notice
 * "video unavailable" / "embedding disabled" and when playback starts or
 * ends, and send commands like mute / unmute.
 */
export function useYouTubeBridge(options: BridgeOptions = {}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const opts = useRef(options);
  opts.current = options;

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow) return;
      let data: unknown = e.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== 'object') return;
      const d = data as { event?: string; info?: unknown };
      if (d.event === 'onStateChange') opts.current.onState?.(Number(d.info));
      else if (d.event === 'onError') opts.current.onError?.(Number(d.info));
      else if (d.event === 'infoDelivery') {
        const state = (d.info as { playerState?: number } | undefined)?.playerState;
        if (typeof state === 'number') opts.current.onState?.(state);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  /** Call from the iframe's onLoad to start receiving events. */
  const onLoad = useCallback(() => {
    ref.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
      '*',
    );
  }, []);

  const command = useCallback((func: string, args: unknown[] = []) => {
    ref.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  }, []);

  return { ref, onLoad, command };
}
