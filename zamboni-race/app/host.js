// The big screen: lobby with the join code, then the race with a top view and a driver cam.
import * as THREE from 'three';
import { connect } from './net.js';
import { MODE } from './transport.js';
import { gridSpot, CLEAN_TIMES, trackById, TEAMS, teamOf, RINK } from './race.js';
import { drawResultsCard, shareCanvas } from './sharecard.js';
import { count } from './stats.js';
import { access, colorFor, onAccessChange, displayOptions } from './access.js';
import { registerServiceWorker, lockLandscape } from './pwa.js';
registerServiceWorker();
import { Ice, buildArena, buildZamboni, buildItem } from './zamboni.js';
import { sfx, unlock, engineHum, soundOn, setSound, engineSound, setEngineSound, ENGINES, RACE_VOICES } from './sound.js';
import { showVersion, wireHelpButtons, maybeShowWhatsNew } from './whatsnew.js';

const $ = (id) => document.getElementById(id);

showVersion();
wireHelpButtons();
maybeShowWhatsNew();

// ---------- 3D scene ----------

const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setScissorTest(true);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1220);
scene.fog = new THREE.Fog(0x0a1220, 70, 140);

// The rink theme comes from the room, so every screen watching it matches.
// So does the track layout (cones, gates, divider and start line).
let theme = 'arena';
let track = trackById('oval');
const ice = new Ice(theme, track);
let arena = buildArena(scene, ice, theme, track);
function rebuildArena() {
  scene.remove(arena);
  arena.traverse((o) => o.geometry?.dispose?.());
  ice.setLook(theme, track);
  arena = buildArena(scene, ice, theme, track);
}
function setTheme(next) {
  if (next === theme) return;
  theme = next;
  rebuildArena();
}
function setTrack(id) {
  if (trackById(id) === track) return;
  track = trackById(id);
  ice.reset();
  rebuildArena();
}

const topCam = new THREE.PerspectiveCamera(36, 16 / 9, 1, 300);
const driverCam = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 200);
// Replay side camera: a TV camera up in the south stands (by the finish line)
// with a long lens, on a rail that slides along with the car it follows.
const sideCam = new THREE.PerspectiveCamera(30, 16 / 9, 0.5, 250);
let sideCamX = null;
const sideLook = new THREE.Vector3();
function aimSideCam(s) {
  if (!s) return;
  const goal = THREE.MathUtils.clamp(s.x, -RINK.halfLength + 4, RINK.halfLength - 4);
  sideCamX = sideCamX == null ? goal : sideCamX + (goal - sideCamX) * 0.06;
  sideCam.position.set(sideCamX, 7.5, RINK.halfWidth + 9);
  const target = new THREE.Vector3(s.x + Math.cos(s.h) * 1.5, 0.6, -(s.y + Math.sin(s.h) * 1.5));
  if (sideLook.lengthSq() === 0) sideLook.copy(target);
  else sideLook.lerp(target, 0.15);
  sideCam.lookAt(sideLook);
}

let bigIsTop = true; // V swaps which view is big
let viewport = { w: innerWidth, h: innerHeight };
let pip = { x: 0, y: 0, w: 0, h: 0 };

function layout() {
  viewport = { w: innerWidth, h: innerHeight };
  renderer.setSize(viewport.w, viewport.h, false);
  const w = Math.round(viewport.w * 0.3);
  const h = Math.round((w * 9) / 16);
  const margin = Math.round(viewport.w * 0.015);
  // Solo puts touch pads in both bottom corners, so the driver cam sits between them.
  const soloLayout = new URLSearchParams(location.search).has('solo');
  pip = { x: soloLayout ? Math.round((viewport.w - w) / 2) : viewport.w - w - margin, y: margin, w, h }; // y measured from the bottom (WebGL)
  const frame = $('pip-frame');
  Object.assign(frame.style, { left: `${pip.x - 4}px`, bottom: `${pip.y - 4}px`, width: `${w + 8}px`, height: `${h + 8}px` });
}
addEventListener('resize', layout);
layout();

// The big top view can be moved: drag to slide it, scroll or pinch to zoom,
// double-click or ⌖ Reset view to put it back. view.zoom 1 = the whole rink.
const view = { zoom: 1, x: 0, z: 0 };
const VIEW_ZOOM = [1, 5];
let bigView = 'top';
function fitTopCam(cam, aspect, movable = false) {
  cam.aspect = aspect;
  const vfov = THREE.MathUtils.degToRad(cam.fov);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
  if (aspect < 0.9) {
    // Tall screens (a phone held upright): turn the rink so its long side runs up the screen.
    const height = Math.max(19 / Math.tan(hfov / 2), 36 / Math.tan(vfov / 2));
    cam.up.set(1, 0, 0);
    cam.position.set(-height * 0.3, height, 0);
    cam.lookAt(-1.5, 0, 0);
  } else {
    const height = Math.max(36 / Math.tan(hfov / 2), 19 / Math.tan(vfov / 2));
    cam.up.set(0, 1, 0);
    cam.position.set(0, height, height * 0.3);
    cam.lookAt(0, 0, 1.5);
  }
  if (movable && (view.zoom !== 1 || view.x || view.z)) {
    const look = new THREE.Vector3();
    cam.getWorldDirection(look);
    // The point the camera looks at on the ice, then slide and move in.
    const t = -cam.position.y / look.y;
    const target = cam.position.clone().addScaledVector(look, t);
    const offset = cam.position.clone().sub(target).divideScalar(view.zoom);
    target.x += view.x;
    target.z += view.z;
    cam.position.copy(target).add(offset);
    cam.lookAt(target);
  }
  cam.far = Math.max(300, cam.position.length() * 2);
  cam.updateProjectionMatrix();
}

