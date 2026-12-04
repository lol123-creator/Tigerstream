'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { getSignedInUserId } from '@/lib/cloud-sync';
import { getPinStatus } from '@/lib/pin-client';
import { PinModal } from '@/components/PinModal';
import { LiteModeToggle } from '@/components/LiteModeToggle';
import { PersonalizeCard } from '@/components/settings/PersonalizeCard';
import {
  SUBTITLE_LANGUAGES,
  avatarPreset,
  getActiveProfileId,
  getCachedProfiles,
  setProfileSubtitleLang,
  type Profile,
} from '@/lib/profiles';
import { loadProgressStore } from '@/lib/watch-progress';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6 rounded-2xl border border-glass-border bg-white/[0.03] p-5">
      <h2 className="mb-4 text-sm font-semibold tracking-wide text-ink-3">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subtitleLang, setSubtitleLang] = useState('English');
  const [hasPin, setHasPin] = useState(false);
  const [pinMode, setPinMode] = useState<'create' | 'change' | null>(null);
  const [historyCount, setHistoryCount] = useState(0);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));

    const id = getActiveProfileId();
    const p = getCachedProfiles().find((x) => x.id === id) ?? null;
    setProfile(p);
    setSubtitleLang(p?.subtitleLang ?? 'English');

    if (getSignedInUserId()) getPinStatus().then(setHasPin);
    setHistoryCount(Object.keys(loadProgressStore()).length);
  }, []);

  const flash = (msg: string) => {
    setSavedNote(msg);
    setTimeout(() => setSavedNote(null), 2500);
  };

  const changeSubtitle = async (lang: string) => {
    setSubtitleLang(lang);
    if (profile) {
      const ok = await setProfileSubtitleLang(profile.id, lang);
      flash(ok ? 'Subtitle preference saved' : "Couldn't save that - try again");
    }
  };

  const clearHistory = () => {
    if (!window.confirm('Clear all watch history and Continue Watching for this profile? This can\'t be undone.')) return;
    const keys = Object.keys(localStorage).filter((k) => k.startsWith('peachifyProgress'));
    const active = getActiveProfileId();
    // Only this profile's bucket (or the guest bucket) - never other profiles'.
    keys
      .filter((k) => k === 'peachifyProgress' || (active && k === `peachifyProgress:${active}`))
      .forEach((k) => localStorage.removeItem(k));
    setHistoryCount(0);
    flash('History cleared');
  };

  const signedIn = !!email;
  const preset = profile ? avatarPreset(profile.avatar) : null;

  return (
    <div className="mx-auto max-w-2xl px-4 pb-16 pt-24 sm:px-6">
      <h1 className="font-display mb-1 text-4xl font-bold tracking-tight md:text-5xl">Settings</h1>
      <p className="mb-8 text-sm text-ink-3">Everything about how Tigerstream works for you, in one place.</p>

      <PersonalizeCard />

      {savedNote && (
        <p className="mb-4 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2 text-sm text-accent">{savedNote}</p>
      )}

      <Section title="Profile">
        {signedIn && profile && preset ? (
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl" style={{ backgroundColor: `${preset.color}33` }}>
                {preset.emoji}
              </div>
              <div>
                <p className="font-medium text-white">{profile.name}{profile.isKid && <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-[#0A1F2B]">Kids</span>}</p>
                <p className="text-xs text-ink-3">{email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                try { sessionStorage.removeItem('tigerstream:profile-selected'); } catch {}
                window.location.href = '/';
              }}
              className="rounded-full border border-glass-border bg-white/5 px-4 py-2 text-xs font-medium text-ink-2 transition hover:bg-white/10 hover:text-white"
            >
              Switch or edit profiles
            </button>
          </div>
        ) : (
          <p className="text-sm text-ink-3">
            You're browsing as a guest - your list and progress stay on this device only.{' '}
            <a href="/auth" className="text-accent hover:underline">Sign in</a> to create profiles and sync.
          </p>
        )}
      </Section>

      <Section title="Playback">
        <div>
          <label htmlFor="settings-subs" className="text-sm font-medium text-white">Preferred subtitles</label>
          <p className="mb-2 text-xs text-ink-3">Applies automatically on Peachify{signedIn ? ' for this profile' : ' (sign in to save per profile)'}.</p>
          <select
            id="settings-subs"
            value={subtitleLang}
            disabled={!profile}
            onChange={(e) => changeSubtitle(e.target.value)}
            className="w-full rounded-lg border border-glass-border bg-surface px-3 py-2 text-sm text-white outline-none focus:border-accent/50 disabled:opacity-50"
          >
            {SUBTITLE_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
      </Section>

      <Section title="Performance">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-white">Lite Mode</p>
            <p className="text-xs text-ink-3">Turns off animations, blur and video previews for slower devices.</p>
          </div>
          <LiteModeToggle />
        </div>
      </Section>

      {signedIn && (
        <Section title="Security">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-white">Account PIN</p>
              <p className="text-xs text-ink-3">
                {hasPin ? 'Required to edit profiles or leave a Kids Profile.' : 'Not set - Kids Profiles aren\'t locked down yet.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPinMode(hasPin ? 'change' : 'create')}
              className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-[#0A1F2B] transition hover:bg-accent-hover"
            >
              {hasPin ? 'Change PIN' : 'Set PIN'}
            </button>
          </div>
        </Section>
      )}

      <Section title="Your data">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-white">Watch history</p>
            <p className="text-xs text-ink-3">{historyCount} title{historyCount === 1 ? '' : 's'} saved on this device for this profile.</p>
          </div>
          <button
            type="button"
            disabled={historyCount === 0}
            onClick={clearHistory}
            className="rounded-full border border-red-500/30 px-4 py-2 text-xs font-medium text-red-300 transition hover:bg-red-500/10 disabled:opacity-40"
          >
            Clear history
          </button>
        </div>
      </Section>

      {signedIn && (
        <form action="/auth/sign-out" method="POST">
          <button type="submit" className="w-full rounded-xl border border-glass-border px-4 py-3 text-sm font-medium text-ink-2 transition hover:bg-white/5 hover:text-white">
            Sign out
          </button>
        </form>
      )}

      {pinMode && (
        <PinModal
          mode={pinMode}
          onSuccess={() => { setHasPin(true); setPinMode(null); flash('PIN saved'); }}
          onCancel={() => setPinMode(null)}
        />
      )}
    </div>
  );
}
