'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { mergeCloudDataForProfile } from '@/lib/cloud-sync';
import { getPinStatus } from '@/lib/pin-client';
import { PinModal } from '@/components/PinModal';
import { AvatarPicker } from '@/components/profiles/AvatarPicker';
import { AvatarView } from '@/components/profiles/AvatarView';
import { useToast } from '@/components/ToastProvider';
import { bootDone } from '@/lib/boot';
import {
  AVATAR_PRESETS,
  SUBTITLE_LANGUAGES,
  createProfile,
  deleteProfile,
  fetchProfiles,
  getActiveProfileId,
  getCachedProfiles,
  renameProfile,
  restyleProfileDetailed,
  setActiveProfileId,
  setKidModeCookie,
  setProfileKidMode,
  setProfileSubtitleLang,
  type Profile,
} from '@/lib/profiles';

const SESSION_KEY = 'tigerstream:profile-selected';
const LITE_KEY = 'tigerstream:lite-mode';

type Status = 'checking' | 'hidden' | 'showing' | 'switching';
type PinRequest = { mode: 'verify' | 'create' | 'change'; onSuccess: () => void } | null;

/**
 * A Netflix/Apple TV-style profile picker shown once per browser
 * session, after the intro. Signed-in accounts get real, multiple
 * profiles here (add / rename / change avatar / delete / mark as a
 * kids' profile / set a preferred subtitle language) - continue
 * watching, favorites, and content filtering are all scoped to
 * whichever one is active. Guest browsing keeps its original single
 * "Guest" bucket, kept on this device only, same as before profiles
 * existed at all.
 *
 * PIN protection (once one's set on the account): required to open
 * any profile's editor, and required when switching AWAY FROM a kid
 * profile to a different one - closes the obvious loophole of a kid
 * just picking a different, unrestricted profile from this same
 * screen. Switching between kid profiles, or from a non-kid profile
 * TO a kid profile, never needs it. First time someone turns "Kids
 * Profile" on with no PIN set yet, they're prompted to create one
 * right then, since that's the moment it starts actually mattering.
 */