function clampView() {
  view.zoom = THREE.MathUtils.clamp(view.zoom, VIEW_ZOOM[0], VIEW_ZOOM[1]);
  view.x = THREE.MathUtils.clamp(view.x, -RINK.halfLength, RINK.halfLength);
  view.z = THREE.MathUtils.clamp(view.z, -RINK.halfWidth - 4, RINK.halfWidth + 4);
  $('view-reset').classList.toggle('hidden', view.zoom === 1 && !view.x && !view.z);
}
function resetView() {
  Object.assign(view, { zoom: 1, x: 0, z: 0 });
  clampView();
}
$('view-reset').addEventListener('click', resetView);
// Screen pixels to meters on the ice, along the camera's own right and up.
function panBy(dx, dy) {
  const cam = topCam;
  const dist = cam.position.distanceTo(new THREE.Vector3(view.x, 0, view.z));
  const perPx = (2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / viewport.h;
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0).setY(0).normalize();
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1).setY(0).normalize();
  view.x += (-right.x * dx + up.x * dy) * perPx;
  view.z += (-right.z * dx + up.z * dy) * perPx;
  clampView();
}
const viewPointers = new Map();
let pinchFrom = null;
canvas.style.touchAction = 'none';
let lastTap = { t: 0, x: 0, y: 0 };
canvas.addEventListener('pointerdown', (e) => {
  if (bigView !== 'top') return;
  // A quick double tap resets the view (iPad Safari has no double-click here).
  if (e.pointerType === 'touch') {
    const now = performance.now();
    if (now - lastTap.t < 300 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) resetView();
    lastTap = { t: now, x: e.clientX, y: e.clientY };
  }
  canvas.setPointerCapture(e.pointerId);
  viewPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  pinchFrom = null;
});
canvas.addEventListener('pointermove', (e) => {
  const last = viewPointers.get(e.pointerId);
  if (!last) return;
  const now = { x: e.clientX, y: e.clientY };
  if (viewPointers.size === 1) panBy(now.x - last.x, now.y - last.y);
  viewPointers.set(e.pointerId, now);
  if (viewPointers.size === 2) {
    const [a, b] = [...viewPointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchFrom) {
      view.zoom *= d / pinchFrom;
      clampView();
    }
    pinchFrom = d;
  }
});
for (const type of ['pointerup', 'pointercancel']) {
  canvas.addEventListener(type, (e) => {
    viewPointers.delete(e.pointerId);
    pinchFrom = null;
  });
}
canvas.addEventListener(
  'wheel',
  (e) => {
    if (bigView !== 'top') return;
    e.preventDefault();
    view.zoom *= Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)); // ctrlKey: a trackpad pinch
    clampView();
  },
  { passive: false },
);
canvas.addEventListener('dblclick', resetView);
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea') || bigView !== 'top') return;
  if (e.key === '+' || e.key === '=') view.zoom *= 1.25;
  else if (e.key === '-' || e.key === '_') view.zoom /= 1.25;
  else if (e.key === '0') return resetView();
  else return;
  clampView();
});

// ---------- Zambonis ----------

const cars = new Map(); // num -> { mesh, trail: {x, y} | null }

// Each driver's look (hat and name decal) comes with the lobby list.
function lookOf(num) {
  const p = lobbyInfo?.players.find((q) => q.num === num);
  return { name: p?.name ?? '', hat: p?.hat ?? 'none', decal: p?.decal !== false };
}

function syncCars(nums) {
  for (const [num, car] of cars) {
    if (!nums.includes(num)) {
      scene.remove(car.mesh);
      cars.delete(num);
    }
  }
  for (const num of nums) {
    const look = lookOf(num);
    const key = `${colorFor(num)}|${look.hat}|${look.decal ? look.name : ''}`;
    const old = cars.get(num);
    if (old?.key === key) continue;
    const mesh = buildZamboni(num, colorFor(num), look);
    if (old) {
      mesh.position.copy(old.mesh.position);
      mesh.rotation.copy(old.mesh.rotation);
      scene.remove(old.mesh);
    }
    scene.add(mesh);
    cars.set(num, { mesh, trail: old?.trail ?? null, key });
  }
}

function placeCar(car, x, y, h) {
  car.mesh.position.set(x, 0, -y);
  car.mesh.rotation.y = h;
}

function parkOnGrid(nums) {
  [...nums].sort((a, b) => a - b).forEach((num, i) => {
    const s = gridSpot(i, track);
    placeCar(cars.get(num), s.x, s.y, s.heading);
    cars.get(num).trail = null;
  });
}

// ---------- Network ----------

let phase = 'lobby';
let lobbyInfo = null;
let latest = null; // latest race state
const snaps = []; // recent states with arrival time, for smooth motion
let resultsShownAt = 0;

// ?watch=CODE: a spectator screen (say, a parent's phone) that shows the race
// but controls nothing. ?solo: you drive on this screen against CPU Zambonis.
const params = new URLSearchParams(location.search);
const watchCode = (params.get('watch') || '').trim().toUpperCase() || null;
const solo = !watchCode && params.has('solo');
document.body.classList.toggle('watching', !!watchCode);
count(watchCode ? 'page/watch' : solo ? 'page/solo' : 'page/host', 'Zamboni Race big screen');
document.body.classList.toggle('solo', solo);

const handlers = {
  code: watchCode, // phones-style connection for spectators (p2p)
  onOpen() {
    if (watchCode) net.send({ t: 'watch', code: watchCode });
    else net.send({ t: 'host', code: sessionStorage.getItem('zr-host-code') });
  },
  onStatus(ok) {
    $('offline').classList.toggle('hidden', ok);
  },
  onMessage(msg) {
    if (msg.t === 'room') {
      if (!watchCode) sessionStorage.setItem('zr-host-code', msg.code);
      $('code').textContent = msg.code;
      joinUrl = msg.joinUrl;
      $('join-url').textContent = msg.joinUrl.replace(/\?code=.*/, '');
      showQr(msg.joinUrl, 'qr');
      // The spectator link is the join link pointed at this page instead.
      showQr(msg.joinUrl.replace(/\/play(\.html)?\?code=/, '/host$1?watch='), 'watch-qr');
      if (solo) startSolo(msg.code);
    } else if (msg.t === 'error' && watchCode) {
      $('offline').textContent = msg.msg;
      $('offline').classList.remove('hidden');
    } else if (msg.t === 'lobby') {
      onLobby(msg);
    } else if (msg.t === 'state') {
      onState(msg);
    }
  },
};
let joinUrl = null;
// With the Node server it runs the race; without it (static site) this page does (see p2p.js).
const p2p = MODE === 'p2p' ? await import('./p2p.js') : null;
const net = p2p ? (watchCode ? p2p.joinPeer(handlers) : p2p.hostLocally(handlers)) : connect(handlers);
if (MODE === 'p2p') $('offline').textContent = "Can't reach the matchmaking service, so new phones can't join yet. Retrying…";

