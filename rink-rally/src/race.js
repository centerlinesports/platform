// Race rules and physics. No networking here, so it can be tested on its own.
// Units are meters and seconds. The rink is centered on (0, 0), long side along x.

import { RINK, TRACKS, trackById, nearestSample, pathPoint, ovalLanePoint } from './tracks.js';

export { RINK, TRACKS, trackById };
const OVAL = TRACKS.oval;

export const MAX_CARS = 8;
export const CAR_RADIUS = 1.1; // radius of each of the three body circles
export const TWO_PI = Math.PI * 2;

export const COLORS = [
  '#e63946', // 1 red
  '#1d6fe0', // 2 blue
  '#f4b400', // 3 yellow
  '#2a9d4b', // 4 green
  '#8e44ad', // 5 purple
  '#f2771f', // 6 orange
  '#12a5b8', // 7 teal
  '#e84393', // 8 pink
];

const PHYSICS = {
  maxSpeed: 11,
  reverseSpeed: 3.5,
  accel: 5.5,
  brake: 9,
  drag: 1.6,
  turnRate: 2.1, // rad/s at full lock and good speed
  wallBounce: 0.35,
};

export const COUNTDOWN_SECONDS = 3;
// Team mode: odd numbers race for Team Frost, even numbers for Team Blaze.
export const TEAMS = {
  frost: { name: 'Team Frost', emoji: '❄️', color: '#56B4E9' },
  blaze: { name: 'Team Blaze', emoji: '🔥', color: '#E69F00' },
};
export const teamOf = (num) => (num % 2 ? 'frost' : 'blaze');
export const MODES = ['laps', 'clean']; // first to finish, or most ice cleaned
export const CLEAN_TIMES = [60, 90, 120, 180]; // seconds for a Clean the ice game
export const CLEAN_FINISH = 0.97; // a Clean the ice game ends early at 97% clean
export const FINISH_GRACE_SECONDS = 20; // after the winner, how long the others get

// The angle of a point around the rink, scaled so the long rink reads as a circle.
// Racing direction is counter-clockwise, so this angle goes up as cars race.
export function trackAngle(x, y) {
  return Math.atan2(y / RINK.halfWidth, x / RINK.halfLength);
}

function wrapAngle(a) {
  while (a > Math.PI) a -= TWO_PI;
  while (a < -Math.PI) a += TWO_PI;
  return a;
}

// ---------- Resurfacing ----------
// The ice is a grid of 1 m cells. A cell is scuffed until a resurfacer's
// conditioner (at its back) passes over it; the first resurfacer there gets the credit.
export const CELL = 1;
const COLS = Math.round((RINK.halfLength * 2) / CELL);
const ROWS = Math.round((RINK.halfWidth * 2) / CELL);
const CONDITIONER_BACK = 2.25; // meters behind the center
const CONDITIONER_HALF_WIDTH = 1.15;

function cellCenter(i) {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  return { x: -RINK.halfLength + (col + 0.5) * CELL, y: -RINK.halfWidth + (row + 0.5) * CELL };
}

// Cells a resurfacer can reach on a track: inside the rounded boards, clear of
// the cones and the divider. Worked out once per track.
const drivableCache = new Map();
export function drivableFor(track = OVAL) {
  if (drivableCache.has(track.id)) return drivableCache.get(track.id);
  const ok = new Uint8Array(COLS * ROWS);
  const { halfLength: L, halfWidth: W, cornerRadius: R } = RINK;
  for (let i = 0; i < ok.length; i++) {
    const { x, y } = cellCenter(i);
    const ax = Math.abs(x);
    const ay = Math.abs(y);
    const inCorner = ax > L - R && ay > W - R && Math.hypot(ax - (L - R), ay - (W - R)) > R - 0.5;
    ok[i] = inCorner || insideObstacle(track, x, y, 0.5) ? 0 : 1;
  }
  const entry = { cells: ok, count: ok.reduce((a, b) => a + b, 0) };
  drivableCache.set(track.id, entry);
  return entry;
}
export const DRIVABLE_CELLS = drivableFor(OVAL).count;

