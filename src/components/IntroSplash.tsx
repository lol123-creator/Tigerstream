'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Logo } from '@/components/Logo';
import { getAudioContext, playClawSound } from '@/lib/clawSound';
import { bootDone } from '@/lib/boot';

const SESSION_KEY = 'tigerstream:intro-shown';
const LITE_KEY = 'tigerstream:lite-mode';
export const SPLASH_SOUND_KEY = 'tigerstream:splash-sound';

const LEAVE_AT = 2500;
const DONE_AT = 2900;

/** One tapered claw mark (same shape as the logo's), as a filled path. */
const CLAW = 'M80 -10 Q50 48 24 110 Q64 48 80 -10 Z';
const CLAW_CENTER = 'M80 -10 Q56 48 24 110';
const CLAWS = [
  { dx: -20, dy: 6, delay: 0 },
  { dx: 0, dy: 0, delay: 0.115 },
  { dx: 20, dy: -4, delay: 0.23 },
];

/**
 * Full-screen intro, once per browser session: three claw slashes rip
 * across the screen with a matching synthesised sound, the screen shakes
 * on impact and the TigerStream logo lands through the scratches.
 *
 * Skipped for reduced motion and Lite Mode. Click, tap, Enter or Esc skips.
 * Browsers block sound until the visitor has interacted, so if audio is
 * locked we show a small "tap for sound" hint and play on the first tap.
 */
