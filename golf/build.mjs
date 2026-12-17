// Golf Stats has no app build: index.html and golf.js are edited directly.
// This only turns HOW-TO-USE.md into how-to.html (the guide opened from ⋯ → How to use),
// using the same converter as the hockey and soccer apps.
//   node golf/build.mjs           rebuild how-to.html
//   node golf/build.mjs --check   fail if how-to.html is out of date (CI runs this)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { howtoPage } from '../hockey/howto.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const guide = howtoPage({ md: readFileSync(join(here, 'HOW-TO-USE.md'), 'utf8'), title: 'Golf Stats: How to use', app: './', accent: '#24603f' });
const file = join(here, 'how-to.html');
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = readFileSync(file, 'utf8'); } catch {}
  if (cur !== guide) { console.error('how-to.html is out of date with HOW-TO-USE.md. Run: node golf/build.mjs'); process.exit(1); }
  console.log('how-to.html is up to date');
} else {
  writeFileSync(file, guide);
  console.log('wrote how-to.html');
}
