// Phone controller: join with the room code, pick a number, then steer.
import { connect } from './net.js';
import { MODE } from './transport.js';
import { COLORS, MAX_CARS } from './race.js';

const $ = (id) => document.getElementById(id);
const screens = ['join-screen', 'lobby-screen', 'race-screen', 'result-screen'];
function show(id) {
  for (const s of screens) $(s).classList.toggle('hidden', s !== id);
}

const params = new URLSearchParams(location.search);
const saved = JSON.parse(sessionStorage.getItem('zr-player') || 'null'); // { code, playerId }
$('code').value = (params.get('code') || saved?.code || '').toUpperCase();
$('name').value = localStorage.getItem('zr-name') || '';

let joined = null; // { code, playerId }
let myNum = null;
let phase = 'lobby';
let typedCode = null; // the code from the join form, once sent

const handlers = {
  code: saved?.code,
  onOpen() {
    // Rejoin after a reload or a dropped connection.
    const again = joined || (saved && (!typedCode || typedCode === saved.code) ? saved : null);
    if (again) net.send({ t: 'join', code: again.code, playerId: again.playerId, name: $('name').value });
  },
  onStatus(ok) {
    $('offline').classList.toggle('hidden', ok);
  },
  onMessage(msg) {
    if (msg.t === 'error') {
      $('join-error').textContent = msg.msg;
      if (!joined) {
        sessionStorage.removeItem('zr-player');
        show('join-screen');
      }
    } else if (msg.t === 'joined') {
      joined = { code: msg.code, playerId: msg.playerId };
      sessionStorage.setItem('zr-player', JSON.stringify(joined));
      $('join-error').textContent = '';
    } else if (msg.t === 'kicked') {
      joined = null;
      sessionStorage.removeItem('zr-player');
      $('join-error').textContent = 'You were removed from the race.';
      show('join-screen');
    } else if (msg.t === 'lobby') {
      onLobby(msg);
    } else if (msg.t === 'me') {
      onRace(msg);
    }
  },
};
// Without the Node server, phones connect straight to the big screen (see p2p.js).
const net = MODE === 'p2p' ? (await import('./p2p.js')).joinPeer(handlers) : connect(handlers);

$('join-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('code').value.trim().toUpperCase();
  const name = $('name').value.trim();
  if (code.length !== 4) {
    $('join-error').textContent = 'The code has 4 letters.';
    return;
  }
  localStorage.setItem('zr-name', name);
  $('join-error').textContent = MODE === 'p2p' ? 'Connecting…' : '';
  typedCode = code;
  net.send({ t: 'join', code, name, playerId: saved?.code === code ? saved.playerId : undefined });
});

function setBadge(el, num) {
  el.textContent = num;
  el.style.background = COLORS[num - 1];
}

// Number picker buttons.
for (let n = 1; n <= MAX_CARS; n++) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = n;
  b.style.background = COLORS[n - 1];
  b.addEventListener('click', () => net.send({ t: 'pick', num: n }));
  $('picker').append(b);
}

function onLobby(msg) {
  if (!joined) return;
  myNum = msg.you;
  const me = msg.players.find((p) => p.num === myNum);
  if (!me) return;
  for (const el of [$('my-badge'), $('race-badge'), $('result-badge')]) setBadge(el, myNum);
  $('my-name').textContent = `${me.name} · Zamboni #${myNum}`;
  const owners = new Map(msg.players.map((p) => [p.num, p]));
  [...$('picker').children].forEach((b, i) => {
    const n = i + 1;
    const owner = owners.get(n);
    b.classList.toggle('mine', n === myNum);
    b.classList.toggle('taken', !!owner && !owner.bot && n !== myNum);
    b.disabled = !!owner && !owner.bot && n !== myNum;
  });
  phase = msg.phase;
  if (msg.phase === 'lobby') show('lobby-screen');
  else if (msg.phase === 'countdown' || msg.phase === 'racing') show('race-screen');
}

const ORD = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