export class CleanGrid {
  constructor(track = OVAL) {
    this.owner = new Uint8Array(COLS * ROWS); // 0 = scuffed, otherwise the car number
    this.total = 0;
    ({ cells: this.drivable, count: this.cells } = drivableFor(track));
  }

  // Credit the cells under a conditioner centered at (x, y) facing heading.
  sweep(car) {
    const c = Math.cos(car.heading);
    const s = Math.sin(car.heading);
    const bx = car.x - c * CONDITIONER_BACK;
    const by = car.y - s * CONDITIONER_BACK;
    let got = 0;
    // Sample across the conditioner's width.
    for (let k = -CONDITIONER_HALF_WIDTH; k <= CONDITIONER_HALF_WIDTH + 1e-6; k += CELL / 2) {
      const px = bx - s * k;
      const py = by + c * k;
      const col = Math.floor((px + RINK.halfLength) / CELL);
      const row = Math.floor((py + RINK.halfWidth) / CELL);
      if (col < 0 || row < 0 || col >= COLS || row >= ROWS) continue;
      const i = row * COLS + col;
      if (!this.drivable[i] || this.owner[i]) continue;
      this.owner[i] = car.num;
      got++;
    }
    car.cleaned += got;
    this.total += got;
  }

  fraction() {
    return this.total / this.cells;
  }
}

// Start line is at x = 0 on the south side (y < 0); progress 0 means on the line.
const START_ANGLE = -Math.PI / 2;

// Grid spots behind the start line, three across between the cones and the boards.
// On path tracks they follow the racing line back from the start.
export function gridSpot(index, track = OVAL) {
  const row = Math.floor(index / 3);
  const col = index % 3;
  if (track.path) {
    const { first = 4, rowGap = 5.5, stagger = 1.5, side = 2.6 } = track.grid ?? {};
    const back = first + row * rowGap + (col === 1 ? stagger : 0);
    const n = track.path.length;
    const pathI = n - Math.round(back / 0.5);
    const p = pathPoint(track, pathI, 0, (1 - col) * side);
    return { x: p.x, y: p.y, heading: p.heading, pathI };
  }
  const laneTop = -RINK.island.halfWidth - 1.8;
  const laneBottom = -RINK.halfWidth + 1.8;
  const y = laneTop + ((laneBottom - laneTop) * col) / 2;
  const x = -3 - row * 6 - (col === 1 ? 1.5 : 0);
  return { x, y, heading: 0 };
}

// CPU skill: how hard they push the gas and how tidy their line is.
export const CPU_LEVELS = {
  easy: { skill: [0.6, 0.68], lane: 5, steer: 1.4 },
  normal: { skill: [0.84, 0.94], lane: 3, steer: 2.2 },
  hard: { skill: [0.97, 1.0], lane: 1.5, steer: 2.6 },
};

export function createCar(num, name, isBot = false, level = 'normal') {
  const cpu = CPU_LEVELS[level] ?? CPU_LEVELS.normal;
  return {
    num,
    name,
    isBot,
    color: COLORS[num - 1],
    x: 0,
    y: 0,
    heading: 0,
    speed: 0,
    steer: 0,
    throttle: 0,
    progress: 0, // radians travelled around the rink since the start line
    lastAngle: START_ANGLE,
    finishTime: null,
    cleaned: 0, // ice cells this resurfacer cleaned first
    botSkill: isBot ? cpu.skill[0] + Math.random() * (cpu.skill[1] - cpu.skill[0]) : 0,
    botLane: isBot ? (Math.random() - 0.5) * cpu.lane : 0, // each CPU drives its own line
    botSteer: cpu.steer,
    assist: false, // kid assist: auto-gas, gentler steering, help around the rink
  };
}

