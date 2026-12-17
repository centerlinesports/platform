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
export const ENGINES = ['zamboni', 'racecar', 'rc-v6', 'rc-v10', 'rc-v8'];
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
    engine.g.disconnect();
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

// Race car voices, all synthesized here (no recordings or team sounds).
// Each is a set of oscillators at multiples of the engine note, pushed
// through a soft clipper and filters. Pitch follows a gearbox: each gear
// revs from `drop` of its top note up to the top, then the shift drops it.
export const RACE_VOICES = {
  // The first race car voice (v1.9): bright and nasal.
  racecar: {
    label: 'Original', gears: 7, idle: 120, top: 560, topStep: 25, drop: 0.68,
    oscs: [{ type: 'sawtooth', mult: 1, gain: 1 }, { type: 'square', mult: 2.006, gain: 0.5 }],
    drive: 3, hp: 140, peak: [2200, 1.2, 6], lp: 5000, gain: [0.025, 0.045],
  },
  // Modern hybrid V6: lower, smoother note with a turbo whistle on top.
  'rc-v6': {
    label: 'V6 hybrid', gears: 8, idle: 160, top: 420, topStep: 14, drop: 0.74,
    oscs: [{ type: 'sawtooth', mult: 1, gain: 1 }, { type: 'triangle', mult: 0.5, gain: 0.6 }, { type: 'sawtooth', mult: 1.5, gain: 0.25 }],
    drive: 2, hp: 70, peak: [900, 1.5, 5], lp: 2600, gain: [0.03, 0.05],
    whine: { mult: 9, gain: 0.05 }, whoosh: 0.05,
  },
  // Classic V10 screamer: very high and pure, revving to the sky.
  'rc-v10': {
    label: 'V10 screamer', gears: 7, idle: 200, top: 760, topStep: 30, drop: 0.7,
    oscs: [{ type: 'sawtooth', mult: 1, gain: 1 }, { type: 'sawtooth', mult: 2.003, gain: 0.45 }, { type: 'sine', mult: 3.01, gain: 0.3 }],
    drive: 1.4, hp: 250, peak: [3200, 2, 8], lp: 9000, gain: [0.02, 0.04],
  },
  // Big V8: low, lumpy rumble with a rasp, like a muscle or rally car.
  'rc-v8': {
    label: 'V8 rumble', gears: 6, idle: 55, top: 190, topStep: 10, drop: 0.66,
    oscs: [{ type: 'square', mult: 1, gain: 1 }, { type: 'sawtooth', mult: 0.5, gain: 0.8 }, { type: 'sawtooth', mult: 2.01, gain: 0.3 }],
    drive: 5, hp: 35, peak: [500, 1, 7], lp: 1600, gain: [0.035, 0.05],
    lope: { mult: 0.25, depth: 0.45 },
  },
};

// Engine note (Hz) for a voice at a field speed of 0..1.
export function enginePitch(voice, level) {
  const v = RACE_VOICES[voice] ?? RACE_VOICES.racecar;
  const x = Math.max(0, Math.min(1, level)) * v.gears;
  const gear = Math.min(v.gears - 1, Math.floor(x));
  const rev = Math.min(1, x - gear);
  const top = v.top + gear * v.topStep;
  const bottom = gear === 0 ? v.idle : top * v.drop;
  return bottom + rev * (top - bottom);
}
export const raceCarPitch = (level) => enginePitch('racecar', level);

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
  const v = RACE_VOICES[engineType];
  if (v) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = softClip(v.drive);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = v.hp;
    const peak = ctx.createBiquadFilter();
    peak.type = 'peaking';
    [peak.frequency.value, peak.Q.value, peak.gain.value] = v.peak;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = v.lp;
    // The V8's lope: the level wobbles at a fraction of the engine note.
    const body = ctx.createGain();
    shaper.connect(hp).connect(peak).connect(lp).connect(body).connect(g).connect(master);
    const nodes = [];
    const oscs = v.oscs.map(({ type, mult, gain }) => {
      const o = ctx.createOscillator();
      o.type = type;
      const og = ctx.createGain();
      og.gain.value = gain;
      o.connect(og).connect(shaper);
      o.start();
      nodes.push(o);
      return { o, mult };
    });
    let lope = null;
    if (v.lope) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      depth.gain.value = v.lope.depth;
      body.gain.value = 1 - v.lope.depth / 2;
      lfo.connect(depth).connect(body.gain);
      lfo.start();
      nodes.push(lfo);
      lope = lfo;
    }
    // Turbo whistle: a quiet sine high above the note.
    let whine = null;
    if (v.whine) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      const wg = ctx.createGain();
      wg.gain.value = v.whine.gain;
      o.connect(wg).connect(g);
      o.start();
      nodes.push(o);
      whine = o;
    }
    // Turbo whoosh: filtered noise that grows with speed.
    let whoosh = null;
    if (v.whoosh) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 2500;
      f.Q.value = 0.8;
      const wg = ctx.createGain();
      wg.gain.value = 0;
      src.connect(f).connect(wg).connect(g);
      src.start();
      nodes.push(src);
      whoosh = wg;
    }
    return {
      g,
      nodes,
      set(level, t) {
        const f = enginePitch(engineType, level);
        for (const { o, mult } of oscs) o.frequency.setTargetAtTime(f * mult, t, 0.04);
        if (lope) lope.frequency.setTargetAtTime(f * v.lope.mult, t, 0.04);
        if (whine) whine.frequency.setTargetAtTime(f * v.whine.mult, t, 0.06);
        if (whoosh) whoosh.gain.setTargetAtTime(level * v.whoosh, t, 0.2);
        g.gain.setTargetAtTime(level > 0.01 ? v.gain[0] + level * v.gain[1] : 0, t, 0.12);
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
