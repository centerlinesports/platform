import test from 'node:test';
import assert from 'node:assert/strict';
import { teamOf, TEAMS } from '../src/race.js';
import { Room, Lobby } from '../src/rooms.js';
import { handleMessage } from '../src/protocol.js';

function runRace(room) {
  room.start();
  for (let t = 0; t < 300 && room.race.phase !== 'finished'; t += 1 / 30) room.tick(1 / 30);
  return room.results;
}

test('odd numbers race for Frost, even for Blaze', () => {
  assert.equal(teamOf(1), 'frost');
  assert.equal(teamOf(4), 'blaze');
  assert.ok(TEAMS.frost.name && TEAMS.blaze.emoji);
});

test('team mode adds up race points per team and counts team wins', () => {
  const room = new Room('TEAM');
  room.setTeams(true);
  for (let i = 0; i < 4; i++) room.addBot();
  const results = runRace(room);
  const ts = room.teamScore;
  const sum = (team) => results.filter((r) => r.team === team).reduce((a, r) => a + r.points, 0);
  assert.equal(ts.frost, sum('frost'));
  assert.equal(ts.blaze, sum('blaze'));
  assert.equal(ts.unit, 'pts');
  assert.equal(ts.winner, ts.frost > ts.blaze ? 'frost' : ts.blaze > ts.frost ? 'blaze' : 'tie');
  if (ts.winner !== 'tie') assert.equal(room.lobbyInfo().teamWins[ts.winner], 1);
  room.resetSeason();
  assert.deepEqual(room.lobbyInfo().teamWins, { frost: 0, blaze: 0 });
});

test('Clean the ice teams add up the ice cleaned', () => {
  const room = new Room('TEAM');
  room.setTeams(true);
  room.setMode('clean');
  room.setTimeLimit(60);
  for (let i = 0; i < 2; i++) room.addBot();
  const results = runRace(room);
  assert.equal(room.teamScore.unit, '%');
  assert.equal(room.teamScore.frost, results.find((r) => r.team === 'frost').cleaned);
});

test('without teams there is no team score; only the big screen turns teams on', () => {
  const lobby = new Lobby();
  const host = { send() {} };
  handleMessage(lobby, host, { t: 'host' }, () => 'x');
  const phone = { send() {} };
  handleMessage(lobby, phone, { t: 'join', code: host.room.code, name: 'Mia' }, () => 'x');
  handleMessage(lobby, phone, { t: 'teams', on: true }, () => 'x');
  assert.equal(host.room.teams, false);
  host.room.addBot(); // the CPU wins, and the idle phone runs out of time
  const results = runRace(host.room);
  assert.equal(host.room.teamScore, null);
  assert.equal(results[0].team, null);
  handleMessage(lobby, host, { t: 'teams', on: true }, () => 'x');
  assert.equal(host.room.lobbyInfo().teams, true);
});