async function showQr(url, imgId) {
  if (MODE !== 'p2p') return void ($(imgId).src = `qr.svg?text=${encodeURIComponent(url)}`);
  const { default: qrcode } = await import('./vendor/qrcode.mjs');
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const svg = qr.createSvgTag({ cellSize: 4, margin: 4, scalable: true }).replace(/fill="black"/g, 'fill="#0b1f3a"');
  $(imgId).src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// ---------- Solo: drive on this screen ----------
let soloNet = null;
let soloNum = null;
let soloJoined = false;
function startSolo(code) {
  if (soloNet) return;
  const playerHandlers = {
    onOpen() {
      const saved = JSON.parse(sessionStorage.getItem('zr-solo-player') || 'null');
      soloNet.send({ t: 'join', code, name: localStorage.getItem('zr-name') || 'You', playerId: saved?.code === code ? saved.playerId : undefined });
    },
    onMessage(msg) {
      if (msg.t === 'joined') {
        sessionStorage.setItem('zr-solo-player', JSON.stringify({ code: msg.code, playerId: msg.playerId }));
        if (!soloJoined) {
          soloJoined = true;
          // Fill the field with CPUs the first time.
          if ((lobbyInfo?.players.length ?? 0) <= 1) for (let i = 0; i < 3; i++) net.send({ t: 'addBot' });
        }
      } else if (msg.t === 'lobby') {
        soloNum = msg.you;
      } else if (msg.t === 'me') {
        $('solo-boost').classList.toggle('hidden', !msg.boost);
      }
    },
  };
  soloNet = p2p ? net.localPlayer(playerHandlers) : connect(playerHandlers);
}

const soloHeld = { left: false, right: false, gas: false, rev: false };
function sendSolo() {
  if (!soloNet) return;
  const steer = (soloHeld.left ? 1 : 0) - (soloHeld.right ? 1 : 0);
  const throttle = phase === 'racing' ? (soloHeld.gas ? 1 : 0) - (soloHeld.rev ? 1 : 0) : 0;
  soloNet.send({ t: 'input', steer, throttle });
}
if (solo) {
  const SOLO_KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'gas', ArrowDown: 'rev', a: 'left', d: 'right', w: 'gas', s: 'rev' };
  addEventListener('keydown', (e) => {
    if (!SOLO_KEYS[e.key]) return;
    e.preventDefault();
    soloHeld[SOLO_KEYS[e.key]] = true;
    sendSolo();
  });
  addEventListener('keyup', (e) => {
    if (!SOLO_KEYS[e.key]) return;
    soloHeld[SOLO_KEYS[e.key]] = false;
    sendSolo();
  });
  const pointers = new Map();
  for (const pad of document.querySelectorAll('.solo-pad')) {
    const key = pad.dataset.key;
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pad.setPointerCapture?.(e.pointerId);
      pointers.set(e.pointerId, key);
      soloHeld[key] = true;
      pad.classList.add('on');
      sendSolo();
    });
    const up = (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      soloHeld[key] = [...pointers.values()].includes(key);
      pad.classList.toggle('on', soloHeld[key]);
      sendSolo();
    };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, up);
  }
  setInterval(sendSolo, 150); // so a lost message never sticks a key
}

const fmtClock = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;

function renderSeason(prefix, msg) {
  const table = msg.season ?? [];
  $(`${prefix}-season-races`).textContent = msg.racesRun ? `${msg.racesRun} race${msg.racesRun === 1 ? '' : 's'}` : '';
  $(`${prefix}-season-rows`).innerHTML = table
    .map(
      (r, i) =>
        `<div class="row"><span class="place">${i + 1}</span><span class="badge" style="background:${colorFor(r.num)}">${r.num}</span><span class="name">${escapeHtml(
          r.name,
        )}${r.bot ? ' <small>(CPU)</small>' : ''}</span><span class="wins" title="Wins">${r.wins ? `🏆${r.wins}` : ''}${r.cleanest ? ` 🧽${r.cleanest}` : ''}</span><span class="pts">${r.points} pts</span></div>`,
    )
    .join('');
  return table.length > 0;
}

function onLobby(msg) {
  lobbyInfo = msg;
  $('laps').textContent = msg.laps;
  $('time').textContent = fmtClock(msg.timeLimit ?? 90);
  const clean = msg.mode === 'clean';
  for (const b of document.querySelectorAll('[data-game-mode]')) b.setAttribute('aria-pressed', String(b.dataset.gameMode === msg.mode));
  $('laps-box').classList.toggle('hidden', clean);
  $('time-box').classList.toggle('hidden', !clean);
  $('mode-help').textContent = clean
    ? 'Clean the ice: drive anywhere. Whoever cleans the most scuffed ice before time runs out wins.'
    : 'Race laps: first past the checkered line after the last lap wins. Cleanest sheet earns 2 bonus points.';
  $('lobby-season').classList.toggle('hidden', !renderSeason('lobby', msg));
  if (phase === 'finished') renderSeason('results', msg);
  setTheme(msg.theme ?? 'arena');
  setTrack(msg.track ?? 'oval');
  for (const b of document.querySelectorAll('[data-theme]')) b.setAttribute('aria-pressed', String(b.dataset.theme === msg.theme));
  for (const b of document.querySelectorAll('[data-track]')) b.setAttribute('aria-pressed', String(b.dataset.track === track.id));
  $('track-help').textContent = `${track.name}: ${track.blurb}`;
  $('items-toggle').checked = msg.items !== false;
  $('teams-toggle').checked = !!msg.teams;
  document.body.classList.toggle('teams', !!msg.teams);
  const grid = $('player-grid');
  grid.innerHTML = '';
  if (!msg.players.length) {
    grid.innerHTML = '<div class="empty">Scan the code with a phone camera, or add CPU Zambonis.</div>';
  }
  for (const p of msg.players) {
    const el = document.createElement('div');
    el.className = 'player-card';
    el.innerHTML = `<span class="badge" style="background:${colorFor(p.num)}">${p.num}</span><span class="name"></span><span class="tag">${
      (msg.teams ? `${TEAMS[teamOf(p.num)].emoji} ` : '') + (p.bot ? 'CPU' : p.online ? '' : 'offline')
    }</span>${p.bot ? '' : `<button class="assist-btn" aria-pressed="${p.assist}" title="Kid assist: auto-gas and gentle steering">🧒</button>`}<button class="remove-btn" title="Remove">✕</button>`;
    el.querySelector('.name').textContent = p.name;
    el.querySelector('.remove-btn').addEventListener('click', () => net.send({ t: 'remove', num: p.num }));
    el.querySelector('.assist-btn')?.addEventListener('click', () => net.send({ t: 'assist', num: p.num, on: !p.assist }));
    grid.append(el);
  }
  for (const b of document.querySelectorAll('[data-cpu]')) b.setAttribute('aria-pressed', String(b.dataset.cpu === (msg.cpuLevel ?? 'normal')));
  $('watchers').textContent = msg.spectators ? `${msg.spectators} watching` : '';
  if (watchCode) $('watch-note').textContent = `Watching room ${msg.code}. The race shows here when the big screen starts it.`;
  $('start').disabled = msg.players.length === 0;
  $('add-bot').disabled = msg.players.length >= 8;

  const nums = msg.players.map((p) => p.num);
  if (msg.phase === 'lobby') {
    setPhase('lobby');
    syncCars(nums);
    parkOnGrid(nums);
  }
}

