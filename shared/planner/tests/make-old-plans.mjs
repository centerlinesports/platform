// Freezes today's plan files for the old-plans test (old-plans.mjs). Run it only when the plan
// format changes, to add a new dated snapshot; never re-run it over an existing folder: those files
// stand for plans coaches already have on their devices, in export files and in texted links.
//
//   cd shared/planner/tests && npm install
//   node make-old-plans.mjs [YYYY-MM-DD]      (writes old-plans/<date>/)
//
// For each sport it opens the real app, builds a plan that uses every object type and line kind
// and every optional field (stations, captions, video, sounds, field size, review, season,
// roster, library, templates, playbook), exports it with ⋯ → Back up everything, and saves the
// file plus a #plan= share link of it.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, SPORTS, openApp } from './serve.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const dir = path.join(here, 'old-plans', date);
if (fs.existsSync(dir)) { console.error(`${dir} already exists: old snapshots are frozen. Pick a new date.`); process.exit(1); }
fs.mkdirSync(dir, { recursive: true });

const { server, base } = await serve(process.env.ROOT ? path.resolve(process.env.ROOT) : undefined);
const browser = await chromium.launch();
for (const sport of SPORTS) {
  const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 900 } });
  const page = await openApp(ctx, `${base}${sport}/${sport}.html`);
  const link = await page.evaluate(async () => {
    G.settings.level = 'pro';
    for (const x of G.db.plans) { x.id = uid(); x.drills.forEach(y => y.id = uid()); } // not the sample plan's ids
    const kinds = Object.keys(KIND), types = Object.keys(OBJ_NAMES);
    // Plan 1: the sample plan, plus a drill with every object type and every line kind.
    const p = G.db.plans.find(x => !x.book);
    const d = newDrill('Everything drill');
    d.notes = 'Every object and line this sport has.\nSecond line of notes.'; d.minutes = 12; d.view = 'half';
    d.captions = { 1: 'Step one caption', 2: 'Step two caption' };
    d.stations = { n: 2, every: 6, names: ['Shooting', 'Passing'], coaches: ['Coach A', 'Coach B'], focus: ['Quick release', 'Tape to tape'] };
    d.video = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    d.useLines = { A: 2 };
    types.forEach((t, i) => { const o = { id: uid(), type: t, x: 20 + (i % 8) * 20, y: 15 + Math.floor(i / 8) * 20 };
      if (t === 'player') Object.assign(o, { team: 'A', role: 'F', num: 9, label: '9' });
      if (t === 'coach') o.num = 1; if (t === 'text') Object.assign(o, { text: 'Hello', size: 4, color: '#1d4ed8' });
      if (t === 'number') o.n = 3; if (t === 'net') o.rot = 90; d.objects.push(o); });
    const actor = d.objects.find(o => o.type === 'player');
    kinds.forEach((k, i) => { const y = 60 + (i % 4) * 5; d.lines.push({ id: uid(), kind: k, color: ['#111827', '#dc2626', '#2563eb', '#16a34a'][i % 4], step: 1 + (i % 3), stop: i % 2 === 0, end: ['', 'pivot', 'screen'][i % 3], actor: i === 0 ? actor.id : null, width: 1 + (i % 2), delay: i % 3, speed: [1, 0.6, 1.5][i % 3], points: [{ x: 20 + i * 8, y }, { x: 30 + i * 8, y: y + 8 }, { x: 40 + i * 8, y: y - 4 }] }); });
    Object.assign(d.lines[0], { solid: true, op: 0.5 });
    p.drills.push(normDrill(d));
    p.drills[p.drills.length - 1].lines[1].snd = { 0: '-', 1: 'whistle' }; // a 🔊 sound picked by hand (Pro)
    p.startTime = '17:30'; p.ranAt = Date.now() - 864e5; p.absent = ['Sam']; p.groups = [['Alex', 'Jo'], ['Sam', 'Lee']];
    p.review = { at: Date.now() - 36e5, edited: 0, overall: 'great', drills: { [p.drills[0].id]: { r: 'up', lvl: 'hard' } }, note: 'Good pace', next: 'More passing' };
    // The sport's own drill keys (football: field size), on a copy of the drill.
    for (const [k, vals] of Object.entries(SPORT.drillKeys || {})) { const c = clone(d); c.id = uid(); c.name = 'Field size ' + vals[vals.length - 1]; c[k] = vals[vals.length - 1]; p.drills.push(normDrill(c)); }
    // A sport whose surface changes size (hockey: International rink) marks drills drawn for it.
    if (G.surf) { const c = clone(d); c.id = uid(); c.name = 'Other surface size'; c.surf = Object.keys(RINKS).find(k => k !== 'nhl'); p.drills.push(normDrill(c)); }
    // Plan 2: one practice of a 📅 season.
    const s = newPlan('Season practice 1'); s.season = { id: uid(), name: 'Fall season', i: 0, n: 1, focus: 'Passing', age: 'U12', len: 60, arc: 'build' };
    s.drills = [clone(d)]; s.drills[0].id = uid(); G.db.plans.push(s);
    // Playbook: touched, so an import keeps its plays.
    const b = G.db.plans.find(x => x.book); if (b) { const pl = clone(d); pl.id = uid(); pl.name = 'Everything play'; b.drills.push(pl); b.updated = Date.now(); delete b.sample; }
    // Library, template, roster.
    G.db.library.push(normLib({ drill: clone(p.drills[0]), tags: ['warmup'], uses: 2 }));
    G.db.templates.push(normTpl({ name: 'Two drill template', drills: p.drills.slice(0, 2).map(clone) }));
    G.settings.roster = { A: [{ name: 'Alex', num: 9 }, { name: 'Jo', num: 4 }], B: [] };
    saveNow();
    return planLink(p);
  });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => exportPlans(G.db.plans, 'x.json', true))]);
  await dl.saveAs(path.join(dir, `${sport}-all.json`));
  fs.writeFileSync(path.join(dir, `${sport}-plan-link.txt`), link.replace(/^.*#/, '#') + '\n');
  if (page.errors.length) throw new Error(sport + ': ' + page.errors.join('; '));
  console.log('froze', sport);
  await ctx.close();
}
await browser.close(); server.close();