export function ProfileGate() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>('checking');
  const [uid, setUid] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [leaving, setLeaving] = useState(false);
  const [editing, setEditing] = useState<Profile | 'new' | null>(null);
  const [hasPin, setHasPin] = useState(false);
  const [pinRequest, setPinRequest] = useState<PinRequest>(null);
  const [loadingProfiles, setLoadingProfiles] = useState(false);

  // Tell the start-up cover as soon as the picker is up (or won't show).
  useEffect(() => {
    if (status === 'showing' || status === 'hidden') bootDone('gate');
  }, [status]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const alreadyChosen = sessionStorage.getItem(SESSION_KEY);
    let liteMode = false;
    try {
      liteMode = localStorage.getItem(LITE_KEY) === '1';
    } catch {
      // storage unavailable
    }

    const supabase = createClient();
    // getSession() reads the saved session on this device (no server round
    // trip), so the picker opens straight away instead of after a network check.
    supabase.auth.getSession().then(async ({ data }) => {
      const userId = data.session?.user?.id ?? null;
      setUid(userId);

      if (alreadyChosen) {
        setStatus('hidden');
        return;
      }
      if (liteMode) {
        sessionStorage.setItem(SESSION_KEY, '1');
        setStatus('hidden');
        return;
      }

      if (userId) {
        const cached = getCachedProfiles();
        if (cached.length) setProfiles(cached);
        setLoadingProfiles(cached.length === 0);
        setStatus('showing');
        try {
          const [fresh, pinStatus] = await Promise.all([fetchProfiles(userId), getPinStatus()]);
          setProfiles(fresh);
          setHasPin(pinStatus);
        } finally {
          setLoadingProfiles(false);
        }
        return;
      }
      setStatus('showing');
    });
  }, []);

  const withPinIfSet = (action: () => void) => {
    if (!hasPin) {
      action();
      return;
    }
    setPinRequest({ mode: 'verify', onSuccess: () => { setPinRequest(null); action(); } });
  };

  const chooseProfile = (profile: Profile) => {
    const currentId = getActiveProfileId();
    const current = profiles.find((p) => p.id === currentId);
    const leavingKidProfile = !!current?.isKid && profile.id !== currentId;

    const proceed = async () => {
      setActiveProfileId(profile.id);
      setKidModeCookie(!!profile.isKid);

      if (uid) {
        setStatus('switching');
        await mergeCloudDataForProfile(uid, profile.id);
        try {
          sessionStorage.setItem(SESSION_KEY, '1');
        } catch {
          // storage unavailable
        }
        window.location.reload();
        return;
      }
      dismiss();
    };

    if (leavingKidProfile) {
      withPinIfSet(proceed);
    } else {
      proceed();
    }
  };

  const dismiss = () => {
    setLeaving(true);
    setTimeout(() => {
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // storage unavailable - the gate just won't remember for next time
      }
      setStatus('hidden');
    }, 250);
  };

  if (status === 'hidden' || status === 'checking') return null;

  if (status === 'switching') {
    return (
      <div className="fixed inset-0 z-[500] flex flex-col items-center justify-center bg-surface px-4">
        <div className="pointer-events-none absolute inset-0 bg-ambient-glow" />
        <div className="relative h-10 w-10 animate-spin rounded-full border-2 border-glass-border border-t-accent" />
        <p className="relative mt-4 text-sm text-ink-3">Switching profile...</p>
      </div>
    );
  }

  return (
    <>
      {editing && (
        <ProfileEditor
          uid={uid}
          profile={editing === 'new' ? null : editing}
          hasPin={hasPin}
          onRequestCreatePin={(onSuccess) => setPinRequest({ mode: 'create', onSuccess })}
          onCancel={() => setEditing(null)}
          onSaved={(updated) => {
            setProfiles((prev) => {
              const exists = prev.some((p) => p.id === updated.id);
              return exists ? prev.map((p) => (p.id === updated.id ? updated : p)) : [...prev, updated];
            });
            setEditing(null);
          }}
          onDeleted={(id) => {
            setProfiles((prev) => prev.filter((p) => p.id !== id));
            setEditing(null);
          }}
        />
      )}

      {!editing && (
        <div
          className="fixed inset-0 z-[500] flex flex-col items-center justify-center bg-surface px-4 transition-opacity duration-250"
          style={{ opacity: leaving ? 0 : 1 }}
        >
          <div className="pointer-events-none absolute inset-0 bg-ambient-glow" />

          <h1 className="font-display relative text-2xl font-medium text-white sm:text-3xl">
            Who&apos;s watching?
          </h1>

          <div className="relative mt-10 flex flex-wrap items-start justify-center gap-6 sm:gap-8">
            {uid && loadingProfiles && (
              <div className="flex flex-col items-center gap-3" aria-label="Loading profiles">
                <div className="h-24 w-24 animate-pulse rounded-2xl bg-white/10 sm:h-28 sm:w-28" />
                <div className="h-3 w-16 animate-pulse rounded bg-white/10" />
              </div>
            )}
            {uid &&
              profiles.map((p) => {
                return (
                  <div key={p.id} className="group relative flex flex-col items-center gap-3">
                    <button
                      type="button"
                      onClick={() => chooseProfile(p)}
                      className="relative flex h-24 w-24 items-center justify-center rounded-2xl ring-2 ring-transparent transition group-hover:ring-white/40 sm:h-28 sm:w-28"
                    >
                      <AvatarView avatar={p.avatar} className="h-full w-full" rounded="rounded-2xl" />
                      {p.isKid && (
                        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-accent px-2 py-0.5 text-[9px] font-bold tracking-wide text-[#0A1F2B]">
                          Kids
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => withPinIfSet(() => setEditing(p))}
                      aria-label={`Edit ${p.name}`}
                      className="absolute -right-1 -top-1 hidden h-6 w-6 items-center justify-center rounded-full bg-black/70 text-ink-2 hover:text-white group-hover:flex"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                      </svg>
                    </button>
                    <span className="max-w-[7rem] truncate text-sm font-medium text-ink-1 group-hover:text-white">
                      {p.name}
                    </span>
                  </div>
                );
              })}

            {uid && !loadingProfiles && profiles.length < 5 && (
              <button
                type="button"
                onClick={() => setEditing('new')}
                className="group flex flex-col items-center gap-3"
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-dashed border-glass-border text-ink-3 transition group-hover:border-accent/40 group-hover:text-accent sm:h-28 sm:w-28">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-ink-2 group-hover:text-white">Add Profile</span>
              </button>
            )}

            {!uid && (
              <button
                type="button"
                onClick={() => {
                  setKidModeCookie(false);
                  dismiss();
                }}
                className="group flex flex-col items-center gap-3"
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-white/[0.06] text-ink-2 ring-2 ring-transparent transition group-hover:bg-white/[0.1] group-hover:text-white group-hover:ring-white/30 sm:h-28 sm:w-28">
                  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21a8 8 0 0 0-16 0" />
                    <circle cx="12" cy="7" r="4" strokeDasharray="3 2" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-ink-2 group-hover:text-white">Guest</span>
              </button>
            )}

            {!uid && (
              <button
                type="button"
                onClick={() => {
                  try {
                    sessionStorage.setItem(SESSION_KEY, '1');
                  } catch {}
                  router.push('/auth');
                }}
                className="group flex flex-col items-center gap-3"
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-dashed border-glass-border text-ink-3 transition group-hover:border-accent/40 group-hover:text-accent sm:h-28 sm:w-28">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10 17l5-5-5-5M15 12H3" />
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-ink-2 group-hover:text-white">Sign In</span>
              </button>
            )}
          </div>

          {!uid && (
            <p className="relative mt-10 max-w-xs text-center text-xs text-ink-4">
              Guest browsing keeps your list and progress on this device only.
              Sign in to create profiles and sync across devices.
            </p>
          )}
        </div>
      )}

      {pinRequest && (
        <PinModal
          mode={pinRequest.mode}
          onSuccess={() => {
            if (pinRequest.mode !== 'verify') setHasPin(true);
            pinRequest.onSuccess();
          }}
          onCancel={() => setPinRequest(null)}
        />
      )}
    </>
  );
}

function ProfileEditor({
  uid,
  profile,
  hasPin,
  onRequestCreatePin,
  onCancel,
  onSaved,
  onDeleted,
}: {
  uid: string | null;
  profile: Profile | null;
  hasPin: boolean;
  onRequestCreatePin: (onSuccess: () => void) => void;
  onCancel: () => void;
  onSaved: (p: Profile) => void;
  onDeleted: (id: string) => void;
}) {
  const [name, setName] = useState(profile?.name ?? '');
  const [avatar, setAvatar] = useState(profile?.avatar ?? AVATAR_PRESETS[0].key);
  const [isKid, setIsKid] = useState(profile?.isKid ?? false);
  const [subtitleLang, setSubtitleLangValue] = useState(profile?.subtitleLang ?? 'English');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();

  const doSave = async () => {
    if (!uid || !name.trim()) return;
    setSaving(true);
    setError(null);

    if (profile) {
      const results = await Promise.all([
        name !== profile.name ? renameProfile(profile.id, name.trim()) : Promise.resolve(true),
        avatar !== profile.avatar
          ? restyleProfileDetailed(profile.id, avatar).then((where) => {
              if (where === 'local') {
                showToast('Photo saved on this device only (the database wouldn’t take it).', 'info');
              }
              return where !== 'failed';
            })
          : Promise.resolve(true),
        isKid !== !!profile.isKid ? setProfileKidMode(profile.id, isKid) : Promise.resolve(true),
        subtitleLang !== profile.subtitleLang ? setProfileSubtitleLang(profile.id, subtitleLang) : Promise.resolve(true),
      ]);
      setSaving(false);
      if (results.some((ok) => !ok)) {
        setError("Couldn't save that change. Check your connection and try again.");
        return;
      }
      onSaved({ ...profile, name: name.trim(), avatar, isKid, subtitleLang });
    } else {
      const created = await createProfile(uid, name.trim(), avatar, false, isKid);
      if (created && subtitleLang !== 'English') {
        await setProfileSubtitleLang(created.id, subtitleLang);
        created.subtitleLang = subtitleLang;
      }
      setSaving(false);
      if (!created) {
        setError(
          "Couldn't create the profile. If you just added the Kids Profile feature, make sure you've run the database migration for it in Supabase first.",
        );
        return;
      }
      onSaved(created);
    }
  };

  const save = () => {
    const turningKidOn = isKid && !profile?.isKid;
    if (turningKidOn && !hasPin) {
      onRequestCreatePin(() => doSave());
      return;
    }
    doSave();
  };

  const remove = async () => {
    if (!profile) return;
    setSaving(true);
    setError(null);
    const ok = await deleteProfile(profile.id);
    setSaving(false);
    if (!ok) {
      setError("Couldn't delete that profile. Try again in a moment.");
      return;
    }
    onDeleted(profile.id);
  };

  return (
    <div className="fixed inset-0 z-[500] flex flex-col items-center justify-center overflow-y-auto bg-surface px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-ambient-glow" />
      <div className="relative w-full max-w-sm">
        <h2 className="font-display text-center text-2xl font-medium text-white">
          {profile ? 'Edit Profile' : 'Add Profile'}
        </h2>

        <AvatarPicker value={avatar} onChange={setAvatar} />

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          maxLength={20}
          className="mt-6 w-full rounded-xl border border-glass-border bg-white/5 px-4 py-2.5 text-center text-sm text-white outline-none ring-accent/50 transition focus:border-accent/50 focus:ring-2"
        />

        <div className="mt-4 flex items-center justify-between rounded-xl border border-glass-border bg-white/[0.03] px-4 py-3">
          <div>
            <label htmlFor="kid-profile-toggle" className="text-sm font-medium text-white">
              Kids Profile
            </label>
            <p className="text-xs text-ink-3">Hides mature titles across the whole site</p>
          </div>
          <label className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center">
            <input
              id="kid-profile-toggle"
              type="checkbox"
              checked={isKid}
              onChange={(e) => setIsKid(e.target.checked)}
              className="peer sr-only"
            />
            <span className="absolute inset-0 rounded-full bg-white/15 transition-colors peer-checked:bg-accent" />
            <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white transition-transform peer-checked:translate-x-5" />
          </label>
        </div>

        {hasPin && (
          <p className="mt-2 flex items-center gap-1.5 px-1 text-xs text-ink-3">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Protected by your account PIN
          </p>
        )}

        <div className="mt-4 rounded-xl border border-glass-border bg-white/[0.03] px-4 py-3">
          <label htmlFor="subtitle-lang" className="text-sm font-medium text-white">
            Preferred Subtitles
          </label>
          <p className="mb-2 text-xs text-ink-3">Applies automatically on Peachify</p>
          <select
            id="subtitle-lang"
            value={subtitleLang}
            onChange={(e) => setSubtitleLangValue(e.target.value)}
            className="w-full rounded-lg border border-glass-border bg-surface px-3 py-2 text-sm text-white outline-none ring-accent/50 focus:border-accent/50 focus:ring-2"
          >
            {SUBTITLE_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-glass-border px-4 py-2.5 text-sm font-medium text-ink-2 transition hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving || !name.trim()}
            onClick={save}
            className="flex-1 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-[#0A1F2B] transition hover:bg-accent-hover disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>

        {profile && !profile.isDefault && (
          <button
            type="button"
            disabled={saving}
            onClick={remove}
            className="mt-4 w-full text-center text-xs text-red-400 hover:text-red-300"
          >
            Delete profile
          </button>
        )}
      </div>
    </div>
  );
}
