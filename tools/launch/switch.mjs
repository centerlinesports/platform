// The launch switch: holds the site back before launch, or puts it live.
//
//   node tools/launch/switch.mjs live    launch day: homepage back, search engines allowed
//   node tools/launch/switch.mjs hold    before launch: coming-soon page, noindex on every page
//   node tools/launch/switch.mjs check   say which state every page is in; exit 1 if they disagree
//
// "hold" does three things, and "live" undoes them:
//   1. Every page gets <meta name="robots" content="noindex">, which asks search engines not to
//      list it. (GitHub Pages can't send that as a header. Don't block the pages in a robots.txt
//      instead: a crawler that can't read a page never sees its noindex.)
//   2. The homepage (index.html) sends visitors to /coming-soon/. /?site still opens it.
//   3. /coming-soon/ stops sending people back to the homepage, which it does once live.
//
// It edits sources and built pages alike (same line, same place), so no planner rebuild and no
// APP_VERSION change is needed, and coaches get no "Update ready" popup. Safe to run twice: run
// "hold" again after adding a page before launch.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const mode = process.argv[2];
if (!['hold', 'live', 'check'].includes(mode)) {
  console.error('Usage: node tools/launch/switch.mjs hold | live | check');
  process.exit(2);
}

const HOME = 'index.html', SOON = 'coming-soon/index.html';
const NOINDEX = '<meta name="robots" content="noindex" data-prelaunch>';
const NOSCRIPT = '<noscript data-prelaunch><meta http-equiv="refresh" content="0; url=coming-soon/"></noscript>';
const TO_HOME = '<meta http-equiv="refresh" content="0; url=../" data-launched>';
const FLAG = /var PRELAUNCH = (true|false);/;

// Every page on the site, plus the templates that build the how-to pages. 404.html and the pages
// under tools/ are never listed by search engines, launched or not, so they keep their own tags.
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', '*.html', '*howto.mjs'], { cwd: root, encoding: 'utf8' })
  .split('\n').filter(f => f && f !== '404.html' && !f.startsWith('tools/'));

const strip = t => t.replace(/^[ \t]*<[^\n]* data-(?:prelaunch|launched)>[^\n]*\n/gm, '');
function want(file, text, hold) {
  let t = strip(text);
  const add = hold ? [NOINDEX, ...(file === HOME ? [NOSCRIPT] : [])] : file === SOON ? [TO_HOME] : [];
  if (add.length) {
    const m = /^([ \t]*)<meta charset="utf-8"[^>]*>\n/im.exec(t);
    if (!m) throw new Error(`${file}: no <meta charset="utf-8"> line to put the tag after`);
    const at = m.index + m[0].length;
    t = t.slice(0, at) + add.map(l => m[1] + l + '\n').join('') + t.slice(at);
  }
  if (file === HOME) {
    if (!FLAG.test(t)) throw new Error('index.html: the PRELAUNCH line is gone');
    t = t.replace(FLAG, `var PRELAUNCH = ${hold};`);
  }
  return t;
}

const pages = files.map(f => ({ f, t: readFileSync(join(root, f), 'utf8') }));
if (mode === 'check') {
  const not = hold => pages.filter(p => want(p.f, p.t, hold) !== p.t).map(p => p.f);
  const notHeld = not(true), notLive = not(false);
  if (!notHeld.length) console.log(`On hold: all ${pages.length} files`);
  else if (!notLive.length) console.log(`Live: all ${pages.length} files`);
  else {
    const held = notHeld.length <= notLive.length;
    console.error(`Mixed. Mostly ${held ? 'on hold' : 'live'}, except:\n  ${(held ? notHeld : notLive).join('\n  ')}`);
    process.exit(1);
  }
} else {
  let n = 0;
  for (const { f, t } of pages) {
    const next = want(f, t, mode === 'hold');
    if (next !== t) { writeFileSync(join(root, f), next); n++; }
  }
  console.log(`${mode === 'hold' ? 'On hold' : 'Live'}: changed ${n} of ${pages.length} files`);
}
