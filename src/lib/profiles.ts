'use client';

/**
 * Netflix-style profiles for a signed-in account: multiple named
 * profiles (with a preset avatar) that continue-watching and
 * favorites are scoped to once a profile is active. Guest browsing
 * (no account) never touches this - it stays the single local bucket
 * it always was.
 */

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  isDefault?: boolean;
  /** Content filtering (see @/lib/kid-mode) applies whenever this
   *  profile is active. */
  isKid?: boolean;
  /** Passed as Peachify's confirmed `sub` embed option. CinemaOS and
   *  Videasy don't have a confirmed equivalent param, so this only
   *  affects playback there today - see SUBTITLE_LANGUAGES below. */
  subtitleLang?: string;
}

export const AVATAR_PRESETS: { key: string; emoji: string; color: string }[] = [
  { key: 'red', emoji: '🎬', color: '#E5484D' },
  { key: 'orange', emoji: '🍿', color: '#F76B15' },
  { key: 'yellow', emoji: '⭐', color: '#F5A623' },
  { key: 'green', emoji: '🎮', color: '#30A46C' },
  { key: 'teal', emoji: '🌊', color: '#12A594' },
  { key: 'blue', emoji: '🚀', color: '#0091FF' },
  { key: 'indigo', emoji: '🎧', color: '#3E63DD' },
  { key: 'purple', emoji: '🔮', color: '#8E4EC6' },
  { key: 'pink', emoji: '🦄', color: '#D6409F' },
  { key: 'gray', emoji: '👾', color: '#6B7280' },
];

export function avatarPreset(key: string) {
  return AVATAR_PRESETS.find((a) => a.key === key) ?? AVATAR_PRESETS[0];
}

/**
 * An avatar is stored as one string, in one of three shapes (so no database
 * change is needed):
 *   "red"                      a preset key
 *   "emoji:🐯:#ff6a00"         your own emoji on your own colour
 *   "photo:data:image/webp;..."  a picture from your gallery or files
 */
export type ParsedAvatar =
  | { kind: 'photo'; src: string }
  | { kind: 'emoji'; emoji: string; color: string };

const HEX = /^#[0-9a-f]{6}$/i;

export function parseAvatar(avatar: string | null | undefined): ParsedAvatar {
  if (avatar?.startsWith('photo:')) return { kind: 'photo', src: avatar.slice(6) };
  if (avatar?.startsWith('emoji:')) {
    const rest = avatar.slice(6);
    const i = rest.lastIndexOf(':');
    if (i > 0) {
      const color = rest.slice(i + 1);
      return { kind: 'emoji', emoji: rest.slice(0, i), color: HEX.test(color) ? color : '#3E63DD' };
    }
  }
  const p = avatarPreset(avatar ?? '');
  return { kind: 'emoji', emoji: p.emoji, color: p.color };
}

export const makeEmojiAvatar = (emoji: string, color: string) => `emoji:${emoji}:${color}`;
export const makePhotoAvatar = (dataUrl: string) => `photo:${dataUrl}`;
export const isPhotoAvatar = (avatar: string) => avatar.startsWith('photo:');

export const PROFILES_CHANGED_EVENT = 'tigerstream:profiles-changed';

const LOCAL_AVATAR_PREFIX = 'tigerstream:avatar-local:';

function readLocalAvatar(id: string): string | null {
  try {
    return localStorage.getItem(LOCAL_AVATAR_PREFIX + id);
  } catch {
    return null;
  }
}

function writeLocalAvatar(id: string, avatar: string | null): boolean {
  try {
    if (avatar) localStorage.setItem(LOCAL_AVATAR_PREFIX + id, avatar);
    else localStorage.removeItem(LOCAL_AVATAR_PREFIX + id);
    return true;
  } catch {
    return false;
  }
}

/** Common subtitle languages, as the display-name strings Peachify's
 *  `sub` option is confirmed to accept (it's already used with
 *  'English' hardcoded elsewhere in the codebase). */
export const SUBTITLE_LANGUAGES = [
  'English',
  'Spanish',
  'French',
  'German',
  'Portuguese',
  'Italian',
  'Japanese',
  'Korean',
  'Chinese',
  'Arabic',
  'Hindi',
  'Off',
];

const ACTIVE_KEY = 'tigerstream:active-profile';
const CLOUD_CACHE_KEY = 'tigerstream:profiles-cache';
/** Matches KID_MODE_COOKIE in @/lib/kid-mode - kept as a plain string
 *  here rather than importing that (server-only, uses next/headers)
 *  into this client module. */
const KID_MODE_COOKIE = 'tigerstream-kid-mode';

export function getActiveProfileId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

export function setActiveProfileId(id: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ACTIVE_KEY, id);
  } catch {
    // storage unavailable - the picker just won't remember for next time
  }
  window.dispatchEvent(new Event(PROFILES_CHANGED_EVENT));
}

/**
 * Sets (or clears) the kid-mode cookie that @/lib/kid-mode reads
 * server-side to decide what content to filter. A plain cookie, not
 * httpOnly, since it only ever needs to be set from client components
 * (ProfileGate) and read from Server Components/route handlers - never
 * from anything that needs it hidden from the browser itself.
 */
