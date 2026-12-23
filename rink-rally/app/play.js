// Phone controller: join with the room code, pick a number, then steer.
import { connect } from './net.js';
import { MODE } from './transport.js';
import { MAX_CARS, TEAMS, teamOf, trackById } from './race.js';
import { drawPlayerCard, shareCanvas } from './sharecard.js';
import { count } from './stats.js';
count('page/play', 'Rink Rally controller');
import { colorFor, onAccessChange, displayOptions } from './access.js';
import { registerServiceWorker } from './pwa.js';
registerServiceWorker();
import { pose, tiltInput, neutralFrom } from './tilt.js';
import { showVersion, wireHelpButtons, maybeShowWhatsNew } from './whatsnew.js';
import { buzz, hapticsOn, setHaptics } from './haptics.js';

showVersion();
wireHelpButtons();
maybeShowWhatsNew();

const $ = (id) => document.getElementById(id);
const screens = ['join-screen', 'lobby-screen', 'race-screen', 'result-screen'];
let current = 'join-screen';
function show(id) {
  current = id;
  for (const s of screens) $(s).classList.toggle('hidden', s !== id);
  applyView();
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
      assistSynced = false;
      sessionStorage.setItem('zr-player', JSON.stringify(joined));
      $('join-error').textContent = '';
      sendStyle();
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
  el.style.background = colorFor(num);
}

// Number picker buttons.
for (let n = 1; n <= MAX_CARS; n++) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = n;
  b.style.background = colorFor(n);
  b.dataset.num = n;
  b.addEventListener('click', () => net.send({ t: 'pick', num: n }));
  $('picker').append(b);
}

// ---------- Custom resurfacer: a hat for the driver and a name decal ----------
const HATS = [
  ['none', '🚫', 'No hat'],
  ['toque', '🧶', 'Toque'],
  ['cap', '🧢', 'Ball cap'],
  ['helmet', '⛑️', 'Helmet'],
  ['cowboy', '🤠', 'Cowboy hat'],
  ['crown', '👑', 'Crown'],
  ['party', '🥳', 'Party hat'],
];
const STYLE_KEY = 'zr-style';
const style = { hat: 'none', decal: true, ...JSON.parse(localStorage.getItem(STYLE_KEY) || '{}') };
function sendStyle() {
  net.send({ t: 'style', hat: style.hat, decal: style.decal });
}
function setStyle(change) {
  Object.assign(style, change);
  localStorage.setItem(STYLE_KEY, JSON.stringify(style));
  for (const b of $('hat-picker').children) b.setAttribute('aria-pressed', String(b.dataset.hat === style.hat));
  $('decal').checked = style.decal;
  if (joined) sendStyle();
}
for (const [id, emoji, label] of HATS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.hat = id;
  b.textContent = emoji;
  b.title = label;
  b.setAttribute('aria-label', label);
  b.addEventListener('click', () => setStyle({ hat: id }));
  $('hat-picker').append(b);
}
$('decal').addEventListener('change', (e) => setStyle({ decal: e.target.checked }));
setStyle({});

let lastLobby = null;
function onLobby(msg) {
  if (!joined) return;
  lastLobby = msg;
  myNum = msg.you;
  const me = msg.players.find((p) => p.num === myNum);
  if (!me) return;
  for (const el of [$('my-badge'), $('race-badge'), $('result-badge')]) setBadge(el, myNum);
  $('my-name').textContent = `${me.name} · resurfacer #${myNum}${msg.teams ? ` · ${TEAMS[teamOf(myNum)].emoji} ${TEAMS[teamOf(myNum)].name}` : ''}`;
  const owners = new Map(msg.players.map((p) => [p.num, p]));
  [...$('picker').children].forEach((b, i) => {
    const n = i + 1;
    const owner = owners.get(n);
    b.classList.toggle('mine', n === myNum);
    b.innerHTML = msg.teams ? `${n}<span class="picker-team">${TEAMS[teamOf(n)].emoji}</span>` : String(n);
    b.classList.toggle('taken', !!owner && !owner.bot && n !== myNum);
    b.disabled = !!owner && !owner.bot && n !== myNum;
  });
  // Kid assist: the room remembers it per driver; this phone remembers it too.
  if (!assistSynced) {
    assistSynced = true;
    if (!!settings.assist !== !!me.assist) net.send({ t: 'assist', on: !!settings.assist });
  } else if (!!me.assist !== !!settings.assist) {
    settings.assist = !!me.assist; // the big screen changed it
    saveSettings();
  }
  $('assist').checked = !!settings.assist;
  phase = msg.phase;
  if (msg.phase === 'lobby') show('lobby-screen');
  else if (msg.phase === 'countdown' || msg.phase === 'racing') show('race-screen');
}

let wasCounting = false;
let assistSynced = false;
let lastCount = 0;

