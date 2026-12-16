// Race rules and physics. No networking here, so it can be tested on its own.
// Units are meters and seconds. The rink is centered on (0, 0), long side along x.

export const RINK = {
  halfLength: 30, // 60 m long
  halfWidth: 13, // 26 m wide
  cornerRadius: 8.5,
  // Cones down the middle that the Zambonis drive around.
  island: { halfLength: 17, halfWidth: 3.5 },
};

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

// Start line is at x = 0 on the south side (y < 0); progress 0 means on the line.
const START_ANGLE = -Math.PI / 2;

// Grid spots behind the start line, three across between the cones and the boards.
export function gridSpot(index) {
  const row = Math.floor(index / 3);
  const col = index % 3;
  const laneTop = -RINK.island.halfWidth - 1.8;
  const laneBottom = -RINK.halfWidth + 1.8;
  const y = laneTop + ((laneBottom - laneTop) * col) / 2;
  const x = -3 - row * 6 - (col === 1 ? 1.5 : 0);
  return { x, y, heading: 0 };
}

export function createCar(num, name, isBot = false) {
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
    botSkill: isBot ? 0.84 + Math.random() * 0.1 : 0,
    botLane: isBot ? (Math.random() - 0.5) * 3 : 0, // each CPU drives its own line
  };
}

export function placeOnGrid(cars) {
  // Order the grid by number so it looks tidy on the jumbotron.
  const sorted = [...cars].sort((a, b) => a.num - b.num);
  sorted.forEach((car, i) => {
    const spot = gridSpot(i);
    car.x = spot.x;
    car.y = spot.y;
    car.heading = spot.heading;
    car.speed = 0;
    car.steer = 0;
    car.throttle = 0;
    car.finishTime = null;
    car.lastAngle = trackAngle(car.x, car.y);
    car.progress = wrapAngle(car.lastAngle - START_ANGLE);
  });
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Each Zamboni is three circles along its length, so long machines don't overlap.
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

// How far to move a circle at (x, y) so it's clear of the cones in the middle.
function islandPush(x, y, r) {
  const { halfLength: L, halfWidth: W } = RINK.island;
  const px = clamp(x, -L, L);
  const py = clamp(y, -W, W);
  const dx = x - px;
  const dy = y - py;
  const d = Math.hypot(dx, dy);
  if (d >= r) return null;
  if (d > 1e-6) return { x: (dx / d) * (r - d), y: (dy / d) * (r - d) };
  // Center is inside the island: push out the shortest way.
  const outX = L - Math.abs(x) + r;
  const outY = W - Math.abs(y) + r;
  return outX < outY ? { x: Math.sign(x || 1) * outX, y: 0 } : { x: 0, y: Math.sign(y || 1) * outY };
}

function collideScenery(car) {
  let hit = false;
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const p of bodyCircles(car)) {
      const push = wallPush(p.x, p.y, CAR_RADIUS) || islandPush(p.x, p.y, CAR_RADIUS);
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

function collideCars(cars) {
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
        }
      }
    }
  }
  // Bumps can shove a car into the boards; put it back.
  for (const car of cars) collideScenery(car);
}

// A point on the middle of the driving lane, a little ahead of the given angle.
function lanePoint(angle, offset = 0) {
  const A = (RINK.halfLength + RINK.island.halfLength) / 2 + 0.5 + offset;
  const B = (RINK.halfWidth + RINK.island.halfWidth) / 2 + offset;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const n = 0.5; // squarer than an ellipse, to use the straights
  return {
    x: A * Math.sign(c) * Math.abs(c) ** n,
    y: B * Math.sign(s) * Math.abs(s) ** n,
  };
}

function driveBot(car) {
  const angle = trackAngle(car.x, car.y);
  const target = lanePoint(angle + 0.45, car.botLane);
  const want = Math.atan2(target.y - car.y, target.x - car.x);
  const diff = wrapAngle(want - car.heading);
  car.steer = clamp(diff * 2.2, -1, 1);
  car.throttle = Math.abs(diff) > 1.2 ? 0.4 : car.botSkill;
}

export function stepCar(car, dt) {
  const throttle = clamp(car.throttle, -1, 1);
  const steer = clamp(car.steer, -1, 1);
  if (throttle > 0) {
    car.speed += PHYSICS.accel * throttle * dt;
  } else if (throttle < 0) {
    const rate = car.speed > 0 ? PHYSICS.brake : PHYSICS.accel * 0.6;
    car.speed += rate * throttle * dt;
  }
  const dragLoss = PHYSICS.drag * dt * Math.sign(car.speed);
  car.speed = Math.abs(dragLoss) > Math.abs(car.speed) ? 0 : car.speed - dragLoss;
  car.speed = clamp(car.speed, -PHYSICS.reverseSpeed, PHYSICS.maxSpeed);

  // Turning needs some speed, like a real vehicle.
  const grip = clamp(Math.abs(car.speed) / 4, 0, 1);
  car.heading = wrapAngle(car.heading + steer * PHYSICS.turnRate * grip * dt * Math.sign(car.speed || 1));

  car.x += Math.cos(car.heading) * car.speed * dt;
  car.y += Math.sin(car.heading) * car.speed * dt;

  if (collideScenery(car)) car.speed *= 1 - PHYSICS.wallBounce * dt * 10;
}

export function updateProgress(car) {
  const angle = trackAngle(car.x, car.y);
  car.progress += wrapAngle(angle - car.lastAngle);
  car.lastAngle = angle;
}

export function lapOf(car, laps) {
  return clamp(Math.floor(car.progress / TWO_PI) + 1, 1, laps);
}

// Finished cars by finish time, then the rest by how far they got.
export function standings(cars) {
  return [...cars].sort((a, b) => {
    if (a.finishTime != null && b.finishTime != null) return a.finishTime - b.finishTime;
    if (a.finishTime != null) return -1;
    if (b.finishTime != null) return 1;
    return b.progress - a.progress;
  });
}

// One race. phase goes countdown -> racing -> finished.
export class Race {
  constructor(cars, laps) {
    this.cars = cars;
    this.laps = laps;
    this.phase = 'countdown';
    this.clock = -COUNTDOWN_SECONDS; // race time; negative during the countdown
    this.winnerTime = null;
    placeOnGrid(cars);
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
        driveBot(car);
      }
      stepCar(car, dt);
    }
    collideCars(this.cars);
    for (const car of this.cars) {
      updateProgress(car);
      if (car.finishTime == null && car.progress >= this.laps * TWO_PI) {
        car.finishTime = this.clock;
        if (this.winnerTime == null) this.winnerTime = this.clock;
      }
    }
    const humans = this.cars.filter((c) => !c.isBot);
    const field = humans.length ? humans : this.cars;
    const allDone = field.every((c) => c.finishTime != null);
    const graceOver = this.winnerTime != null && this.clock - this.winnerTime > FINISH_GRACE_SECONDS;
    if (allDone || graceOver) this.phase = 'finished';
  }

  snapshot() {
    const order = standings(this.cars);
    return {
      phase: this.phase,
      clock: Math.round(this.clock * 100) / 100,
      laps: this.laps,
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
      })),
    };
  }
}