export function placeOnGrid(cars, track = OVAL) {
  // Order the grid by number so it looks tidy on the jumbotron.
  const sorted = [...cars].sort((a, b) => a.num - b.num);
  sorted.forEach((car, i) => {
    const spot = gridSpot(i, track);
    car.pathI = spot.pathI ?? null;
    car.x = spot.x;
    car.y = spot.y;
    car.heading = spot.heading;
    car.speed = 0;
    car.steer = 0;
    car.throttle = 0;
    car.finishTime = null;
    car.cleaned = 0;
    car.lastAngle = angleOf(car, track);
    car.progress = wrapAngle(car.lastAngle - START_ANGLE);
  });
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Each resurfacer is three circles along its length, so long machines don't overlap.
const BODY_OFFSETS = [-1.5, 0, 1.5];

export function bodyCircles(car) {
  const c = Math.cos(car.heading);
  const s = Math.sin(car.heading);
  return BODY_OFFSETS.map((o) => ({ x: car.x + c * o, y: car.y + s * o }));
}

// How far to move a circle at (x, y) so it sits inside the rounded boards.
function wallPush(x, y, r) {
  const { halfLength: L, halfWidth: W, cornerRadius: R } = RINK;
  const cx = L - R;
  const cy = W - R;
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (ax > cx && ay > cy) {
    const dx = ax - cx;
    const dy = ay - cy;
    const d = Math.hypot(dx, dy);
    const over = d - (R - r);
    if (over <= 0) return null;
    return { x: -Math.sign(x) * (dx / d) * over, y: -Math.sign(y) * (dy / d) * over };
  }
  const px = ax > L - r ? -Math.sign(x) * (ax - (L - r)) : 0;
  const py = ay > W - r ? -Math.sign(y) * (ay - (W - r)) : 0;
  return px || py ? { x: px, y: py } : null;
}

// How far to move a circle at (x, y) so it's clear of a box of cones (or the divider).
function rectPush(o, x, y, r) {
  const lx = x - o.x;
  const ly = y - o.y;
  const px = clamp(lx, -o.hl, o.hl);
  const py = clamp(ly, -o.hw, o.hw);
  const dx = lx - px;
  const dy = ly - py;
  const d = Math.hypot(dx, dy);
  if (d >= r) return null;
  if (d > 1e-6) return { x: (dx / d) * (r - d), y: (dy / d) * (r - d) };
  // Center is inside the box: push out the shortest way.
  const outX = o.hl - Math.abs(lx) + r;
  const outY = o.hw - Math.abs(ly) + r;
  return outX < outY ? { x: Math.sign(lx || 1) * outX, y: 0 } : { x: 0, y: Math.sign(ly || 1) * outY };
}

function circlePush(o, x, y, r) {
  const dx = x - o.x;
  const dy = y - o.y;
  const d = Math.hypot(dx, dy);
  if (d >= o.r + r) return null;
  if (d < 1e-6) return { x: o.r + r, y: 0 };
  return { x: (dx / d) * (o.r + r - d), y: (dy / d) * (o.r + r - d) };
}

function obstaclePush(track, x, y, r) {
  for (const o of track.rects) {
    const p = rectPush(o, x, y, r);
    if (p) return p;
  }
  for (const o of track.circles) {
    const p = circlePush(o, x, y, r);
    if (p) return p;
  }
  return null;
}

export function insideObstacle(track, x, y, r = 0) {
  return !!obstaclePush(track, x, y, r);
}

function collideScenery(car, track = OVAL) {
  let hit = false;
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const p of bodyCircles(car)) {
      const push = wallPush(p.x, p.y, CAR_RADIUS) || obstaclePush(track, p.x, p.y, CAR_RADIUS);
      if (push) {
        car.x += push.x;
        car.y += push.y;
        moved = hit = true;
        break;
      }
    }
    if (!moved) break;
  }
  return hit;
}

