'use client';

import { useCallback, useEffect, useState } from 'react';
import { INSTALL_READY_EVENT } from '@/components/PwaRegister';
import { TV_EVENT, TV_KEY } from '@/components/TvMode';

const ACCENT_KEY = 'tigerstream:accent-rgb';
const SOUND_KEY = 'tigerstream:splash-sound';
const UI_SOUNDS_KEY = 'tigerstream:ui-sounds';
const INTRO_SESSION_KEY = 'tigerstream:intro-shown';

const ACCENTS = [
  { name: 'Sky', rgb: '127 184 217', hover: '95 160 199', css: '#7FB8D9' },
  { name: 'Mint', rgb: '45 212 191', hover: '20 184 166', css: '#2DD4BF' },
  { name: 'Violet', rgb: '139 124 255', hover: '112 96 240', css: '#8B7CFF' },
  { name: 'Rose', rgb: '255 79 160', hover: '235 50 135', css: '#FF4FA0' },
  { name: 'Amber', rgb: '245 181 68', hover: '222 156 40', css: '#F5B544' },
  { name: 'Coral', rgb: '255 98 56', hover: '232 72 32', css: '#FF6238' },
];

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors ${
        on ? 'border-accent bg-accent/30' : 'border-glass-border bg-white/10'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full transition-all ${
          on ? 'left-[1.4rem] bg-accent' : 'left-0.5 bg-ink-3'
        }`}
      />
    </button>
  );
}

/** Settings card for the look-and-feel options: accent colour, TV mode, intro, install. */
export function PersonalizeCard() {
  const [accent, setAccent] = useState('Sky');
  const [tv, setTv] = useState(false);
  const [sound, setSound] = useState(true);
  const [uiSounds, setUiSounds] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(ACCENT_KEY) || 'null') as [string, string, string] | null;
      if (saved?.[2]) setAccent(saved[2]);
      setTv(localStorage.getItem(TV_KEY) === '1');
      setSound(localStorage.getItem(SOUND_KEY) !== '0');
      setUiSounds(localStorage.getItem(UI_SOUNDS_KEY) === '1');
    } catch {
      // defaults
    }
    const check = () => setCanInstall(Boolean(window.__tsInstallPrompt));
    check();
    window.addEventListener(INSTALL_READY_EVENT, check);
    return () => window.removeEventListener(INSTALL_READY_EVENT, check);
  }, []);

  const chooseAccent = useCallback((a: (typeof ACCENTS)[number]) => {
    setAccent(a.name);
    const root = document.documentElement;
    if (a.name === 'Sky') {
      root.style.removeProperty('--accent-rgb');
      root.style.removeProperty('--accent-hover-rgb');
    } else {
      root.style.setProperty('--accent-rgb', a.rgb);
      root.style.setProperty('--accent-hover-rgb', a.hover);
    }
    try {
      if (a.name === 'Sky') localStorage.removeItem(ACCENT_KEY);
      else localStorage.setItem(ACCENT_KEY, JSON.stringify([a.rgb, a.hover, a.name]));
    } catch {
      // ignore
    }
  }, []);

  const setTvMode = (v: boolean) => {
    setTv(v);
    try {
      localStorage.setItem(TV_KEY, v ? '1' : '0');
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event(TV_EVENT));
  };

  const setSoundPref = (v: boolean) => {
    setSound(v);
    try {
      localStorage.setItem(SOUND_KEY, v ? '1' : '0');
    } catch {
      // ignore
    }
  };

  const setUiSoundsPref = (v: boolean) => {
    setUiSounds(v);
    try {
      localStorage.setItem(UI_SOUNDS_KEY, v ? '1' : '0');
    } catch {
      // ignore
    }
  };

  const install = async () => {
    const p = window.__tsInstallPrompt;
    if (!p) return;
    await p.prompt();
    window.__tsInstallPrompt = null;
    setCanInstall(false);
  };

  const replayIntro = () => {
    try {
      sessionStorage.removeItem(INTRO_SESSION_KEY);
    } catch {
      // ignore
    }
    window.location.href = '/';
  };

  return (
    <section className="mb-6 rounded-2xl border border-glass-border bg-white/[0.03] p-5">
      <h2 className="mb-4 text-sm font-semibold tracking-wide text-ink-3">Look and feel</h2>

      <div className="space-y-6">
        <div>
          <p className="text-sm font-medium text-ink-1">Accent colour</p>
          <p className="mb-3 text-xs text-ink-3">
            Used on the home page and your library. Movies, TV, Sports, Anime and Genres keep their own colours.
          </p>
          <div className="flex flex-wrap gap-3">
            {ACCENTS.map((a) => (
              <button
                key={a.name}
                type="button"
                onClick={() => chooseAccent(a)}
                aria-label={a.name}
                aria-pressed={accent === a.name}
                title={a.name}
                className={`h-10 w-10 rounded-full ring-2 ring-offset-2 ring-offset-surface transition-transform hover:scale-110 ${
                  accent === a.name ? 'ring-white' : 'ring-transparent'
                }`}
                style={{ background: a.css }}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-ink-1">TV mode</p>
            <p className="text-xs text-ink-3">Big focus rings and arrow-key navigation, for remotes and consoles.</p>
          </div>
          <Toggle on={tv} onChange={setTvMode} label="TV mode" />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-ink-1">Intro sound</p>
            <p className="text-xs text-ink-3">The claw sound when the site opens.</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={replayIntro}
              className="rounded-full border border-glass-border px-3 py-1.5 text-xs font-medium text-ink-2 transition hover:border-accent/50 hover:text-accent"
            >
              Replay intro
            </button>
            <Toggle on={sound} onChange={setSoundPref} label="Intro sound" />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-ink-1">Interface sounds</p>
            <p className="text-xs text-ink-3">A very quiet tick when you tap buttons and links.</p>
          </div>
          <Toggle on={uiSounds} onChange={setUiSoundsPref} label="Interface sounds" />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-ink-1">Install the app</p>
            <p className="text-xs text-ink-3">
              {canInstall
                ? 'Add TigerStream to your home screen or desktop.'
                : 'On iPhone use Share → Add to Home Screen. Chrome and Edge show an install button here when available.'}
            </p>
          </div>
          {canInstall && (
            <button
              type="button"
              onClick={() => void install()}
              className="shrink-0 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-[#0A1F2B] transition hover:bg-accent-hover"
            >
              Install
            </button>
          )}
        </div>
        {note && <p className="text-xs text-accent">{note}</p>}
      </div>
    </section>
  );
}