// ---------- Power-ups and hazards ----------
const itemMeshes = new Map(); // id -> mesh
function syncItems(list) {
  const live = new Set(list.map((it) => it.id));
  for (const [id, mesh] of itemMeshes) {
    if (!live.has(id)) {
      scene.remove(mesh);
      itemMeshes.delete(id);
    }
  }
  for (const it of list) {
    if (itemMeshes.has(it.id)) continue;
    const mesh = buildItem(it.k);
    mesh.position.set(it.x, 0, -it.y);
    scene.add(mesh);
    itemMeshes.set(it.id, mesh);
  }
}

// ---------- Sound cues from the race ----------
let lastCount = null;
function playCues(msg) {
  if (msg.phase === 'countdown') {
    const n = Math.ceil(-msg.clock);
    if (n !== lastCount && n >= 1 && n <= 3) sfx.beep();
    lastCount = n;
  } else if (msg.phase === 'racing' && lastCount != null) {
    sfx.go();
    lastCount = null;
  }
  const seen = new Set();
  for (const [, e] of msg.ev ?? []) {
    if (seen.has(e)) continue; // one of each per update is plenty
    seen.add(e);
    sfx[e]?.();
  }
}

function onState(msg) {
  if (msg.track) setTrack(msg.track);
  if (msg.phase === 'countdown' && phase !== 'countdown') {
    if (!watchCode) count(`race/${msg.track ?? 'oval'}/${msg.mode}${msg.teams ? '/teams' : ''}`, `Race: ${msg.cars.length} Zambonis`, true);
    ice.reset();
    snaps.length = 0;
    tape.length = 0;
    photo = null;
    syncCars(msg.cars.map((c) => c.n));
  }
  if (msg.phase !== 'countdown' && msg.clock > (tape.at(-1)?.clock ?? -1)) tape.push({ clock: msg.clock, cars: new Map(msg.cars.map((c) => [c.n, c])) });
  syncItems(msg.phase === 'finished' ? [] : msg.items ?? []);
  playCues(msg);
  if (msg.phase === 'finished' && phase !== 'finished') setTimeout(sfx.cheer, 600);
  for (const c of msg.cars) {
    const car = cars.get(c.n);
    if (car) car.mesh.userData.flame.visible = !!c.b;
  }
  latest = msg;
  snaps.push({ at: performance.now(), cars: new Map(msg.cars.map((c) => [c.n, c])) });
  while (snaps.length > 30) snaps.shift();
  setPhase(msg.phase);
  updateHud(msg);
}

function setPhase(p) {
  if (p === phase) return;
  phase = p;
  document.body.classList.toggle('racing', p === 'countdown' || p === 'racing');
  $('lobby').classList.toggle('hidden', p !== 'lobby');
  for (const id of ['standings', 'lap-banner', 'pip-frame']) $(id).classList.toggle('hidden', p === 'lobby');
  if (p === 'lobby') {
    syncItems([]);
    if (replay) stopReplay();
    $('restart-panel').classList.add('hidden');
  }
  $('restart-btn').classList.toggle('hidden', p === 'lobby');
  if (p === 'finished') resultsShownAt = performance.now() + 1800; // let the winner cross the line first
  else $('results').classList.add('hidden');
}

// ---------- HUD ----------

const fmtTime = (t) => {
  t = Math.max(0, t);
  const m = Math.floor(t / 60);
  return `${m}:${(t - m * 60).toFixed(1).padStart(4, '0')}`;
};
const ORD = ['1st', '2nd', '3rd'];
let lastHud = 0;

const MEDALS = ['🥇', '🥈', '🥉'];

function updateHud(msg) {
  const clean = msg.mode === 'clean';
  const counting = msg.phase === 'countdown';
  const cd = $('countdown');
  cd.classList.toggle('hidden', !(counting || (msg.phase === 'racing' && msg.clock < 1)));
  cd.textContent = counting ? Math.ceil(-msg.clock) : 'GO!';

  const now = performance.now();
  if (now - lastHud < 200 && msg.phase !== 'finished') return;
  lastHud = now;
  const leader = msg.cars[0];
  if (clean) {
    $('lap-text').textContent = `CLEAN THE ICE · ${Math.floor(msg.clean)}%`;
    $('clock').textContent = `${fmtTime(Math.max(0, msg.timeLimit - Math.max(0, msg.clock)))} left`;
  } else {
    $('lap-text').textContent = leader?.fin != null ? 'FINISH' : `LAP ${leader?.lap ?? 1} / ${msg.laps}`;
    $('clock').textContent = fmtTime(msg.clock);
  }
  $('standings-rows').innerHTML = msg.cars
    .map(
      (c) =>
        `<div class="row"><span class="place">${c.place}</span><span class="badge" style="background:${colorFor(c.n)}">${c.n}</span><span class="name">${msg.teams ? TEAMS[teamOf(c.n)].emoji : ''}${escapeHtml(
          c.name,
        )}</span><span class="lap">${clean ? `${Math.round(c.cl)}%` : c.fin != null ? '🏁' : `L${c.lap}`}</span></div>`,
    )
    .join('');

  if (msg.phase === 'finished' && msg.results) {
    const w = msg.results[0];
    $('results-kicker').textContent = clean ? 'TIME! THE ICE IS CLEAN' : 'CHECKERED FLAG';
    $('winner').textContent = `ZAMBONI #${w.num} WINS!`;
    $('winner-name').textContent = `${w.name}${w.bot ? ' (CPU)' : ''}`;
    // Podium: 2nd, 1st, 3rd, so the winner stands in the middle.
    $('podium').innerHTML = [1, 0, 2]
      .map((i) => msg.results[i])
      .filter(Boolean)
      .map(
        (r) =>
          `<div class="step p${r.place}"><span class="badge" style="background:${colorFor(r.num)}">${r.num}</span><div class="who">${escapeHtml(
            r.name,
          )}</div><div class="block">${MEDALS[r.place - 1]}<b>${r.place}</b></div></div>`,
      )
      .join('');
    const c = msg.results.find((r) => r.cleanest);
    $('awards').innerHTML = c
      ? `<span class="award">🧽 Cleanest sheet: <span class="badge" style="background:${colorFor(c.num)}">${c.num}</span> ${escapeHtml(c.name)} · ${c.cleaned}% of the ice${
          clean ? '' : ' · +2 pts'
        }</span>`
      : '';
    $('results-list').innerHTML = msg.results
      .map(
        (r) =>
          `<div class="row"><span class="place">${ORD[r.place - 1] ?? `${r.place}th`}</span><span class="badge" style="background:${
            colorFor(r.num)
          }">${r.num}</span><span class="name">${r.team ? `${TEAMS[r.team].emoji} ` : ''}${escapeHtml(r.name)}${r.bot ? ' <small>(CPU)</small>' : ''}</span><span class="time">${
            clean ? `${r.cleaned}%` : r.time != null ? `${r.time.toFixed(1)}s` : 'DNF'
          }</span><span class="gain">+${r.points}</span></div>`,
      )
      .join('');
    if (lobbyInfo) renderSeason('results', lobbyInfo);
    renderTeamResult(msg);
    if (!photo && !clean) takeFinishPhoto(msg);
    showPhoto();
    const extras = !!msg.teamScore || !$('photo-finish').classList.contains('hidden');
    document.querySelector('.results-card').classList.toggle('compact', extras);
  }
}