function collideCars(cars, track = OVAL) {
  const min = CAR_RADIUS * 2;
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      if (Math.hypot(b.x - a.x, b.y - a.y) > 6) continue;
      for (const pa of bodyCircles(a)) {
        for (const pb of bodyCircles(b)) {
          const dx = pb.x - pa.x;
          const dy = pb.y - pa.y;
          const d = Math.hypot(dx, dy);
          if (d >= min || d < 1e-6) continue;
          const push = (min - d) / 2;
          a.x -= (dx / d) * push;
          a.y -= (dy / d) * push;
          b.x += (dx / d) * push;
          b.y += (dy / d) * push;
          // Bumping costs a little speed, the car behind loses more.
          const aBehind = (b.x - a.x) * Math.cos(a.heading) + (b.y - a.y) * Math.sin(a.heading) > 0;
          (aBehind ? a : b).speed *= 0.985;
          a.bumped = b.bumped = true;
        }
      }
    }
  }
  // Bumps can shove a car into the boards; put it back.
  for (const car of cars) collideScenery(car, track);
}

// A point on the middle of the driving lane, a little ahead of the given angle.
const lanePoint = ovalLanePoint;

// Where a CPU (or kid assist) aims: a little way along the track, in its own lane.
function aimPoint(car, track, lane) {
  if (!track.path) return lanePoint(trackAngle(car.x, car.y) + 0.45, lane);
  return pathPoint(track, car.pathI ?? nearestSample(track, car.x, car.y), track.aim ?? 5.5, lane * track.lane);
}

function driveBot(car, wander, dt = 1 / 30, track = OVAL) {
  if (wander) {
    // In Clean the ice, CPUs drift between lanes to find scuffed ice.
    car.botWander = (car.botWander ?? Math.random() * 10) + dt;
    car.botLane = Math.sin(car.botWander * 0.35 + car.num) * 4.2;
  }
  const target = aimPoint(car, track, car.botLane);
  const want = Math.atan2(target.y - car.y, target.x - car.x);
  const diff = wrapAngle(want - car.heading);
  // Pinned against cones or the boards: back out for a moment, wheels turned the other way.
  if (car.backOut > 0) {
    car.backOut -= dt;
    car.steer = -Math.sign(diff || 1);
    car.throttle = -0.8;
    return;
  }
  car.stuckFor = Math.abs(car.speed) < 1 ? (car.stuckFor ?? 0) + dt : 0;
  if (car.stuckFor > 1.2) {
    car.stuckFor = 0;
    car.backOut = 0.9;
  }
  car.steer = clamp(diff * (car.botSteer ?? 2.2), -1, 1);
  car.throttle = Math.abs(diff) > 1.2 ? 0.4 : car.botSkill;
}

// Steering that follows the middle of the lane, for kid assist.
function laneSteer(car, track = OVAL) {
  const target = aimPoint(car, track, 0);
  const diff = wrapAngle(Math.atan2(target.y - car.y, target.x - car.x) - car.heading);
  return clamp(diff * 2.2, -1, 1);
}

// Kid assist: the gas is on unless they brake, steering is softened and
// nudged toward the lane, and top speed is a little lower.
export function assistInput(car, track = OVAL) {
  const braking = car.throttle < -0.1;
  const throttle = braking ? car.throttle : Math.max(car.throttle, 0.8);
  // A small nudge when they steer, a firm one when they let go.
  const help = Math.abs(car.steer) > 0.2 ? 0.35 : 0.8;
  const steer = clamp(car.steer * 0.7 * (1 - help) + laneSteer(car, track) * help + car.steer * 0.3, -1, 1);
  return { throttle, steer };
}