export function IntroSplash() {
  const [phase, setPhase] = useState<'hidden' | 'showing' | 'leaving'>('hidden');
  const [soundOn, setSoundOn] = useState(true);
  const [locked, setLocked] = useState(false);
  const played = useRef(false);
  const soundRef = useRef(true);

  const finish = useCallback(() => {
    setPhase('hidden');
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  const tryPlay = useCallback(async () => {
    if (played.current || !soundRef.current) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      if (ctx.state !== 'running') await ctx.resume();
    } catch {
      // still locked
    }
    if (ctx.state === 'running') {
      played.current = true;
      setLocked(false);
      playClawSound(ctx);
    } else {
      setLocked(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let already = false;
    try {
      already = Boolean(sessionStorage.getItem(SESSION_KEY));
    } catch {
      // treat as not shown
    }
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lite = false;
    try {
      lite = localStorage.getItem(LITE_KEY) === '1';
    } catch {
      // storage unavailable - treat as not lite mode
    }
    if (already || prefersReduced || lite) {
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // ignore
      }
      bootDone('splash');
      return;
    }

    let pref = true;
    try {
      pref = localStorage.getItem(SPLASH_SOUND_KEY) !== '0';
    } catch {
      // default on
    }
    soundRef.current = pref;
    setSoundOn(pref);
    setPhase('showing');
    void tryPlay();

    const leave = setTimeout(() => setPhase('leaving'), LEAVE_AT);
    const done = setTimeout(finish, DONE_AT);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
  }, [finish, tryPlay]);

  // The intro is on screen: it no longer needs the plain start-up cover.
  useEffect(() => {
    if (phase === 'showing') bootDone('splash');
  }, [phase]);

  // First interaction: unlock audio (and let Esc / Enter skip).
  useEffect(() => {
    if (phase === 'hidden') return;
    const unlock = () => void tryPlay();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') finish();
      else unlock();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', onKey);
    };
  }, [phase, tryPlay, finish]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundRef.current = next;
    try {
      localStorage.setItem(SPLASH_SOUND_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
    if (next) void tryPlay();
  };

  if (phase === 'hidden') return null;

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[999] overflow-hidden bg-[#05080f] transition-opacity duration-[400ms] ease-in-out"
      style={{ opacity: phase === 'leaving' ? 0 : 1 }}
      onClick={finish}
    >
      <style>{`
        @keyframes tsClawDraw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
        @keyframes tsClawFade { from { opacity: 1; } to { opacity: 0.28; } }
        @keyframes tsShake {
          0%,100% { transform: translate(0,0); }
          15% { transform: translate(-9px, 5px); }
          30% { transform: translate(8px, -6px); }
          45% { transform: translate(-6px, -4px); }
          60% { transform: translate(5px, 4px); }
          80% { transform: translate(-2px, 2px); }
        }
        @keyframes tsFlash { 0% { opacity: 0; } 12% { opacity: 0.75; } 100% { opacity: 0; } }
        @keyframes tsLogo {
          from { opacity: 0; transform: scale(1.35); filter: blur(10px); }
          to { opacity: 1; transform: scale(1); filter: blur(0); }
        }
        @keyframes tsGlow { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
        @keyframes tsHint { from { opacity: 0; } to { opacity: 1; } }
      `}</style>

      {/* Shaking stage */}
      <div
        className="absolute inset-0"
        style={{ animation: 'tsShake 0.38s ease-out 0.4s both' }}
      >
        {/* soft accent glow behind everything */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(45% 40% at 50% 50%, rgb(var(--accent-rgb) / 0.22), transparent 70%)',
            animation: 'tsGlow 2.4s ease-in-out infinite',
          }}
        />

        {/* The three claw marks */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
          style={{ animation: 'tsClawFade 0.5s ease-out 0.45s both' }}
        >
          <defs>
            <linearGradient id="tsClawGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="rgb(var(--accent-rgb))" />
              <stop offset="100%" stopColor="rgb(var(--accent-hover-rgb))" />
            </linearGradient>
            {CLAWS.map((c, i) => (
              <mask
                key={i}
                id={`tsClawMask${i}`}
                maskUnits="userSpaceOnUse"
                x="-40"
                y="-30"
                width="180"
                height="170"
              >
                <path
                  d={CLAW_CENTER}
                  transform={`translate(${c.dx} ${c.dy})`}
                  fill="none"
                  stroke="#fff"
                  strokeWidth="16"
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray={1}
                  style={{ animation: `tsClawDraw 0.24s cubic-bezier(.2,.7,.2,1) ${c.delay}s both` }}
                />
              </mask>
            ))}
          </defs>
          {CLAWS.map((c, i) => (
            <g key={i} mask={`url(#tsClawMask${i})`}>
              <path
                d={CLAW}
                transform={`translate(${c.dx} ${c.dy})`}
                fill="url(#tsClawGrad)"
                style={{ filter: 'drop-shadow(0 0 1.4px rgb(var(--accent-rgb)))' }}
              />
            </g>
          ))}
        </svg>

        {/* Logo lands through the scratches */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div style={{ animation: 'tsLogo 0.55s cubic-bezier(.2,.8,.2,1) 0.4s both' }}>
            <Logo className="text-4xl sm:text-6xl md:text-7xl" />
          </div>
        </div>
      </div>

      {/* Impact flash */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 55% at 50% 50%, #fff, rgb(var(--accent-rgb) / 0.6) 45%, transparent 75%)',
          animation: 'tsFlash 0.5s ease-out 0.4s both',
        }}
      />

      {/* Controls */}
      <div className="absolute right-4 top-4 flex items-center gap-2 sm:right-6 sm:top-6" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={toggleSound}
          aria-label={soundOn ? 'Mute intro sound' : 'Turn intro sound on'}
          className="glass flex h-10 w-10 items-center justify-center rounded-full text-base text-ink-1 transition hover:bg-white/15"
        >
          {soundOn ? '🔊' : '🔇'}
        </button>
        <button
          type="button"
          onClick={finish}
          className="glass h-10 rounded-full px-4 text-sm font-medium text-ink-2 transition hover:text-ink-1"
        >
          Skip
        </button>
      </div>

      {locked && soundOn && (
        <p
          className="glass absolute bottom-8 left-1/2 -translate-x-1/2 rounded-full px-4 py-2 text-sm text-ink-2"
          style={{ animation: 'tsHint 0.4s ease-out 0.6s both' }}
        >
          Tap anywhere for sound
        </p>
      )}
    </div>
  );
}
