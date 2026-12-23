import test from 'node:test';
import assert from 'node:assert/strict';
import { Race, createCar, Items, ITEM_KINDS, TURBO_SECONDS } from '../src/race.js';
import { Room } from '../src/rooms.js';

function seeded(seed = 1) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

test('items are spread around the lane, away from the start line', () => {
  const items = new Items(seeded(3));
  const counts = Object.fromEntries(Object.entries(ITEM_KINDS).map(([k, d]) => [k, d.count]));
  for (const it of items.list) counts[it.kind]--;
  assert.ok(Object.values(counts).every((n) => n === 0));
  for (const it of items.list) assert.ok(!(Math.abs(it.x) < 4 && it.y < 0), `item at the start line ${it.x},${it.y}`);
});

test('a turbo boosts, then comes back somewhere else', () => {
  const items = new Items(seeded(5));
  const turbo = items.list.find((it) => it.kind === 'turbo');
  const car = createCar(1, 'A');
  Object.assign(car, { x: turbo.x, y: turbo.y, heading: 0, events: [], boost: 0 });
  const mods = items.touch(car, 1 / 30);
  assert.equal(car.boost, TURBO_SECONDS);
  assert.ok(mods.maxSpeed > 11);
  assert.deepEqual(car.events, ['turbo']);
  assert.equal(turbo.active, false);
  for (let t = 0; t < 7; t += 1 / 30) items.step(1 / 30);
  assert.equal(turbo.active, true);
});

test('puddles and slush slow you down without stopping you', () => {
  const items = new Items(seeded(7));
  for (const kind of ['puddle', 'slush']) {
    const it = items.list.find((i) => i.kind === kind);
    const car = createCar(1, 'A');
    Object.assign(car, { x: it.x, y: it.y, heading: 0, events: [], boost: 0 });
    const mods = items.touch(car, 1 / 30);
    assert.ok(mods.maxSpeed <= 7);
    assert.deepEqual(car.events, [kind]);
  }
});

test('races with items still finish, and report events once', () => {
  const cars = [1, 2, 3, 4].map((n) => createCar(n, `Bot ${n}`, true));
  const race = new Race(cars, 2, { items: true, rand: seeded(11) });
  const kinds = new Set();
  for (let t = 0; t < 400 && race.phase !== 'finished'; t += 1 / 30) {
    race.step(1 / 30);
    for (const [, e] of race.events.splice(0)) kinds.add(e);
  }
  assert.equal(race.phase, 'finished');
  assert.ok(kinds.has('finish'));
  assert.ok(race.snapshot().items.length > 0);
});

test('rooms pass items and theme to the race and lobby', () => {
  const room = new Room('TEST');
  room.addBot();
  room.setItems(false);
  room.setTheme('pond');
  room.setTheme('bogus');
  assert.equal(room.lobbyInfo().theme, 'pond');
  room.start();
  assert.equal(room.race.items, null);
});
