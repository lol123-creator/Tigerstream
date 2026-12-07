'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { fxAllowed, hasHover } from '@/lib/fx';
import { getAudioContext, playClawSound } from '@/lib/clawSound';
import { recordVisit } from '@/lib/achievements';

export const UI_SOUNDS_KEY = 'tigerstream:ui-sounds';

/** Glass panels light up under the cursor. */
function useGlassSpotlight() {
  useEffect(() => {
    if (!fxAllowed() || !hasHover()) return;
    let raf = 0;
    let last: HTMLElement | null = null;
    let ev: PointerEvent | null = null;

    const update = () => {
      raf = 0;
      if (!ev) return;
      const el = (ev.target as Element | null)?.closest?.('.glass, .glass-strong') as HTMLElement | null;
      if (last && last !== el) {
        last.style.removeProperty('--mx');
        last.style.removeProperty('--my');
      }
      if (el) {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${ev.clientX - r.left}px`);
        el.style.setProperty('--my', `${ev.clientY - r.top}px`);
      }
      last = el;
    };
    const onMove = (e: PointerEvent) => {
      ev = e;
      if (!raf) raf = requestAnimationFrame(update);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
}

/** Optional quiet "tick" on buttons and links (off by default; Settings turns it on). */
function useUiSounds() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      let on = false;
      try {
        on = localStorage.getItem(UI_SOUNDS_KEY) === '1';
      } catch {
        // storage unavailable
      }
      if (!on) return;
      const t = (e.target as Element | null)?.closest?.('a, button, [role="tab"], [role="switch"]');
      if (!t) return;
      const ctx = getAudioContext();
      if (!ctx) return;
      void ctx.resume();
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(1250, now);
      o.frequency.exponentialRampToValueAtTime(620, now + 0.05);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.05, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      o.connect(g).connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.08);
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);
}

const CLAW = 'M80 -10 Q50 48 24 110 Q64 48 80 -10 Z';
const CLAW_CENTER = 'M80 -10 Q56 48 24 110';

/** Type "tiger" anywhere (outside a text box) for a surprise. */
function ClawEasterEgg() {
  const [show, setShow] = useState(0);
  const buf = useRef('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      buf.current = (buf.current + e.key.toLowerCase()).slice(-5);
      if (buf.current === 'tiger') {
        buf.current = '';
        setShow((n) => n + 1);
        const ctx = getAudioContext();
        if (ctx) {
          void ctx.resume().then(() => playClawSound(ctx));
        }
        window.setTimeout(() => setShow(0), 2100);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!show) return null;
  return (
    <div key={show} className="pointer-events-none fixed inset-0 z-[950]" style={{ animation: 'tsShake 0.4s ease-out 0.4s both' }}>
      <style>{`
        @keyframes eeDraw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
        @keyframes eeOut { 0%, 55% { opacity: 1; } 100% { opacity: 0; } }
        @keyframes eeFlash { 0% { opacity: 0; } 15% { opacity: .5; } 100% { opacity: 0; } }
      `}</style>
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" style={{ animation: 'eeOut 2s ease-out both' }} aria-hidden="true">
        <defs>
          {[0, 1, 2].map((i) => (
            <mask key={i} id={`eeM${i}`} maskUnits="userSpaceOnUse" x="-40" y="-30" width="180" height="170">
              <path d={CLAW_CENTER} transform={`translate(${[-20, 0, 20][i]} ${[6, 0, -4][i]})`} fill="none" stroke="#fff" strokeWidth="16" strokeLinecap="round" pathLength={1} strokeDasharray={1} style={{ animation: `eeDraw 0.24s cubic-bezier(.2,.7,.2,1) ${i * 0.115}s both` }} />
            </mask>
          ))}
        </defs>
        {[0, 1, 2].map((i) => (
          <g key={i} mask={`url(#eeM${i})`}>
            <path d={CLAW} transform={`translate(${[-20, 0, 20][i]} ${[6, 0, -4][i]})`} fill="rgb(var(--accent-rgb))" style={{ filter: 'drop-shadow(0 0 1.6px rgb(var(--accent-rgb)))' }} />
          </g>
        ))}
      </svg>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 55% at 50% 50%, #fff, rgb(var(--accent-rgb) / 0.5) 45%, transparent 75%)', animation: 'eeFlash 0.5s ease-out 0.4s both' }} />
    </div>
  );
}

/** A quick claw-slash wipe when you move to a different section. */
function PageTransition() {
  const pathname = usePathname();
  const prevSection = useRef<string | null>(null);
  const [run, setRun] = useState(0);

  useEffect(() => {
    const section = pathname.split('/')[1] ?? '';
    if (prevSection.current !== null && prevSection.current !== section && fxAllowed()) {
      setRun((n) => n + 1);
      const t = window.setTimeout(() => setRun(0), 700);
      prevSection.current = section;
      return () => clearTimeout(t);
    }
    prevSection.current = section;
  }, [pathname]);

  if (!run) return null;
  return (
    <div key={run} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[800] overflow-hidden" data-lite-hide="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="absolute -inset-y-10 w-[34vw]"
          style={{
            left: `${-40 + i * 6}vw`,
            transform: 'skewX(-18deg)',
            background:
              i === 1
                ? 'linear-gradient(90deg, transparent, rgba(255,255,255,0.75), transparent)'
                : 'linear-gradient(90deg, transparent, rgb(var(--accent-rgb) / 0.85), transparent)',
            filter: 'blur(1px)',
            animation: `fxSlash 0.55s cubic-bezier(.4,.1,.2,1) ${i * 0.07}s both`,
          }}
        />
      ))}
    </div>
  );
}

/** Logs the day and section for streaks and badges. */
function useVisitRecorder() {
  const pathname = usePathname();
  useEffect(() => {
    recordVisit(pathname.split('/')[1] || 'home');
  }, [pathname]);
}

export function Fx() {
  useGlassSpotlight();
  useUiSounds();
  useVisitRecorder();
  return (
    <>
      <PageTransition />
      <ClawEasterEgg />
    </>
  );
}
