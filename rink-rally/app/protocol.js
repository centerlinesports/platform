// The game's message protocol, shared by the Node server (WebSockets) and the
// in-browser host (WebRTC). A client is anything with send(obj).

export const TICK_HZ = 30;

// Handle one message from a host screen or a phone.
// joinUrlFor(code) gives the address the QR code should point phones to.
export function handleMessage(lobby, client, msg, joinUrlFor) {
  if (!msg || typeof msg !== 'object') return;
  const room = client.room;

  switch (msg.t) {
    case 'host': {
      // A host page can reconnect to its room after a reload.
      let r = msg.code && lobby.get(msg.code);
      if (!r || (r.host && r.host !== client)) r = lobby.createRoom();
      r.host = client;
      client.role = 'host';
      client.room = r;
      client.send({ t: 'room', code: r.code, joinUrl: joinUrlFor(r.code) });
      r.broadcastLobby();
      if (r.race) r.sendState();
      break;
    }
    case 'join': {
      const r = lobby.get(msg.code);
      if (!r) return client.send({ t: 'error', msg: 'No race with that code. Check the big screen.' });
      const err = r.join(client, { playerId: msg.playerId, name: msg.name, num: msg.num });
      if (err) return client.send({ t: 'error', msg: err });
      client.role = 'player';
      client.room = r;
      client.send({ t: 'joined', code: r.code, playerId: client.playerId });
      r.broadcastLobby();
      if (r.race) r.sendState();
      break;
    }
    case 'watch': {
      // A spectator screen: sees what the big screen sees, controls nothing.
      const r = lobby.get(msg.code);
      if (!r) return client.send({ t: 'error', msg: 'No race with that code. Check the big screen.' });
      if (!r.spectators.has(client) && !r.addSpectator(client)) return client.send({ t: 'error', msg: 'Too many people are watching this race.' });
      client.role = 'spectator';
      client.room = r;
      client.send({ t: 'room', code: r.code, joinUrl: joinUrlFor(r.code), watching: true });
      r.broadcastLobby();
      if (r.race) r.sendState();
      break;
    }
    case 'assist':
      // From a phone: its own resurfacer. From the big screen: any person's.
      if (client.role === 'player' && room) room.setAssist(room.players.get(client.playerId)?.num, msg.on);
      if (client.role === 'host' && room) room.setAssist(msg.num, msg.on);
      break;
    case 'input':
      if (client.role === 'player' && room) room.setInput(client.playerId, msg);
      break;
    case 'style':
      if (client.role === 'player' && room) room.setStyle(client.playerId, msg);
      break;
    case 'pick':
      if (client.role === 'player' && room) room.pickNumber(client.playerId, msg.num);
      break;
    case 'leave':
      if (client.role === 'player' && room) {
        room.removePlayer(room.players.get(client.playerId)?.num);
        client.room = null;
      }
      break;
    // Host-only controls.
    case 'addBot':
    case 'remove':
    case 'laps':
    case 'start':
    case 'lobby':
    case 'mode':
    case 'time':
    case 'resetSeason':
    case 'items':
    case 'theme':
    case 'track':
    case 'teams':
    case 'closed':
    case 'cpu':
      if (client.role !== 'host' || !room) return;
      if (msg.t === 'cpu') room.setCpuLevel(msg.level);
      if (msg.t === 'items') room.setItems(msg.on);
      if (msg.t === 'theme') room.setTheme(msg.theme);
      if (msg.t === 'track') room.setTrack(msg.track);
      if (msg.t === 'teams') room.setTeams(msg.on);
      if (msg.t === 'closed') room.setClosed(msg.on);
      if (msg.t === 'mode') room.setMode(msg.mode);
      if (msg.t === 'time') room.setTimeLimit(msg.seconds);
      if (msg.t === 'resetSeason') room.resetSeason();
      if (msg.t === 'addBot') room.addBot();
      if (msg.t === 'remove') room.removePlayer(msg.num);
      if (msg.t === 'laps') room.setLaps(msg.laps);
      if (msg.t === 'start') room.start();
      if (msg.t === 'lobby') room.backToLobby(msg.force === true);
      break;
  }
}

// A host screen or phone went away.
export function handleClose(client) {
  const room = client.room;
  if (!room) return;
  room.lastActive = Date.now();
  if (client.role === 'host' && room.host === client) room.host = null;
  if (client.role === 'spectator') {
    room.spectators.delete(client);
    room.broadcastLobby();
  }
  if (client.role === 'player') {
    const p = room.players.get(client.playerId);
    if (p && p.client === client) {
      p.client = null;
      p.input = { steer: 0, throttle: 0 };
    }
    room.broadcastLobby();
  }
}

// Advance every room by dt seconds and send out the new state.
export function tickRooms(lobby, dt) {
  for (const room of lobby.rooms.values()) {
    const wasRunning = room.race && room.race.phase !== 'finished';
    if (room.tick(dt) || wasRunning) room.sendState();
  }
}
