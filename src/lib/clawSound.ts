/**
 * TigerStream's signature intro sound, synthesised with the Web Audio API
 * (no audio file to download): three fast claw rips, then a deep impact
 * with a low growl and a short shimmer. About 1.5 seconds.
 *
 * Browsers only allow sound after the person has interacted with the page,
 * so callers should check `ctx.state` and retry after a tap/keypress.
 */

let sharedCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) sharedCtx = new Ctor();
  return sharedCtx;
}

function noiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function playClawSound(ctx: AudioContext): number {
  const now = ctx.currentTime + 0.02;

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 6;
  const master = ctx.createGain();
  master.gain.value = 0.85;
  master.connect(comp).connect(ctx.destination);

  const noise = noiseBuffer(ctx, 1.2);

  // Three rips, ~115ms apart, each sweeping from bright to dull.
  for (let i = 0; i < 3; i++) {
    const t = now + i * 0.115;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.playbackRate.value = 1 + i * 0.07;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 500;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(7200 - i * 700, t);
    bp.frequency.exponentialRampToValueAtTime(900, t + 0.27);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.55, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);

    const pan = ctx.createStereoPanner();
    pan.pan.value = (i - 1) * 0.45;

    src.connect(hp).connect(bp).connect(g).connect(pan).connect(master);
    src.start(t, i * 0.05, 0.35);
  }

  // Impact at the moment the logo lands.
  const hit = now + 0.4;

  const boom = ctx.createOscillator();
  boom.type = 'sine';
  boom.frequency.setValueAtTime(112, hit);
  boom.frequency.exponentialRampToValueAtTime(38, hit + 0.55);
  const boomGain = ctx.createGain();
  boomGain.gain.setValueAtTime(0.0001, hit);
  boomGain.gain.linearRampToValueAtTime(0.9, hit + 0.01);
  boomGain.gain.exponentialRampToValueAtTime(0.0001, hit + 0.75);
  boom.connect(boomGain).connect(master);
  boom.start(hit);
  boom.stop(hit + 0.8);

  const thump = ctx.createBufferSource();
  thump.buffer = noise;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 320;
  const thumpGain = ctx.createGain();
  thumpGain.gain.setValueAtTime(0.0001, hit);
  thumpGain.gain.linearRampToValueAtTime(0.5, hit + 0.008);
  thumpGain.gain.exponentialRampToValueAtTime(0.0001, hit + 0.38);
  thump.connect(lp).connect(thumpGain).connect(master);
  thump.start(hit, 0.3, 0.45);

  // Low growl under the hit.
  const growl = ctx.createOscillator();
  growl.type = 'sawtooth';
  growl.frequency.setValueAtTime(92, hit + 0.02);
  growl.frequency.exponentialRampToValueAtTime(58, hit + 0.95);
  const vib = ctx.createOscillator();
  vib.frequency.value = 14;
  const vibDepth = ctx.createGain();
  vibDepth.gain.value = 6;
  vib.connect(vibDepth).connect(growl.frequency);
  const growlLp = ctx.createBiquadFilter();
  growlLp.type = 'lowpass';
  growlLp.Q.value = 4;
  growlLp.frequency.value = 420;
  const growlGain = ctx.createGain();
  growlGain.gain.setValueAtTime(0.0001, hit);
  growlGain.gain.linearRampToValueAtTime(0.2, hit + 0.12);
  growlGain.gain.exponentialRampToValueAtTime(0.0001, hit + 1.0);
  growl.connect(growlLp).connect(growlGain).connect(master);
  growl.start(hit);
  vib.start(hit);
  growl.stop(hit + 1.05);
  vib.stop(hit + 1.05);

  // Short shimmer so it feels like a finished "logo sting".
  [1568, 2093].forEach((f, i) => {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, hit);
    og.gain.linearRampToValueAtTime(0.045 - i * 0.015, hit + 0.02);
    og.gain.exponentialRampToValueAtTime(0.0001, hit + 1.1);
    o.connect(og).connect(master);
    o.start(hit);
    o.stop(hit + 1.15);
  });

  return 1.5;
}