// mods change the physics for a moment: turbo, puddles and slush (see items).
export function stepCar(car, dt, mods = {}, track = OVAL) {
  const throttle = clamp(car.throttle, -1, 1);
  const steer = clamp(car.steer, -1, 1) * (mods.turn ?? 1);
  const maxSpeed = mods.maxSpeed ?? PHYSICS.maxSpeed;
  if (throttle > 0) {
    car.speed += PHYSICS.accel * (mods.accel ?? 1) * throttle * dt;
  } else if (throttle < 0) {
    const rate = car.speed > 0 ? PHYSICS.brake : PHYSICS.accel * 0.6;
    car.speed += rate * throttle * dt;
  }
  // Extra drag (a puddle) fades out at a crawl, so a gentle throttle can always get out.
  const extraDrag = (mods.drag ?? 0) * Math.min(1, Math.abs(car.speed) / 4);
  const dragLoss = (PHYSICS.drag + extraDrag) * dt * Math.sign(car.speed);
  car.speed = Math.abs(dragLoss) > Math.abs(car.speed) ? 0 : car.speed - dragLoss;
  // Over the limit (say, after a turbo or into slush) eases down instead of stopping dead.
  if (car.speed > maxSpeed) car.speed = Math.max(maxSpeed, car.speed - 12 * dt);
  car.speed = clamp(car.speed, -PHYSICS.reverseSpeed, Math.max(maxSpeed, PHYSICS.maxSpeed * 1.6));

  // Turning needs some speed, like a real vehicle.
  const grip = clamp(Math.abs(car.speed) / 4, 0, 1);
  car.heading = wrapAngle(car.heading + steer * PHYSICS.turnRate * grip * dt * Math.sign(car.speed || 1));

  car.x += Math.cos(car.heading) * car.speed * dt;
  car.y += Math.sin(car.heading) * car.speed * dt;

  if (collideScenery(car, track)) {
    if (Math.abs(car.speed) > 3) car.hitWall = true;
    car.speed *= 1 - PHYSICS.wallBounce * dt * 10;
  }
}

// The car's angle around the track: the oval's own math, or, on other tracks,
// how far along the racing line it is, as an angle (a full lap is 2π).
export function angleOf(car, track = OVAL) {
  if (!track.path) return trackAngle(car.x, car.y);
  car.pathI = nearestSample(track, car.x, car.y, car.pathI ?? null);
  return wrapAngle(START_ANGLE + (TWO_PI * car.pathI) / track.path.length);
}

export function updateProgress(car, track = OVAL) {
  const angle = angleOf(car, track);
  car.progress += wrapAngle(angle - car.lastAngle);
  car.lastAngle = angle;
}

export function lapOf(car, laps) {
  return clamp(Math.floor(car.progress / TWO_PI) + 1, 1, laps);
}

// Finished cars by finish time, then the rest by how far they got.
// In Clean the ice it's simply who cleaned the most.
export function standings(cars, mode = 'laps') {
  if (mode === 'clean') return [...cars].sort((a, b) => b.cleaned - a.cleaned || b.progress - a.progress);
  return [...cars].sort((a, b) => {
    if (a.finishTime != null && b.finishTime != null) return a.finishTime - b.finishTime;
    if (a.finishTime != null) return -1;
    if (b.finishTime != null) return 1;
    return b.progress - a.progress;
  });
}

// ---------- Power-ups and hazards ----------
// turbo: a boost for a couple of seconds. puddle: slows you down. slush: hard
// to steer and slow. puck: knocks you sideways. Turbos and pucks come back
// somewhere else a few seconds after someone hits them.
export const ITEM_KINDS = {
  turbo: { radius: 1.3, count: 3, respawn: 6 },
  puddle: { radius: 1.8, count: 2 },
  slush: { radius: 2.0, count: 2 },
  puck: { radius: 0.8, count: 3, respawn: 4 },
};
export const TURBO_SECONDS = 2.5;

// A random spot in the driving lane, away from the start line and the grid.
function itemSpot(rand, taken, track = OVAL) {
  for (let tries = 0; tries < 60; tries++) {
    let p;
    if (track.path) {
      const n = track.path.length;
      p = pathPoint(track, Math.floor(n * (0.12 + rand() * 0.8)), 0, (rand() - 0.5) * 6 * track.lane);
    } else p = lanePoint(START_ANGLE + 0.7 + rand() * (TWO_PI - 1.4), (rand() - 0.5) * 6);
    if (insideObstacle(track, p.x, p.y, 2.2)) continue;
    if (taken.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 5)) return { x: p.x, y: p.y };
  }
  if (track.path) return pathPoint(track, Math.floor(track.path.length / 2));
  return lanePoint(START_ANGLE + Math.PI, 0);
}

