// Old plans keep importing: every sport planner must open every plan file, saved plan and share
// link that any earlier version wrote, without losing anything in it.
//
// old-plans/<date>/<sport>-all.json   frozen "Back up everything" files made by that day's app
//                                     (make-old-plans.mjs): every object type, line kind and option
// old-plans/<date>/<sport>-plan-link.txt  a #plan= share link made the same day
// old-plans/legacy/*.json             hand-written older and odd shapes, imported into every sport:
//                                     format 1 (a bare list), one plan on its own, removed line
//                                     kinds and object types, and a file from a newer app
//
// For each sport and file it imports the file with the real Import button, then checks that every
// plan, drill, object and line came in (nothing dropped), that unknown line kinds and object types
// fell back (data.js oldLine/oldObj) and that every key survived; then it reloads (plans saved on
// this device), checks again, draws every drill, and exports and re-imports. Links are opened too.
//
//   cd shared/planner/tests && npm install && npx playwright install chromium
//   node old-plans.mjs                 (BROWSER=webkit, SOURCE=1 for src modules, SPORT=hockey for one)
import { chromium, webkit } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, SPORTS, openApp } from './serve.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixDir = path.join(here, 'old-plans');
const SOURCE = !!process.env.SOURCE;
const BROWSER = process.env.BROWSER || 'chromium';
const sports = process.env.SPORT ? process.env.SPORT.split(',') : SPORTS;
const { server, base } = await serve(process.env.ROOT ? path.resolve(process.env.ROOT) : undefined); // ROOT: test another copy of the repo
const browser = await (BROWSER === 'webkit' ? webkit : chromium).launch();
console.log(`Browser: ${BROWSER}${SOURCE ? ', src modules' : ''}`);

let passed = 0, failed = 0; const results = [];
async function test(name, fn) {
  try { await fn(); passed++; results.push(`  ✓ ${name}`); }
  catch (e) { failed++; results.push(`  ✗ ${name}\n      ${String(e && e.message || e).split('\n').slice(0, 6).join('\n      ')}`); }
}
function ok(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }

// What a file holds, read the way the app's readFileData does (any format), so the checks know
// what must come out the other side.
function fileOf(raw) {
  if (Array.isArray(raw)) return { version: 1, plans: raw };
  const plans = raw.plans || (raw.plan ? [raw.plan] : (raw.drills ? [raw] : []));
  return { version: +raw.version || 1, plans, library: raw.library || [], templates: raw.templates || [] };
}
const dated = fs.readdirSync(fixDir).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
const legacy = fs.readdirSync(path.join(fixDir, 'legacy')).filter(f => f.endsWith('.json')).map(f => path.join(fixDir, 'legacy', f));

