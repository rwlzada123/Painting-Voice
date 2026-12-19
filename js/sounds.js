// sounds.js: short sound effects for "Bring it to life". They are made in code
// with the Web Audio API, so there are no audio files to load.
//
// animate.js calls playEffect(type) each time a moving part reaches the "beat"
// of its movement (a landing, a swing, a flap). Each movement type has its own sound:
//   hop = boing    swing = whoosh    flap = flutter    spin = whirr   bob = bloop
//   drift = breeze pulse = twinkle   dance = music box  flicker = crackle

const VOLUME = 0.6;
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; // C major pentatonic
const MELODY = [0, 2, 4, 2, 5, 4, 2, 1]; // the dancing tune, as steps in PENTA

// The shortest time (seconds) between two sounds of the same kind,
// so a page with many bobbing bubbles doesn't turn into noise.
const COOLDOWN = { hop: 0.3, swing: 0.45, flap: 0.3, spin: 0.6, bob: 0.25, drift: 0.9, pulse: 0.35, dance: 0.2, flicker: 0.12 };

let ctx = null;
let master = null;
let noiseBuf = null;
let muted = false;
let step = 0;
const lastPlayed = {};

export function setMuted(value) { muted = !!value; }
export function isMuted() { return muted; }

// Created on first use, which happens right after a click, so browsers allow sound.
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = VOLUME;
    const limiter = ctx.createDynamicsCompressor(); // keeps loud moments gentle
    master.connect(limiter);
    limiter.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.5), ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

// A musical note that can slide in pitch.
function tone(c, freq, at, dur, { type = 'sine', gain = 0.3, slide = null } = {}) {
  const t0 = c.currentTime + at;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Filtered noise: whooshes, flutters and crackles.
function noise(c, at, dur, { kind = 'bandpass', from = 800, to = from, q = 1, gain = 0.2, attack = 0.05 } = {}) {
  const t0 = c.currentTime + at;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = kind;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t0);
  if (to !== from) f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t0, Math.random() * 0.2);
  src.stop(t0 + dur + 0.05);
}

// v is how loud (0 to 1). It is lower while the animation eases in and out.
const FX = {
  hop(c, v) { tone(c, 230, 0, 0.24, { gain: 0.38 * v, slide: 560 }); },
  swing(c, v) { noise(c, 0, 0.4, { from: 350, to: 1100, q: 1.5, gain: 0.22 * v, attack: 0.15 }); },
  flap(c, v) {
    noise(c, 0, 0.07, { from: 1800, to: 900, q: 0.8, gain: 0.2 * v, attack: 0.015 });
    noise(c, 0.09, 0.07, { from: 1800, to: 900, q: 0.8, gain: 0.2 * v, attack: 0.015 });
  },
  spin(c, v) { noise(c, 0, 0.6, { from: 250, to: 700, q: 2, gain: 0.2 * v, attack: 0.25 }); },
  bob(c, v) { tone(c, 520 + Math.random() * 120, 0, 0.14, { gain: 0.3 * v, slide: 980 }); },
  drift(c, v) { noise(c, 0, 0.9, { kind: 'lowpass', from: 500, q: 0.5, gain: 0.12 * v, attack: 0.4 }); },
  pulse(c, v) {
    tone(c, 1320, 0, 0.25, { gain: 0.22 * v });
    tone(c, 1760, 0.08, 0.3, { gain: 0.18 * v });
  },
  dance(c, v) { // a little music box tune, one note per bounce
    const f = PENTA[MELODY[step++ % MELODY.length]];
    tone(c, f, 0, 0.6, { type: 'triangle', gain: 0.3 * v });
    tone(c, f * 2, 0, 0.3, { gain: 0.08 * v });
  },
  flicker(c, v) {
    for (let i = 0; i < 3; i++) {
      noise(c, Math.random() * 0.12, 0.03, { kind: 'highpass', from: 2500, q: 0.7, gain: 0.18 * v, attack: 0.004 });
    }
  },
};

export function playEffect(type, level = 1) {
  const fx = FX[type];
  if (!fx || muted) return;
  const c = audio();
  if (!c) return;
  const now = c.currentTime;
  if (now - (lastPlayed[type] ?? -1) < (COOLDOWN[type] ?? 0.3)) return;
  lastPlayed[type] = now;
  fx(c, Math.min(1, Math.max(0, level)));
}

// A sparkle when the animation starts and a "ta-da" when it finishes.
export function chime(kind) {
  if (muted) return;
  const c = audio();
  if (!c) return;
  if (kind === 'start') {
    step = 0; // the dancing tune starts from its first note
    [1, 2, 3, 4].forEach((n, i) => tone(c, PENTA[n], i * 0.07, 0.25, { gain: 0.22 }));
  } else {
    [0, 2, 3, 5].forEach((n, i) => tone(c, PENTA[n], i * 0.06, 0.8, { type: 'triangle', gain: 0.2 }));
  }
}