import test from 'node:test';
import assert from 'node:assert/strict';
import { Race, createCar, RINK, CAR_RADIUS, TWO_PI, standings, lapOf, bodyCircles } from '../src/race.js';
import { Room, Lobby } from '../src/rooms.js';

function runRace(race, maxSeconds = 400) {
  for (let t = 0; t < maxSeconds && race.phase !== 'finished'; t += 1 / 30) race.step(1 / 30);
}

test('CPU Zambonis finish a 2 lap race and get ranked by finish time', () => {
  const cars = [1, 2, 3, 4].map((n) => createCar(n, `Bot ${n}`, true));
  const race = new Race(cars, 2);
  assert.equal(race.phase, 'countdown');
  runRace(race);
  assert.equal(race.phase, 'finished');
  const snap = race.snapshot();
  assert.ok(snap.cars[0].fin > 10, 'winner takes a real amount of time');
  const finished = snap.cars.filter((c) => c.fin != null);
  for (let i = 1; i < finished.length; i++) assert.ok(finished[i].fin >= finished[i - 1].fin);
  assert.deepEqual(snap.cars.map((c) => c.place), [1, 2, 3, 4]);
});

test('cars stay inside the boards and out of the cones', () => {
  const car = createCar(1, 'Wild', false);
  const race = new Race([car], 50);
  race.clock = 0;
  race.phase = 'racing';
  for (let i = 0; i < 30 * 60; i++) {
    car.throttle = 1;
    car.steer = Math.sin(i / 40);
    race.step(1 / 30);
    for (const p of bodyCircles(car)) {
      assert.ok(Math.abs(p.x) <= RINK.halfLength - CAR_RADIUS + 1e-3, `x ${p.x}`);
      assert.ok(Math.abs(p.y) <= RINK.halfWidth - CAR_RADIUS + 1e-3, `y ${p.y}`);
      const inIsland = Math.abs(p.x) < RINK.island.halfLength && Math.abs(p.y) < RINK.island.halfWidth;
      assert.ok(!inIsland, 'never inside the cone island');
    }
  }
});

test('driving backwards does not count as laps', () => {
  const car = createCar(1, 'Sneaky', false);
  const race = new Race([car], 1);
  race.clock = 0;
  race.phase = 'racing';
  car.heading = Math.PI; // face the wrong way
  for (let i = 0; i < 30 * 30; i++) {
    car.throttle = 1;
    car.steer = -0.6;
    race.step(1 / 30);
  }
  assert.equal(car.finishTime, null);
  assert.ok(car.progress < TWO_PI);
});

test('standings put finishers first, then by distance', () => {
  const a = { finishTime: null, progress: 5 };
  const b = { finishTime: 40, progress: 12.6 };
  const c = { finishTime: null, progress: 9 };
  assert.deepEqual(standings([a, b, c]), [b, c, a]);
  assert.equal(lapOf({ progress: TWO_PI + 0.1 }, 3), 2);
});

function fakeClient() {
  const sent = [];
  return { sent, send: (m) => sent.push(m), last: (t) => sent.filter((m) => m.t === t).at(-1) };
}

test('players join with the code, pick numbers, and a person bumps a CPU when full', () => {
  const lobby = new Lobby();
  const room = lobby.createRoom();
  assert.match(room.code, /^[A-HJ-NP-Z]{4}$/);
  assert.equal(lobby.get(room.code.toLowerCase()), room);
  const host = fakeClient();
  room.host = host;

  const alice = fakeClient();
  assert.equal(room.join(alice, { name: 'Alice' }), null);
  assert.equal(host.last('lobby').players[0].num, 1);
  room.pickNumber(alice.playerId, 7);
  assert.equal(alice.last('lobby').you, 7);

  for (let i = 0; i < 7; i++) room.addBot();
  assert.equal(room.players.size, 8);
  const bob = fakeClient();
  assert.equal(room.join(bob, { name: 'Bob<script>' }), null);
  assert.equal(room.players.size, 8);
  const bobInfo = host.last('lobby').players.find((p) => p.name.startsWith('Bob'));
  assert.equal(bobInfo.name, 'Bobscript');
  assert.equal(bobInfo.bot, false);

  // Bob can't take Alice's number.
  room.pickNumber(bob.playerId, 7);
  assert.notEqual(bob.last('lobby').you, 7);
});

test('a race runs through the room and reports results to phones', () => {
  const room = new Lobby().createRoom();
  const phone = fakeClient();
  room.join(phone, { name: 'Pat' });
  room.addBot();
  room.setLaps(1);
  assert.ok(room.start());
  assert.equal(room.join(fakeClient(), { name: 'Late' }), 'A race is running. Join when it ends.');
  for (let i = 0; i < 30 * 120 && room.phase() !== 'finished'; i++) {
    room.setInput(phone.playerId, { steer: 0, throttle: 0 }); // Pat never presses gas
    room.tick(1 / 30);
  }
  room.sendState();
  assert.equal(room.phase(), 'finished');
  const me = phone.last('me');
  assert.equal(me.phase, 'finished');
  assert.equal(me.results[0].bot, true, 'the CPU wins when the person does nothing');
  assert.equal(me.results[0].num, 2);
  room.backToLobby();
  assert.equal(room.phase(), 'lobby');
});

test('protocol: a host gets a room and a phone joins it with the code', async () => {
  const { handleMessage, handleClose } = await import('../src/protocol.js');
  const lobby = new Lobby();
  const inbox = (log) => ({ role: null, room: null, playerId: null, send: (m) => log.push(m) });
  const hostLog = [];
  const host = inbox(hostLog);
  handleMessage(lobby, host, { t: 'host' }, (code) => `https://example.test/play.html?code=${code}`);
  const room = hostLog.find((m) => m.t === 'room');
  assert.match(room.code, /^[A-Z]{4}$/);
  assert.equal(room.joinUrl, `https://example.test/play.html?code=${room.code}`);

  const phoneLog = [];
  const phone = inbox(phoneLog);
  handleMessage(lobby, phone, { t: 'join', code: room.code.toLowerCase(), name: 'Kurt' }, () => '');
  assert.ok(phoneLog.some((m) => m.t === 'joined'));
  // Phones can't use the big screen's controls.
  handleMessage(lobby, phone, { t: 'start' }, () => '');
  assert.equal(lobby.get(room.code).race, null);
  handleClose(phone);
  assert.equal([...lobby.get(room.code).players.values()][0].client, null);
});
