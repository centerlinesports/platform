// Big-screen sound, made on the fly with Web Audio (no sound files to load):
// engine hum that follows the field's speed, countdown beeps, a start horn,
// thuds, turbo whooshes, puck clacks, splashes and a crowd cheer at the finish.
// Browsers only allow sound after a tap or key press, so unlock() runs on each one
// until the sound is running. iPhones and iPads also need these:
// - the tap has to be a finished touch (touchend / click), not just a finger down;
// - a short silent sound played inside that tap, which wakes the audio up;
// - audioSession 'playback', so the sound still plays with the ring/silent switch
//   on silent (Safari 17 and later; older iPhones stay quiet on silent).
// - after a phone call or switching apps, iOS pauses the sound ('interrupted'),
//   so the next tap resumes it.

const KEY = 'zr-sound';
const ENGINE_KEY = 'zr-engine';
// Engine voices: the Zamboni's low hum, or a high-revving race car (F1-style,
// synthesized here; no recordings or team sounds).
export const ENGINES = ['zamboni', 'racecar'];
let engineType = ENGINES.includes(localStorage.getItem(ENGINE_KEY)) ? localStorage.getItem(ENGINE_KEY) : 'zamboni';
export const engineSound = () => engineType;
export function setEngineSound(type) {
  if (!ENGINES.includes(type) || type === engineType) return;
  engineType = type;
  localStorage.setItem(ENGINE_KEY, type);
  if (engine) {
    // Rebuild the voice on the next frame.
    engine.g.gain.value = 0;
    for (const n of engine.nodes) n.stop?.();
    engine = null;
  }
}
let ctx = null;
let master = null;
let engine = null;
let noiseBuf = null;
let on = localStorage.getItem(KEY) !== 'off';

export const soundOn = () => on;

export function setSound(value) {
  on = value;
  localStorage.setItem(KEY, on ? 'on' : 'off');
  if (master) master.gain.value = on ? 0.6 : 0;
  if (on) unlock();
}

export function unlock() {
  if (!on) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch {}
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.6;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') {
    const p = ctx.resume();
    if (p && p.catch) p.catch(() => {});
    // A one-sample silent sound inside the tap: older iOS only starts audio this way.
    const s = ctx.createBufferSource();
    s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    s.connect(ctx.destination);
    s.start(0);
  }
}

function ready() {
  return on && ctx && ctx.state === 'running';
}

function tone(freq, dur, { type = 'sine', gain = 0.3, slideTo = null, at = 0 } = {}) {
  if (!ready()) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur, { freq = 1000, q = 1, gain = 0.3, type = 'bandpass', attack = 0.005, sweepTo = null } = {}) {
  if (!ready()) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.05);
}

export const sfx = {
  beep: () => tone(660, 0.18, { type: 'square', gain: 0.18 }),
  go: () => {
    tone(330, 0.7, { type: 'sawtooth', gain: 0.18 });
    tone(415, 0.7, { type: 'sawtooth', gain: 0.14 }); // two-tone horn
  },
  bump: () => tone(140, 0.18, { gain: 0.35, slideTo: 60 }),
  wall: () => noise(0.15, { freq: 300, q: 0.8, gain: 0.35 }),
  turbo: () => noise(0.6, { freq: 400, sweepTo: 3000, q: 2, gain: 0.25, attack: 0.05 }),
  puck: () => tone(1800, 0.06, { type: 'triangle', gain: 0.3 }),
  puddle: () => noise(0.35, { freq: 1200, q: 3, gain: 0.2 }),
  slush: () => noise(0.4, { freq: 500, q: 1, gain: 0.18, type: 'lowpass' }),
  finish: () => tone(880, 0.25, { type: 'triangle', gain: 0.2 }),
  cheer: () => noise(2.5, { freq: 1500, q: 0.6, gain: 0.35, attack: 0.4 }),
};

// Race car pitch (Hz) for a field speed of 0..1: seven gears. Each gear revs
// up to a slightly higher top note, then the shift drops the pitch by about
// a third, the way a race car sounds going down a straight.
export function raceCarPitch(level) {
  const GEARS = 7;
  const x = Math.max(0, Math.min(1, level)) * GEARS;
  const gear = Math.min(GEARS - 1, Math.floor(x));
  const rev = Math.min(1, x - gear);
  const top = 560 + gear * 25;
  const bottom = gear === 0 ? 120 : top * 0.68;
  return bottom + rev * (top - bottom);
}

function softClip(amount) {
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * amount);
  }
  return curve;
}

function buildEngine() {
  const g = ctx.createGain();
  g.gain.value = 0;
  if (engineType === 'racecar') {
    // Two detuned buzzy oscillators, driven into soft clipping and shaped
    // to a bright, nasal scream.
    const a = ctx.createOscillator();
    a.type = 'sawtooth';
    const b = ctx.createOscillator();
    b.type = 'square';
    const bMix = ctx.createGain();
    bMix.gain.value = 0.5;
    const shaper = ctx.createWaveShaper();
    shaper.curve = softClip(3);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 140;
    const peak = ctx.createBiquadFilter();
    peak.type = 'peaking';
    peak.frequency.value = 2200;
    peak.Q.value = 1.2;
    peak.gain.value = 6;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5000;
    a.connect(shaper);
    b.connect(bMix).connect(shaper);
    shaper.connect(hp).connect(peak).connect(lp).connect(g).connect(master);
    a.start();
    b.start();
    return {
      g,
      nodes: [a, b],
      set(level, t) {
        const f = raceCarPitch(level);
        a.frequency.setTargetAtTime(f, t, 0.04);
        b.frequency.setTargetAtTime(f * 2.006, t, 0.04);
        g.gain.setTargetAtTime(level > 0.01 ? 0.025 + level * 0.045 : 0, t, 0.12);
      },
    };
  }
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 400;
  o.connect(f).connect(g).connect(master);
  o.start();
  return {
    g,
    nodes: [o],
    set(level, t) {
      o.frequency.setTargetAtTime(45 + level * 70, t, 0.1);
      g.gain.setTargetAtTime(level > 0.01 ? 0.05 + level * 0.07 : 0, t, 0.15);
    },
  };
}

// Engine sound: speed 0..1 of the field's average. Call every frame or so.
export function engineHum(level) {
  if (!ready()) {
    if (engine && ctx) engine.g.gain.value = 0;
    return;
  }
  if (!engine) engine = buildEngine();
  engine.set(level, ctx.currentTime);
}
