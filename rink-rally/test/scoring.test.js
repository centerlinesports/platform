import test from 'node:test';
import assert from 'node:assert/strict';
import { Race, createCar, CleanGrid, DRIVABLE_CELLS } from '../src/race.js';
import { Room, POINTS, CLEANEST_BONUS } from '../src/rooms.js';

function run(race, max = 400) {
  for (let t = 0; t < max && race.phase !== 'finished'; t += 1 / 30) race.step(1 / 30);
}

test('a resurfacer driving forward cleans ice behind it, once per cell', () => {
  const grid = new CleanGrid();
  const car = createCar(1, 'A');
  Object.assign(car, { x: -10, y: -8, heading: 0 });
  grid.sweep(car);
  const first = car.cleaned;
  assert.ok(first >= 2, `cleaned ${first}`);
  grid.sweep(car);
  assert.equal(car.cleaned, first, 'the same cells are not counted twice');
  const other = createCar(2, 'B');
  Object.assign(other, { x: -10, y: -8, heading: 0 });
  grid.sweep(other);
  assert.equal(other.cleaned, 0, 'the first resurfacer there gets the credit');
  assert.ok(DRIVABLE_CELLS > 900 && DRIVABLE_CELLS < 60 * 26);
});

test('lap races track how much each resurfacer cleaned', () => {
  const cars = [1, 2, 3].map((n) => createCar(n, `Bot ${n}`, true));
  const race = new Race(cars, 1);
  run(race);
  const snap = race.snapshot();
  assert.ok(snap.clean > 10, `sheet ${snap.clean}%`);
  for (const c of snap.cars) assert.ok(c.cl > 0);
});

test('Clean the ice ends at the time limit and ranks by ice cleaned', () => {
  const cars = [1, 2, 3, 4].map((n) => createCar(n, `Bot ${n}`, true));
  const race = new Race(cars, 3, { mode: 'clean', timeLimit: 30 });
  run(race);
  assert.equal(race.phase, 'finished');
  assert.ok(race.clock <= 30.001);
  const snap = race.snapshot();
  for (let i = 1; i < snap.cars.length; i++) assert.ok(snap.cars[i - 1].cl >= snap.cars[i].cl);
});

test('season points add up across races and reset', () => {
  const room = new Room('TEST');
  room.addBot();
  room.addBot();
  room.addBot();
  room.laps = 1;
  for (let r = 0; r < 2; r++) {
    room.start();
    for (let t = 0; t < 400 && room.race.phase !== 'finished'; t += 1 / 30) room.tick(1 / 30);
    assert.ok(room.results.length === 3);
    const awarded = room.results.reduce((a, x) => a + x.points, 0);
    const finishers = room.results.filter((x) => x.time != null).length;
    const expected = POINTS.slice(0, finishers).reduce((a, b) => a + b, 0) + (room.results.some((x) => x.cleanest) ? CLEANEST_BONUS : 0);
    assert.equal(awarded, expected);
  }
  const table = room.seasonTable();
  assert.equal(room.racesRun, 2);
  assert.ok(table.every((r) => r.races === 2));
  for (let i = 1; i < table.length; i++) assert.ok(table[i - 1].points >= table[i].points);
  room.resetSeason();
  assert.equal(room.seasonTable().length, 0);
});

test('mode and time limit only take known values', () => {
  const room = new Room('TEST');
  room.setMode('clean');
  room.setTimeLimit(120);
  assert.equal(room.mode, 'clean');
  assert.equal(room.timeLimit, 120);
  room.setMode('bogus');
  room.setTimeLimit(7);
  assert.equal(room.mode, 'clean');
  assert.equal(room.timeLimit, 120);
});
