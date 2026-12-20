// Builds one sport's practice planner, the one-file app, from the shared core
// (shared/planner/) and that sport's pack (<sport>/src/). Each sport's build.mjs
// calls buildPlanner(); see hockey/build.mjs.
//
// No dependencies. The modules came from a single script, so their top-level
// names never clash: the build joins them in the order the pack's main.js imports
// them, drops the import lines and the `export` keywords, and inlines the result in
// place of the module script tags in src/app.html. The one file keeps working
// offline, from GitHub Pages and when opened straight from a folder.
//
// While developing, src/app.html loads the same modules directly. Its import map
// sends the core's `sport/...` imports to the pack's own files.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Copyright notice stamped at the top of every built planner (see LICENSE at the repo root).
const COPYRIGHT = '© 2026 Center Line Sports. All rights reserved. Proprietary software: copying, re-hosting or modifying it without written permission is not allowed. See https://github.com/centerlinesports/platform/blob/main/LICENSE';
const COPYRIGHT_HTML = `<!-- ${COPYRIGHT} -->\n`;

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

// sport: folder and file name ('hockey'); title: the how-to page title; accent: its color;
// howtoPage: the Markdown-to-HTML converter (howto.mjs).
export function buildPlanner({ sport, title, accent, howtoPage, argv = process.argv }) {
  const here = join(repo, sport), src = join(here, 'src');
  const read = f => readFileSync(f, 'utf8');
  const name = f => relative(repo, f);

  const main = join(src, 'main.js');
  const order = [join(repo, 'shared', 'planner', 'g.js'),
    ...[...read(main).matchAll(/^import '([^']+\.js)';$/gm)].map(m => resolve(src, m[1])), main];

  const strip = (code, file) => {
    const out = code
      .replace(/^import [^;]*;\n/gm, '')
      .replace(/^export (?=(async )?function |const |let |class )/gm, '');
    if (/^\s*(import|export)\b/m.test(out)) throw new Error(`${name(file)}: unsupported import/export form`);
    return out.trim();
  };

  // One shared scope in the built file, so two modules must never declare the same top-level name.
  const seen = new Map();
  for (const f of order) for (const m of read(f).matchAll(/^(?:export )?(?:async )?(?:function\*? |const |let |class )([\w$]+)/gm)) {
    if (seen.has(m[1]) && m[1] !== 'G') throw new Error(`${m[1]} is declared in both ${name(seen.get(m[1]))} and ${name(f)}`);
    seen.set(m[1], f);
  }
  const js = order.map(f => `/* ---------- ${name(f)} ---------- */\n` + strip(read(f), f)).join('\n\n');
  // app.html sits in src/, so it links shared files as ../x; the built file sits beside them.
  const html = read(join(src, 'app.html')).replace(/(href|src)="\.\.\//g, '$1="');
  const tags = /<script type="importmap">[^<]*<\/script>\n<script type="module" src="main\.js"><\/script>\n<script type="module" src="dev\.js"><\/script>/;
  if (!tags.test(html)) throw new Error('app.html: import map and module script tags not found');
  const built = html.replace(/^<!DOCTYPE html>\n/i, m => m + COPYRIGHT_HTML).replace(tags, () =>
    `<script>\n'use strict';\n/* ${COPYRIGHT} */\n/* Built by build.mjs from shared/planner/ and ${sport}/src/. Edit those files, then run: node ${sport}/build.mjs */\n${js}\n</script>`);

  // how-to.html: the full guide, opened from ⋯ → How to use.
  const guide = howtoPage({ md: read(join(here, 'HOW-TO-USE.md')), title, app: `${sport}.html`, accent });
  const outputs = [[`${sport}.html`, built], ['how-to.html', guide]];
  if (argv.includes('--check')) {
    const stale = outputs.filter(([f, body]) => { try { return read(join(here, f)) !== body; } catch { return true; } }).map(([f]) => f);
    if (stale.length) {
      console.error(`${stale.join(' and ')} out of date with the source and HOW-TO-USE.md. Run: node ${sport}/build.mjs`);
      process.exit(1);
    }
    console.log(`${sport}.html and how-to.html are up to date`);
  } else {
    for (const [f, body] of outputs) writeFileSync(join(here, f), body);
    console.log(`wrote ${sport}.html (${order.length} modules, ${built.length} bytes) and how-to.html`);
  }
}