const ORD = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

let lastResult = null;
$('share-mine').addEventListener('click', () => {
  if (!lastResult) return;
  const card = drawPlayerCard({ ...lastResult, color: colorFor(lastResult.num), trackName: trackById(lastLobby?.track).name });
  shareCanvas(card, 'my-rink-rally.png', lastResult.place === 1 ? 'I won the Rink Rally!' : `I finished ${ORD(lastResult.place)} in the Rink Rally!`);
});

function onRace(msg) {
  phase = msg.phase;
  if (msg.phase === 'finished') {
    show('result-screen');
    const mine = msg.results?.find((r) => r.num === myNum);
    const winner = msg.results?.[0];
    $('result-place').textContent = !mine ? 'Race over' : mine.place === 1 ? 'YOU WIN!' : mine.time == null ? "Didn't finish" : `${ORD(mine.place)} place`;
    const clean = msg.mode === 'clean';
    if (clean && mine) $('result-place').textContent = mine.place === 1 ? 'YOU WIN!' : `${ORD(mine.place)} place`;
    const detail =
      winner && mine?.place !== 1 ? `Resurfacer #${winner.num} (${winner.name}) won.` : clean && mine ? `You cleaned ${mine.cleaned}% of the ice.` : mine?.time ? `Time ${mine.time.toFixed(1)}s` : '';
    $('result-detail').textContent = detail + (mine?.cleanest ? ' 🧽 Cleanest sheet!' : '');
    $('result-season').textContent = mine ? `+${mine.points} points · ${mine.season} this season` : '';
    const ts = msg.teamScore;
    const myTeam = mine?.team ? TEAMS[mine.team] : null;
    $('result-team').textContent =
      ts && myTeam ? `${myTeam.emoji} ${myTeam.name} ${ts.winner === 'tie' ? 'tied' : ts.winner === mine.team ? 'won!' : 'lost'} · ❄️ ${ts.frost} – 🔥 ${ts.blaze} ${ts.unit}` : '';
    lastResult = mine ? { ...mine, count: msg.results.length, mode: msg.mode, teamScore: ts } : null;
    $('share-mine').classList.toggle('hidden', !lastResult);
    sendInput(true);
    return;
  }
  show('race-screen');
  const counting = msg.phase === 'countdown';
  if (counting && !wasCounting) startCountdownCalibration();
  // Buzzes: each countdown number, GO, and whatever happened to my resurfacer.
  const n = counting ? Math.ceil(-msg.clock) : 0;
  if (counting && n !== lastCount) buzz('count');
  if (!counting && wasCounting) buzz('go');
  lastCount = n;
  for (const e of new Set(msg.ev ?? [])) buzz(e);
  $('race-boost').classList.toggle('hidden', !msg.boost);
  $('race-assist').classList.toggle('hidden', !msg.assist);
  wasCounting = counting;
  $('count').classList.toggle('hidden', !counting && msg.clock > 0.8);
  $('count').textContent = counting ? Math.ceil(-msg.clock) : 'GO!';
  $('race-place').textContent = msg.fin != null ? `Finished ${ORD(msg.place)}` : `P${msg.place} of ${msg.count}`;
  $('race-lap').textContent = msg.mode === 'clean' ? `🧽 ${Math.round(msg.cl)}% · ${Math.ceil(msg.left ?? 0)}s` : `Lap ${msg.lap}/${msg.laps}`;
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

// ---------- Tilt ----------
// Settings live in localStorage, so each phone remembers its own choice.
const SETTINGS_KEY = 'zr-controls';
const settings = { mode: 'buttons', pedals: true, sens: 'normal', view: 'auto', ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

// iPhone and iPad only share motion with https pages, and only after a tap.
const canTilt = 'DeviceOrientationEvent' in window && window.isSecureContext;
const needsPermission = typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';

let tiltState = 'off'; // off | waiting (listening, nothing yet) | needs-tap | on
let tiltOut = { steer: 0, throttle: 0 };
let neutral = null; // the pose that means straight and coasting
let calibrate = 0; // samples still to average into neutral
let noEventsTimer = 0;

function screenAngle() {
  // Add our own CSS turn of the race screen (Driving view) to Safari's.
  return (screen.orientation?.angle ?? window.orientation ?? 0) + rotation;
}

// ---------- Driving view ----------
// iPhone Safari can't lock the orientation of a web page, so we work with it:
// Auto follows the phone. Upright or Sideways turn the race screen 90° with CSS
// whenever Safari's layout is the other way, which also works when Portrait
// Orientation Lock is on.
let rotation = 0; // 0, 90 (clockwise) or -90
function applyView() {
  const vpPortrait = innerHeight >= innerWidth;
  const want = settings.view === 'auto' ? (vpPortrait ? 'portrait' : 'landscape') : settings.view;
  const turn = want === 'landscape' && vpPortrait ? 90 : want === 'portrait' && !vpPortrait ? -90 : 0;
  // Only the race screen (and Controls opened from it) turns; typing stays upright.
  const next = current === 'race-screen' ? turn : 0;
  if (next !== rotation) {
    rotation = next;
    recalibrate();
  }
  const b = document.body.classList;
  b.toggle('rot-cw', rotation === 90);
  b.toggle('rot-ccw', rotation === -90);
  const layoutPortrait = rotation ? want === 'portrait' : vpPortrait;
  b.toggle('layout-portrait', layoutPortrait);
  b.toggle('compact-landscape', !layoutPortrait && Math.min(innerWidth, innerHeight) < 500);
  for (const btn of document.querySelectorAll('[data-view]')) btn.setAttribute('aria-pressed', String(btn.dataset.view === settings.view));
  $('view-note').textContent =
    settings.view === 'landscape'
      ? 'Turn the phone sideways with its top to the left. Works even with Portrait Orientation Lock on.'
      : settings.view === 'portrait'
        ? 'Hold the phone upright. GAS and BRAKE sit under the steering.'
        : 'Follows how you hold the phone. If it stays upright, Portrait Orientation Lock may be on: pick Sideways.';
}
addEventListener('resize', applyView);

function onOrientation(e) {
  if (e.beta == null && e.gamma == null) return; // desktop browsers send empty events
  if (tiltState !== 'on') {
    tiltState = 'on';
    clearTimeout(noEventsTimer);
    if (!neutral) calibrate = 10;
    refreshTiltUI();
  }
  const now = pose(e.beta, e.gamma, screenAngle());
  if (!neutral || calibrate > 0) {
    // Average the first samples so one shaky reading doesn't set neutral.
    const n = neutral ? 0.25 : 1;
    neutral = neutralFrom(neutral ? { roll: neutral.roll + (now.roll - neutral.roll) * n, pitch: neutral.pitch + (now.pitch - neutral.pitch) * n } : now);
    calibrate = Math.max(0, calibrate - 1);
  }
  tiltOut = tiltInput(now, neutral, settings.sens);
  drawGauges();
  sendInput(false);
}

function recalibrate() {
  neutral = null;
  calibrate = 10;
}

// The countdown is when people settle into how they'll hold the phone.
let countdownCal = 0;
function startCountdownCalibration() {
  if (tiltState !== 'on') return;
  clearInterval(countdownCal);
  recalibrate();
  // Keep easing neutral toward the current pose for most of the countdown.
  let ticks = 0;
  countdownCal = setInterval(() => {
    calibrate = Math.max(calibrate, 2);
    if (++ticks > 20) clearInterval(countdownCal);
  }, 100);
}

async function startTilt(fromTap) {
  setTiltError('');
  if (!canTilt) return stopTilt(location.protocol === 'https:' ? "This device doesn't report tilt." : 'Tilt needs the https site.');
  if (needsPermission) {
    if (!fromTap) {
      // We can't ask without a tap. Listen anyway in case Safari remembers the answer.
      listen();
      noEventsTimer = setTimeout(() => {
        if (tiltState === 'waiting') {
          tiltState = 'needs-tap';
          refreshTiltUI();
        }
      }, 800);
      return;
    }
    let answer = 'denied';
    try {
      answer = await DeviceOrientationEvent.requestPermission();
    } catch {
      /* Safari throws if this wasn't a tap */
    }
    if (answer !== 'granted') {
      return stopTilt('Motion access was not allowed, so buttons are on. To be asked again, close this Safari tab, open the game again, and pick Tilt.');
    }
  }
  listen();
  noEventsTimer = setTimeout(() => {
    if (tiltState === 'waiting') stopTilt("This device doesn't report tilt, so buttons are on.");
  }, 1500);
}

function listen() {
  tiltState = 'waiting';
  removeEventListener('deviceorientation', onOrientation);
  addEventListener('deviceorientation', onOrientation);
  refreshTiltUI();
}

function stopTilt(error) {
  removeEventListener('deviceorientation', onOrientation);
  clearTimeout(noEventsTimer);
  tiltState = 'off';
  tiltOut = { steer: 0, throttle: 0 };
  if (error) {
    settings.mode = 'buttons';
    saveSettings();
    setTiltError(error);
  }
  refreshTiltUI();
  sendInput(true);
}

function setTiltError(text) {
  $('tilt-error').textContent = text;
  if (text) openSettings();
}

function setMode(mode, fromTap) {
  settings.mode = mode;
  saveSettings();
  if (mode === 'tilt') startTilt(fromTap);
  else stopTilt();
  refreshTiltUI();
}

function drawGauges() {
  const pedals = settings.pedals;
  for (const dot of document.querySelectorAll('.g-dot')) {
    // steer > 0 is left, so flip it for the screen. 140% of the dot reaches the rim.
    dot.style.transform = `translate(${-tiltOut.steer * 140}%, ${pedals ? -tiltOut.throttle * 140 : 0}%)`;
  }
}

function refreshTiltUI() {
  const tilt = settings.mode === 'tilt';
  const c = $('controls');
  c.classList.toggle('tilt', tilt);
  c.classList.toggle('tilt-all', tilt && settings.pedals);
  document.body.classList.toggle('tilt-pedals', settings.pedals);
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === settings.mode));
  for (const el of document.querySelectorAll('.mode-name')) el.textContent = tilt ? 'Tilt' : 'Buttons';
  for (const b of document.querySelectorAll('[data-tilt-enable]')) b.classList.toggle('hidden', !(tilt && tiltState === 'needs-tap'));
  $('tilt-options').classList.toggle('hidden', !tilt);
  $('tilt-pedals').checked = settings.pedals;
  $('tilt-sens').value = settings.sens;
  $('tilt-unsupported').textContent = canTilt ? '' : location.protocol === 'https:' ? "This device doesn't report tilt." : 'Tilt works on the https site (centerlinesports.app).';
  document.querySelector('[data-mode="tilt"]').disabled = !canTilt;
  $('tilt-hint').textContent =
    tiltState === 'needs-tap' ? '' : tiltState !== 'on' ? 'Starting tilt…' : settings.pedals ? 'Tip forward for gas, back to brake. Lean to steer.' : 'Lean the phone to steer.';
  drawGauges();
}

