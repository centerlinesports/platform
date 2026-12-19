// Tests for the drill exchange Worker: node workers/drill-exchange/test.mjs
import assert from 'assert/strict';
import fs from 'fs';
import { handle, cleanPacked } from './worker.js';
const here = new URL('.', import.meta.url);
// 1. The cleaner copy in worker.js matches shared/planner/drillclean.js.
const cut = t => t.slice(t.indexOf('// BEGIN drillclean'), t.indexOf('// END drillclean'));
assert.equal(cut(fs.readFileSync(new URL('worker.js', here), 'utf8')), cut(fs.readFileSync(new URL('../../shared/planner/drillclean.js', here), 'utf8')), 'worker.js drillclean copy differs from shared/planner/drillclean.js');
// 2. A fake GitHub holding exchange/hockey.json.
let file = { v: 1, sport: 'hockey', api: '', updated: '', drills: [] }, sha = 's0', writes = 0, conflictOnce = false;
const gh = async (url, opt) => {
  const r = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
  if (opt.method === 'GET') return r({ sha, content: Buffer.from(JSON.stringify(file)).toString('base64') });
  const b = JSON.parse(opt.body);
  if (conflictOnce) { conflictOnce = false; sha = 's-other'; return r({}, 409); }
  if (b.sha !== sha) return r({}, 409);
  file = JSON.parse(Buffer.from(b.content, 'base64').toString()); sha = 's' + (++writes); return r({ content: { sha } });
};
const env = { GITHUB_TOKEN: 't', PER_HOUR: 100 };
const post = (path, body, ip = '1.1.1.1') => handle(new Request('https://w.example' + path, { method: 'POST', body: JSON.stringify(body), headers: { 'CF-Connecting-IP': ip } }), env, gh).then(async r => ({ status: r.status, ...(await r.json()) }));
const drill = { n: 'Rush <b>2-on-1</b>', m: 12, t: 'Go wide', v: 'half', k: 1, o: [{ type: 'player', x: 128, y: 24, role: 'F', num: 1, team: 'A', color: '"/><img onerror=alert(1)>' }, { type: 'puck', x: 130, y: 25 }], l: [{ k: 'carry', c: '#111827', s: 1, p: [[128, 24], [145, 20]], a: 0 }, { k: 'pass', c: 'red" onload="x', s: 2, p: [[1, 2], [3, 4]], a: 9 }] };
let res = await post('/submit', { sport: 'hockey', d: drill, ages: ['U12', 'U99'], tags: ['Rushes', 'Rushes'], by: 'Coach <Kim>', team: 'Northside', own: true });
assert.equal(res.ok, true); assert.equal(file.drills.length, 1);
const e = file.drills[0];
assert.equal(e.d.n, 'Rush b2-on-1/b'); assert.equal(e.d.o[0].color, undefined); assert.equal(e.d.l[1].c, '#111827'); assert.equal(e.d.l[1].a, undefined);
assert.deepEqual(e.ages, ['U12']); assert.deepEqual(e.tags, ['Rushes']); assert.equal(e.by, 'Coach Kim');
// duplicate drawing → same id, no new entry
res = await post('/submit', { sport: 'hockey', d: drill, own: true }); assert.equal(res.dup, true); assert.equal(file.drills.length, 1);
// links refused, own required, honeypot, bad sport, empty drill
assert.equal((await post('/submit', { sport: 'hockey', d: { ...drill, t: 'see www.spam.ru', o: [{ type: 'cone', x: 1, y: 1 }] }, own: true })).error, 'link');
assert.equal((await post('/submit', { sport: 'hockey', d: { ...drill, o: [{ type: 'cone', x: 2, y: 1 }] } })).error, 'own');
assert.equal((await post('/submit', { sport: 'hockey', d: drill, own: true, hp: 'x' })).id, 'thanks');
assert.equal((await post('/submit', { sport: 'golf', d: drill, own: true })).error, 'sport');
assert.equal((await post('/submit', { sport: 'hockey', d: { n: 'x', o: [], l: [] }, own: true })).error, 'empty');
// a write conflict is retried
conflictOnce = true; res = await post('/submit', { sport: 'hockey', d: { ...drill, o: [{ type: 'cone', x: 50, y: 50 }] }, own: true });
assert.equal(res.ok, true); assert.equal(file.drills.length, 2);
// three reports hide a drill; a kept drill stays
const id = file.drills[1].id;
for (let i = 0; i < 3; i++) await post('/report', { sport: 'hockey', id, why: 'Not appropriate' }, '9.9.9.' + i);
assert.equal(file.drills[1].reports, 3); assert.equal(file.drills[1].hidden, true);
file.drills[0].kept = true; const id0 = file.drills[0].id;
for (let i = 0; i < 3; i++) await post('/report', { sport: 'hockey', id: id0, why: 'x' }, '8.8.8.' + i);
assert.equal(file.drills[0].hidden, undefined);
// rate limit per address
const env2 = { GITHUB_TOKEN: 't', PER_HOUR: 2 };
const post2 = b => handle(new Request('https://w.example/submit', { method: 'POST', body: JSON.stringify(b), headers: { 'CF-Connecting-IP': '7.7.7.7' } }), env2, gh).then(r => r.status);
const mk = x => ({ sport: 'hockey', own: true, d: { ...drill, o: [{ type: 'cone', x, y: 3 }] } });
assert.equal(await post2(mk(10)), 200); assert.equal(await post2(mk(11)), 200); assert.equal(await post2(mk(12)), 429);
// not set up
assert.equal((await handle(new Request('https://w.example/submit', { method: 'POST', body: '{}' }), {}, gh)).status, 503);
assert.equal(cleanPacked([1]), null);
console.log('drill-exchange worker: all tests passed');
