// Rooms: a host screen plus the phones that joined it with the room code.
// Transport-agnostic: each client is anything with send(obj) and an id.

import { Race, createCar, MAX_CARS, COLORS, lapOf, MODES, CLEAN_TIMES, CPU_LEVELS, teamOf } from './race.js';
import { TRACKS } from './tracks.js';

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O, they look like 1 and 0
const ROOM_IDLE_MS = 10 * 60 * 1000;
export const MAX_SPECTATORS = 12;
const BOT_NAMES = ['Slick', 'Glaze', 'Frosty', 'Shiver', 'Polar', 'Blizzard', 'Sleet', 'Chill'];
// Season points by finishing place, like a racing series. A DNF scores nothing.
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
export const CLEANEST_BONUS = 2;
export const THEMES = ['arena', 'pond', 'night', 'pro']; // how the big screen dresses the rink
// Custom resurfacers: a hat for the driver, and the driver's name on the side.
export const HATS = ['none', 'toque', 'cap', 'helmet', 'cowboy', 'crown', 'party'];
const BOT_HATS = ['helmet', 'toque', 'cap', 'cowboy', 'party', 'crown', 'toque', 'cap'];

export function makeCode(taken) {
  for (;;) {
    let code = '';
    for (let i = 0; i < 4; i++) code += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
    if (!taken.has(code)) return code;
  }
}

