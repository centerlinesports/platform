// Golf Stats has no app build: index.html and golf.js are edited directly.
// This only turns HOW-TO-USE.md into how-to.html (the guide opened from ⋯ → How to use),
// using the same converter as the hockey and soccer apps, and copies the shared sync
// engine (shared/gist-sync.js) to golf/gistsync.js and the help chat (shared/help-chat.js)
// to golf/helpchat.js, plus install-guide.js and apps-home.js (⌂ Apps button).
//   node golf/build.mjs           rebuild how-to.html
//   node golf/build.mjs --check   fail if how-to.html, gistsync.js or helpchat.js is out of date (CI runs this)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { howtoPage } from '../hockey/howto.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const guide = howtoPage({ md: readFileSync(join(here, 'HOW-TO-USE.md'), 'utf8'), title: 'Golf Stats: How to use', app: './', accent: '#24603f' });
const file = join(here, 'how-to.html');
// golf/gistsync.js is a copy of the sync engine all the apps share: edit shared/gist-sync.js, then run this.
const engine = readFileSync(join(here, '..', 'shared', 'gist-sync.js'), 'utf8'), engineFile = join(here, 'gistsync.js');
// golf/helpchat.js is a copy of the help chat all the apps share: edit shared/help-chat.js, then run this.
const chat = readFileSync(join(here, '..', 'shared', 'help-chat.js'), 'utf8'), chatFile = join(here, 'helpchat.js');
// golf/installguide.js is a copy of the 📲 Add to Home Screen guide all the apps share: edit shared/install-guide.js, then run this.
const ins = readFileSync(join(here, '..', 'shared', 'install-guide.js'), 'utf8'), insFile = join(here, 'installguide.js');
// golf/appshome.js is a copy of the ⌂ Apps button all the apps share: edit shared/apps-home.js, then run this.
const home = readFileSync(join(here, '..', 'shared', 'apps-home.js'), 'utf8'), homeFile = join(here, 'appshome.js');
const cur = f => { try { return readFileSync(f, 'utf8'); } catch { return ''; } };
if (process.argv.includes('--check')) {
  let bad = false;
  if (cur(file) !== guide) { console.error('how-to.html is out of date with HOW-TO-USE.md. Run: node golf/build.mjs'); bad = true; }
  if (cur(engineFile) !== engine) { console.error('golf/gistsync.js differs from shared/gist-sync.js. Edit shared/gist-sync.js, then run: node golf/build.mjs'); bad = true; }
  if (cur(chatFile) !== chat) { console.error('golf/helpchat.js differs from shared/help-chat.js. Edit shared/help-chat.js, then run: node golf/build.mjs'); bad = true; }
  if (cur(insFile) !== ins) { console.error('golf/installguide.js differs from shared/install-guide.js. Edit shared/install-guide.js, then run: node golf/build.mjs'); bad = true; }
  if (cur(homeFile) !== home) { console.error('golf/appshome.js differs from shared/apps-home.js. Edit shared/apps-home.js, then run: node golf/build.mjs'); bad = true; }
  if (bad) process.exit(1);
  console.log('how-to.html, gistsync.js, helpchat.js, installguide.js and appshome.js are up to date');
} else {
  writeFileSync(file, guide);
  writeFileSync(engineFile, engine);
  writeFileSync(chatFile, chat);
  writeFileSync(insFile, ins);
  writeFileSync(homeFile, home);
  console.log('wrote how-to.html, gistsync.js, helpchat.js, installguide.js and appshome.js');
}