function openSettings() {
  refreshTiltUI();
  $('settings').classList.remove('hidden');
}

for (const b of document.querySelectorAll('[data-open-settings]')) b.addEventListener('click', openSettings);
$('settings-done').addEventListener('click', () => {
  $('settings').classList.add('hidden');
  setTiltError('');
});
// Mode buttons call requestPermission straight from the tap, as Safari requires.
for (const b of document.querySelectorAll('[data-mode]')) b.addEventListener('click', () => setMode(b.dataset.mode, true));
for (const b of document.querySelectorAll('[data-tilt-enable]')) b.addEventListener('click', () => startTilt(true));
for (const b of document.querySelectorAll('[data-recal]')) b.addEventListener('click', recalibrate);
for (const b of document.querySelectorAll('[data-view]'))
  b.addEventListener('click', () => {
    settings.view = b.dataset.view;
    saveSettings();
    applyView();
  });
$('tilt-pedals').addEventListener('change', (e) => {
  settings.pedals = e.target.checked;
  saveSettings();
  refreshTiltUI();
});
$('display-options').append(displayOptions());
onAccessChange(() => {
  for (const b of $('picker').children) b.style.background = colorFor(Number(b.dataset.num));
  if (lastLobby) onLobby(lastLobby);
  else if (myNum) for (const el of [$('my-badge'), $('race-badge'), $('result-badge')]) setBadge(el, myNum);
});
$('assist').checked = !!settings.assist;
$('assist').addEventListener('change', (e) => {
  settings.assist = e.target.checked;
  saveSettings();
  net.send({ t: 'assist', on: settings.assist });
});
$('haptics').checked = hapticsOn();
$('haptics').addEventListener('change', (e) => {
  setHaptics(e.target.checked);
  if (e.target.checked) buzz('bump');
});
$('tilt-sens').addEventListener('change', (e) => {
  settings.sens = e.target.value;
  saveSettings();
});
// Turning the phone changes which way is "level", so start over.
screen.orientation?.addEventListener?.('change', recalibrate);
addEventListener('orientationchange', recalibrate);

if (settings.mode === 'tilt') startTilt(false);
refreshTiltUI();
applyView();

let lastSent = '';
const q = (v) => Math.round(v * 20) / 20; // 0.05 steps, so tilt doesn't flood the network
function sendInput(force) {
  if (!joined) return;
  const tiltOn = settings.mode === 'tilt' && tiltState === 'on';
  // Buttons and keys win while held, so a Mac keyboard and the pads always work.
  const steerButtons = (held.left ? 1 : 0) - (held.right ? 1 : 0);
  const throttleButtons = (held.gas ? 1 : 0) - (held.rev ? 1 : 0);
  // Positive steer turns left (counter-clockwise), the racing direction.
  const steer = tiltOn && !held.left && !held.right ? tiltOut.steer : steerButtons;
  const tiltPedals = tiltOn && settings.pedals && !held.gas && !held.rev;
  const throttle = phase === 'racing' ? (tiltPedals ? tiltOut.throttle : throttleButtons) : 0;
  const msg = { t: 'input', steer: q(steer), throttle: q(throttle) };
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
    if (!e.target.closest('input, select, .settings, .whats-new')) e.preventDefault();
  },
  { passive: false },
);
