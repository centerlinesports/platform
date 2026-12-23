import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Lobby } from '../src/rooms.js';
import { handleMessage } from '../src/protocol.js';

test('a closed room keeps new drivers out but lets its own drivers back in', () => {
  const lobby = new Lobby();
  const host = { send() {} };
  handleMessage(lobby, host, { t: 'host' }, () => 'x');
  const code = host.room.code;
  const msgs = [];
  const mia = { send: (m) => msgs.push(m) };
  handleMessage(lobby, mia, { t: 'join', code, name: 'Mia' }, () => 'x');
  const miaId = mia.playerId;
  handleMessage(lobby, mia, { t: 'closed', on: true }, () => 'x');
  assert.equal(host.room.closed, false, 'phones cannot close the room');
  handleMessage(lobby, host, { t: 'closed', on: true }, () => 'x');
  assert.equal(host.room.lobbyInfo().closed, true);
  const stranger = { send: (m) => msgs.push(['stranger', m]) };
  handleMessage(lobby, stranger, { t: 'join', code, name: 'Max' }, () => 'x');
  assert.ok(msgs.some((m) => m[0] === 'stranger' && m[1].t === 'error' && /closed/.test(m[1].msg)));
  assert.equal(host.room.players.size, 1);
  const miaAgain = { send() {} };
  handleMessage(lobby, miaAgain, { t: 'join', code, name: 'Mia', playerId: miaId }, () => 'x');
  assert.equal(miaAgain.role, 'player', 'Mia rejoins her own resurfacer');
  handleMessage(lobby, host, { t: 'closed', on: false }, () => 'x');
  handleMessage(lobby, stranger, { t: 'join', code, name: 'Max' }, () => 'x');
  assert.equal(host.room.players.size, 2);
});

test('stats use the site GoatCounter code, send nothing personal, and honor the site-wide off switch', async () => {
  const src = await readFile(new URL('../public/stats.js', import.meta.url), 'utf8');
  assert.match(src, /export const GOATCOUNTER_CODE = 'centerlinesports';/);
  assert.doesNotMatch(src, /cookie|setItem|navigator\.userAgent/);
  assert.match(src, /getItem\('centerlineStats'\) === 'off'/);
  assert.match(src, /doNotTrack/);
});