function cleanName(name, fallback) {
  const s = String(name ?? '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 14);
  return s || fallback;
}

export class Room {
  constructor(code) {
    this.code = code;
    this.host = null;
    this.players = new Map(); // playerId -> { id, num, name, isBot, client, input }
    this.laps = 3;
    this.mode = 'laps';
    this.timeLimit = 90;
    this.items = false; // power-ups and hazards on the ice (off until the host turns them on)
    this.cpuLevel = 'normal';
    this.spectators = new Set(); // screens that only watch (parents' phones)
    this.theme = 'arena'; // how the big screen draws the rink
    this.track = 'oval'; // track layout (src/tracks.js)
    this.teams = false; // team mode: odd numbers vs even numbers
    this.closed = false; // coach mode: only drivers already in the room can (re)join
    this.teamWins = { frost: 0, blaze: 0 };
    this.teamScore = null; // the last race's team totals, in team mode
    // Season: points across races in this room, by player id.
    this.season = new Map(); // id -> { num, name, bot, points, races, wins, cleanest }
    this.racesRun = 0;
    this.race = null;
    this.results = null;
    this.lastActive = Date.now();
  }

  takenNumbers() {
    return new Set([...this.players.values()].map((p) => p.num));
  }

  freeNumber(preferred) {
    const taken = this.takenNumbers();
    if (preferred >= 1 && preferred <= MAX_CARS && !taken.has(preferred)) return preferred;
    for (let n = 1; n <= MAX_CARS; n++) if (!taken.has(n)) return n;
    return null;
  }

  phase() {
    if (!this.race) return 'lobby';
    return this.race.phase;
  }

  lobbyInfo() {
    return {
      t: 'lobby',
      code: this.code,
      laps: this.laps,
      mode: this.mode,
      timeLimit: this.timeLimit,
      items: this.items,
      cpuLevel: this.cpuLevel,
      spectators: this.spectators.size,
      theme: this.theme,
      track: this.track,
      teams: this.teams,
      closed: this.closed,
      teamWins: this.teamWins,
      racesRun: this.racesRun,
      season: this.seasonTable(),
      phase: this.phase(),
      players: [...this.players.values()]
        .sort((a, b) => a.num - b.num)
        .map((p) => ({ num: p.num, name: p.name, bot: p.isBot, color: COLORS[p.num - 1], online: p.isBot || !!p.client, assist: !!p.assist, hat: p.hat ?? 'none', decal: p.decal !== false })),
    };
  }

  broadcastLobby() {
    const info = this.lobbyInfo();
    this.host?.send(info);
    for (const s of this.spectators) s.send(info);
    for (const p of this.players.values()) p.client?.send({ ...info, you: p.num });
  }

  // Returns an error string, or null when the player is in.
  join(client, { playerId, name, num }) {
    this.lastActive = Date.now();
    const existing = playerId && this.players.get(playerId);
    if (existing && !existing.isBot) {
      // Same phone coming back (page reload or dropped Wi-Fi).
      existing.client = client;
      if (name) existing.name = cleanName(name, existing.name);
      client.playerId = playerId;
      this.broadcastLobby();
      return null;
    }
    if (this.closed) return 'This race is closed to new drivers. Ask the coach.';
    if (this.race && this.race.phase !== 'finished') return 'A race is running. Join when it ends.';
    const humans = [...this.players.values()].filter((p) => !p.isBot);
    if (humans.length >= MAX_CARS) return 'This race is full.';
    let freeNum = this.freeNumber(Number(num));
    if (freeNum == null) {
      // Bump a CPU racer to make room for a person.
      const bot = [...this.players.values()].find((p) => p.isBot);
      this.players.delete(bot.id);
      freeNum = bot.num;
    }
    const id = playerId || `p${Math.random().toString(36).slice(2, 10)}`;
    this.players.set(id, { id, num: freeNum, name: cleanName(name, `Driver ${freeNum}`), isBot: false, client, input: { steer: 0, throttle: 0 } });
    client.playerId = id;
    this.broadcastLobby();
    return null;
  }

  pickNumber(playerId, num) {
    const p = this.players.get(playerId);
    if (!p || this.race?.phase === 'racing' || this.race?.phase === 'countdown') return;
    num = Number(num);
    if (!(num >= 1 && num <= MAX_CARS)) return;
    const holder = [...this.players.values()].find((o) => o.num === num);
    if (holder && !holder.isBot) return; // a person already has it
    if (holder) holder.num = p.num; // swap with the CPU
    p.num = num;
    this.broadcastLobby();
  }

  addBot() {
    if (this.race && this.race.phase !== 'finished') return;
    const num = this.freeNumber();
    if (num == null) return;
    const id = `bot${num}-${Math.random().toString(36).slice(2, 6)}`;
    this.players.set(id, { id, num, name: BOT_NAMES[num - 1], isBot: true, client: null, input: null, hat: BOT_HATS[num - 1], decal: true });
    this.broadcastLobby();
  }

  removePlayer(num) {
    if (this.race && this.race.phase !== 'finished') return;
    for (const p of this.players.values()) {
      if (p.num === Number(num)) {
        this.players.delete(p.id);
        this.season.delete(p.id);
        p.client?.send({ t: 'kicked' });
        if (p.client) p.client.playerId = null;
      }
    }
    this.broadcastLobby();
  }

  setLaps(laps) {
    laps = Math.round(Number(laps));
    if (laps >= 1 && laps <= 10) this.laps = laps;
    this.broadcastLobby();
  }

  setMode(mode) {
    if (this.race && this.race.phase !== 'finished') return;
    if (MODES.includes(mode)) this.mode = mode;
    this.broadcastLobby();
  }

  setTimeLimit(seconds) {
    if (this.race && this.race.phase !== 'finished') return;
    seconds = Number(seconds);
    if (CLEAN_TIMES.includes(seconds)) this.timeLimit = seconds;
    this.broadcastLobby();
  }

  setCpuLevel(level) {
    if (this.race && this.race.phase !== 'finished') return;
    if (CPU_LEVELS[level]) this.cpuLevel = level;
    this.broadcastLobby();
  }

  // Kid assist for one person, set from their phone or the big screen.
  setAssist(num, on) {
    const p = [...this.players.values()].find((x) => x.num === Number(num));
    if (!p || p.isBot) return;
    p.assist = !!on;
    const car = this.race?.cars.find((c) => c.playerId === p.id);
    if (car) car.assist = p.assist; // takes effect right away, even mid-race
    this.broadcastLobby();
  }

  addSpectator(client) {
    if (this.spectators.size >= MAX_SPECTATORS) return false;
    this.spectators.add(client);
    return true;
  }

  setItems(on) {
    if (this.race && this.race.phase !== 'finished') return;
    this.items = !!on;
    this.broadcastLobby();
  }

  setClosed(on) {
    this.closed = !!on;
    this.broadcastLobby();
  }

  setTeams(on) {
    if (this.race && this.race.phase !== 'finished') return;
    this.teams = !!on;
    this.broadcastLobby();
  }

  setTrack(id) {
    if (this.race && this.race.phase !== 'finished') return;
    if (TRACKS[id]) this.track = id;
    this.broadcastLobby();
  }

  // A phone's own look: { hat, decal }. The big screen redraws that resurfacer.
  setStyle(playerId, { hat, decal } = {}) {
    const p = this.players.get(playerId);
    if (!p || p.isBot) return;
    if (HATS.includes(hat)) p.hat = hat;
    if (decal !== undefined) p.decal = !!decal;
    this.broadcastLobby();
  }

  setTheme(theme) {
    if (THEMES.includes(theme)) this.theme = theme;
    this.broadcastLobby();
  }

  // Season standings, most points first.
  seasonTable() {
    return [...this.season.entries()]
      .map(([id, r]) => {
        const p = this.players.get(id);
        return { num: p?.num ?? r.num, name: p?.name ?? r.name, bot: r.bot, points: r.points, races: r.races, wins: r.wins, cleanest: r.cleanest };
      })
      .sort((a, b) => b.points - a.points || b.wins - a.wins || a.num - b.num);
  }

  resetSeason() {
    if (this.race && this.race.phase !== 'finished') return;
    this.season.clear();
    this.racesRun = 0;
    this.teamWins = { frost: 0, blaze: 0 };
    this.broadcastLobby();
  }

  // Score a finished race into the season and build the results list.
  scoreRace(race) {
    const snap = race.snapshot();
    const best = Math.max(...snap.cars.map((c) => c.cl));
    const cleanest = best > 0 ? snap.cars.find((c) => c.cl === best).n : null;
    this.racesRun++;
    const results = snap.cars.map((c) => {
      const car = race.cars.find((x) => x.num === c.n);
      const finished = race.mode === 'clean' || c.fin != null;
      const isCleanest = c.n === cleanest;
      const points = (finished ? POINTS[c.place - 1] ?? 0 : 0) + (isCleanest && race.mode === 'laps' ? CLEANEST_BONUS : 0);
      const rec = this.season.get(car.playerId) ?? { num: c.n, name: c.name, bot: c.bot, points: 0, races: 0, wins: 0, cleanest: 0 };
      Object.assign(rec, { num: c.n, name: c.name });
      rec.points += points;
      rec.races++;
      if (c.place === 1) rec.wins++;
      if (isCleanest) rec.cleanest++;
      this.season.set(car.playerId, rec);
      const team = this.teams ? teamOf(c.n) : null;
      return { place: c.place, num: c.n, name: c.name, bot: c.bot, time: c.fin, cleaned: c.cl, cleanest: isCleanest, points, season: rec.points, team };
    });
    this.teamScore = this.teams ? this.scoreTeams(results, race.mode) : null;
    return results;
  }

  // Team totals: race points in a lap race, share of the ice in Clean the ice.
  scoreTeams(results, mode) {
    const score = { frost: 0, blaze: 0 };
    for (const r of results) score[r.team] += mode === 'clean' ? r.cleaned : r.points;
    for (const k of ['frost', 'blaze']) score[k] = Math.round(score[k] * 10) / 10;
    const winner = score.frost === score.blaze ? 'tie' : score.frost > score.blaze ? 'frost' : 'blaze';
    if (winner !== 'tie') this.teamWins[winner]++;
    return { ...score, winner, unit: mode === 'clean' ? '%' : 'pts' };
  }

  setInput(playerId, input) {
    const p = this.players.get(playerId);
    if (!p || p.isBot) return;
    p.input = {
      steer: Math.max(-1, Math.min(1, Number(input.steer) || 0)),
      throttle: Math.max(-1, Math.min(1, Number(input.throttle) || 0)),
    };
  }

  start() {
    if (this.race && this.race.phase !== 'finished') return false;
    if (this.players.size === 0) return false;
    this.lastActive = Date.now();
    this.results = null;
    this.teamScore = null;
    const cars = [...this.players.values()].map((p) => {
      const car = createCar(p.num, p.name, p.isBot, this.cpuLevel);
      car.playerId = p.id;
      car.assist = !!p.assist;
      return car;
    });
    this.race = new Race(cars, this.laps, { mode: this.mode, timeLimit: this.timeLimit, items: this.items, track: this.track });
    this.broadcastLobby();
    return true;
  }

  // Back to the lobby after a race. force also stops a race that's still
  // going (the big screen's Start over); a stopped race scores nothing.
  backToLobby(force = false) {
    if (this.race && this.race.phase !== 'finished' && !force) return;
    this.race = null;
    this.results = null;
    this.broadcastLobby();
  }

  // Advance the race by dt seconds. Returns true when there's a race to show.
  tick(dt) {
    const race = this.race;
    if (!race || race.phase === 'finished') return false;
    for (const car of race.cars) {
      if (car.isBot) continue;
      const p = this.players.get(car.playerId);
      const input = p?.input ?? { steer: 0, throttle: 0 };
      car.steer = input.steer;
      car.throttle = input.throttle;
    }
    race.step(dt);
    if (race.phase === 'finished' && !this.results) {
      this.results = this.scoreRace(race);
      this.broadcastLobby(); // new season table
    }
    return true;
  }

  sendState() {
    const race = this.race;
    if (!race) return;
    const snap = race.snapshot();
    const events = race.events.splice(0); // sent once, then forgotten
    const state = { t: 'state', ...snap, ev: events, results: this.results, teamScore: this.teamScore, teams: this.teams };
    this.host?.send(state);
    for (const s of this.spectators) s.send(state);
    for (const car of race.cars) {
      const p = this.players.get(car.playerId);
      if (!p?.client) continue;
      const mine = snap.cars.find((c) => c.n === car.num);
      p.client.send({
        t: 'me',
        phase: snap.phase,
        clock: snap.clock,
        laps: race.laps,
        mode: race.mode,
        left: race.mode === 'clean' ? Math.max(0, Math.round((race.timeLimit - Math.max(0, snap.clock)) * 10) / 10) : null,
        cl: mine.cl,
        boost: mine.b,
        assist: car.assist,
        ev: events.filter(([n]) => n === car.num).map(([, e]) => e),
        lap: lapOf(car, race.laps),
        place: mine.place,
        count: snap.cars.length,
        fin: mine.fin,
        results: this.results,
        teamScore: this.teamScore,
      });
    }
  }
}

export class Lobby {
  constructor() {
    this.rooms = new Map();
  }

  createRoom() {
    const code = makeCode(new Set(this.rooms.keys()));
    const room = new Room(code);
    this.rooms.set(code, room);
    return room;
  }

  get(code) {
    return this.rooms.get(String(code || '').trim().toUpperCase());
  }

  // Drop rooms nobody has used for a while.
  sweep(now = Date.now()) {
    for (const [code, room] of this.rooms) {
      const anyone = room.host || room.spectators.size || [...room.players.values()].some((p) => p.client);
      if (!anyone && now - room.lastActive > ROOM_IDLE_MS) this.rooms.delete(code);
    }
  }
}
