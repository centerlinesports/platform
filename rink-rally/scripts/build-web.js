// Builds the serverless version into site/: plain files that any static host
// (GitHub Pages, Netlify, an iPad's Home Screen) can serve. No Node needed to play.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, process.argv[2] || 'site');

const FILES = {
  'index.html': 'public/index.html',
  'host.html': 'public/host.html',
  'play.html': 'public/play.html',
  'style.css': 'public/style.css',
  'host.js': 'public/host.js',
  'play.js': 'public/play.js',
  'resurfacer.js': 'public/resurfacer.js',
  'net.js': 'public/net.js',
  'p2p.js': 'public/p2p.js',
  'tilt.js': 'public/tilt.js',
  'whatsnew.js': 'public/whatsnew.js',
  'access.js': 'public/access.js',
  'pwa.js': 'public/pwa.js',
  // ⌂ Apps button back to the Center Line app folder: a copy of shared/apps-home.js (test/appshome.test.js checks).
  'appshome.js': 'public/appshome.js',
  'sw.js': 'public/sw.js',
  'play.webmanifest': 'public/play.webmanifest',
  'sound.js': 'public/sound.js',
  'haptics.js': 'public/haptics.js',
  'sharecard.js': 'public/sharecard.js',
  'stats.js': 'public/stats.js',
  'poster.html': 'public/poster.html',
  'help.html': 'public/help.html',
  'version.js': 'src/version.js',
  'race.js': 'src/race.js',
  'tracks.js': 'src/tracks.js',
  'rooms.js': 'src/rooms.js',
  'protocol.js': 'src/protocol.js',
  'manifest.webmanifest': 'public/manifest.webmanifest',
  'icons': 'public/icons',
  'vendor/three.module.js': 'node_modules/three/build/three.module.js',
  'vendor/three.core.js': 'node_modules/three/build/three.core.js',
  'vendor/peerjs.min.js': 'node_modules/peerjs/dist/peerjs.min.js',
  'vendor/qrcode.mjs': 'node_modules/qrcode-generator/dist/qrcode.mjs',
};

await rm(out, { recursive: true, force: true });
await mkdir(path.join(out, 'vendor'), { recursive: true });
for (const [to, from] of Object.entries(FILES)) await cp(path.join(root, from), path.join(out, to), { recursive: true });

await writeFile(
  path.join(out, 'transport.js'),
  `// Built by scripts/build-web.js: the big screen runs the race, phones connect over WebRTC.
export const MODE = 'p2p';
export const BROKER = null;
`,
);
await writeFile(path.join(out, '.nojekyll'), '');
console.log(`Built the serverless Rink Rally into ${path.relative(process.cwd(), out) || '.'}/`);
