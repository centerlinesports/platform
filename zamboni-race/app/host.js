// The big screen: lobby with the join code, then the race with a top view and a driver cam.
import * as THREE from 'three';
import { connect } from './net.js';
import { MODE } from './transport.js';
import { gridSpot, COLORS, CLEAN_TIMES } from './race.js';
import { Ice, buildArena, buildZamboni, buildItem } from './zamboni.js';
import { sfx, unlock, engineHum, soundOn, setSound } from './sound.js';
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
let theme = 'arena';
const ice = new Ice(theme);
let arena = buildArena(scene, ice, theme);
function setTheme(next) {
  if (next === theme) return;
  theme = next;
  scene.remove(arena);
  arena.traverse((o) => o.geometry?.dispose?.());
  ice.setTheme(theme);
  arena = buildArena(scene, ice, theme);
}

const topCam = new THREE.PerspectiveCamera(36, 16 / 9, 1, 300);
const driverCam = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 200);

let bigIsTop = true; // V swaps which view is big
let viewport = { w: innerWidth, h: innerHeight };
let pip = { x: 0, y: 0, w: 0, h: 0 };

function layout() {
  viewport = { w: innerWidth, h: innerHeight };
  renderer.setSize(viewport.w, viewport.h, false);
  const w = Math.round(viewport.w * 0.3);
  const h = Math.round((w * 9) / 16);
  const margin = Math.round(viewport.w * 0.015);
  pip = { x: viewport.w - w - margin, y: margin, w, h }; // y measured from the bottom (WebGL)
  const frame = $('pip-frame');
  Object.assign(frame.style, { left: `${pip.x - 4}px`, bottom: `${pip.y - 4}px`, width: `${w + 8}px`, height: `${h + 8}px` });
}
addEventListener('resize', layout);
layout();

function fitTopCam(cam, aspect) {
  cam.aspect = aspect;
  const vfov = THREE.MathUtils.degToRad(cam.fov);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
  const height = Math.max(36 / Math.tan(hfov / 2), 19 / Math.tan(vfov / 2));
  cam.position.set(0, height, height * 0.3);
  cam.lookAt(0, 0, 1.5);
  cam.updateProjectionMatrix();
}

// ---------- Zambonis ----------

const cars = new Map(); // num -> { mesh, trail: {x, y} | null }

function syncCars(nums) {
  for (const [num, car] of cars) {
    if (!nums.includes(num)) {
      scene.remove(car.mesh);
      cars.delete(num);
    }
  }
  for (const num of nums) {
    if (cars.has(num)) continue;
    const mesh = buildZamboni(num, COLORS[num - 1]);
    scene.add(mesh);
    cars.set(num, { mesh, trail: null });
  }
}

function placeCar(car, x, y, h) {
  car.mesh.position.set(x, 0, -y);
  car.mesh.rotation.y = h;
}

