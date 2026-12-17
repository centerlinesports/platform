import test from 'node:test';
import assert from 'node:assert/strict';
import { Lobby, THEMES } from '../src/rooms.js';
import { handleMessage } from '../src/protocol.js';

globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { enginePitch, RACE_VOICES, ENGINES } = await import('../public/sound.js');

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

test('each race car voice climbs through its gears and drops on each shift', () => {
  assert.deepEqual(ENGINES, ['zamboni', 'rc-v6', 'rc-v10', 'rc-v8', 'racecar']);
  for (const [id, v] of Object.entries(RACE_VOICES)) {
    let drops = 0;
    let prev = enginePitch(id, 0);
    for (let l = 0.002; l <= 1; l += 0.002) {
      const f = enginePitch(id, l);
      if (f < prev - 10) drops++;
      prev = f;
    }
    assert.equal(drops, v.gears - 1, `${id}: ${v.gears} gears`);
    assert.ok(enginePitch(id, 1) > enginePitch(id, 0.5));
  }
  assert.ok(enginePitch('rc-v8', 1) < enginePitch('rc-v6', 1), 'the V8 is the lowest');
  assert.ok(enginePitch('rc-v6', 1) < enginePitch('rc-v10', 1), 'the V10 is the highest');
});
