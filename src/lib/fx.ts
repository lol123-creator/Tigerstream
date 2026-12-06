/** Small helpers for the visual effects. Everything here is a no-op when
 *  effects shouldn't run (Lite Mode, reduced motion, server render). */

export function fxAllowed(): boolean {
  if (typeof window === 'undefined') return false;
  if (document.documentElement.dataset.lite === 'true') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  return true;
}

export function hasHover(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/** A quick burst of confetti from the middle of an element. */
export function burst(origin: HTMLElement) {
  if (!fxAllowed()) return;
  const r = origin.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const colors = ['rgb(var(--accent-rgb))', '#ffffff', '#ffb36b', '#a78bfa', '#34d399'];
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:900;overflow:hidden';
  document.body.appendChild(host);

  for (let i = 0; i < 16; i++) {
    const p = document.createElement('span');
    const size = 5 + Math.random() * 5;
    p.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;width:${size}px;height:${size * 1.6}px;border-radius:2px;background:${colors[i % colors.length]};`;
    host.appendChild(p);
    const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.5;
    const dist = 50 + Math.random() * 70;
    p.animate(
      [
        { transform: 'translate(-50%,-50%) rotate(0deg) scale(1)', opacity: 1 },
        {
          transform: `translate(${Math.cos(angle) * dist - 4}px, ${Math.sin(angle) * dist + 40}px) rotate(${Math.random() * 540}deg) scale(0.4)`,
          opacity: 0,
        },
      ],
      { duration: 700 + Math.random() * 300, easing: 'cubic-bezier(.15,.8,.3,1)', fill: 'forwards' },
    );
  }
  setTimeout(() => host.remove(), 1200);
}

const tintCache = new Map<string, string | null>();

/** Vivid average colour of an image as "r g b" (for CSS rgb(r g b / a)). */
export function posterTint(url: string): Promise<string | null> {
  if (tintCache.has(url)) return Promise.resolve(tintCache.get(url) ?? null);
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = 24;
        const h = 36;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw new Error('no canvas');
        ctx.drawImage(img, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);
        let r = 0;
        let g = 0;
        let b = 0;
        let weight = 0;
        for (let i = 0; i < data.length; i += 4) {
          const R = data[i];
          const G = data[i + 1];
          const B = data[i + 2];
          const max = Math.max(R, G, B);
          const min = Math.min(R, G, B);
          const sat = max === 0 ? 0 : (max - min) / max;
          const lum = (R + G + B) / 3;
          if (lum < 25 || lum > 235) continue;
          const wgt = sat * sat + 0.02;
          r += R * wgt;
          g += G * wgt;
          b += B * wgt;
          weight += wgt;
        }
        if (weight === 0) throw new Error('flat image');
        r /= weight;
        g /= weight;
        b /= weight;
        // lift it so it still glows on a dark page
        const boost = 1.15;
        const out = `${Math.min(255, Math.round(r * boost))} ${Math.min(255, Math.round(g * boost))} ${Math.min(255, Math.round(b * boost))}`;
        tintCache.set(url, out);
        resolve(out);
      } catch {
        tintCache.set(url, null);
        resolve(null);
      }
    };
    img.onerror = () => {
      tintCache.set(url, null);
      resolve(null);
    };
    img.src = url;
  });
}