// ---------- Teams ----------
function renderTeamResult(msg) {
  const ts = msg.teamScore;
  $('team-result').classList.toggle('hidden', !ts);
  if (!ts) return;
  const won = ts.winner === 'tie' ? null : TEAMS[ts.winner];
  const wins = lobbyInfo?.teamWins;
  $('team-result').innerHTML = `<b style="color:${won?.color ?? '#fff'}">${won ? `${won.emoji} ${won.name} wins!` : 'The teams tied!'}</b> ❄️ ${ts.frost} ${ts.unit} · 🔥 ${
    ts.blaze
  } ${ts.unit}${wins ? `<span class="team-wins">Team wins this season: ❄️ ${wins.frost} · 🔥 ${wins.blaze}</span>` : ''}`;
}

// ---------- Replay and photo finish ----------
// The big screen keeps every state of the race (the tape). After the race it can
// play the finish again in slow motion, and it takes a photo of the winner at the line.
const tape = []; // { clock, cars: Map(num -> car state) }
let replay = null; // { from, to, clock, last, follow }
let photo = null; // { url, margin, canvas }
const REPLAY_SPEED = 0.5; // the run-up plays at half speed...
const SLOWMO_SPEED = 0.15; // ...and the moment at the line in super slow motion
const SLOWMO_WINDOW = 0.6; // seconds either side of the finish

// Replay speed at a point of the race clock.
function replaySpeed(clock, finish) {
  return Math.abs(clock - finish) < SLOWMO_WINDOW ? SLOWMO_SPEED : REPLAY_SPEED;
}

function tapeAt(clock) {
  if (!tape.length) return null;
  let i = tape.findIndex((f) => f.clock >= clock);
  if (i < 0) i = tape.length - 1;
  const b = tape[i];
  const a = tape[Math.max(0, i - 1)];
  const k = b.clock === a.clock ? 1 : THREE.MathUtils.clamp((clock - a.clock) / (b.clock - a.clock), 0, 1);
  const out = new Map();
  for (const [n, cb] of b.cars) {
    const ca = a.cars.get(n) ?? cb;
    out.set(n, { x: ca.x + (cb.x - ca.x) * k, y: ca.y + (cb.y - ca.y) * k, h: lerpAngle(ca.h, cb.h, k), s: cb.s });
  }
  return out;
}

function finishMoment() {
  const fins = latest?.results?.map((r) => r.time).filter((t) => t != null) ?? [];
  if (fins.length) return Math.min(...fins);
  return tape.at(-1)?.clock ?? 0; // Clean the ice: the last moments
}

function startReplay() {
  if (!tape.length || replay) return;
  const end = finishMoment();
  const from = Math.max(tape[0].clock, end - 4);
  // The side camera follows the winner (or the leader at the end of Clean the ice).
  const follow = latest?.results?.[0]?.n ?? latest?.cars?.find((c) => c.place === 1)?.n ?? null;
  replay = { from, to: Math.min(tape.at(-1).clock, end + 1.5), finish: end, clock: from, last: performance.now(), follow };
  sideCamX = null;
  smoothLook.set(0, 0, 0); // the driver cam jumps back in time too, so don't ease into it
  $('results').classList.add('hidden');
  $('replay-banner').classList.remove('hidden');
}

function stopReplay() {
  replay = null;
  sideLook.set(0, 0, 0);
  smoothLook.set(0, 0, 0);
  $('replay-banner').classList.add('hidden');
  if (phase === 'finished') $('results').classList.remove('hidden');
}

const photoCam = new THREE.PerspectiveCamera(32, 16 / 9, 0.5, 200);
const photoTarget = new THREE.WebGLRenderTarget(960, 540, { colorSpace: THREE.SRGBColorSpace });
// Puts the Zambonis where they were as the winner crossed the line, and photographs the line from above.
function takeFinishPhoto(msg) {
  const [first, second] = msg.results;
  if (!first || first.time == null) return;
  const state = tapeAt(first.time);
  if (!state) return;
  const keep = new Map([...cars].map(([n, c]) => [n, [c.mesh.position.clone(), c.mesh.rotation.y]]));
  for (const [n, s] of state) if (cars.get(n)) placeCar(cars.get(n), s.x, s.y, s.h);
  const st = track.start;
  const midY = (st.y1 + st.y2) / 2;
  photoCam.position.set(st.x + 1.5, 17, -midY + 9);
  photoCam.lookAt(st.x, 0, -midY);
  renderer.setRenderTarget(photoTarget);
  renderer.setViewport(0, 0, 960, 540);
  renderer.setScissor(0, 0, 960, 540);
  renderer.render(scene, photoCam);
  const px = new Uint8Array(960 * 540 * 4);
  renderer.readRenderTargetPixels(photoTarget, 0, 0, 960, 540, px);
  renderer.setRenderTarget(null);
  for (const [n, [pos, ry]] of keep) {
    cars.get(n).mesh.position.copy(pos);
    cars.get(n).mesh.rotation.y = ry;
  }
  // WebGL rows start at the bottom; flip them into a canvas.
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 540;
  const g = c.getContext('2d');
  const img = g.createImageData(960, 540);
  for (let row = 0; row < 540; row++) img.data.set(px.subarray((539 - row) * 960 * 4, (540 - row) * 960 * 4), row * 960 * 4);
  g.putImageData(img, 0, 0);
  const margin = second?.time != null ? second.time - first.time : null;
  photo = { canvas: c, url: c.toDataURL('image/jpeg', 0.85), margin };
}

