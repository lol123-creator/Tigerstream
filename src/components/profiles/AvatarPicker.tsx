'use client';

import { useRef, useState } from 'react';
import { AvatarView } from '@/components/profiles/AvatarView';
import { PhotoCropper } from '@/components/profiles/PhotoCropper';
import {
  AVATAR_PRESETS,
  isPhotoAvatar,
  makeEmojiAvatar,
  makePhotoAvatar,
  parseAvatar,
} from '@/lib/profiles';

const MAX_FILE_MB = 15;
const COLORS = ['#E5484D', '#F76B15', '#F5A623', '#30A46C', '#12A594', '#0091FF', '#3E63DD', '#8E4EC6', '#D6409F', '#6B7280'];

function firstEmoji(text: string): string {
  const t = text.trim();
  if (!t) return '';
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
  if (Seg) {
    for (const part of new Seg(undefined, { granularity: 'grapheme' }).segment(t)) return part.segment;
  }
  return Array.from(t)[0] ?? '';
}

/** Choose a profile picture: upload one, or use a preset or your own emoji and colour. */
export function AvatarPicker({ value, onChange }: { value: string; onChange: (avatar: string) => void }) {
  const parsed = parseAvatar(value);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [emoji, setEmoji] = useState(parsed.kind === 'emoji' ? parsed.emoji : '🐯');
  const [color, setColor] = useState(parsed.kind === 'emoji' ? parsed.color : '#F76B15');
  const inputRef = useRef<HTMLInputElement>(null);

  const pickFile = (f: File | undefined) => {
    setError(null);
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      setError('Please choose an image file.');
      return;
    }
    if (f.size > MAX_FILE_MB * 1024 * 1024) {
      setError(`That picture is too big (max ${MAX_FILE_MB} MB).`);
      return;
    }
    setFile(f);
  };

  const applyCustom = (e: string, c: string) => {
    const one = firstEmoji(e);
    if (one) onChange(makeEmojiAvatar(one, c));
  };

  return (
    <div>
      <div className="mt-8 flex justify-center">
        <AvatarView avatar={value} className="h-28 w-28" rounded="rounded-3xl" />
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-[#0A1F2B] transition hover:bg-accent-hover"
        >
          Upload a photo
        </button>
        {isPhotoAvatar(value) && (
          <button
            type="button"
            onClick={() => onChange(AVATAR_PRESETS[0].key)}
            className="rounded-full border border-glass-border px-4 py-2 text-sm font-medium text-ink-2 transition hover:text-ink-1"
          >
            Remove photo
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            pickFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
      <p className="mt-2 text-center text-xs text-ink-3">From your gallery, camera roll or files.</p>
      {error && <p className="mt-2 text-center text-xs text-red-400">{error}</p>}

      <p className="mb-2 mt-6 text-center text-xs font-semibold text-ink-4">Or pick one</p>
      <div className="flex flex-wrap justify-center gap-2">
        {AVATAR_PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            onClick={() => onChange(preset.key)}
            aria-label={preset.key}
            className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg transition ${
              value === preset.key ? 'ring-2 ring-accent' : 'ring-1 ring-white/10 hover:ring-white/30'
            }`}
            style={{ backgroundColor: `${preset.color}33` }}
          >
            {preset.emoji}
          </button>
        ))}
      </div>

      <div className="mt-5 rounded-2xl border border-glass-border bg-white/[0.03] p-4">
        <p className="mb-3 text-sm font-medium text-white">Make your own</p>
        <div className="flex items-center gap-3">
          <input
            value={emoji}
            onChange={(e) => {
              setEmoji(e.target.value);
              applyCustom(e.target.value, color);
            }}
            aria-label="Your emoji"
            maxLength={12}
            className="h-12 w-16 rounded-xl border border-glass-border bg-white/5 text-center text-2xl outline-none focus:border-accent/50"
          />
          <div className="flex flex-1 flex-wrap gap-1.5">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setColor(c);
                  applyCustom(emoji, c);
                }}
                aria-label={`Colour ${c}`}
                className={`h-7 w-7 rounded-full transition ${color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-surface' : ''}`}
                style={{ background: c }}
              />
            ))}
            <label className="flex h-7 w-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-glass-border text-xs text-ink-2" title="Any colour">
              +
              <input
                type="color"
                value={color}
                onChange={(e) => {
                  setColor(e.target.value);
                  applyCustom(emoji, e.target.value);
                }}
                className="sr-only"
              />
            </label>
          </div>
        </div>
        <p className="mt-2 text-xs text-ink-3">Type or paste any emoji, then pick a colour.</p>
      </div>

      {file && (
        <PhotoCropper
          file={file}
          onCancel={() => setFile(null)}
          onDone={(dataUrl) => {
            setFile(null);
            onChange(makePhotoAvatar(dataUrl));
          }}
        />
      )}
    </div>
  );
}