export function setKidModeCookie(isKid: boolean) {
  if (typeof document === 'undefined') return;
  if (isKid) {
    document.cookie = `${KID_MODE_COOKIE}=1; path=/; max-age=31536000; SameSite=Lax`;
  } else {
    document.cookie = `${KID_MODE_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  }
}

export function scopedStorageKey(base: string, signedIn: boolean): string {
  if (!signedIn) return base;
  const id = getActiveProfileId();
  return id ? `${base}:${id}` : base;
}

export function getCachedProfiles(): Profile[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CLOUD_CACHE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setCachedProfiles(list: Profile[]) {
  try {
    localStorage.setItem(CLOUD_CACHE_KEY, JSON.stringify(list));
  } catch {
    // best-effort cache only
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(PROFILES_CHANGED_EVENT));
}

/** Reads the active profile's preferred subtitle language from the
 *  local cache (synchronous, no network) - falls back to 'English'
 *  for guests or before the cache is populated. */
export function getActiveSubtitleLang(): string {
  const id = getActiveProfileId();
  if (!id) return 'English';
  const profile = getCachedProfiles().find((p) => p.id === id);
  return profile?.subtitleLang || 'English';
}

export async function fetchProfiles(uid: string): Promise<Profile[]> {
  const { createClient } = await import('@/lib/supabase/client');
  const supabase = createClient();

  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', uid)
    .order('created_at', { ascending: true });

  let list: Profile[] = (data ?? []).map((r: any) => ({
    id: r.id,
    name: r.name,
    // A photo that could only be saved on this device wins over the cloud copy.
    avatar: readLocalAvatar(r.id) ?? r.avatar,
    isDefault: r.is_default,
    isKid: r.is_kid ?? false,
    subtitleLang: r.subtitle_lang || 'English',
  }));

  if (list.length === 0) {
    const created = await createProfile(uid, 'Me', AVATAR_PRESETS[0].key, true);
    if (created) list = [created];
  }

  setCachedProfiles(list);
  const active = getActiveProfileId();
  if (!active || !list.some((p) => p.id === active)) {
    setActiveProfileId(list[0]?.id ?? '');
  }
  return list;
}

export async function createProfile(
  uid: string,
  name: string,
  avatar: string,
  isDefault = false,
  isKid = false,
): Promise<Profile | null> {
  try {
    const { createClient } = await import('@/lib/supabase/client');
    const supabase = createClient();
    let { data, error } = await supabase
      .from('profiles')
      .insert({ user_id: uid, name, avatar, is_default: isDefault, is_kid: isKid })
      .select()
      .single();
    let localPhoto: string | null = null;
    if ((error || !data) && isPhotoAvatar(avatar)) {
      // The database wouldn't take the photo (e.g. a size limit on the column):
      // create the profile with a preset and keep the photo on this device.
      localPhoto = avatar;
      ({ data, error } = await supabase
        .from('profiles')
        .insert({ user_id: uid, name, avatar: AVATAR_PRESETS[0].key, is_default: isDefault, is_kid: isKid })
        .select()
        .single());
    }
    if (error || !data) return null;
    if (localPhoto) writeLocalAvatar(data.id, localPhoto);
    const profile: Profile = {
      id: data.id,
      name: data.name,
      avatar: localPhoto ?? data.avatar,
      isDefault: data.is_default,
      isKid: data.is_kid ?? false,
      subtitleLang: data.subtitle_lang || 'English',
    };
    setCachedProfiles([...getCachedProfiles(), profile]);
    return profile;
  } catch {
    return null;
  }
}

async function updateProfile(
  id: string,
  patch: { name?: string; avatar?: string; isKid?: boolean; subtitleLang?: string },
): Promise<boolean> {
  try {
    const { createClient } = await import('@/lib/supabase/client');
    const supabase = createClient();
    const dbPatch: Record<string, unknown> = {};
    if (patch.name !== undefined) dbPatch.name = patch.name;
    if (patch.avatar !== undefined) dbPatch.avatar = patch.avatar;
    if (patch.isKid !== undefined) dbPatch.is_kid = patch.isKid;
    if (patch.subtitleLang !== undefined) dbPatch.subtitle_lang = patch.subtitleLang;
    const { error } = await supabase.from('profiles').update(dbPatch).eq('id', id);
    if (error) return false;
    setCachedProfiles(getCachedProfiles().map((p) => (p.id === id ? { ...p, ...patch } : p)));
    if (patch.isKid !== undefined && getActiveProfileId() === id) {
      setKidModeCookie(patch.isKid);
    }
    return true;
  } catch {
    return false;
  }
}

export function renameProfile(id: string, name: string): Promise<boolean> {
  return updateProfile(id, { name });
}

/** Where a new avatar ended up: the cloud (every device), only this device, or nowhere. */
export async function restyleProfileDetailed(id: string, avatar: string): Promise<'cloud' | 'local' | 'failed'> {
  const ok = await updateProfile(id, { avatar });
  if (ok) {
    writeLocalAvatar(id, null);
    return 'cloud';
  }
  if (isPhotoAvatar(avatar) && writeLocalAvatar(id, avatar)) {
    setCachedProfiles(getCachedProfiles().map((p) => (p.id === id ? { ...p, avatar } : p)));
    return 'local';
  }
  return 'failed';
}

export async function restyleProfile(id: string, avatar: string): Promise<boolean> {
  return (await restyleProfileDetailed(id, avatar)) !== 'failed';
}

export function setProfileKidMode(id: string, isKid: boolean): Promise<boolean> {
  return updateProfile(id, { isKid });
}

export function setProfileSubtitleLang(id: string, subtitleLang: string): Promise<boolean> {
  return updateProfile(id, { subtitleLang });
}

export async function deleteProfile(id: string): Promise<boolean> {
  try {
    const { createClient } = await import('@/lib/supabase/client');
    const supabase = createClient();
    const { error } = await supabase.from('profiles').delete().eq('id', id);
    if (error) return false;
    setCachedProfiles(getCachedProfiles().filter((p) => p.id !== id));
    if (getActiveProfileId() === id) {
      const remaining = getCachedProfiles();
      setActiveProfileId(remaining[0]?.id ?? '');
      setKidModeCookie(!!remaining[0]?.isKid);
    }
    return true;
  } catch {
    return false;
  }
}