// The photo shows when the finish was close (under half a second).
const PHOTO_MARGIN = 0.5;
function showPhoto() {
  const close = photo && photo.margin != null && photo.margin < PHOTO_MARGIN;
  $('photo-finish').classList.toggle('hidden', !close);
  if (!close) return;
  $('photo-img').src = photo.url;
  $('photo-label').textContent = `📸 Photo finish! Won by ${photo.margin.toFixed(2)} s`;
}

async function shareResults() {
  if (!latest?.results) return;
  const close = photo && photo.margin != null && photo.margin < PHOTO_MARGIN;
  const card = drawResultsCard({
    results: latest.results,
    mode: latest.mode,
    trackName: track.name,
    colorFor,
    teamScore: latest.teamScore,
    photo: close ? photo.canvas : null,
    margin: close ? photo.margin : null,
  });
  const w = latest.results[0];
  await shareCanvas(card, 'zamboni-race-results.png', `Zamboni #${w.num} ${w.name} won the Zamboni Race!`);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

// ---------- Controls ----------

$('add-bot').addEventListener('click', () => net.send({ t: 'addBot' }));
$('laps-down').addEventListener('click', () => net.send({ t: 'laps', laps: (lobbyInfo?.laps ?? 3) - 1 }));
$('laps-up').addEventListener('click', () => net.send({ t: 'laps', laps: (lobbyInfo?.laps ?? 3) + 1 }));
$('start').addEventListener('click', () => net.send({ t: 'start' }));
for (const b of document.querySelectorAll('[data-game-mode]')) b.addEventListener('click', () => net.send({ t: 'mode', mode: b.dataset.gameMode }));
function stepTime(dir) {
  const i = CLEAN_TIMES.indexOf(lobbyInfo?.timeLimit ?? 90);
  net.send({ t: 'time', seconds: CLEAN_TIMES[Math.max(0, Math.min(CLEAN_TIMES.length - 1, i + dir))] });
}
$('time-down').addEventListener('click', () => stepTime(-1));
$('time-up').addEventListener('click', () => stepTime(1));
$('reset-season').addEventListener('click', () => net.send({ t: 'resetSeason' }));
for (const b of document.querySelectorAll('[data-cpu]')) b.addEventListener('click', () => net.send({ t: 'cpu', level: b.dataset.cpu }));
for (const b of document.querySelectorAll('[data-theme]')) b.addEventListener('click', () => net.send({ t: 'theme', theme: b.dataset.theme }));
for (const b of document.querySelectorAll('[data-track]')) b.addEventListener('click', () => net.send({ t: 'track', track: b.dataset.track }));
$('items-toggle').addEventListener('change', (e) => net.send({ t: 'items', on: e.target.checked }));
$('teams-toggle').addEventListener('change', (e) => net.send({ t: 'teams', on: e.target.checked }));
$('replay-btn').addEventListener('click', startReplay);
$('share-btn').addEventListener('click', shareResults);
// Sound: browsers only start audio after a tap or key press. iPhones and iPads
// count only a finished touch, so listen for touchend and click too.
for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
  addEventListener(type, unlock, { capture: true, passive: true });
}
// The Sound button steps through the Zamboni hum, each race car voice, and off.
function refreshSoundBtn() {
  const e = engineSound();
  $('sound-btn').textContent = !soundOn() ? '🔇 Sound off' : e === 'zamboni' ? '🔊 Zamboni sound' : `🏎️ ${RACE_VOICES[e].label}`;
}
$('sound-btn').addEventListener('click', () => {
  const next = ENGINES.indexOf(engineSound()) + 1;
  if (!soundOn()) {
    setEngineSound('zamboni');
    setSound(true);
  } else if (next < ENGINES.length) setEngineSound(ENGINES[next]);
  else setSound(false);
  refreshSoundBtn();
});
refreshSoundBtn();
$('again').addEventListener('click', () => net.send({ t: 'start' }));
$('to-lobby').addEventListener('click', () => net.send({ t: 'lobby' }));
function toggleFullscreen() {
  const el = document.documentElement;
  if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen ?? document.webkitExitFullscreen)?.call(document);
  else
    Promise.resolve((el.requestFullscreen ?? el.webkitRequestFullscreen)?.call(el)).then(() => {
      lockLandscape();
      // Chrome and Edge: let Esc mean Start over in full screen (hold Esc to leave full screen).
      navigator.keyboard?.lock?.(['Escape']).catch(() => {});
    }, () => {});
}
// Start over: back to the lobby. A race that's still going asks first.
function askRestart() {
  if (watchCode || phase === 'lobby' || coach.locked) return;
  if (phase === 'finished') return net.send({ t: 'lobby' });
  $('restart-panel').classList.remove('hidden');
  $('restart-go').focus();
}
function restartNow() {
  $('restart-panel').classList.add('hidden');
  net.send({ t: 'lobby', force: true });
}
$('restart-btn').addEventListener('click', askRestart);
$('restart-go').addEventListener('click', restartNow);
$('restart-cancel').addEventListener('click', () => $('restart-panel').classList.add('hidden'));
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea')) return;
  const asking = !$('restart-panel').classList.contains('hidden');
  if (asking && (e.key === 'Escape' || e.key === 'Enter')) {
    e.preventDefault();
    return restartNow();
  }
  if (e.key === 'Escape' && $('coach-panel').classList.contains('hidden')) askRestart();
});
addEventListener('keydown', (e) => {
  if (e.key === 'v' || e.key === 'V') bigIsTop = !bigIsTop;
  if (e.key === 'f' || e.key === 'F') toggleFullscreen();
  if ((e.key === 'r' || e.key === 'R') && phase === 'finished') startReplay();
});
// Buttons for touch screens like an iPad, which have no V or F key.
$('swap-btn').addEventListener('click', () => (bigIsTop = !bigIsTop));
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const canFullscreen = document.fullscreenEnabled || document.webkitFullscreenEnabled;
$('fs-btn').classList.toggle('hidden', standalone || !canFullscreen);
$('fs-btn').addEventListener('click', toggleFullscreen);

