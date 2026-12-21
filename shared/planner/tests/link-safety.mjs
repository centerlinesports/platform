// Booby-trapped links: drill, plan and team links come from other people, so a crafted link must
// never run code in the coach's (or a family's) browser. For every sport this test opens a
// #drill=, #plan=, #team= and pasted link whose every text field holds HTML and script tricks,
// clicks through what a coach would do (add the drill, open and play the plan, watch a team-page
// drill, open the library and Run practice), and fails if
//   - any trick ran (window.__pwn was called), or
//   - the page holds an element or attribute the tricks tried to plant (an on…= handler, a
//     <script>, <iframe>, <object>, <embed>, or a javascript: / data: link).
//
//   cd shared/planner/tests && npm install && npx playwright install chromium
//   node link-safety.mjs                (BROWSER=webkit, SOURCE=1 for src modules, SPORT=hockey for one)
import { chromium, webkit } from 'playwright';
import path from 'node:path';
import { serve, SPORTS, openApp } from './serve.mjs';

const SOURCE = !!process.env.SOURCE;
const BROWSER = process.env.BROWSER || 'chromium';
const sports = process.env.SPORT ? process.env.SPORT.split(',') : SPORTS;
const { server, base } = await serve(process.env.ROOT ? path.resolve(process.env.ROOT) : undefined);
const browser = await (BROWSER === 'webkit' ? webkit : chromium).launch();
console.log(`Browser: ${BROWSER}${SOURCE ? ', src modules' : ''}`);

let passed = 0, failed = 0; const results = [];
async function test(name, fn) {
  try { await fn(); passed++; results.push(`  ✓ ${name}`); }
  catch (e) { failed++; results.push(`  ✗ ${name}\n      ${String(e && e.message || e).split('\n').slice(0, 8).join('\n      ')}`); }
}
function ok(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }

// One trick string per field, tagged so a failure says which field got through. It tries every
// way out: closing a quoted attribute, closing a tag, an unquoted attribute (spaces only),
// an entity, and a raw <script>.
const T = f => `"'><img src=x onerror=__pwn('${f}')><svg onload=__pwn('${f}')></text></title></textarea><script>__pwn('${f}')</script> x onfocus=__pwn('${f}') autofocus &lt;b&gt; &#34;`;
const J = 'javascript:__pwn(1)';
const drill = f => ({
  n: T(f + '.n'), m: T(f + '.m'), t: T(f + '.t'), v: T(f + '.v'), k: T(f + '.k'),
  cp: { 1: T(f + '.cp1'), 2: T(f + '.cp2'), [T(f + '.cpkey')]: 'x' },
  st: { n: 2, every: T(f + '.every'), names: [T(f + '.st0'), T(f + '.st1')] },
  x: { fieldSize: T(f + '.x'), surf: 'nhl', [T(f + '.xkey')]: 'a' },
  vu: `https://example.com/"><img src=x onerror=__pwn('${f}.vu')>`,
  o: [
    { type: 'player', x: 40, y: 40, team: T(f + '.team'), role: T(f + '.role'), num: T(f + '.num'), label: T(f + '.label'), color: T(f + '.color'), fill: J, pname: T(f + '.pname'), jersey: T(f + '.jersey'), [T(f + '.okey')]: 1 },
    { type: 'player', x: 60, y: 40, team: 'A', role: 'F', num: 2 },
    { type: 'coach', x: 50, y: 60, num: T(f + '.cnum') },
    { type: 'text', x: 30, y: 30, text: T(f + '.text') },
    { type: 'number', x: 70, y: 70, n: T(f + '.number') },
    { type: 'cone', x: 20, y: 20, color: '#f00" onload="__pwn(1)' },
    { type: T(f + '.type'), x: 10, y: 10 },
  ],
  l: [
    { k: 'skate', c: T(f + '.lc'), s: 1, p: [[40, 40], [80, 50]], a: 0, e: T(f + '.le'), sn: { 0: T(f + '.sn'), 1: '-' }, w: T(f + '.lw'), sp: T(f + '.lsp') },
    { k: 'pass', c: '#2563eb', s: T(f + '.ls'), p: [[60, 40], [40, 60]], a: 1 },
    { k: T(f + '.lk'), c: '#111827', s: 2, p: [[1, 1], [2, 2]] },
    { k: 'run', c: '#111827', s: 2, p: [[T(f + '.px'), T(f + '.py')], [20, 20]] },
  ],
});
const code = obj => 'j' + Buffer.from(JSON.stringify(obj)).toString('base64url');
const team = sport => ({ v: 1, s: sport, tn: T('team.tn'), tc: '#123456;background:url(javascript:__pwn(1))', msg: T('team.msg'), nm: 1, nt: 1, at: T('team.at'),
  p: [{ n: T('team.pn'), dt: '2099-01-01', tm: T('team.tm'), d: [{ ...drill('team.d'), nm: { 0: [T('team.nm0'), T('team.nm1')], 1: [T('team.nm2'), '12'] } }] },
      { n: T('team.pn2'), dt: '2000-01-01', tm: '10:00', d: [drill('team.d2')] }] });

