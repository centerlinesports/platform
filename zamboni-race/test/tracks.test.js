import test from 'node:test';
import assert from 'node:assert/strict';
import { Race, createCar, gridSpot, insideObstacle, updateProgress, placeOnGrid, TWO_PI, Items, drivableFor, bodyCircles } from '../src/race.js';
import { TRACKS, TRACK_IDS, PATH_STEP } from '../src/tracks.js';
import { Room, Lobby, HATS } from '../src/rooms.js';
import { handleMessage } from '../src/protocol.js';

const pathTracks = TRACK_IDS.filter((id) => TRACKS[id].path);

test('every path track is a closed, even line that starts on its start line', () => {
  for (const id of pathTracks) {
    const t = TRACKS[id];
    for (let i = 0; i < t.path.length; i++) {
      const a = t.path[i];
      const b = t.path[(i + 1) % t.path.length];
      assert.ok(Math.hypot(b.x - a.x, b.y - a.y) <= PATH_STEP + 0.02, `${id} gap at ${i}`);
    }
    const p0 = t.path[0];
    assert.ok(Math.abs(p0.x - t.start.x) < 0.6, `${id} starts at the line`);
    assert.ok(p0.y > t.start.y1 && p0.y < t.start.y2);
  }
});

test('the racing line and the starting grid are clear of cones, gates and the divider', () => {
  for (const id of TRACK_IDS) {
    const t = TRACKS[id];
    for (const p of t.path ?? []) assert.ok(!insideObstacle(t, p.x, p.y, 1.0), `${id} line at ${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    const grid = Array.from({ length: 8 }, (_, i) => bodyCircles(gridSpot(i, t)));
    grid.forEach((circles, i) => {
      for (const p of circles) assert.ok(!insideObstacle(t, p.x, p.y, 1.1), `${id} grid ${i}`);
      for (let j = 0; j < i; j++) {
        for (const a of circles) for (const b of grid[j]) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 2.2, `${id} grid ${i} and ${j} overlap`);
      }
    });
  }
});

test('eight CPUs finish three laps on every track', () => {
  for (const id of TRACK_IDS) {
    for (const items of [false, true]) {
      const cars = Array.from({ length: 8 }, (_, i) => createCar(i + 1, 'cpu', true, 'normal'));
      const race = new Race(cars, 3, { track: id, items });
      for (let t = 0; t < 200 && race.phase !== 'finished'; t += 1 / 30) race.step(1 / 30);
      assert.equal(race.phase, 'finished', `${id} finished`);
      assert.ok(race.winnerTime < 90, `${id} winner in ${race.winnerTime}`);
      assert.ok(cars.filter((c) => c.finishTime != null).length >= 6, `${id}: most cars finish`);
    }
  }
});

test('kid assist gets round every track hands-off', () => {
  for (const id of TRACK_IDS) {
    const kid = createCar(1, 'Kid');
    kid.assist = true;
    const race = new Race([kid], 1, { track: id });
    for (let t = 0; t < 150 && race.phase !== 'finished'; t += 1 / 30) {
      kid.steer = 0;
      kid.throttle = 0;
      race.step(1 / 30);
    }
    assert.equal(race.phase, 'finished', `${id}: a lap with no input`);
  }
});

test('the figure-8 only counts laps driven through the crossing', () => {
  const t = TRACKS.figure8;
  const car = createCar(1, 'Sneaky');
  placeOnGrid([car], t);
  const start = car.progress;
  // Loop round the right-hand circle only, three times.
  for (let a = -Math.PI / 2; a < -Math.PI / 2 + 3 * TWO_PI; a += 0.02) {
    car.x = 14 + 9 * Math.cos(a);
    car.y = 9 * Math.sin(a);
    updateProgress(car, t);
  }
  assert.ok(car.progress - start < TWO_PI * 0.6, `progress ${(car.progress - start) / TWO_PI} laps`);
});

test('driving a path track backwards loses ground', () => {
  for (const id of pathTracks) {
    const t = TRACKS[id];
    const car = createCar(1, 'Backwards');
    placeOnGrid([car], t);
    const start = car.progress;
    for (let i = t.path.length * 2; i > 0; i--) {
      const p = t.path[i % t.path.length];
      car.x = p.x;
      car.y = p.y;
      updateProgress(car, t);
    }
    assert.ok(car.progress < start - TWO_PI, `${id} backwards`);
  }
});

test('nobody gets past the half-rink divider', () => {
  const cars = Array.from({ length: 8 }, (_, i) => createCar(i + 1, 'cpu', true, 'hard'));
  const race = new Race(cars, 3, { track: 'half', items: true });
  for (let t = 0; t < 60; t += 1 / 30) {
    race.step(1 / 30);
    for (const c of cars) assert.ok(c.x < 0, `car ${c.num} at x ${c.x}`);
  }
  // And the closed half isn't counted as ice to clean.
  assert.ok(drivableFor(TRACKS.half).count < drivableFor(TRACKS.oval).count / 1.6);
});

test('power-ups and hazards never land in the cones', () => {
  for (const id of TRACK_IDS) {
    const t = TRACKS[id];
    for (let k = 0; k < 20; k++) {
      const items = new Items(Math.random, t);
      for (const it of items.list) assert.ok(!insideObstacle(t, it.x, it.y, 1.5), `${id} ${it.kind} at ${it.x},${it.y}`);
    }
  }
});

test('the big screen picks the track; phones pick their hat and name decal', () => {
  const lobby = new Lobby();
  const host = { send() {} };
  handleMessage(lobby, host, { t: 'host' }, () => 'x');
  const room = host.room;
  const phone = { send() {} };
  handleMessage(lobby, phone, { t: 'join', code: room.code, name: 'Mia' }, () => 'x');
  handleMessage(lobby, phone, { t: 'track', track: 'figure8' }, () => 'x');
  assert.equal(room.track, 'oval', 'phones cannot change the track');
  handleMessage(lobby, host, { t: 'track', track: 'figure8' }, () => 'x');
  handleMessage(lobby, host, { t: 'track', track: 'moon' }, () => 'x');
  assert.equal(room.lobbyInfo().track, 'figure8');
  handleMessage(lobby, phone, { t: 'style', hat: 'crown', decal: false }, () => 'x');
  handleMessage(lobby, phone, { t: 'style', hat: 'jetpack' }, () => 'x');
  const me = room.lobbyInfo().players[0];
  assert.equal(me.hat, 'crown');
  assert.equal(me.decal, false);
  assert.ok(HATS.includes('none'));
  room.addBot();
  assert.ok(HATS.includes(room.lobbyInfo().players[1].hat));
  room.start();
  assert.equal(room.race.track.id, 'figure8');
  assert.equal(room.race.snapshot().track, 'figure8');
  handleMessage(lobby, host, { t: 'track', track: 'half' }, () => 'x');
  assert.equal(room.track, 'figure8', 'the track stays put during a race');
});
