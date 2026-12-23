// Class link: a big screen and the phones in the room, connected straight to each other.
//
// One screen opens a room with a short code; phones join it by that code. PeerJS's free public broker only introduces
// them: what they say after that goes from browser to browser over WebRTC (encrypted), so there is no server of ours and
// nothing is stored anywhere. Where a network keeps devices apart, PeerJS's relay is tried, and that can be blocked too.
//
// This file knows nothing about hockey. The room decides what to send, and joiners only send small objects back.
//   openRoom({app, onCode, onUp, onMsg, onLeave}) -> {close()}
//   joinRoom({app, code, onOpen, onMsg, onState}) -> {send(obj), leave()}
//
// ?broker=localhost:9000 uses a broker on this computer instead, for tests.

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O: they look like 1 and 0
export const cleanCode = v => String(v || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
const newCode = () => [...crypto.getRandomValues(new Uint32Array(4))].map(n => LETTERS[n % LETTERS.length]).join('');
const NET = ['network', 'server-error', 'socket-error', 'socket-closed', 'disconnected'];

let lib = null;
function peerLib() {
  lib ??= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = new URL('../vendor/peerjs/peerjs.min.js', import.meta.url).href;
    s.onload = () => res(window.Peer);
    s.onerror = () => { lib = null; s.remove(); rej(new Error('PeerJS did not load')); };
    document.head.append(s);
  });
  return lib;
}
function options() {
  const m = /^(localhost|127\.0\.0\.1):(\d+)$/.exec(new URLSearchParams(location.search).get('broker') || '');
  return { debug: 0, ...(m ? { host: m[1], port: +m[2], secure: false, path: '/' } : {}) };
}
// WebRTC can take most of a minute to notice that a phone was put away, so both ends say "still here" every BEAT ms and
// give the other one up after QUIET ms. When this device itself was asleep, the clock starts again instead.
const BEAT = 2500, QUIET = 9000, HERE = { t: '~' };
function watchBeat(tick) { let was = Date.now(); return setInterval(() => { const now = Date.now(), slept = now - was > BEAT * 2; was = now; tick(now, slept); }, BEAT); }
const idOf = (app, code) => `centerline-${app}-v1-${code}`;

/* ---------------- the big screen ---------------- */
export function openRoom({ app, onCode, onUp, onMsg, onLeave }) {
  let peer = null, closed = false, timer = null;
  const all = new Set();
  const beat = watchBeat((now, slept) => { for (const c of [...all]) { if (slept) c.at = now; else if (now - c.at > QUIET) { c.leave(); continue; } c.send(HERE); } });
  async function start() {
    if (closed) return;
    clearTimeout(timer);
    const again = ms => { if (!closed) { onUp(false); clearTimeout(timer); timer = setTimeout(start, ms); } };
    let Peer;
    try { Peer = await peerLib(); } catch { return again(3000); }
    if (closed) return;
    const code = newCode(), me = peer = new Peer(idOf(app, code), options());
    let opened = false;
    me.on('open', () => { if (!opened) { opened = true; onCode(code); } onUp(true); });
    me.on('connection', conn => {
      let gone = false;
      const client = { at: Date.now(), send: o => { if (conn.open) conn.send(o); }, close: () => conn.close(), leave: () => { if (!gone) { gone = true; all.delete(client); onLeave(client); conn.close(); } } }, leave = client.leave;
      all.add(client);
      conn.on('data', m => { if (closed || gone || !m || typeof m !== 'object') return; client.at = Date.now(); if (m.t === '~') return; if (m.t === '-') return leave(); onMsg(client, m); });
      conn.on('close', leave);
      conn.on('error', leave);
    });
    // Without the broker, phones that are in stay in; new ones wait until it is back.
    me.on('disconnected', () => { if (closed || peer !== me || !opened) return; onUp(false); setTimeout(() => { if (!closed && !me.destroyed && me.disconnected) me.reconnect(); }, 2000); });
    me.on('error', e => {
      if (closed || peer !== me || opened) return; // once open, "disconnected" handles it
      if (e.type === 'unavailable-id') { me.destroy(); start(); } // another class has that code
      else if (NET.includes(e.type)) { me.destroy(); again(3000); }
    });
  }
  start();
  return { close() { closed = true; clearTimeout(timer); clearInterval(beat); if (peer) peer.destroy(); } };
}

/* ---------------- a phone ---------------- */
// onState: 'on', 'wait' (trying again), 'none' (no room with that code), 'blocked' (this network won't let them talk),
// 'offline' (no internet, or the broker is down), 'lost' (it was there and is gone).
export function joinRoom({ app, code, onOpen, onMsg, onState }) {
  let peer = null, conn = null, done = false, was = false, wait = 500, fails = 0, timer = null, guard = null, heard = 0;
  const beat = watchBeat((now, slept) => { if (!conn || !conn.open) return; if (slept) heard = now; else if (now - heard > QUIET) { conn = null; return failed('lost'); } conn.send(HERE); });
  const bye = () => { if (conn && conn.open) conn.send({ t: '-' }); }; // the page is closing
  addEventListener('pagehide', bye);
  const stop = why => { done = true; clearTimeout(timer); clearTimeout(guard); clearInterval(beat); removeEventListener('pagehide', bye); document.removeEventListener('visibilitychange', wake); if (peer) peer.destroy(); if (why) onState(why); };
  function failed(why) {
    if (done) return;
    clearTimeout(guard);
    if (!was) return stop(why); // never got in: say why, so the code can be put right
    if (++fails > 12) return stop('lost');
    onState('wait'); clearTimeout(timer); timer = setTimeout(open, wait); wait = Math.min(wait * 2, 5000);
  }
  async function open() {
    if (done) return;
    clearTimeout(timer);
    let Peer;
    try { Peer = await peerLib(); } catch { return failed('offline'); }
    if (done) return;
    // A fresh start each time: after a phone has slept, half-open leftovers are the usual trouble.
    if (peer) { const old = peer; peer = conn = null; old.destroy(); }
    const me = peer = new Peer(options());
    clearTimeout(guard);
    guard = setTimeout(() => { if (peer === me && !(conn && conn.open)) failed(me.open ? 'blocked' : 'offline'); }, 15000);
    me.on('error', e => { if (peer !== me || (conn && conn.open)) return; if (e.type === 'peer-unavailable') failed('none'); else if (NET.includes(e.type)) failed('offline'); });
    me.on('open', () => {
      if (done || peer !== me || conn) return;
      const c = conn = me.connect(idOf(app, code), { serialization: 'json', reliable: true });
      c.on('open', () => { if (conn !== c) return; clearTimeout(guard); was = true; heard = Date.now(); wait = 500; fails = 0; onState('on'); onOpen(); });
      c.on('data', m => { if (conn !== c || done || !m || typeof m !== 'object') return; heard = Date.now(); if (m.t !== '~') onMsg(m); });
      c.on('close', () => { if (conn === c && was) failed('lost'); });
    });
  }
  function wake() { if (document.visibilityState === 'visible' && was && !(conn && conn.open)) { fails = 0; wait = 500; open(); } }
  document.addEventListener('visibilitychange', wake);
  open();
  return { send(o) { if (conn && conn.open) { conn.send(o); return true; } return false; }, leave: () => stop() };
}