// Runs in the page: anything a trick planted.
function planted() {
  const bad = [], seen = new Set();
  const add = m => { if (!seen.has(m) && bad.length < 15) { seen.add(m); bad.push(m); } };
  for (const el of document.querySelectorAll('*')) {
    const tag = el.tagName.toLowerCase();
    if (['iframe', 'object', 'embed'].includes(tag)) add(`<${tag}> in ${el.parentElement && el.parentElement.id}`);
    if (tag === 'script' && /__pwn/.test(el.textContent)) add('<script> with the trick');
    for (const a of el.attributes) {
      if (/^on/i.test(a.name) && /__pwn/.test(a.value)) add(`${tag}[${a.name}=${a.value.slice(0, 40)}]`);
      if (/^(href|src|xlink:href|action|formaction)$/i.test(a.name) && /^\s*(javascript|vbscript|data:(?!image\/(png|jpeg|gif|webp);))/i.test(a.value)) add(`${tag}[${a.name}=${a.value.slice(0, 40)}]`);
      if (a.name === 'style' && /javascript:|expression\(|url\(/i.test(a.value)) add(`${tag}[style=${a.value.slice(0, 60)}]`);
    }
  }
  return bad;
}
async function check(page, where) {
  await page.waitForTimeout(250);
  const ran = await page.evaluate(() => window.__pwned || []);
  const bad = await page.evaluate(planted);
  ok(!ran.length, `${where}: a trick RAN: ${ran.join(', ')}`);
  ok(!bad.length, `${where}: planted ${bad.join('; ')}`);
}
async function newPage(sport, hash) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.addInitScript(() => { window.__pwned = []; window.__pwn = f => window.__pwned.push(String(f)); });
  const APP = `${base}${sport}/${SOURCE ? 'src/app.html' : sport + '.html'}`;
  const page = await openApp(ctx, APP + (hash || ''));
  return { ctx, page };
}
const act = (page, a) => page.evaluate(a => { const b = document.querySelector(`[data-act="${a}"]`); if (!b) throw new Error('no ' + a + ' button'); b.click(); }, a);

for (const sport of sports) {
  await test(`${sport}: booby-trapped #drill= link`, async () => {
    const { ctx, page } = await newPage(sport, '#drill=' + code(drill('drill')));
    await page.waitForFunction(() => G.pendingShared);
    await check(page, 'preview');
    await act(page, 'sharedAdd'); await page.waitForTimeout(300);
    await check(page, 'added to the plan');
    // Select each object and line, so the selected-object bar draws its labels too.
    await page.evaluate(() => { for (const o of G.drill.objects) { G.sel = { type: 'obj', id: o.id }; try { renderAll(); } catch (e) {} } for (const l of G.drill.lines) { G.sel = { type: 'line', id: l.id }; try { renderAll(); } catch (e) {} } });
    await check(page, 'selected objects and lines');
    await page.evaluate(() => { const b = document.querySelector('[data-act="run"],[data-act="runPractice"]'); if (b) b.click(); });
    await check(page, 'run practice');
    ok(!page.errors.length, page.errors.join('; '));
    await ctx.close();
  });
  await test(`${sport}: booby-trapped #drill= saved to the library`, async () => {
    const { ctx, page } = await newPage(sport, '#drill=' + code(drill('lib')));
    await page.waitForFunction(() => G.pendingShared);
    await act(page, 'sharedLib');
    await page.evaluate(() => { const b = document.querySelector('[data-act="library"],[data-act="openLibrary"]'); if (b) b.click(); else if (window.ACT && ACT.library) ACT.library(); });
    await check(page, 'library');
    ok(!page.errors.length, page.errors.join('; '));
    await ctx.close();
  });
  await test(`${sport}: booby-trapped #plan= link, opened and played`, async () => {
    const { ctx, page } = await newPage(sport, '#plan=' + code({ n: T('plan.n'), d: [drill('plan.d1'), drill('plan.d2')] }));
    await page.waitForFunction(() => G.pendingPlan);
    await check(page, 'preview');
    await act(page, 'sharedPlanOpen'); await page.waitForTimeout(1200);
    await check(page, 'opened and playing');
    await page.evaluate(() => { const b = document.querySelector('[data-act="plans"],[data-act="openPlans"]'); if (b) b.click(); });
    await check(page, 'plans list');
    await page.evaluate(() => { const b = document.querySelector('[data-act="sharedPlanKeep"]'); if (b) b.click(); });
    await page.reload(); await page.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0);
    await page.evaluate(() => { const s = document.querySelector('#splash'); if (s) s.remove(); const p = G.db.plans.find(p => /plan\.n/.test(p.name)); if (p) { G.plan = p; G.drill = p.drills[0]; renderAll(); } });
    await check(page, 'after reload (saved on the device)');
    ok(!page.errors.length, page.errors.join('; '));
    await ctx.close();
  });
  await test(`${sport}: booby-trapped #team= link (family's view)`, async () => {
    const { ctx, page } = await newPage(sport, '#team=' + code(team(sport)));
    await page.waitForFunction(() => document.body.classList.contains('pvopen') && document.querySelector('#pview .pvwrap'));
    await page.evaluate(() => document.querySelectorAll('#pview details').forEach(d => d.open = true));
    await check(page, 'team page');
    await act(page, 'pvWatch'); await page.waitForTimeout(600);
    await check(page, 'watch a drill');
    ok(!page.errors.length, page.errors.join('; '));
    await ctx.close();
  });
  await test(`${sport}: booby-trapped link pasted into Open a shared link`, async () => {
    const { ctx, page } = await newPage(sport);
    await page.evaluate(() => ACT.openLink ? ACT.openLink() : null);
    await page.fill('#pasteUrl', 'https://centerlinesports.app/x#drill=' + code(drill('paste')));
    await act(page, 'pasteGo'); await page.waitForFunction(() => G.pendingShared);
    await check(page, 'pasted');
    ok(!page.errors.length, page.errors.join('; '));
    await ctx.close();
  });
}
await browser.close(); server.close();
console.log(results.join('\n'));
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
