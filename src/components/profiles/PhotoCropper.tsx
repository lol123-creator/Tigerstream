'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const VIEW = 260;
const OUT = 256;

/**
 * Pick the part of a photo that becomes the avatar: drag to move, slide to
 * zoom. Exports a small square WebP (or JPEG where WebP isn't supported),
 * so the saved picture stays tiny.
 */
export function PhotoCropper({
  file,
  onCancel,
  onDone,
}: {
  file: File;
  onCancel: () => void;
  onDone: (dataUrl: string) => void;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const imgRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const base = size ? Math.max(VIEW / size.w, VIEW / size.h) : 1;
  const scale = base * zoom;

  const clamp = useCallback(
    (o: { x: number; y: number }, z: number) => {
      if (!size) return o;
      const s = base * z;
      const mx = Math.max(0, (size.w * s - VIEW) / 2);
      const my = Math.max(0, (size.h * s - VIEW) / 2);
      return { x: Math.min(mx, Math.max(-mx, o.x)), y: Math.min(my, Math.max(-my, o.y)) };
    },
    [size, base],
  );

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    setOff(clamp({ x: d.ox + (e.clientX - d.x), y: d.oy + (e.clientY - d.y) }, zoom));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const changeZoom = (z: number) => {
    setZoom(z);
    setOff((o) => clamp(o, z));
  };

  const confirm = () => {
    const img = imgRef.current;
    if (!img || !size) return;
    const canvas = document.createElement('canvas');
    canvas.width = OUT;
    canvas.height = OUT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError("Your browser couldn't process that picture.");
      return;
    }
    const left = VIEW / 2 - (size.w * scale) / 2 + off.x;
    const top = VIEW / 2 - (size.h * scale) / 2 + off.y;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, -left / scale, -top / scale, VIEW / scale, VIEW / scale, 0, 0, OUT, OUT);

    let out = canvas.toDataURL('image/webp', 0.85);
    if (!out.startsWith('data:image/webp')) out = canvas.toDataURL('image/jpeg', 0.85);
    onDone(out);
  };

  return (
    <div
      className="fixed inset-0 z-[620] flex items-center justify-center bg-black/75 p-4 animate-fadeIn"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label="Crop your photo" className="glass-strong w-full max-w-sm rounded-3xl p-6 text-center">
        <h3 className="font-display text-xl font-bold text-ink-1">Adjust your photo</h3>
        <p className="mb-4 mt-1 text-xs text-ink-3">Drag to move it, use the slider to zoom.</p>

        <div
          className="relative mx-auto touch-none select-none overflow-hidden rounded-3xl bg-black ring-1 ring-white/20"
          style={{ width: VIEW, height: VIEW, cursor: 'grab' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={(e) => changeZoom(Math.min(4, Math.max(1, zoom - e.deltaY * 0.002)))}
        >
          {src && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={imgRef}
              src={src}
              alt=""
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                setSize({ w: el.naturalWidth, h: el.naturalHeight });
              }}
              onError={() =>
                setError("That picture couldn't be opened. Try a JPG, PNG or WebP (some phone formats like HEIC aren't supported by every browser).")
              }
              className="pointer-events-none absolute max-w-none"
              style={
                size
                  ? {
                      width: size.w * scale,
                      height: size.h * scale,
                      left: VIEW / 2 - (size.w * scale) / 2 + off.x,
                      top: VIEW / 2 - (size.h * scale) / 2 + off.y,
                    }
                  : { opacity: 0 }
              }
            />
          )}
          <span className="pointer-events-none absolute inset-0 rounded-3xl ring-2 ring-inset ring-white/30" />
        </div>

        <input
          type="range"
          min={1}
          max={4}
          step={0.01}
          value={zoom}
          onChange={(e) => changeZoom(Number(e.target.value))}
          aria-label="Zoom"
          className="mt-5 w-full accent-[rgb(var(--accent-rgb))]"
        />

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

        <div className="mt-5 flex gap-3">
          <button type="button" onClick={onCancel} className="glass flex-1 rounded-xl py-3 text-sm font-medium text-ink-1 transition hover:bg-white/15">
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={!size}
            className="flex-1 rounded-xl bg-accent py-3 text-sm font-bold text-[#0A1F2B] transition hover:bg-accent-hover disabled:opacity-50"
          >
            Use photo
          </button>
        </div>
      </div>
    </div>
  );
}