// The lobby leaves room for the button bar at the bottom (its height changes
// with screen size, wrapping and Bigger controls), so measure it.
const toolbar = document.querySelector('.host-buttons');
function measureToolbar() {
  const r = toolbar.getBoundingClientRect();
  const space = r.height ? innerHeight - r.top + 8 : 0;
  document.documentElement.style.setProperty('--toolbar-space', `${Math.round(space)}px`);
}
new ResizeObserver(measureToolbar).observe(toolbar);
addEventListener('resize', measureToolbar);
measureToolbar();

// Keep the screen awake during a party (iPad and iPhone dim and lock otherwise).
let wakeLock = null;
async function stayAwake() {
  if (!('wakeLock' in navigator) || wakeLock || document.visibilityState !== 'visible') return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => (wakeLock = null));
  } catch {
    /* not allowed yet; tried again on the next tap */
  }
}
addEventListener('pointerdown', stayAwake);
document.addEventListener('visibilitychange', stayAwake);
stayAwake();

// ---------- Render loop ----------

const INTERP_DELAY = 100; // ms behind the newest state, so motion stays smooth
function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

function interpolatedCars(now) {
  if (!snaps.length) return null;
  const t = now - INTERP_DELAY;
  let a = snaps[0];
  let b = snaps[snaps.length - 1];
  for (let i = snaps.length - 1; i > 0; i--) {
    if (snaps[i - 1].at <= t) {
      a = snaps[i - 1];
      b = snaps[i];
      break;
    }
  }
  const k = b.at === a.at ? 1 : THREE.MathUtils.clamp((t - a.at) / (b.at - a.at), 0, 1);
  const out = new Map();
  for (const [n, cb] of b.cars) {
    const ca = a.cars.get(n) ?? cb;
    out.set(n, { x: ca.x + (cb.x - ca.x) * k, y: ca.y + (cb.y - ca.y) * k, h: lerpAngle(ca.h, cb.h, k), s: cb.s });
  }
  return out;
}

// The driver cam follows the leader, cutting to other drivers now and then.
const CAM_SEQUENCE = [1, 2, 1, 3, 1, 4];
let camShot = { num: null, since: 0 };
function pickDriverCamCar(now) {
  if (!latest || phase === 'lobby') {
    const nums = [...cars.keys()].sort((a, b) => a - b);
    return nums[0] ?? null;
  }
  if (solo && soloNum && cars.has(soloNum)) return soloNum;
  if (phase === 'finished' || phase === 'countdown') return latest.cars[0]?.n ?? null;
  if (access.reduceMotion) return latest.cars[0]?.n ?? null; // stay on the leader, no cuts
  const slot = Math.floor(now / 5000) % CAM_SEQUENCE.length;
  const place = Math.min(CAM_SEQUENCE[slot], latest.cars.length);
  const num = latest.cars[place - 1]?.n ?? null;
  if (num !== camShot.num) camShot = { num, since: now };
  return num;
}

const eyeWorld = new THREE.Vector3();
const lookWorld = new THREE.Vector3();
const lookLocal = new THREE.Vector3(14, 0.6, 0.45);
const smoothLook = new THREE.Vector3();

function aimDriverCam(num) {
  const car = cars.get(num);
  if (!car) return false;
  car.mesh.updateMatrixWorld();
  eyeWorld.copy(car.mesh.userData.eye);
  car.mesh.localToWorld(eyeWorld);
  lookWorld.copy(lookLocal);
  car.mesh.localToWorld(lookWorld);
  driverCam.position.copy(eyeWorld);
  smoothLook.lerp(lookWorld, smoothLook.lengthSq() ? 0.25 : 1);
  driverCam.lookAt(smoothLook);
  return true;
}

let driverCamNum = null;
function renderView(cam, x, y, w, h) {
  renderer.setViewport(x, y, w, h);
  renderer.setScissor(x, y, w, h);
  // The side camera is close enough to read the numbers on the Zambonis, so the floating tags go.
  const cabin =
    cam === driverCam ? cars.get(driverCamNum)?.mesh.userData.cabin ?? [] : cam === sideCam ? [...cars.values()].map((c) => c.mesh.userData.tag).filter(Boolean) : [];
  for (const m of cabin) m.visible = false;
  // The top camera can sit far back on narrow screens; push the fog out with it.
  const fog = scene.fog;
  const keep = [fog.near, fog.far];
  if (cam === topCam) {
    const d = cam.position.length();
    fog.near = Math.max(fog.near, d * 0.9);
    fog.far = Math.max(fog.far, d * 1.8);
  }
  renderer.render(scene, cam);
  [fog.near, fog.far] = keep;
  for (const m of cabin) m.visible = true;
}

