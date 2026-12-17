// Golf Stats has no app build: index.html and golf.js are edited directly.
// This only turns HOW-TO-USE.md into how-to.html (the guide opened from ⋯ → How to use),
// using the same converter as the hockey and soccer apps, and copies the shared sync
// engine (shared/gist-sync.js) to golf/gistsync.js.
//   node golf/build.mjs           rebuild how-to.html
//   node golf/build.mjs --check   fail if how-to.html or gistsync.js is out of date (CI runs this)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { howtoPage } from '../hockey/howto.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const guide = howtoPage({ md: readFileSync(join(here, 'HOW-TO-USE.md'), 'utf8'), title: 'Golf Stats: How to use', app: './', accent: '#24603f' });
const file = join(here, 'how-to.html');
// golf/gistsync.js is a copy of the sync engine all the apps share: edit shared/gist-sync.js, then run this.
const engine = readFileSync(join(here, '..', 'shared', 'gist-sync.js'), 'utf8'), engineFile = join(here, 'gistsync.js');
const cur = f => { try { return readFileSync(f, 'utf8'); } catch { return ''; } };
if (process.argv.includes('--check')) {
  let bad = false;
  if (cur(file) !== guide) { console.error('how-to.html is out of date with HOW-TO-USE.md. Run: node golf/build.mjs'); bad = true; }
  if (cur(engineFile) !== engine) { console.error('golf/gistsync.js differs from shared/gist-sync.js. Edit shared/gist-sync.js, then run: node golf/build.mjs'); bad = true; }
  if (bad) process.exit(1);
  console.log('how-to.html and gistsync.js are up to date');
} else {
  writeFileSync(file, guide);
  writeFileSync(engineFile, engine);
  console.log('wrote how-to.html and gistsync.js');
}
