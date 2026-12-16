// Serverless mode: the big screen's browser runs the race, and phones connect
// to it directly over WebRTC. A PeerJS broker only introduces them; game
// traffic goes phone <-> big screen. Same interface as net.js's connect().
import { Lobby } from './rooms.js';
import { handleMessage, handleClose, tickRooms, TICK_HZ } from './protocol.js';
import { BROKER } from './transport.js';

const ID_PREFIX = 'zamboni-race-v1-';

let peerLib = null;
function loadPeerJs() {
  peerLib ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = new URL('./vendor/peerjs.min.js', import.meta.url).href;
    s.onload = () => resolve(window.Peer);
    s.onerror = () => reject(new Error('Could not load PeerJS'));
    document.head.append(s);
  });
  return peerLib;
}

// Broker settings. ?broker=host:port on the page overrides (handy for local tests).
function peerOptions() {
  const override = new URLSearchParams(location.search).get('broker');
  const b = override ? { host: override.split(':')[0], port: Number(override.split(':')[1] || 9000), secure: false, path: '/' } : BROKER;
  return { debug: 1, ...(b ?? {}) };
}

// ---------- Big screen ----------

export function hostLocally({ onOpen, onMessage, onStatus }) {
  const lobby = new Lobby();
  const joinUrlFor = (code) => new URL(`play.html?code=${code}`, location.href).href;
  // The big screen is a client of its own room, with no network in between.
  const self = { role: null, room: null, playerId: null, send: (obj) => queueMicrotask(() => onMessage(obj)) };
  let peer = null;
  let ready = false;
  let roomCode = null; // the code the broker knows this big screen by

  async function start() {
    const Peer = await loadPeerJs();
    // Keep the same code after a reload, so phones find the big screen again.
    let code = sessionStorage.getItem('zr-host-code');
    const room = (code && lobby.get(code)) || lobby.createRoom();
    if (code && room.code !== code) {
      lobby.rooms.delete(room.code);
      room.code = code.toUpperCase();
      lobby.rooms.set(room.code, room);
    }
    code = room.code;
    roomCode = code;

    const me = new Peer(ID_PREFIX + code, peerOptions());
    peer = me;
    let opened = false;
    me.on('open', () => {
      opened = true;
      if (ready) return onStatus?.(true); // back on the broker
      ready = true;
      onStatus?.(true);
      onOpen?.();
    });
    me.on('connection', (conn) => {
      const client = {
        role: null,
        room: null,
        playerId: null,
        send(obj) {
          if (conn.open) conn.send(obj);
        },
      };
      conn.on('data', (msg) => {
        // Phones only steer and pick numbers; the big screen's controls stay local.
        if (msg && typeof msg === 'object' && msg.t !== 'host') handleMessage(lobby, client, msg, joinUrlFor);
      });
      conn.on('close', () => handleClose(client));
      conn.on('error', () => handleClose(client));
    });
    me.on('disconnected', () => {
      // Lost the broker. Phones already connected keep playing; new ones need it back.
      onStatus?.(false);
      setTimeout(() => !me.destroyed && me.disconnected && me.reconnect(), 2000);
    });
    me.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        // Someone else has this code. Pick another one.
        me.destroy();
        lobby.rooms.delete(code);
        sessionStorage.removeItem('zr-host-code');
        sessionStorage.setItem('zr-host-code', lobby.createRoom().code);
        start();
      } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) {
        onStatus?.(false);
        if (!opened) {
          // Never reached the broker: start over in a moment.
          me.destroy();
          setTimeout(() => peer === me && start().catch(() => onStatus?.(false)), 3000);
        }
      }
    });
  }

  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    tickRooms(lobby, dt);
  }, 1000 / TICK_HZ);

  start().catch(() => onStatus?.(false));

  return {
    // A player on this same screen (solo mode): a client of the local room.
    localPlayer({ onOpen, onMessage: onPlayerMessage }) {
      const me = { role: null, room: null, playerId: null, send: (obj) => queueMicrotask(() => onPlayerMessage(obj)) };
      queueMicrotask(() => onOpen?.());
      return { send: (obj) => handleMessage(lobby, me, obj, joinUrlFor) };
    },
    send(obj) {
      if (obj.t === 'host') {
        if (!ready) return; // sent again from onOpen
        obj = { ...obj, code: roomCode };
      }
      handleMessage(lobby, self, obj, joinUrlFor);
    },
  };
}