function onRace(msg) {
  phase = msg.phase;
  if (msg.phase === 'finished') {
    show('result-screen');
    const mine = msg.results?.find((r) => r.num === myNum);
    const winner = msg.results?.[0];
    $('result-place').textContent = !mine ? 'Race over' : mine.place === 1 ? 'YOU WIN!' : mine.time == null ? "Didn't finish" : `${ORD(mine.place)} place`;
    $('result-detail').textContent =
      winner && mine?.place !== 1 ? `Zamboni #${winner.num} (${winner.name}) won.` : mine?.time ? `Time ${mine.time.toFixed(1)}s` : '';
    sendInput(true);
    return;
  }
  show('race-screen');
  const counting = msg.phase === 'countdown';
  $('count').classList.toggle('hidden', !counting && msg.clock > 0.8);
  $('count').textContent = counting ? Math.ceil(-msg.clock) : 'GO!';
  $('race-place').textContent = msg.fin != null ? `Finished ${ORD(msg.place)}` : `P${msg.place} of ${msg.count}`;
  $('race-lap').textContent = `Lap ${msg.lap}/${msg.laps}`;
}

// ---------- Controls ----------

const held = { left: false, right: false, gas: false, rev: false };
const pointers = new Map(); // pointerId -> key

function refreshPads() {
  for (const pad of document.querySelectorAll('.pad')) pad.classList.toggle('on', held[pad.dataset.key]);
}

function release(id) {
  const key = pointers.get(id);
  if (!key) return;
  pointers.delete(id);
  held[key] = [...pointers.values()].includes(key);
  refreshPads();
  sendInput(true);
}

for (const pad of document.querySelectorAll('.pad')) {
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pad.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, pad.dataset.key);
    held[pad.dataset.key] = true;
    refreshPads();
    sendInput(true);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, (e) => release(e.pointerId));
}

// Keyboard too, for testing on a Mac.
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'gas', ArrowDown: 'rev', a: 'left', d: 'right', w: 'gas', s: 'rev' };
addEventListener('keydown', (e) => {
  if (KEYS[e.key] && document.activeElement?.tagName !== 'INPUT') {
    held[KEYS[e.key]] = true;
    refreshPads();
    sendInput(true);
  }
});
addEventListener('keyup', (e) => {
  if (KEYS[e.key]) {
    held[KEYS[e.key]] = false;
    refreshPads();
    sendInput(true);
  }
});

// Optional tilt steering. iPhone only allows it on https pages.
let tilt = null; // latest steer value from tilt, or null when off
function tiltSteer(e) {
  const angle = screen.orientation?.angle ?? window.orientation ?? 0;
  let v;
  if (angle === 90) v = e.beta;
  else if (angle === -90 || angle === 270) v = -e.beta;
  else v = e.gamma;
  tilt = Math.max(-1, Math.min(1, (v || 0) / 25));
}
if ('DeviceOrientationEvent' in window && window.isSecureContext) {
  $('tilt-toggle').classList.remove('hidden');
  $('tilt-toggle').addEventListener('click', async () => {
    if (tilt !== null) {
      removeEventListener('deviceorientation', tiltSteer);
      tilt = null;
      $('tilt-toggle').textContent = 'Tilt to steer';
      $('controls').classList.remove('tilt');
      return;
    }
    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const ok = await DeviceOrientationEvent.requestPermission();
        if (ok !== 'granted') return;
      }
      tilt = 0;
      addEventListener('deviceorientation', tiltSteer);
      $('tilt-toggle').textContent = 'Use buttons';
      $('controls').classList.add('tilt');
    } catch {
      /* not allowed */
    }
  });
}

let lastSent = '';
function sendInput(force) {
  if (!joined) return;
  const steerButtons = (held.left ? 1 : 0) - (held.right ? 1 : 0);
  // Positive steer turns left (counter-clockwise), the racing direction.
  const steer = tilt !== null ? -tilt : steerButtons;
  const throttle = phase === 'racing' ? (held.gas ? 1 : 0) - (held.rev ? 1 : 0) : 0;
  const msg = { t: 'input', steer: Math.round(steer * 100) / 100, throttle };
  const key = JSON.stringify(msg);
  if (!force && key === lastSent) return;
  lastSent = key;
  net.send(msg);
}
// Resend often so tilt is smooth and a lost packet doesn't stick a key.
setInterval(() => sendInput(true), 100);

// Stop iOS from zooming or scrolling while people mash buttons.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener(
  'touchmove',
  (e) => {
    if (!e.target.closest('input')) e.preventDefault();
  },
  { passive: false },
);