export class Items {
  constructor(rand = Math.random, track = OVAL) {
    this.rand = rand;
    this.track = track;
    this.list = [];
    this.nextId = 1;
    for (const [kind, def] of Object.entries(ITEM_KINDS)) for (let i = 0; i < def.count; i++) this.spawn(kind);
  }

  spawn(kind) {
    const p = itemSpot(this.rand, this.list.filter((it) => it.active), this.track);
    this.list.push({ id: this.nextId++, kind, x: p.x, y: p.y, active: true, back: 0 });
  }

  // Effects on one car this tick, and what happened (for sounds and buzzes).
  touch(car, dt) {
    const mods = {};
    if (car.boost > 0) {
      car.boost -= dt;
      Object.assign(mods, { maxSpeed: 16, accel: 2.2 });
    }
    let inPuddle = false;
    let inSlush = false;
    for (const it of this.list) {
      if (!it.active) continue;
      const def = ITEM_KINDS[it.kind];
      const hit = bodyCircles(car).some((p) => Math.hypot(p.x - it.x, p.y - it.y) < def.radius + CAR_RADIUS * 0.6);
      if (!hit) continue;
      if (it.kind === 'turbo') {
        car.boost = TURBO_SECONDS;
        Object.assign(mods, { maxSpeed: 16, accel: 2.2 });
        car.events.push('turbo');
        this.take(it);
      } else if (it.kind === 'puck') {
        car.speed *= 0.55;
        car.heading = wrapAngle(car.heading + (this.rand() < 0.5 ? -1 : 1) * (0.5 + this.rand() * 0.4));
        car.events.push('puck');
        this.take(it);
      } else if (it.kind === 'puddle') inPuddle = true;
      else if (it.kind === 'slush') inSlush = true;
    }
    if (inPuddle) Object.assign(mods, { maxSpeed: Math.min(mods.maxSpeed ?? 99, 6), drag: 3 });
    if (inSlush) Object.assign(mods, { maxSpeed: Math.min(mods.maxSpeed ?? 99, 7), turn: 0.45 });
    if (inPuddle && !car.inPuddle) car.events.push('puddle');
    if (inSlush && !car.inSlush) car.events.push('slush');
    car.inPuddle = inPuddle;
    car.inSlush = inSlush;
    return mods;
  }

  take(it) {
    it.active = false;
    it.back = ITEM_KINDS[it.kind].respawn ?? Infinity;
  }

  step(dt) {
    for (const it of this.list) {
      if (it.active || !Number.isFinite(it.back)) continue;
      it.back -= dt;
      if (it.back <= 0) {
        const p = itemSpot(this.rand, this.list.filter((o) => o.active), this.track);
        Object.assign(it, { x: p.x, y: p.y, active: true, id: this.nextId++ });
      }
    }
  }

  snapshot() {
    return this.list.filter((it) => it.active).map((it) => ({ id: it.id, k: it.kind, x: Math.round(it.x * 10) / 10, y: Math.round(it.y * 10) / 10 }));
  }
}

// One race. phase goes countdown -> racing -> finished.
// mode 'laps': first past the line after the last lap. mode 'clean': most ice
// cleaned when the clock runs out (timeLimit seconds) or the sheet is clean.
export class Race {
  constructor(cars, laps, { mode = 'laps', timeLimit = 90, items = false, rand = Math.random, track = 'oval' } = {}) {
    this.cars = cars;
    this.laps = laps;
    this.mode = MODES.includes(mode) ? mode : 'laps';
    this.timeLimit = timeLimit;
    this.track = trackById(track);
    this.ice = new CleanGrid(this.track);
    this.items = items ? new Items(rand, this.track) : null;
    // What happened since the last snapshot: [carNum, 'bump' | 'wall' | 'turbo' | 'puck' | 'puddle' | 'slush' | 'finish'].
    this.events = [];
    for (const car of cars) Object.assign(car, { events: [], boost: 0, bumpCool: 0, wallCool: 0 });
    this.phase = 'countdown';
    this.clock = -COUNTDOWN_SECONDS; // race time; negative during the countdown
    this.winnerTime = null;
    placeOnGrid(cars, this.track);
  }