// ---------- Phones ----------

export function joinPeer({ onOpen, onMessage, onStatus, code: startCode }) {
  let peer = null;
  let conn = null;
  let code = null;
  let connectedOnce = false; // to this code
  let retry = 500;
  let timer = null;
  let queue = [];

  async function ensurePeer() {
    const Peer = await loadPeerJs();
    if (peer && !peer.destroyed) {
      if (peer.open) return peer;
      if (peer.disconnected) peer.reconnect();
    } else {
      peer = new Peer(peerOptions());
      peer.on('error', (err) => {
        if (err.type === 'peer-unavailable') failed('No race with that code. Check the big screen.');
        else if (['network', 'server-error', 'socket-error', 'socket-closed', 'disconnected'].includes(err.type)) failed();
      });
      peer.on('disconnected', () => {
        if (!peer.destroyed) setTimeout(() => !peer.destroyed && peer.disconnected && peer.reconnect(), 1000);
      });
    }
    await new Promise((resolve, reject) => {
      if (peer.open) return resolve();
      peer.once('open', resolve);
      peer.once('error', reject);
    });
    return peer;
  }

  function failed(why) {
    if (!code) return;
    if (!connectedOnce && why) {
      // Never reached this big screen: tell the player instead of retrying.
      const c = code;
      code = null;
      conn?.close();
      conn = null;
      queue = [];
      onMessage({ t: 'error', msg: why, code: c });
      return;
    }
    scheduleRetry();
  }

  function scheduleRetry() {
    onStatus?.(false);
    clearTimeout(timer);
    timer = setTimeout(open, retry);
    retry = Math.min(retry * 2, 5000);
  }

  async function open() {
    if (!code) return;
    const target = code;
    try {
      await ensurePeer();
    } catch {
      return void failed();
    }
    if (code !== target) return;
    const c = peer.connect(ID_PREFIX + target, { serialization: 'json', reliable: true });
    conn = c;
    // A connection that never opens (blocked network) counts as a failure.
    const guard = setTimeout(() => {
      if (conn === c && !c.open) {
        c.close();
        failed(connectedOnce ? null : "Couldn't reach the big screen. This Wi-Fi may block it; try mobile data.");
      }
    }, 12000);
    c.on('open', () => {
      clearTimeout(guard);
      if (conn !== c) return c.close();
      connectedOnce = true;
      retry = 500;
      onStatus?.(true);
      onOpen?.();
      for (const m of queue) c.send(m);
      queue = [];
    });
    c.on('data', (msg) => {
      if (conn === c && msg && typeof msg === 'object') onMessage(msg);
    });
    c.on('close', () => {
      clearTimeout(guard);
      if (conn === c && connectedOnce) scheduleRetry();
    });
    c.on('error', () => {});
  }

  function target(newCode) {
    newCode = String(newCode || '').trim().toUpperCase();
    if (newCode === code && conn) return;
    conn?.close();
    conn = null;
    code = newCode;
    connectedOnce = false;
    retry = 500;
    open();
  }

  if (startCode) target(startCode);
  // Phones that went to sleep: reconnect as soon as they wake.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && code && connectedOnce && !conn?.open) {
      clearTimeout(timer);
      open();
    }
  });

  return {
    send(obj) {
      if ((obj.t === 'join' || obj.t === 'watch') && obj.code) {
        const c = String(obj.code).trim().toUpperCase();
        if (c !== code || !conn) {
          target(c);
          // Sent as soon as the big screen answers.
          queue = [obj];
          return;
        }
      }
      if (conn?.open) conn.send(obj);
      else if (obj.t !== 'input') queue.push(obj);
    },
  };
}
