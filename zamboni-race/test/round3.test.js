import test from 'node:test';
import assert from 'node:assert/strict';
import { Lobby, THEMES } from '../src/rooms.js';
import { handleMessage } from '../src/protocol.js';

globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { raceCarPitch } = await import('../public/sound.js');

test('Start over stops a running race only when forced, and scores nothing', () => {
  const lobby = new Lobby();
  const host = { send() {} };
  handleMessage(lobby, host, { t: 'host' }, () => 'x');
  const room = host.room;
  handleMessage(lobby, host, { t: 'addBot' }, () => 'x');
  handleMessage(lobby, host, { t: 'start' }, () => 'x');
  assert.ok(room.race);
  handleMessage(lobby, host, { t: 'lobby' }, () => 'x');
  assert.ok(room.race, 'a plain lobby message waits for the finish');
  const phone = { send() {} };
  handleMessage(lobby, phone, { t: 'join', code: room.code, name: 'Mia' }, () => 'x');
  handleMessage(lobby, phone, { t: 'lobby', force: true }, () => 'x');
  assert.ok(room.race, 'phones cannot stop the race');
  handleMessage(lobby, host, { t: 'lobby', force: true }, () => 'x');
  assert.equal(room.race, null);
  assert.equal(room.results, null);
  assert.equal(room.lobbyInfo().phase, 'lobby');
});

test('power-ups start off and the pro rink is a theme', () => {
  const lobby = new Lobby();
  const host = { send() {} };
  handleMessage(lobby, host, { t: 'host' }, () => 'x');
  assert.equal(host.room.items, false);
  assert.ok(THEMES.includes('pro'));
  handleMessage(lobby, host, { t: 'theme', theme: 'pro' }, () => 'x');
  assert.equal(host.room.theme, 'pro');
});

test('race car pitch climbs through the gears and drops on each shift', () => {
  let drops = 0;
  let prev = raceCarPitch(0);
  for (let l = 0.005; l <= 1; l += 0.005) {
    const f = raceCarPitch(l);
    if (f < prev - 50) drops++;
    prev = f;
  }
  assert.equal(drops, 6, 'seven gears, six shifts');
  assert.ok(raceCarPitch(1) > raceCarPitch(0.5));
  assert.ok(raceCarPitch(0) >= 100 && raceCarPitch(1) <= 800);
});
