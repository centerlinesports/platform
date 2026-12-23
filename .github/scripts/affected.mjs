// Decides which tests a change needs. Every planner test workflow runs this first.
//
//   node .github/scripts/affected.mjs <suite> [base commit]
//
// suite: a sport ('hockey') or 'old-plans'. With no base commit (a run started by hand, or no
// earlier run to compare with) everything runs. Prints the reasons, and writes to $GITHUB_OUTPUT:
//   jobs    JSON list of { browser, source, android, part } to run, [] for none
//   sports  old-plans only: the sports to test, comma separated
//
// The rules, for one sport:
//   shared code (shared/**)              every sport runs
//   the sport's own files                that sport runs
//   another sport's What's new entry     nothing: menu.js holds the notes for all sports, so a
//                                        hockey release edits it and rebuilds the other six apps,
//                                        which are the same as before apart from that unused entry
//   tutorial videos, README files        nothing (tutorials.mjs checks that every video is there)
//   the test setup itself (.github/)     one Chromium job per sport, to show the setup works
// When in doubt it runs the tests: only a file that matches a "nothing" rule is left out.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const SPORTS = ['hockey', 'soccer', 'football', 'basketball', 'lacrosse', 'baseball', 'volleyball'];
const MENU = 'shared/planner/menu.js';
const SETUP = /^\.github\/(scripts\/|workflows\/planner-tests\.yml$)/;
const OLD_PLANS_ONLY = /^shared\/planner\/tests\/(old-plans\/|(old-plans|make-old-plans|link-safety|serve)\.mjs$)/;
const isNote = p => /\.md$/.test(p) && !/HOW-TO-USE\.md$/.test(p); // HOW-TO-USE.md becomes the in-app guide

// The text without the What's new entries that only other sports show.
export const withoutOthersNews = (text, sport) =>
  text.replace(/^  \{v:'[\d.]+',only:'(\w+)',items:\(\)=>\[\n(?:    .*\n)*?    .*\]\},\n/gm, (m, only) => only === sport ? m : '');

// Which kind of change one file is to a sport: 'run', 'setup' or null (can't affect it).
// same(path, sport): the file differs only in other sports' What's new entries.
export function effect(path, sport, same) {
  if (isNote(path)) return null;
  if (SETUP.test(path) || path === `.github/workflows/${sport}-tests.yml`) return 'setup';
  if (OLD_PLANS_ONLY.test(path)) return null;
  if (path === MENU) return same(path, sport) ? null : 'run';
  if (path.startsWith('shared/')) return 'run';
  if (path === 'workers/sync-code/worker.js') return sport === 'hockey' ? 'run' : null; // hockey's sync test runs the real Worker
  if (!path.startsWith(sport + '/')) return null;
  if (path === `${sport}/${sport}.html`) return same(path, sport) ? null : 'run';
  // Only hockey's tests read the list of videos.
  if (path.startsWith(`${sport}/tutorials/`)) return sport === 'hockey' && path.endsWith('.json') ? 'run' : null;
  return 'run';
}

// The old-plans suite opens saved plans and links in each sport.
export function oldPlansEffect(path, sport, same) {
  if (isNote(path)) return null;
  if (SETUP.test(path) || path === '.github/workflows/old-plans-tests.yml') return 'setup';
  if (OLD_PLANS_ONLY.test(path) || path === 'shared/planner/tests/package.json') return 'run';
  if (/^(shared\/planner|\w+)\/tests\//.test(path) || /\/(how-to\.html|HOW-TO-USE\.md|howto\.mjs)$/.test(path)) return null;
  if (path.startsWith('workers/') || /^\.github\//.test(path) || path.startsWith('hockey/tutorials/')) return null;
  return effect(path, sport, same);
}

const job = (browser, source = '', android = '', part = '') => ({ browser, source, android, part });
const FULL = [job('chromium'), job('chromium', '1'), job('webkit'), job('webkit', '1')];
const ANDROID = job('chromium', '', '1');
// Hockey has the most tests, and in Safari's engine they took 25 to 53 minutes in one job, so each
// part gets its own. The names are the ones PART takes in hockey/tests/smoke.mjs.
const PARTS = { hockey: ['iPhone', 'iPad', 'Mac', 'Once'] };
const split = (j, parts) => parts && j.browser === 'webkit' ? parts.map(p => ({ ...j, part: p })) : [j];
export const allJobs = suite => suite === 'old-plans' ? FULL : [...FULL, ANDROID].flatMap(j => split(j, PARTS[suite]));

// paths: the changed files, or null to run everything.
export function plan(suite, paths, same) {
  const old = suite === 'old-plans', all = allJobs(suite), sports = old ? SPORTS : [suite];
  if (!paths) return { jobs: all, sports, why: ['nothing to compare with: running everything'] };
  const why = [], run = new Set(); let setup = false;
  for (const p of paths) for (const s of sports) {
    const e = (old ? oldPlansEffect : effect)(p, s, same);
    if (e === 'run') { run.add(s); why.push(`${s}: ${p}`); }
    if (e === 'setup') setup = true;
  }
  if (run.size) return { jobs: all, sports: sports.filter(s => run.has(s)), why };
  if (setup) return { jobs: [job('chromium')], sports, why: ['only the test setup changed: one Chromium job'] };
  return { jobs: [], sports: [], why: [`nothing here can affect ${suite}`] };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [suite, base, head = 'HEAD'] = process.argv.slice(2);
  if (suite !== 'old-plans' && !SPORTS.includes(suite)) throw new Error(`unknown suite: ${suite}`);
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
  // A file that is missing on either side (new or deleted) counts as different.
  const seen = {}, show = (ref, p) => seen[ref + p] ??= git('show', `${ref}:${p}`);
  const same = (p, sport) => { try { return withoutOthersNews(show(base, p), sport) === withoutOthersNews(show(head, p), sport); } catch { return false; } };
  const paths = base ? git('diff', '--no-renames', '--name-only', '-z', base, head).split('\0').filter(Boolean) : null;
  const r = plan(suite, paths, same);
  console.log(`${suite}: ${r.jobs.length} test job${r.jobs.length === 1 ? '' : 's'}${base ? `, comparing with ${base}` : ''}`);
  for (const w of r.why.slice(0, 40)) console.log('  ' + w);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `jobs=${JSON.stringify(r.jobs)}\nsports=${r.sports.join(',')}\n`);
}
