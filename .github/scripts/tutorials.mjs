// Checks that every video, caption file and picture a sport's tutorial lists name is in the repo.
//   node .github/scripts/tutorials.mjs hockey
// Reads git's file list, so the videos themselves need not be downloaded.
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const sport = process.argv[2], dir = `${sport}/tutorials`;
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 26 });
const files = new Set(git('ls-tree', '-r', '--name-only', '-z', 'HEAD').split('\0'));
let n = 0; const missing = [];
for (const list of [...files].filter(f => path.posix.dirname(f) === dir && f.endsWith('.json')))
  for (const t of JSON.parse(git('show', `HEAD:${list}`)).tutorials)
    for (const v of Object.values(t.videos)) for (const f of [v.mp4, v.vtt, v.poster].filter(Boolean)) {
      n++; const p = path.posix.join(dir, f);
      if (!files.has(p)) missing.push(`${list} › ${t.id}: ${p} is missing`);
    }
if (missing.length) { console.error(missing.join('\n')); process.exit(1); }
console.log(`${sport}: all ${n} tutorial files are there`);
