// Web server for Zamboni Race: serves the pages and runs races over WebSockets.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { Lobby } from './src/rooms.js';
import { handleMessage, handleClose, tickRooms, TICK_HZ } from './src/protocol.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const STATIC = {
  '/': 'public/index.html',
  '/index.html': 'public/index.html',
  '/host': 'public/host.html',
  '/host.html': 'public/host.html',
  '/play': 'public/play.html',
  '/play.html': 'public/play.html',
  '/manifest.webmanifest': 'public/manifest.webmanifest',
  '/icons/icon-180.png': 'public/icons/icon-180.png',
  '/icons/icon-192.png': 'public/icons/icon-192.png',
  '/icons/icon-512.png': 'public/icons/icon-512.png',
  '/transport.js': 'public/transport.js',
  '/style.css': 'public/style.css',
  '/host.js': 'public/host.js',
  '/play.js': 'public/play.js',
  '/zamboni.js': 'public/zamboni.js',
  '/net.js': 'public/net.js',
  '/tilt.js': 'public/tilt.js',
  '/whatsnew.js': 'public/whatsnew.js',
  '/access.js': 'public/access.js',
  '/pwa.js': 'public/pwa.js',
  '/sw.js': 'public/sw.js',
  '/play.webmanifest': 'public/play.webmanifest',
  '/sound.js': 'public/sound.js',
  '/haptics.js': 'public/haptics.js',
  '/sharecard.js': 'public/sharecard.js',
  '/stats.js': 'public/stats.js',
  '/poster': 'public/poster.html',
  '/poster.html': 'public/poster.html',
  '/engines': 'public/engines.html',
  '/engines.html': 'public/engines.html',
  '/help': 'public/help.html',
  '/help.html': 'public/help.html',
  '/version.js': 'src/version.js',
  '/race.js': 'src/race.js',
  '/tracks.js': 'src/tracks.js',
  '/vendor/three.module.js': 'node_modules/three/build/three.module.js',
  '/vendor/three.core.js': 'node_modules/three/build/three.core.js',
};
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
};

// The address phones should open. On a Mac this is its Wi-Fi address.
export function joinBaseUrl() {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const a of addrs ?? []) {
      if (a.family === 'IPv4' && !a.internal) return `http://${a.address}:${PORT}`;
    }
  }
  return `http://localhost:${PORT}`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/qr.svg') {
    const text = url.searchParams.get('text') || '';
    if (text.length > 300) return void res.writeHead(400).end();
    const svg = await QRCode.toString(text, { type: 'svg', margin: 1, color: { dark: '#0b1f3a', light: '#ffffff' } });
    res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' });
    return void res.end(svg);
  }
  const file = STATIC[url.pathname];
  if (!file) return void res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
  try {
    const body = await readFile(path.join(here, file));
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)], 'cache-control': 'no-cache' });
    res.end(body);
  } catch {
    res.writeHead(500).end();
  }
});

const lobby = new Lobby();
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
const joinUrlFor = (code) => `${joinBaseUrl()}/play?code=${code}`;

wss.on('connection', (ws) => {
  const client = {
    role: null,
    room: null,
    playerId: null,
    send(obj) {
      if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj));
    },
  };

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    handleMessage(lobby, client, msg, joinUrlFor);
  });

  ws.on('close', () => handleClose(client));
});

// One clock for every room, so every phone and the big screen agree on the race.
let last = performance.now();
setInterval(() => {
  const now = performance.now();
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  tickRooms(lobby, dt);
}, 1000 / TICK_HZ);
setInterval(() => lobby.sweep(), 60 * 1000);

server.listen(PORT, () => {
  console.log(`Zamboni Race is running.`);
  console.log(`  Big screen: http://localhost:${PORT}/host`);
  console.log(`  Phones join at: ${joinBaseUrl()}/play`);
});
