// Tests for affected.mjs: node .github/scripts/affected.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPORTS, allJobs, plan, withoutOthersNews } from './affected.mjs';

const differs = () => false, onlyHockeyNews = (p, sport) => sport !== 'hockey';
const ran = (paths, same = differs) => SPORTS.filter(s => plan(s, paths, same).jobs.length === allJobs(s).length);
const old = (paths, same = differs) => plan('old-plans', paths, same);

// Shared code runs every sport, and so does having nothing to compare with.
for (const p of ['shared/planner/anim.js', 'shared/gist-sync.js', 'shared/vendor/models/athlete.glb', 'shared/planner/tests/side-panel.mjs', 'shared/planner/menu.js', 'shared/some-new-file.js']) assert.deepEqual(ran([p]), SPORTS, p);
assert.deepEqual(ran(null), SPORTS);
assert.deepEqual(old(['shared/planner/files.js']).sports, SPORTS);
assert.deepEqual(old(null).sports, SPORTS);
// One sport's files run that sport.
for (const p of ['soccer/src/drills.js', 'soccer/how-to.html', 'soccer/HOW-TO-USE.md', 'soccer/tests/smoke.mjs', 'soccer/sw.js', 'soccer/soccer.html', 'soccer/some-new-file.png']) assert.deepEqual(ran([p]), ['soccer'], p);
assert.deepEqual(old(['soccer/src/drills.js']).sports, ['soccer']);
assert.equal(old(['soccer/tests/smoke.mjs', 'soccer/how-to.html']).jobs.length, 0);
// A hockey release: hockey's code, a hockey-only What's new entry, and all seven apps rebuilt.
const release = ['hockey/src/quiz.js', 'shared/planner/menu.js', ...SPORTS.map(s => `${s}/${s}.html`)];
assert.deepEqual(ran(release, onlyHockeyNews), ['hockey']);
assert.deepEqual(old(release, onlyHockeyNews).sports, ['hockey']);
assert.deepEqual(ran([...release, 'shared/planner/level.js'], onlyHockeyNews), SPORTS);
// Videos and README files.
assert.deepEqual(ran(['soccer/tutorials/ai-mac.mp4', 'soccer/tutorials/tutorials.json', 'hockey/tutorials/ai-mac.vtt', 'shared/README.md', 'hockey/README.md', 'tools/tutorials/record.mjs']), []);
assert.deepEqual(ran(['hockey/tutorials/officials.json']), ['hockey']);
assert.equal(old(['hockey/tutorials/officials.json', 'soccer/tutorials/ai-mac.mp4']).jobs.length, 0);
// Old-plans files run that suite alone. The sync Worker runs hockey.
assert.deepEqual(ran(['shared/planner/tests/old-plans/2026-12-20/hockey-all.json', 'shared/planner/tests/link-safety.mjs']), []);
assert.deepEqual(old(['shared/planner/tests/link-safety.mjs']).sports, SPORTS);
assert.deepEqual(ran(['workers/sync-code/worker.js']), ['hockey']);
// The test setup: one job, unless something else needs them all.
assert.equal(plan('soccer', ['.github/workflows/planner-tests.yml'], differs).jobs.length, 1);
assert.equal(plan('soccer', ['.github/scripts/affected.mjs', 'soccer/sw.js'], differs).jobs.length, 5);
assert.equal(plan('soccer', ['.github/workflows/hockey-tests.yml'], differs).jobs.length, 0);
assert.equal(old(['.github/workflows/old-plans-tests.yml']).jobs.length, 1);

// Hockey's Safari jobs are split into parts, and together the parts cover everything smoke.mjs has.
assert.equal(allJobs('soccer').length, 5);
const parts = allJobs('hockey').filter(j => j.browser === 'webkit' && !j.source).map(j => j.part);
const smoke = readFileSync(new URL('../../hockey/tests/smoke.mjs', import.meta.url), 'utf8');
const devices = [...smoke.slice(smoke.indexOf('] : ['), smoke.indexOf('const PARTS')).matchAll(/^  \{ name: '([^']+)'/gm)].map(m => m[1]);
assert.deepEqual(parts, [...devices, 'Once']);

// What's new: only whole entries for other sports are left out, and the real menu.js still has the expected form.
const entry = (only, t) => `  {v:'2026.1.2.3',${only ? `only:'${only}',` : ''}items:()=>[\n    '${t}',\n    'two [x]'${']},'}\n`;
const text = 'const A=[\n' + entry('hockey', 'h') + entry('', 'all') + entry('soccer', 's') + '];\ncode();\n';
assert.equal(withoutOthersNews(text, 'soccer'), 'const A=[\n' + entry('', 'all') + entry('soccer', 's') + '];\ncode();\n');
assert.equal(withoutOthersNews(text, 'football'), 'const A=[\n' + entry('', 'all') + '];\ncode();\n');
const menu = readFileSync(new URL('../../shared/planner/menu.js', import.meta.url), 'utf8');
const newest = /^  \{v:'[\d.]+',only:'\w+'/m.exec(menu);
if (newest && withoutOthersNews(menu, 'none').includes(newest[0])) // safe, only slower: every sport runs
  console.log("::warning::The newest What's new entry in menu.js isn't written the way affected.mjs expects, so one sport's release will test every sport");
console.log('affected.mjs: all tests passed');
