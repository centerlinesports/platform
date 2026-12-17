// Builds soccer.html, the one-file app, from the ES modules in src/.
//
//   node build.mjs          write soccer.html
//   node build.mjs --check  exit 1 if soccer.html or how-to.html is out of date (CI runs this)
//
// It also turns HOW-TO-USE.md into how-to.html (see howto.mjs).
//
// No dependencies. The modules came from a single script, so their top-level
// names never clash: the build joins them in the order main.js imports them,
// drops the import lines and the `export` keywords, and inlines the result in
// place of the <script type="module"> tags in src/app.html. The one file keeps
// working offline, from GitHub Pages and when opened straight from a folder.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { howtoPage } from './howto.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'src');
const read = f => readFileSync(join(src, f), 'utf8');

const main = read('main.js');
const order = ['g.js', ...[...main.matchAll(/^import '\.\/([\w-]+\.js)';$/gm)].map(m => m[1]), 'main.js'];

const strip = (code, file) => {
  const out = code
    .replace(/^import [^;]*;\n/gm, '')
    .replace(/^export (?=(async )?function |const |let |class )/gm, '');
  if (/^\s*(import|export)\b/m.test(out)) throw new Error(`${file}: unsupported import/export form`);
  return out.trim();
};

// One shared scope in the built file, so two modules must never declare the same top-level name.
const seen = new Map();
for (const f of order) for (const m of read(f).matchAll(/^(?:export )?(?:async )?(?:function\*? |const |let |class )([\w$]+)/gm)) {
  if (seen.has(m[1]) && m[1] !== 'G') throw new Error(`${m[1]} is declared in both ${seen.get(m[1])} and ${f}`);
  seen.set(m[1], f);
}
// src/gistsync.js is a copy of the sync engine all the apps share; edit /shared/gist-sync.js and copy it here.
if (read('gistsync.js') !== readFileSync(join(here, '..', 'shared', 'gist-sync.js'), 'utf8'))
  throw new Error('src/gistsync.js differs from shared/gist-sync.js. Edit shared/gist-sync.js, then copy it to hockey/src and soccer/src.');
const js = order.map(f => `/* ---------- ${f} ---------- */\n` + strip(read(f), f)).join('\n\n');
// app.html sits in src/, so it links shared files as ../x; soccer.html sits beside them.
const html = read('app.html').replace(/(href|src)="\.\.\//g, '$1="');
const tags = /<script type="module" src="main\.js"><\/script>\n<script type="module" src="dev\.js"><\/script>/;
if (!tags.test(html)) throw new Error('app.html: module script tags not found');
const built = html.replace(tags, () =>
  `<script>\n'use strict';\n/* Built by build.mjs from src/. Edit the files in src/, then run: node build.mjs */\n${js}\n</script>`);

// how-to.html: the full guide, opened from ⋯ → How to use.
const guide = howtoPage({ md: readFileSync(join(here, 'HOW-TO-USE.md'), 'utf8'), title: 'Soccer Plans: How to use', app: 'soccer.html', accent: '#15803d' });
const outputs = [['soccer.html', built], ['how-to.html', guide]];
if (process.argv.includes('--check')) {
  const stale = outputs.filter(([f, body]) => { try { return readFileSync(join(here, f), 'utf8') !== body; } catch { return true; } }).map(([f]) => f);
  if (stale.length) {
    console.error(`${stale.join(' and ')} out of date with src/ and HOW-TO-USE.md. Run: node soccer/build.mjs`);
    process.exit(1);
  }
  console.log('soccer.html and how-to.html are up to date');
} else {
  for (const [f, body] of outputs) writeFileSync(join(here, f), body);
  console.log(`wrote soccer.html (${order.length} modules, ${built.length} bytes) and how-to.html`);
}
