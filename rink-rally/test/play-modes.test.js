import test from 'node:test';
import assert from 'node:assert/strict';
import { Race, createCar } from '../src/race.js';
import { Room, Lobby, MAX_SPECTATORS } from '../src/rooms.js';
import { handleMessage, handleClose } from '../src/protocol.js';

function finishTime(level) {
  const cars = [1, 2, 3].map((n) => createCar(n, 'cpu', true, level));
  const race = new Race(cars, 2);
  for (let t = 0; t < 400 && race.phase !== 'finished'; t += 1 / 30) race.step(1 / 30);
  return race.winnerTime;
}

test('hard CPUs are faster than easy ones', () => {
  const easy = finishTime('easy');
  const hard = finishTime('hard');
  assert.ok(easy && hard && hard < easy, `hard ${hard} vs easy ${easy}`);
});

test('kid assist gets a hands-off resurfacer round the rink', () => {
  const kid = createCar(1, 'Kid');
  kid.assist = true;
  const race = new Race([kid], 1);
  for (let t = 0; t < 120 && race.phase !== 'finished'; t += 1 / 30) {
    kid.steer = 0; // nobody touching anything
    kid.throttle = 0;
    race.step(1 / 30);
  }
  assert.equal(race.phase, 'finished', 'finished a lap without any input');
});

test('kid assist can be set from the big screen and reaches the car mid-race', () => {
  const room = new Room('TEST');
  const phone = { send() {} };
  room.join(phone, { name: 'Kid' });
  const num = [...room.players.values()][0].num;
  room.start();
  room.setAssist(num, true);
  assert.equal(room.race.cars[0].assist, true);
  assert.equal(room.lobbyInfo().players[0].assist, true);
});

test('spectators get the lobby and race state, and can be counted and leave', () => {
  const lobby = new Lobby();
  const sent = [];
  const host = { send: (m) => sent.push(['host', m.t]) };
  handleMessage(lobby, host, { t: 'host' }, () => 'x');
  const code = host.room.code;
  const watcher = { send: (m) => sent.push(['watch', m.t]) };
  handleMessage(lobby, watcher, { t: 'watch', code }, () => 'x');
  assert.equal(watcher.role, 'spectator');
  assert.ok(sent.some(([w, t]) => w === 'watch' && t === 'lobby'));
  handleMessage(lobby, watcher, { t: 'start' }, () => 'x');
  assert.equal(host.room.race, null, 'spectators control nothing');
  host.room.addBot();
  host.room.start();
  host.room.tick(1 / 30);
  host.room.sendState();
  assert.ok(sent.some(([w, t]) => w === 'watch' && t === 'state'));
  assert.equal(host.room.lobbyInfo().spectators, 1);
  handleClose(watcher);
  assert.equal(host.room.spectators.size, 0);
  for (let i = 0; i < MAX_SPECTATORS; i++) host.room.addSpectator({ send() {} });
  assert.equal(host.room.addSpectator({ send() {} }), false);
});

test('CPU level only takes known values', () => {
  const room = new Room('TEST');
  room.setCpuLevel('hard');
  room.setCpuLevel('godlike');
  assert.equal(room.cpuLevel, 'hard');
});
