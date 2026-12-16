// Rooms: a host screen plus the phones that joined it with the room code.
// Transport-agnostic: each client is anything with send(obj) and an id.

import { Race, createCar, MAX_CARS, COLORS, lapOf } from './race.js';

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O, they look like 1 and 0
const ROOM_IDLE_MS = 10 * 60 * 1000;
const BOT_NAMES = ['Slick', 'Glaze', 'Frosty', 'Shiver', 'Polar', 'Blizzard', 'Sleet', 'Chill'];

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
      phase: this.phase(),
      players: [...this.players.values()]
        .sort((a, b) => a.num - b.num)
        .map((p) => ({ num: p.num, name: p.name, bot: p.isBot, color: COLORS[p.num - 1], online: p.isBot || !!p.client })),
    };
  }

  broadcastLobby() {
    const info = this.lobbyInfo();
    this.host?.send(info);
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
    if (this.race && this.race.phase !== 'finished') return 'A race is running. Join when it ends.';
    const humans = [...this.players.values()].filter((p) => !p.isBot);
    if (humans.length >= MAX_CARS) return 'This race is full.';
    let freeNum = this.freeNumber(Number(num));
    if (freeNum == null) {
      // Bump a CPU Zamboni to make room for a person.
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
    this.players.set(id, { id, num, name: BOT_NAMES[num - 1], isBot: true, client: null, input: null });
    this.broadcastLobby();
  }

  removePlayer(num) {
    if (this.race && this.race.phase !== 'finished') return;
    for (const p of this.players.values()) {
      if (p.num === Number(num)) {
        this.players.delete(p.id);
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
    const cars = [...this.players.values()].map((p) => {
      const car = createCar(p.num, p.name, p.isBot);
      car.playerId = p.id;
      return car;
    });
    this.race = new Race(cars, this.laps);
    this.broadcastLobby();
    return true;
  }

  backToLobby() {
    if (this.race && this.race.phase !== 'finished') return;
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
      this.results = race.snapshot().cars.map((c) => ({ place: c.place, num: c.n, name: c.name, bot: c.bot, time: c.fin }));
    }
    return true;
  }

  sendState() {
    const race = this.race;
    if (!race) return;
    const snap = race.snapshot();
    this.host?.send({ t: 'state', ...snap, results: this.results });
    for (const car of race.cars) {
      const p = this.players.get(car.playerId);
      if (!p?.client) continue;
      const mine = snap.cars.find((c) => c.n === car.num);
      p.client.send({
        t: 'me',
        phase: snap.phase,
        clock: snap.clock,
        laps: race.laps,
        lap: lapOf(car, race.laps),
        place: mine.place,
        count: snap.cars.length,
        fin: mine.fin,
        results: this.results,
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
      const anyone = room.host || [...room.players.values()].some((p) => p.client);
      if (!anyone && now - room.lastActive > ROOM_IDLE_MS) this.rooms.delete(code);
    }
  }
}