// Runs in the page: compares what the app holds now with the plans in the file.
function checkPlans(want) {
  const errs = [], db = G.db;
  const say = (where, m) => { if (errs.length < 12) errs.push(`${where}: ${m}`); };
  const lostKeys = (a, b, skip = []) => Object.keys(a).filter(k => !skip.includes(k) && !(k in b));
  for (const wp of want) {
    const p = wp.book ? db.plans.find(x => x.book) : db.plans.find(x => wp.id ? x.id === wp.id : x.name === (wp.name || 'Practice'));
    if (!p) { say(wp.name, 'plan missing'); continue; }
    if (!wp.book) { const lost = lostKeys(wp, p, ['rev']); if (lost.length) say(wp.name, 'plan lost keys ' + lost); }
    (wp.drills || []).forEach((wd, i) => {
      wd = wd || {}; const where = `${wp.name} › ${wd.name || 'drill ' + (i + 1)}`;
      const d = wd.id ? p.drills.find(x => x.id === wd.id) : p.drills[i];
      if (!d) { say(where, 'drill missing'); return; }
      if (d.name !== (wd.name || 'Drill')) say(where, 'name ' + d.name);
      if (d.minutes !== (+wd.minutes || 0)) say(where, 'minutes ' + d.minutes);
      const lost = lostKeys(wd, d, wd.video && !/^https:\/\//.test(wd.video) ? ['video'] : []); if (lost.length) say(where, 'drill lost keys ' + lost);
      const wo = (wd.objects || []).filter(o => o && typeof o === 'object');
      if (d.objects.length !== wo.length) say(where, `objects ${d.objects.length}, file has ${wo.length}`);
      wo.forEach((o, j) => { const q = o.id ? d.objects.find(x => x.id === o.id) : d.objects[j]; if (!q) { say(where, 'object missing ' + (o.id || j)); return; }
        if (!OBJ_NAMES[q.type]) say(where, 'unknown object type kept: ' + q.type);
        if (!OBJ_NAMES[o.type] && (q.was !== o.type || q.type !== 'text' || !q.text)) say(where, `object ${o.type} did not fall back to a label (${q.type}, ${q.was})`);
        if (OBJ_NAMES[o.type] && q.type !== o.type) say(where, `object ${o.type} became ${q.type}`);
        const l2 = lostKeys(o, q); if (l2.length) say(where, `object ${o.type} lost keys ${l2}`); });
      const wl = (wd.lines || []).filter(l => l && Array.isArray(l.points) && l.points.length >= 2);
      if (d.lines.length !== wl.length) say(where, `lines ${d.lines.length}, file has ${wl.length}`);
      wl.forEach((l, j) => { const q = l.id ? d.lines.find(x => x.id === l.id) : d.lines[j]; if (!q) { say(where, 'line missing ' + (l.id || j)); return; }
        if (!KIND[q.kind]) say(where, 'unknown line kind kept: ' + q.kind);
        if (KIND[l.kind] && q.kind !== l.kind) say(where, `line ${l.kind} became ${q.kind}`);
        if (!KIND[l.kind] && q.was !== l.kind) say(where, `line ${l.kind} did not keep its old kind (was=${q.was})`);
        if (q.points.length !== l.points.length) say(where, `line ${l.kind} points ${q.points.length}`);
        const snd = l.snd || l.sn; if (snd && JSON.stringify(q.snd) !== JSON.stringify(snd)) say(where, `line ${l.kind} lost its 🔊 sound ${JSON.stringify(snd)} → ${JSON.stringify(q.snd)}`);
        const l2 = lostKeys(l, q, ['sn']); if (l2.length) say(where, `line ${l.kind} lost keys ${l2}`); });
    });
  }
  return errs;
}

for (const sport of sports) {
  const APP = `${base}${sport}/${SOURCE ? 'src/app.html' : sport + '.html'}`;
  const files = [...dated.map(d => path.join(fixDir, d, `${sport}-all.json`)).filter(f => fs.existsSync(f)), ...legacy];
  for (const file of files) {
    const label = `${sport}: ${path.relative(fixDir, file)}`;
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')), want = fileOf(raw).plans;
    const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 860 } });
    const page = await openApp(ctx, APP);
    await test(`${label} imports with nothing lost`, async () => {
      await page.setInputFiles('#fileIn', file);
      if (fileOf(raw).version > 2) { await page.waitForSelector('[data-choose=go]'); await page.click('[data-choose=go]'); } // the Newer file warning
      await page.waitForFunction(() => /Imported/.test(document.querySelector('#toast').textContent));
      const errs = await page.evaluate(checkPlans, want);
      ok(!errs.length, errs.join('\n'));
      const lib = await page.evaluate(() => [G.db.library.length, G.db.templates.length]);
      ok(lib[0] >= (raw.library || []).length && lib[1] >= (raw.templates || []).length, 'library/templates ' + lib);
      ok(!page.errors.length, page.errors.join('; '));
    });
    await test(`${label} still all there after a reload`, async () => {
      await page.evaluate(() => saveNow());
      await page.reload();
      await page.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0);
      await page.evaluate(() => { const s = document.querySelector('#splash'); if (s) s.remove(); });
      const errs = await page.evaluate(checkPlans, want);
      ok(!errs.length, errs.join('\n'));
    });
    await test(`${label} draws every drill`, async () => {
      const n = await page.evaluate(async () => { let n = 0;
        for (const p of G.db.plans) { openPlan(p.id); for (const d of p.drills) { openDrill(d.id); n++;
          if (!document.querySelector('#stage svg, #stage canvas')) throw new Error('nothing drawn for ' + d.name); } }
        return n; });
      ok(n > 0, 'no drills');
      ok(!page.errors.length, page.errors.join('; '));
    });
    await test(`${label} exports and re-imports as up to date`, async () => {
      const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => exportPlans(G.db.plans, 'all.json', true))]);
      const out = path.join(here, 'out', `${sport}-${path.basename(file)}`); fs.mkdirSync(path.dirname(out), { recursive: true });
      await dl.saveAs(out);
      const before = await page.evaluate(() => G.db.plans.length);
      await page.evaluate(() => { document.querySelector('#toast').textContent = ''; });
      await page.setInputFiles('#fileIn', out);
      await page.waitForFunction(() => /Imported/.test(document.querySelector('#toast').textContent));
      const t = await page.textContent('#toast');
      ok(/already up to date/.test(t) && !/new|replaced|copies/.test(t), t);
      ok(await page.evaluate(() => G.db.plans.length) === before, 'plan count changed');
      ok(!page.errors.length, page.errors.join('; '));
    });
    await ctx.close();
  }
  // Share links made by older versions.
  for (const d of dated) {
    const lf = path.join(fixDir, d, `${sport}-plan-link.txt`); if (!fs.existsSync(lf)) continue;
    const hash = fs.readFileSync(lf, 'utf8').trim();
    const all = JSON.parse(fs.readFileSync(path.join(fixDir, d, `${sport}-all.json`), 'utf8'));
    const src = all.plans.find(p => !p.book);
    await test(`${sport}: ${d}/${path.basename(lf)} opens with every drill`, async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
      const page = await openApp(ctx, APP + hash);
      await page.waitForFunction(() => G.pendingPlan);
      const got = await page.evaluate(() => G.pendingPlan.drills.map(d => ({ n: d.name, o: d.objects.length, l: d.lines.length, k: d.lines.every(l => KIND[l.kind]), s: d.lines.filter(l => l.snd).length })));
      const exp = src.drills.map(d => ({ n: d.name, o: d.objects.length, l: d.lines.length, k: true, s: d.lines.filter(l => l.snd).length }));
      ok(JSON.stringify(got) === JSON.stringify(exp), `link ${JSON.stringify(got)}\n file ${JSON.stringify(exp)}`);
      ok(!page.errors.length, page.errors.join('; '));
      await ctx.close();
    });
  }
}
await browser.close(); server.close();
console.log(results.join('\n'));
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