function parkOnGrid(nums) {
  [...nums].sort((a, b) => a - b).forEach((num, i) => {
    const s = gridSpot(i);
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

const handlers = {
  onOpen() {
    net.send({ t: 'host', code: sessionStorage.getItem('zr-host-code') });
  },
  onStatus(ok) {
    $('offline').classList.toggle('hidden', ok);
  },
  onMessage(msg) {
    if (msg.t === 'room') {
      sessionStorage.setItem('zr-host-code', msg.code);
      $('code').textContent = msg.code;
      $('join-url').textContent = msg.joinUrl.replace(/\?code=.*/, '');
      showQr(msg.joinUrl);
    } else if (msg.t === 'lobby') {
      onLobby(msg);
    } else if (msg.t === 'state') {
      onState(msg);
    }
  },
};
// With the Node server it runs the race; without it (static site) this page does (see p2p.js).
const net = MODE === 'p2p' ? (await import('./p2p.js')).hostLocally(handlers) : connect(handlers);
if (MODE === 'p2p') $('offline').textContent = "Can't reach the matchmaking service, so new phones can't join yet. Retrying…";

async function showQr(url) {
  if (MODE !== 'p2p') return void ($('qr').src = `qr.svg?text=${encodeURIComponent(url)}`);
  const { default: qrcode } = await import('./vendor/qrcode.mjs');
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const svg = qr.createSvgTag({ cellSize: 4, margin: 4, scalable: true }).replace(/fill="black"/g, 'fill="#0b1f3a"');
  $('qr').src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const fmtClock = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;

function renderSeason(prefix, msg) {
  const table = msg.season ?? [];
  $(`${prefix}-season-races`).textContent = msg.racesRun ? `${msg.racesRun} race${msg.racesRun === 1 ? '' : 's'}` : '';
  $(`${prefix}-season-rows`).innerHTML = table
    .map(
      (r, i) =>
        `<div class="row"><span class="place">${i + 1}</span><span class="badge" style="background:${COLORS[r.num - 1]}">${r.num}</span><span class="name">${escapeHtml(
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
  for (const b of document.querySelectorAll('[data-theme]')) b.setAttribute('aria-pressed', String(b.dataset.theme === msg.theme));
  $('items-toggle').checked = msg.items !== false;
  const grid = $('player-grid');
  grid.innerHTML = '';
  if (!msg.players.length) {
    grid.innerHTML = '<div class="empty">Scan the code with a phone camera, or add CPU Zambonis.</div>';
  }
  for (const p of msg.players) {
    const el = document.createElement('div');
    el.className = 'player-card';
    el.innerHTML = `<span class="badge" style="background:${p.color}">${p.num}</span><span class="name"></span><span class="tag">${
      p.bot ? 'CPU' : p.online ? '' : 'offline'
    }</span><button title="Remove">✕</button>`;
    el.querySelector('.name').textContent = p.name;
    el.querySelector('button').addEventListener('click', () => net.send({ t: 'remove', num: p.num }));
    grid.append(el);
  }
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
  if (msg.phase === 'countdown' && phase !== 'countdown') {
    ice.reset();
    snaps.length = 0;
    syncCars(msg.cars.map((c) => c.n));
  }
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
  $('lobby').classList.toggle('hidden', p !== 'lobby');
  for (const id of ['standings', 'lap-banner', 'pip-frame']) $(id).classList.toggle('hidden', p === 'lobby');
  if (p === 'lobby') syncItems([]);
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
        `<div class="row"><span class="place">${c.place}</span><span class="badge" style="background:${COLORS[c.n - 1]}">${c.n}</span><span class="name">${escapeHtml(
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
          `<div class="step p${r.place}"><span class="badge" style="background:${COLORS[r.num - 1]}">${r.num}</span><div class="who">${escapeHtml(
            r.name,
          )}</div><div class="block">${MEDALS[r.place - 1]}<b>${r.place}</b></div></div>`,
      )
      .join('');
    const c = msg.results.find((r) => r.cleanest);
    $('awards').innerHTML = c
      ? `<span class="award">🧽 Cleanest sheet: <span class="badge" style="background:${COLORS[c.num - 1]}">${c.num}</span> ${escapeHtml(c.name)} · ${c.cleaned}% of the ice${
          clean ? '' : ' · +2 pts'
        }</span>`
      : '';
    $('results-list').innerHTML = msg.results
      .map(
        (r) =>
          `<div class="row"><span class="place">${ORD[r.place - 1] ?? `${r.place}th`}</span><span class="badge" style="background:${
            COLORS[r.num - 1]
          }">${r.num}</span><span class="name">${escapeHtml(r.name)}${r.bot ? ' <small>(CPU)</small>' : ''}</span><span class="time">${
            clean ? `${r.cleaned}%` : r.time != null ? `${r.time.toFixed(1)}s` : 'DNF'
          }</span><span class="gain">+${r.points}</span></div>`,
      )
      .join('');
    if (lobbyInfo) renderSeason('results', lobbyInfo);
  }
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
for (const b of document.querySelectorAll('[data-theme]')) b.addEventListener('click', () => net.send({ t: 'theme', theme: b.dataset.theme }));
$('items-toggle').addEventListener('change', (e) => net.send({ t: 'items', on: e.target.checked }));
// Sound: browsers only start audio after a tap or key press.
addEventListener('pointerdown', unlock);
addEventListener('keydown', unlock);
function refreshSoundBtn() {
  $('sound-btn').textContent = soundOn() ? '🔊 Sound' : '🔇 Sound off';
}
$('sound-btn').addEventListener('click', () => {
  setSound(!soundOn());
  refreshSoundBtn();
});
refreshSoundBtn();
$('again').addEventListener('click', () => net.send({ t: 'start' }));
$('to-lobby').addEventListener('click', () => net.send({ t: 'lobby' }));
function toggleFullscreen() {
  const el = document.documentElement;
  if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen ?? document.webkitExitFullscreen)?.call(document);
  else (el.requestFullscreen ?? el.webkitRequestFullscreen)?.call(el);
}
addEventListener('keydown', (e) => {
  if (e.key === 'v' || e.key === 'V') bigIsTop = !bigIsTop;
  if (e.key === 'f' || e.key === 'F') toggleFullscreen();
});
// Buttons for touch screens like an iPad, which have no V or F key.
$('swap-btn').addEventListener('click', () => (bigIsTop = !bigIsTop));
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const canFullscreen = document.fullscreenEnabled || document.webkitFullscreenEnabled;
$('fs-btn').classList.toggle('hidden', standalone || !canFullscreen);
$('fs-btn').addEventListener('click', toggleFullscreen);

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
  if (phase === 'finished' || phase === 'countdown') return latest.cars[0]?.n ?? null;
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
  const cabin = cam === driverCam ? cars.get(driverCamNum)?.mesh.userData.cabin ?? [] : [];
  for (const m of cabin) m.visible = false;
  renderer.render(scene, cam);
  for (const m of cabin) m.visible = true;
}

function frame(now) {
  requestAnimationFrame(frame);

  if (phase !== 'lobby') {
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
  for (const mesh of itemMeshes.values()) if (mesh.userData.spin) mesh.userData.spin.rotation.y = now / 400;
  if (phase === 'racing' && latest) {
    const avg = latest.cars.reduce((a, c) => a + Math.abs(c.s), 0) / Math.max(1, latest.cars.length);
    engineHum(Math.min(1, avg / 11));
  } else engineHum(0);

  if (phase === 'finished' && resultsShownAt && now > resultsShownAt) {
    $('results').classList.remove('hidden');
    resultsShownAt = 0;
  }

  const camNum = pickDriverCamCar(now);
  const hasDriver = camNum != null && aimDriverCam(camNum);
  driverCamNum = camNum;
  const pipOn = hasDriver && phase !== 'lobby';
  $('pip-frame').classList.toggle('hidden', !pipOn);
  if (pipOn) {
    const p = latest?.cars.find((c) => c.n === camNum);
    $('pip-label').textContent = `${bigIsTop ? 'DRIVER CAM' : 'TOP VIEW'} · ZAMBONI #${camNum}${p ? ` · P${p.place}` : ''}`;
  }

  const big = bigIsTop || !pipOn ? topCam : driverCam;
  const small = big === topCam ? driverCam : topCam;
  if (big === topCam) fitTopCam(topCam, viewport.w / viewport.h);
  else {
    driverCam.aspect = viewport.w / viewport.h;
    driverCam.updateProjectionMatrix();
  }
  renderView(big, 0, 0, viewport.w, viewport.h);
  if (pipOn) {
    if (small === topCam) fitTopCam(topCam, pip.w / pip.h);
    else {
      driverCam.aspect = pip.w / pip.h;
      driverCam.updateProjectionMatrix();
    }
    renderView(small, pip.x, pip.y, pip.w, pip.h);
  }
}
requestAnimationFrame(frame);

// Handy for automated checks.
window.__zr = { get phase() { return phase; }, get latest() { return latest; } };