  step(dt) {
    if (this.phase === 'finished') return;
    this.clock += dt;
    if (this.phase === 'countdown') {
      if (this.clock < 0) return;
      this.phase = 'racing';
    }
    for (const car of this.cars) {
      if (car.finishTime != null) {
        // Finished cars coast to a stop.
        car.throttle = -0.3;
        car.steer = 0;
      } else if (car.isBot) {
        driveBot(car, this.mode === 'clean', dt, this.track);
      }
      const mods = this.items && car.finishTime == null ? this.items.touch(car, dt) : {};
      if (car.assist && !car.isBot && car.finishTime == null) {
        Object.assign(car, assistInput(car, this.track));
        mods.maxSpeed = Math.min(mods.maxSpeed ?? 9.5, 9.5);
      }
      stepCar(car, dt, mods, this.track);
    }
    this.items?.step(dt);
    collideCars(this.cars, this.track);
    for (const car of this.cars) {
      // Bumps and wall hits, at most a few a second, for sounds and buzzes.
      car.bumpCool -= dt;
      car.wallCool -= dt;
      if (car.bumped && car.bumpCool <= 0) {
        car.events.push('bump');
        car.bumpCool = 0.5;
      }
      if (car.hitWall && car.wallCool <= 0) {
        car.events.push('wall');
        car.wallCool = 0.6;
      }
      car.bumped = car.hitWall = false;
      for (const e of car.events) this.events.push([car.num, e]);
      car.events.length = 0;
      updateProgress(car, this.track);
      if (car.speed > 0.3 && car.finishTime == null) this.ice.sweep(car);
    }
    if (this.mode === 'clean') {
      if (this.clock >= this.timeLimit || this.ice.fraction() >= CLEAN_FINISH) {
        this.clock = Math.min(this.clock, this.timeLimit);
        this.phase = 'finished';
      }
      return;
    }
    for (const car of this.cars) {
      if (car.finishTime == null && car.progress >= this.laps * TWO_PI) {
        car.finishTime = this.clock;
        this.events.push([car.num, 'finish']);
        if (this.winnerTime == null) this.winnerTime = this.clock;
      }
    }
    const humans = this.cars.filter((c) => !c.isBot);
    const field = humans.length ? humans : this.cars;
    const allDone = field.every((c) => c.finishTime != null);
    const graceOver = this.winnerTime != null && this.clock - this.winnerTime > FINISH_GRACE_SECONDS;
    if (allDone || graceOver) this.phase = 'finished';
  }

  // Share of the whole sheet a car cleaned, 0..100.
  cleanPct(car) {
    return Math.round((car.cleaned / this.ice.cells) * 1000) / 10;
  }

  snapshot() {
    const order = standings(this.cars, this.mode);
    return {
      phase: this.phase,
      clock: Math.round(this.clock * 100) / 100,
      laps: this.laps,
      mode: this.mode,
      track: this.track.id,
      timeLimit: this.timeLimit,
      clean: Math.round(this.ice.fraction() * 1000) / 10,
      items: this.items ? this.items.snapshot() : [],
      cars: order.map((c, i) => ({
        n: c.num,
        name: c.name,
        bot: c.isBot,
        x: Math.round(c.x * 100) / 100,
        y: Math.round(c.y * 100) / 100,
        h: Math.round(c.heading * 1000) / 1000,
        s: Math.round(c.speed * 10) / 10,
        lap: lapOf(c, this.laps),
        place: i + 1,
        fin: c.finishTime == null ? null : Math.round(c.finishTime * 100) / 100,
        cl: this.cleanPct(c),
        b: c.boost > 0 ? 1 : 0,
      })),
    };
  }
}