function frame(now) {
  requestAnimationFrame(frame);

  if (replay && phase !== 'finished') stopReplay(); // a new race started
  if (replay) {
    replay.clock += Math.min(0.25, (now - replay.last) / 1000) * replaySpeed(replay.clock, replay.finish);
    replay.last = now;
    if (replay.clock > replay.to) stopReplay();
  }
  if (replay) {
    const state = tapeAt(replay.clock);
    for (const [num, s] of state) if (cars.get(num)) placeCar(cars.get(num), s.x, s.y, s.h);
    aimSideCam(state.get(replay.follow) ?? state.values().next().value);
    $('replay-banner').textContent = replaySpeed(replay.clock, replay.finish) === SLOWMO_SPEED ? '⏪ REPLAY · SUPER SLOW MOTION' : '⏪ REPLAY · slow motion';
  } else if (phase !== 'lobby') {
    const state = interpolatedCars(now);
    if (state) {
      for (const [num, s] of state) {
        const car = cars.get(num);
        if (!car) continue;
        placeCar(car, s.x, s.y, s.h);
        // Clean ice comes out the back, where the conditioner is.
        const rx = s.x - Math.cos(s.h) * 2.25;
        const ry = s.y - Math.sin(s.h) * 2.25;
        if (!car.trail) car.trail = { x: rx, y: ry };
        if (Math.hypot(rx - car.trail.x, ry - car.trail.y) > 0.2) {
          if (phase === 'racing' || phase === 'finished') ice.resurface(car.trail.x, car.trail.y, rx, ry);
          car.trail = { x: rx, y: ry };
        }
      }
    }
  }
  ice.update();
  if (!access.reduceMotion) for (const mesh of itemMeshes.values()) if (mesh.userData.spin) mesh.userData.spin.rotation.y = now / 400;
  if (phase === 'racing' && latest) {
    const avg = latest.cars.reduce((a, c) => a + Math.abs(c.s), 0) / Math.max(1, latest.cars.length);
    engineHum(Math.min(1, avg / 11));
  } else engineHum(0);

  if (phase === 'finished' && resultsShownAt && now > resultsShownAt && !replay) {
    $('results').classList.remove('hidden');
    resultsShownAt = 0;
  }

  const camNum = pickDriverCamCar(now);
  const hasDriver = camNum != null && aimDriverCam(camNum);
  driverCamNum = camNum;
  const pipOn = (hasDriver && phase !== 'lobby') || !!replay;
  $('pip-frame').classList.toggle('hidden', !pipOn);
  if (replay) $('pip-label').textContent = bigIsTop ? 'REPLAY · TOP VIEW' : 'REPLAY · SIDE CAM';
  else if (pipOn) {
    const p = latest?.cars.find((c) => c.n === camNum);
    $('pip-label').textContent = `${bigIsTop ? 'DRIVER CAM' : 'TOP VIEW'} · ZAMBONI #${camNum}${p ? ` · P${p.place}` : ''}`;
  }

  // In a replay the side camera takes the driver cam's place.
  const other = replay ? sideCam : driverCam;
  const big = replay ? (bigIsTop ? sideCam : topCam) : bigIsTop || !pipOn ? topCam : driverCam;
  const small = big === topCam ? other : topCam;
  bigView = big === topCam ? 'top' : 'other';
  if (big === topCam) fitTopCam(topCam, viewport.w / viewport.h, true);
  else {
    big.aspect = viewport.w / viewport.h;
    big.updateProjectionMatrix();
  }
  renderView(big, 0, 0, viewport.w, viewport.h);
  if (pipOn) {
    if (small === topCam) fitTopCam(topCam, pip.w / pip.h);
    else {
      small.aspect = pip.w / pip.h;
      small.updateProjectionMatrix();
    }
    renderView(small, pip.x, pip.y, pip.w, pip.h);
  }
}
requestAnimationFrame(frame);

// ---------- Coach mode ----------
// A PIN lock on this screen's settings, so racers can only start races. Saved on
// this device (localStorage zr-coach). It's a lock for a party or a class, not security.
const COACH_KEY = 'zr-coach';
const coach = { locked: false, pin: '', ...JSON.parse(localStorage.getItem(COACH_KEY) || '{}') };
const LOCKABLE = '.mode-row, .options-row, #add-bot, #laps-box, #time-box, #reset-season, .player-card button';
function applyCoach() {
  document.body.classList.toggle('coach-locked', coach.locked);
  $('coach-btn').textContent = coach.locked ? '🔓 Unlock' : '🔒 Coach';
  $('coach-locked-tag').classList.toggle('hidden', !coach.locked);
  localStorage.setItem(COACH_KEY, JSON.stringify(coach));
}
// Clicks (and keyboard presses, which arrive as clicks) on locked settings go nowhere.
$('lobby').addEventListener(
  'click',
  (e) => {
    if (coach.locked && e.target.closest(LOCKABLE)) {
      e.preventDefault();
      e.stopPropagation();
    }
  },
  true,
);
function openCoach() {
  $('coach-error').textContent = '';
  $('coach-lock-view').classList.toggle('hidden', coach.locked);
  $('coach-unlock-view').classList.toggle('hidden', !coach.locked);
  $('coach-go').textContent = coach.locked ? 'Unlock' : 'Lock';
  $('coach-pin').value = $('coach-pin-check').value = '';
  $('coach-close').checked = !!lobbyInfo?.closed;
  $('coach-panel').classList.remove('hidden');
  (coach.locked ? $('coach-pin-check') : $('coach-pin')).focus();
}
$('coach-btn').addEventListener('click', openCoach);
$('coach-cancel').addEventListener('click', () => $('coach-panel').classList.add('hidden'));
$('coach-go').addEventListener('click', () => {
  if (!coach.locked) {
    const pin = $('coach-pin').value.trim();
    if (!/^\d{4}$/.test(pin)) return void ($('coach-error').textContent = 'Pick a 4-digit PIN.');
    Object.assign(coach, { locked: true, pin });
    if (!watchCode) net.send({ t: 'closed', on: $('coach-close').checked });
  } else {
    if ($('coach-pin-check').value.trim() !== coach.pin) return void ($('coach-error').textContent = "That's not the PIN.");
    Object.assign(coach, { locked: false, pin: '' });
    if (!watchCode) net.send({ t: 'closed', on: false });
  }
  applyCoach();
  $('coach-panel').classList.add('hidden');
});
for (const id of ['coach-pin', 'coach-pin-check']) $(id).addEventListener('keydown', (e) => e.key === 'Enter' && $('coach-go').click());
applyCoach();

// ---------- QR poster ----------
$('poster-btn').addEventListener('click', () => {
  if (!joinUrl) return;
  const q = new URLSearchParams({ join: joinUrl, code: $('code').textContent.trim() });
  window.open(`poster.html?${q}`, '_blank');
});

// ---------- Display settings ----------
$('display-body').append(displayOptions());
$('display-btn').addEventListener('click', () => $('display-panel').classList.remove('hidden'));
$('display-done').addEventListener('click', () => $('display-panel').classList.add('hidden'));
onAccessChange((key) => {
  if (key !== 'colorblind') return;
  // Repaint the Zambonis and every badge in the new colors.
  const nums = [...cars.keys()];
  for (const car of cars.values()) scene.remove(car.mesh);
  cars.clear();
  syncCars(nums);
  if (phase === 'lobby') parkOnGrid(nums);
  if (lobbyInfo) onLobby(lobbyInfo);
  if (latest) {
    lastHud = 0;
    updateHud(latest);
  }
});

// Handy for automated checks.
window.__zr = { get phase() { return phase; }, get latest() { return latest; } };
