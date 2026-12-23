// Smoke tests for the Football Practice Planner.
// Runs the real app in Chromium at iPhone, iPad and Mac sizes (or Android, with ANDROID=1) and checks the
// main flows: drawing, animation, saving, export/import, sharing, run mode,
// library, roster, zoom, multiple windows, offline and video.
//
//   cd football/tests && npm install && npx playwright install chromium
//   npm test                      (or: node smoke.mjs)
//
// Screenshots go to football/tests/out/.
import { chromium, webkit, devices } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { longList } from '../../shared/planner/tests/long-list.mjs';
import { sidePanel, playsFromPractice } from '../../shared/planner/tests/side-panel.mjs';
import { drillSounds } from '../../shared/planner/tests/drill-sounds.mjs';
import { lineShape, lineWidth } from '../../shared/planner/tests/line-width.mjs';
import { playerMore } from '../../shared/planner/tests/player-more.mjs';
import { installGuide } from '../../shared/planner/tests/install-guide.mjs';
import { playbackFolds } from '../../shared/planner/tests/playback-folds.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');           // the football/ folder
const shared = path.resolve(root, '..', 'shared');
const out = path.join(here, 'out');
fs.mkdirSync(out, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let guideEdit = ''; // set by a test to act as if the guide changed on the server
let appVer = ''; // set by a test to serve the app with another APP_VERSION (an older or newer copy)
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
  // /football/ is the app; /shared/ holds the planner core the unbuilt modules in src/ load (SOURCE=1).
  let base = root;
  if (p.startsWith('/shared/')) { base = shared; p = p.slice('/shared/'.length); }
  else if (p.startsWith('/football/')) p = p.slice('/football/'.length) || 'index.html';
  else { res.writeHead(404); return res.end(); }
  const f = path.join(base, p);
  if (!f.startsWith(base)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, body) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(f.endsWith('how-to.html') ? body + guideEdit : appVer && f.endsWith('football.html') ? String(body).replace(/APP_VERSION='[\d.]+'/, `APP_VERSION='${appVer}'`) : body);
  });
});
await new Promise(r => server.listen(0, r));
const BASE = `http://localhost:${server.address().port}/football/`;
// SOURCE=1 tests the ES modules in src/ directly instead of the built football.html.
const SOURCE = !!process.env.SOURCE;
const APP = BASE + (SOURCE ? 'src/app.html' : 'football.html');

// ANDROID=1 runs the same checks as Chrome on Android instead: two phones (a common
// 360-wide one and a 412-wide Pixel) and a tablet, with each device's real user agent,
// touch and pixel density (Playwright's device list).
const ANDROID = !!process.env.ANDROID;
const MANIFEST = BASE + 'manifest.webmanifest';
const DEVICES = ANDROID ? [
  { name: 'Android phone', ...devices['Galaxy S24'], phone: true },
  { name: 'Pixel', ...devices['Pixel 7'], phone: true },
  { name: 'Android tablet', ...devices['Galaxy Tab S9'] },
] : [
  { name: 'iPhone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, phone: true },
  { name: 'iPad', viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  { name: 'Mac', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
];

let passed = 0, failed = 0;
const results = [];
// ONLY=regex runs just the tests whose names match (handy while working on one feature).
async function test(device, name, fn) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
  try { await fn(); passed++; results.push(`  ✓ ${device}: ${name}`); }
  catch (e) { failed++; results.push(`  ✗ ${device}: ${name}\n      ${String(e && e.message || e).split('\n')[0]}`); }
}
function ok(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
// Picks a toolbar tool. Most tools sit in a group's flyout menu (People, Gear, Skating…):
// open each group until its flyout has the tool, then tap it.
async function pickTool(page, t) {
  const direct = page.locator(`#tools [data-act=tool][data-v="${t}"]`);
  if (await direct.count()) return direct.click();
  for (const g of await page.$$eval('#tools [data-act=toolGroup]', bs => bs.map(b => b.dataset.v))) {
    if (!(await page.locator('#toolFly').count()) || (await page.getAttribute(`#tools [data-act=toolGroup][data-v="${g}"]`, 'aria-expanded')) !== 'true')
      await page.click(`#tools [data-act=toolGroup][data-v="${g}"]`);
    const it = page.locator(`#toolFly [data-v="${t}"]`);
    if (await it.count()) return it.click();
  }
  throw new Error('no toolbar tool ' + t);
}

async function openApp(ctx, url = APP) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
  page.on('dialog', d => d.accept());
  await page.goto(url);
  await page.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0);
  await page.evaluate(() => { const s = document.querySelector('#splash'); if (s) s.remove(); });
  return page;
}
// ⋯ menu → a group (›) → an item. The group opens beside the menu on a wide screen, in place on a phone.
const menuPick = async (page, sub, act) => {
  await page.click('#btnMore'); await page.click(`#menu [data-act=menuSub][data-v=${sub}]`);
  await page.click(`#menu [data-act=${act}], #menuFly [data-act=${act}]`);
};
const stageCenter = async page => {
  const r = await page.locator('#stage').boundingBox();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, r };
};

const BROWSER = process.env.BROWSER || 'chromium';
const isWebKit = BROWSER === 'webkit';
// WEBGL=1 turns on software WebGL in Chromium so the 🧊 3D checks run headless (slow: CI leaves it off, and
// the test then checks the no-WebGL message instead).
const browser = await (isWebKit ? webkit : chromium).launch(!isWebKit && process.env.WEBGL ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } : {});
console.log(`Browser: ${BROWSER}`);
// A new device opens on the Playbook tab. Most tests below are about practice plans, so they
// start on the Practice tab as a returning coach would; the Playbook tests open it themselves.
const newCtx = async o => { const c = await browser.newContext(o); await c.addInitScript(() => { try { localStorage.setItem('footballPlanner.playbook', '1'); } catch (e) {} }); return c; };
// The playbook is a plan too (book: true); practice-plan checks leave it out.


for (const dev of DEVICES) {
  const D = dev.name;
  const ctx = await newCtx({ ...dev, acceptDownloads: true });
  const page = await openApp(ctx);

  await test(D, 'opens with the sample plan and no errors', async () => {
    const s = await page.evaluate(() => ({ n: db.plans.filter(p => !p.book).length, idb: !!store.idb, lines: drill.lines.length }));
    ok(s.n === 1 && s.idb && s.lines > 0, JSON.stringify(s));
    await page.screenshot({ path: path.join(out, `${D}-start.png`) });
  });

  await test(D, '💬 Ask answers from the guide (End: Screen line type)', async () => {
    // phones reach it from ⋯; wider screens also get the ? in the top bar
    const qVisible = await page.isVisible('#btnAsk');
    ok(qVisible === (dev.viewport.width >= 600), 'top-bar ? shown only on wide screens');
    await menuPick(page, 'help', 'ask');
    await page.fill('#askBody form input', 'What is the end screen line type?'); await page.press('#askBody form input', 'Enter');
    await page.waitForSelector('#askBody .hclog .msg.bot .ans');
    const a = await page.textContent('#askBody .hclog .msg.bot:last-child .ans');
    ok(/End: Screen/.test(a) && /Line types/.test(a) && /hold position/.test(a), a);
    const href = await page.getAttribute('#askBody .hclog .msg.bot:last-child .ans a', 'href');
    ok(/how-to\.html#line-types$/.test(href), href);
    await page.fill('#askBody form input', 'banana smoothie recipe'); await page.press('#askBody form input', 'Enter');
    await page.waitForFunction(() => /couldn't find/.test(document.querySelector('#askBody .hclog .msg.bot:last-child').textContent));
    await page.screenshot({ path: path.join(out, `${D}-ask.png`) });
    await page.click('#modal [data-act=closeModal]');
    ok(page.errors.length === 0, page.errors.join('; '));
  });

  await test(D, 'places a player and draws a skate line', async () => {
    const before = await page.evaluate(() => ({ o: drill.objects.length, l: drill.lines.length }));
    await pickTool(page, 'player');
    const c = await stageCenter(page);
    await page.mouse.click(c.x + 30, c.y - 40);
    await pickTool(page, 'skate');
    await page.mouse.move(c.x + 30, c.y - 40);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(c.x + 30 + i * 6, c.y - 40 + i * 3);
    await page.mouse.up();
    await pickTool(page, 'select');
    const after = await page.evaluate(() => ({ o: drill.objects.length, l: drill.lines.length }));
    ok(after.o === before.o + 1 && after.l === before.l + 1, JSON.stringify({ before, after }));
  });

  await test(D, 'undo history survives switching drills', async () => {
    const n = await page.evaluate(() => undoStack.length);
    await page.evaluate(() => { openDrill(plan.drills[1].id); openDrill(plan.drills[0].id); });
    ok(await page.evaluate(() => undoStack.length) === n && n > 0);
  });

  await test(D, 'animation plays to the end', async () => {
    await page.click('#btnPlay');
    await page.waitForFunction(() => A && A.done, null, { timeout: 15000 });
    await page.click('[data-act=animReset]');
  });

  await test(D, 'Pause stops the animation (tap or click)', async () => {
    const press = () => dev.hasTouch ? page.tap('#btnPlay') : page.click('#btnPlay');
    await page.evaluate(() => openDrill(plan.drills[1].id));
    await press();
    await page.waitForFunction(() => A && A.playing && A.t > 0.3);
    ok(await page.locator('#btnPlay').textContent() === '⏸ Pause', 'shows Pause while playing');
    await press();
    const t0 = await page.evaluate(() => ({ playing: A.playing, t: A.t, si: A.si }));
    await page.waitForTimeout(500);
    const t1 = await page.evaluate(() => ({ playing: A.playing, t: A.t, si: A.si }));
    ok(!t0.playing && t0.t === t1.t && t0.si === t1.si, JSON.stringify({ t0, t1 }));
    ok(await page.locator('#btnPlay').textContent() === '▶︎ Play', 'shows Play when paused');
    // Step ▸ playback can be paused too
    await page.click('[data-act=animReset]');
    await page.click('[data-act=animNext]');
    await page.waitForFunction(() => A && A.playing && A.t > 0.2);
    await press();
    ok(await page.evaluate(() => !A.playing), 'Step playback pauses');
    await page.click('[data-act=animReset]');
  });

  await test(D, 'setting hides running lines while playing', async () => {
    const count = () => page.evaluate(() => document.querySelectorAll('#linesLayer [data-lid]').length);
    const all = await count();
    await page.evaluate(() => { settings.animLines = 'hide'; animInit(); animDraw(); renderLines(); });
    ok(await count() === 0, 'hidden while playing');
    await page.evaluate(() => { settings.animLines = 'current'; renderLines(); });
    const cur = await count();
    ok(cur > 0 && cur < all, `only this step: ${cur} of ${all}`);
    await page.click('[data-act=animReset]');
    ok(await count() === all, 'lines come back after reset');
    await page.evaluate(() => { settings.animLines = 'all'; });
  });

  await test(D, 'highlights the player who has the ball, not after a pass', async () => {
    // Sample drill 2: the center snaps to the QB (step 1), the QB drops (step 2), passes to WR1 (step 3).
    const who = (si, t) => page.evaluate(([si, t]) => { animInit(); A.si = si; A.t = t; animDraw();
      return [...frame.hl].map(id => objName(drill.objects.find(o => o.id === id)).split(' ')[0]).sort().join(','); }, [si, t]);
    ok(await who(0, 0) === 'C1', 'the center starts with the ball: ' + await who(0, 0));
    const midPass = await page.evaluate(() => { animInit(); const st = A.steps[2], tr = st.tracks.find(x => x.l.kind === 'pass'); return tr.delay + tr.move / 2; });
    ok(await who(2, midPass) === '', 'nobody while the pass is in the air: ' + await who(2, midPass));
    ok(await who(2, 99) === 'WR1', 'WR1 after the catch: ' + await who(2, 99));
    ok(await who(0, 99) === 'QB1', 'QB1 after the snap: ' + await who(0, 99));
    ok(await page.evaluate(() => document.querySelectorAll('#objLayer .hl').length) === 1, 'one glow drawn');
    await page.screenshot({ path: path.join(out, `${D}-ball-highlight.png`) });
    // The other looks: Ring (with the pass target), Pressure, Spotlight (fades the rest), Off.
    const look = (st, si, t) => page.evaluate(([st, si, t]) => { settings.hlStyle = st; animInit(); A.si = si; A.t = t; animDraw();
      const L = document.querySelector('#objLayer .hlx'); return { st: L && L.dataset.hl, glow: document.querySelectorAll('#objLayer .hl').length,
        parts: L ? L.querySelectorAll('circle,path').length : 0, dim: document.querySelectorAll('#objLayer g[opacity=".3"]').length, hl: frame.hl.size }; }, [st, si, t]);
    // The looks need an opponent nearby: the inside run drill has the defense.
    await page.evaluate(() => { animReset(); openDrill(plan.drills[2].id); });
    for (const st of ['ring', 'pressure', 'focus']) {
      const r = await look(st, 0, 0.5);
      ok(r.st === st && r.glow === 0 && r.parts > 1, `${st} drawn instead of the glow: ` + JSON.stringify(r));
      if (st === 'focus') ok(r.dim > 0, 'spotlight fades the others');
      await page.screenshot({ path: path.join(out, `${D}-ball-highlight-${st}.png`) });
    }
    await page.evaluate(() => { animReset(); openDrill(plan.drills[1].id); });
    ok((await look('ring', 2, 99)).st === 'ring', 'ring follows the ball to WR1');
    const off = await look('off', 0, 0.5);
    ok(off.hl === 0 && off.glow === 0 && !off.st, 'off draws nothing');
    ok(await page.evaluate(() => { delete settings.hlStyle; settings.hlPuck = false; const a = hlStyle(); settings.hlPuck = true; const b = hlStyle(); delete settings.hlPuck; settings.hlStyle = 'glow'; return a + ',' + b; }) === 'off,glow', 'old on/off setting still read');
    await page.click('[data-act=animReset]');
    await page.evaluate(() => openDrill(plan.drills[0].id));
  });

  await test(D, 'saves and reloads from IndexedDB', async () => {
    const want = await page.evaluate(() => drill.objects.length);
    await page.evaluate(() => saveNow());
    await page.reload();
    await page.waitForFunction(() => typeof db !== 'undefined' && db);
    ok(await page.evaluate(() => drill.objects.length) === want);
  });

  await test(D, 'exports a plan file and re-imports it as up to date', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => ACT.exportPlan())]);
    const file = path.join(out, `${D}-plan.json`);
    await dl.saveAs(file);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    ok(data.version === 2 && data.plans.length === 1, 'file format');
    await page.setInputFiles('#fileIn', file);
    await page.waitForFunction(() => /already up to date/.test(document.querySelector('#toast').textContent));
  });

  await test(D, 'shares a drill by link and opens it elsewhere', async () => {
    const link = await page.evaluate(() => drillLink(plan.drills[1]));
    ok(link.length < 2000, 'link length ' + link.length);
    const other = await newCtx(dev);
    const p2 = await openApp(other, link);
    await p2.waitForSelector('[data-act=sharedAdd]');
    await p2.click('[data-act=sharedAdd]');
    const got = await p2.evaluate(() => ({ name: drill.name, lines: drill.lines.length, hash: location.hash }));
    ok(got.name === 'Slant-flat vs air' && got.lines === 7 && !got.hash, JSON.stringify(got));
    ok(!p2.errors.length, p2.errors.join('; '));
    await other.close();
  });

  await test(D, '＋ New plan: every template once, sections fold and stay folded, own templates can be deleted', async () => {
    const r = await page.evaluate(() => { const m = document.querySelector('#modal'), q = s => [...m.querySelectorAll(s)], had = G.db.templates, n = G.db.plans.length, was = G.plan, wasD = G.drill, fold = G.settings.planFold, ask = window.confirm;
      G.db.templates = [{ id: 'tpA', name: 'Mine <b>', drills: [clone(G.drill)] }]; ACT.newPlanMenu();
      const ids = q('.pp [data-act=newFromTpl]').map(b => b.dataset.v), want = ['tpA', ...STARTER_PLANS.map(t => t.id), ...BUILTIN_TPL.map(t => t.id)], all = ids.length === want.length && want.every(i => ids.includes(i)), order = q('.pp section').map(s => s.id).join(), more = q('.ppc h5').some(h => h.textContent === 'More');
      const wide = m.scrollWidth > m.clientWidth + 1 || q('.ppc button').some(b => b.scrollWidth > b.clientWidth + 1); q('[data-act=planFold][data-v=outline]')[0].click(); closeModal(); ACT.newPlanMenu(); const shut = q('#pp-outline > div')[0].hidden;
      window.confirm = () => true; q('[data-act=delTpl]')[0].click(); window.confirm = ask; const gone = !G.db.templates.length && !q('#pp-mine').length; q('[data-act=newFromTpl]')[0].click(); const blank = G.db.plans.length === n + 1 && G.plan !== was;
      G.db.plans.pop(); G.db.templates = had; G.settings.planFold = fold; G.plan = was; G.drill = wasD; resetEditor(); renderAll(); closeDrawer(); return [all, order, more, wide, shut, gone, blank].join('|'); });
    ok(r === 'true|pp-mine,pp-starter,pp-outline|false|false|true|true|true', r);
  });

  await test(D, 'run practice mode counts down and moves through drills', async () => {
    await page.evaluate(() => { plan.startTime = '18:00'; openDrill(plan.drills[0].id); });
    await page.evaluate(() => ACT.runStart());
    await page.click('[data-act=runToggle]');
    await page.waitForTimeout(1200);
    const clock = await page.textContent('#runClock');
    ok(/^\d+:\d\d$/.test(clock), 'clock ' + clock);
    await page.screenshot({ path: path.join(out, `${D}-run.png`) });
    await page.click('[data-act=runNext]');
    ok(await page.evaluate(() => runIdx()) === 1, 'next drill');
    await page.click('[data-act=runStop]');
    ok(await page.evaluate(() => run === null && !document.body.classList.contains('running')));
  });

  await test(D, 'saves a drill to the library and adds it to the plan', async () => {
    await page.evaluate(() => openLibSave());
    await page.click('#lsTags [data-v=Routes]');
    await page.click('[data-act=libSaveGo]');
    await page.evaluate(() => openLibrary());
    await page.click('#libTagRow [data-v=Routes]');
    const n = await page.evaluate(() => plan.drills.length);
    await page.click('.libitem [data-act=libAdd]');
    ok(await page.evaluate(() => plan.drills.length) === n + 1);
  });

  await test(D, 'roster names show on players', async () => {
    await page.evaluate(() => { settings.roster.A = parseRoster('A', '17 Jake Smith\n4 Ava Lee'); settings.labelMode = 'jerseyName'; ACT.assignRoster(); });
    const labels = await page.evaluate(() => drill.objects.filter(o => o.type === 'player' && o.team === 'A').map(innerLabel));
    ok(labels.includes('17'), labels.join(','));
    ok(!(await page.evaluate(() => JSON.stringify(packDrill(drill)))).includes('Jake'), 'names leaked into share link');
  });

  if (dev.hasTouch && !isWebKit) { // two-finger touch needs Chromium's DevTools protocol
    await test(D, 'pinch zooms without placing anything', async () => {
      await page.evaluate(() => ACT.tool({ dataset: { v: 'cone' } }));
      const n = await page.evaluate(() => drill.objects.length);
      const c = await stageCenter(page);
      const cdp = await ctx.newCDPSession(page);
      const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, i) => ({ x: p[0], y: p[1], id: i })) });
      await T('touchStart', [[c.x, c.y - 20]]);
      await T('touchStart', [[c.x, c.y - 20], [c.x, c.y + 20]]);
      for (let i = 1; i <= 8; i++) await T('touchMove', [[c.x, c.y - 20 - i * 10], [c.x, c.y + 20 + i * 10]]);
      await T('touchEnd', []);
      const z = await page.evaluate(() => ({ s: zoom && zoom.s, n: drill.objects.length }));
      ok(z.s > 2 && z.n === n, JSON.stringify(z));
      await page.click('#zoomBtn');
      await page.evaluate(() => ACT.tool({ dataset: { v: 'select' } }));
    });
  }

  await test(D, 'left-end half view', async () => {
    await page.evaluate(() => { ACT.view({ dataset: { v: 'half' } }); ACT.flipEnd(); });
    const v = await page.evaluate(() => ({ view: drill.view, vb: board.getAttribute('viewBox') }));
    ok(v.view === 'halfL', JSON.stringify(v));
    await page.screenshot({ path: path.join(out, `${D}-left-half.png`) });
  });

  await test(D, 'goalposts, markers, football gear and field styles (depth grid follows the ball)', async () => {
    const r = await page.evaluate(() => {
      ACT.view({ dataset: { v: 'full' } }); const n0 = drill.objects.length;
      const place = (t, x, y) => { const o = makeObj(t, { x, y }); drill.objects.push(o); return o; };
      const g = place('net', 150, 40); const m = place('net', 60, 40);
      place('disc', 90, 30); place('pole', 95, 30); for (const k of ['dummy', 'bag', 'sled', 'ladder', 'hurdle']) { gearKind = k; place('gear', 80 + Object.keys(drill.objects).length % 7 * 9, 70); }
      renderObjects();
      const types = drill.objects.slice(n0).map(o => o.type).join(',');
      const shown = ['net', 'disc', 'pole', 'dummy', 'bag', 'sled', 'ladder', 'hurdle'].every(t => drill.objects.some(o => o.type === t && document.querySelector(`#objLayer [data-oid="${o.id}"]`)));
      const styles = Object.keys(FIELD_STYLES).map(k => { ACT.rinkStyle({ dataset: { v: k } }); return settings.field === k && !!document.querySelector('#rinkLayer rect'); });
      // Coach depth grid: the line of scrimmage sits on the ball and follows it when the ball moves.
      ACT.rinkStyle({ dataset: { v: 'depth' } });
      let ball = drill.objects.find(o => o.type === 'puck'); if (!ball) ball = place('puck', 120, 40);
      const losX = () => { const t = [...document.querySelectorAll('#rinkLayer text')].find(e => e.textContent === 'LOS'); return t && +t.parentNode.getAttribute('transform').match(/translate\(([\d.]+)/)[1]; };
      const los1 = losX(); ball.x += 10; refresh(); const los2 = losX(), ball2 = ball.x; ball.x -= 10; refresh();
      const tags = [...document.querySelectorAll('#rinkLayer text')].filter(e => /^[+−]\d+$/.test(e.textContent)).length;
      ACT.rinkStyle({ dataset: { v: 'chalk' } }); const ink = drill.lines.length ? [...document.querySelectorAll('#linesLayer path')].some(p => p.getAttribute('stroke') === '#f8fafc') : true;
      ACT.rinkStyle({ dataset: { v: 'stripes' } });
      return { types, shown, styles, rot: [g.rot, m.rot], depth: Math.abs(los2 - ball2) < .2 && Math.abs(los1 - (ball2 - 10)) < .2 && tags >= 6, ink };
    });
    ok(r.types === 'net,net,disc,pole,dummy,bag,sled,ladder,hurdle' && r.shown && r.styles.every(Boolean) && r.styles.length === 8 && r.rot[0] === 180 && r.rot[1] === 0 && r.depth && r.ink, JSON.stringify(r));
    await page.screenshot({ path: path.join(out, `${D}-equipment.png`) });
  });

  await test(D, 'captions, line timing and stations', async () => {
    await page.evaluate(() => { openDrill(plan.drills[1].id); drill.captions = { 1: 'Shotgun snap', 2: 'Slant and flat' }; const l = drill.lines.find(x => x.kind === 'pass'); l.delay = 1; l.speed = 1.5; drill.stations.n = 3; refresh(); renderRink(); });
    await page.click('[data-act=animNext]');
    await page.waitForFunction(() => document.querySelector('#capView').textContent.includes('Shotgun snap'));
    const t = await page.evaluate(() => A.steps.flatMap(st => st.tracks.map(x => x.delay)));
    ok(t.includes(1), 'delay ' + t);
    ok(await page.evaluate(() => drillSVG(drill, 'tt', 0).includes('Station 2')), 'station labels');
    await page.evaluate(() => { animReset(); drill.stations.n = 0; renderRink(); });
  });

  await test(D, 'print layouts render', async () => {
    await page.evaluate(() => { window.print = () => {}; });
    for (const m of ['full', 'sheet', 'bench']) {
      await page.evaluate(m => doPrint(m), m);
      ok(await page.evaluate(() => document.querySelector('#printArea').innerHTML.length > 500), m);
    }
  });

  await test(D, '📄 Practice as PDF and station rotation chart', async () => {
    const r = await page.evaluate(async () => { openDrill(plan.drills[0].id); drill.minutes = 24; renderAll(); document.querySelector('#stnBox [data-act=stnN][data-v="3"]').click();
      const rows = document.querySelectorAll('#stnChart tbody tr').length, every = drill.stations.every; const cv = await planPDFCanvases(); const head = await pdfFromCanvases(cv).slice(0, 5).text();
      drill.stations.n = 0; renderAll(); return { rows, every, n: cv.length, head }; });
    ok(r.rows === 3 && r.every === 8 && r.n === 1 && r.head === '%PDF-', JSON.stringify(r));
    ok(page.errors.length === 0, page.errors.join('; '));
  });

  await test(D, 'attendance, groups and templates', async () => {
    await page.evaluate(() => { plan.absent = [settings.roster.A[1].id]; makeGroups(2); closeModal(); });
    ok(await page.evaluate(() => plan.groups.length === 2 && !plan.groups.flat().includes(plan.absent[0])), 'groups');
    const n = await page.evaluate(() => db.plans.filter(p => !p.book).length);
    await page.evaluate(() => newFromTpl('b60'));
    ok(await page.evaluate(n => db.plans.filter(p => !p.book).length === n + 1 && sumMin(plan) === 60, n), 'template');
  });

  await test(D, 'plan version history restores', async () => {
    await page.evaluate(async () => { drill.name = 'Before'; touch(); forceHist.add(plan.id); await saveNow(); drill.name = 'After'; touch(); forceHist.add(plan.id); await saveNow(); });
    const h = await page.evaluate(() => store.get('hist:' + plan.id).then(h => h.map(v => v.t)));
    ok(h.length >= 2, 'versions ' + h.length);
    await page.evaluate(t => histPick(t, false), h[h.length - 2]);
    ok(await page.evaluate(() => drill.name) === 'Before');
  });

  await test(D, 'Short side and Long side fill the screen in Half view', async () => {
    await page.evaluate(() => { const p = db.plans.find(p => p.sample && !p.book) || db.plans.find(p => p.drills.length > 1 && p.drills[1].lines.length); openPlan(p.id); openDrill(plan.drills[1].id); });
    for (const v of ['short', 'long']) {
      await page.click(`#camSeg [data-v=${v}]`); await page.waitForTimeout(150);
      const f = await page.evaluate(() => { const s = stage.getBoundingClientRect(), r = document.querySelector('#viewFitR').getBoundingClientRect();
        return { w: r.width / s.width, h: r.height / s.height, inside: r.left >= s.left - 1 && r.right <= s.right + 1 && r.top >= s.top - 1 && r.bottom <= s.bottom + 1 }; });
      ok(f.inside && Math.max(f.w, f.h) > 0.85, `${v}: ${JSON.stringify(f)}`);
    }
    await page.click('#camSeg [data-v=flat]');
  });

  await test(D, '🧊 3D: Lifelike and Simple football players', async () => {
    await page.evaluate(() => { const x = FP_PACK.find(e => e.id === 'pp-slantflat'), d = JSON.parse(JSON.stringify(x.drill)); d.id = 'f3d'; plan.drills.push(d); openDrill('f3d'); });
    await page.evaluate(() => { const b = document.querySelector('#camSeg [data-v="3d"]'); b.scrollIntoView(); b.click(); });
    // three.js loads on demand; a browser with no WebGL falls back to Flat with a message
    await page.waitForFunction(() => (cam === '3d' && window.V3 && V3.R && V3.objs.size) || (cam === 'flat' && /3D/.test(document.querySelector('#toast').textContent)), null, { timeout: 20000 });
    // With WebGL on, falling back to Flat means 3D crashed, not that the browser lacks it.
    if (process.env.WEBGL && !isWebKit) ok(await page.evaluate(() => cam === '3d'), '3D opened: ' + await page.evaluate(() => document.querySelector('#toast').textContent));
    if (await page.evaluate(() => cam === '3d')) {
      // 🧍 Lifelike is the default look and loads its model; the button switches to Simple and back.
      await page.waitForFunction(() => V3.ath || V3.athFailed, null, { timeout: 20000 });
      const look = () => page.evaluate(() => ({ ath: !!V3.ath, body: [...V3.objs.values()].filter(e => e.ath).length, bar: document.querySelector('#v3bar').textContent }));
      await page.waitForFunction(() => [...V3.objs.values()].some(e => e.ath), null, { timeout: 20000 });
      const l1 = await look(); ok(l1.ath && l1.body >= 5 && /Lifelike/.test(l1.bar), JSON.stringify(l1));
      await page.evaluate(() => document.querySelector('#v3bar [data-act=v3look]').click());
      await page.waitForFunction(() => ![...V3.objs.values()].some(e => e.ath), null, { timeout: 20000 }); ok(/Simple/.test((await look()).bar), 'Simple look');
      await page.evaluate(() => document.querySelector('#v3bar [data-act=v3look]').click());
      await page.waitForFunction(() => [...V3.objs.values()].some(e => e.ath), null, { timeout: 20000 });
      await page.screenshot({ path: path.join(out, `${D}-3d.png`) });
      await page.evaluate(() => document.querySelector('#camSeg [data-v=flat]').click());
    }
    ok(await page.evaluate(() => cam === 'flat'), 'back to Flat');
    ok(page.errors.length === 0, page.errors.join('; '));
    await page.evaluate(() => { plan.drills = plan.drills.filter(d => d.id !== 'f3d'); openDrill(plan.drills[0].id); });
  });

  await test(D, 'double-click a text box to type in place', async () => {
    await page.evaluate(() => { const o = makeObj('text', { x: 150, y: 20 }); o.text = 'Old'; drill.objects.push(o); G_textId = o.id; refresh(); });
    const box = await page.locator(`#objLayer [data-oid="${await page.evaluate(() => G_textId)}"]`).boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    if (dev.hasTouch) { await page.touchscreen.tap(x, y); await page.touchscreen.tap(x, y); } else await page.mouse.dblclick(x, y);
    await page.waitForSelector('input.tedit');
    await page.fill('input.tedit', 'Breakout');
    await page.press('input.tedit', 'Enter');
    ok(await page.evaluate(() => drill.objects.find(o => o.id === G_textId).text) === 'Breakout', 'text changed');
    ok(!(await page.$('input.tedit')), 'editor closed');
    await page.evaluate(() => undo());
    ok(await page.evaluate(() => drill.objects.find(o => o.id === G_textId).text) === 'Old', 'one undo step');
    await page.evaluate(() => { drill.objects = drill.objects.filter(o => o.id !== G_textId); refresh(); });
  });

  await test(D, 'Lines button in the play bar hides lines while playing', async () => {
    ok(await page.evaluate(() => drill.lines.length) > 0, 'drill has lines');
    await page.click('#btnLines');
    ok(await page.evaluate(() => settings.animLines) === 'hide' && !(await page.evaluate(() => btnLines.classList.contains('on'))), 'off');
    await page.evaluate(() => { animInit(); animDraw(); renderLines(); });
    ok(await page.evaluate(() => document.querySelectorAll('#linesLayer [data-lid]').length) === 0, 'hidden while playing');
    await page.click('#btnLines');
    ok(await page.evaluate(() => settings.animLines) === 'all', 'back on');
    await page.click('[data-act=animReset]');
  });

  await test(D, '🛟 Safety & terms: two taps from the rink or field, with "not affiliated" and the Terms link', async () => {
    await page.click('#btnMore'); await page.click('#menu [data-act=safety]');
    const w = await page.locator('.sfty').innerText();
    ok(/affiliated/i.test(w) && /ideas, not instructions/.test(w) && /medical advice/.test(w), w);
    ok(await page.locator('.sfty a[href="https://centerlinesports.app/terms/#safety"]').count() === 1, 'links to the safety part of the Terms');
    await page.click('#modal [data-act=closeModal]');
  });

  await test(D, '⋯ menu groups, ⚙︎ Settings in six tabs, Clear drill in the Plans panel', async () => {
    await page.click('#btnMore');
    const rows = await page.$$eval('#menu > button, #menu .mset > button', bs => bs.filter(b => b.offsetParent).map(b => b.dataset.act + (b.dataset.v ? ':' + b.dataset.v : '')));
    const wide = (await page.viewportSize()).width >= 600;
    ok(JSON.stringify(rows) === JSON.stringify(['runStart', 'bench', 'library', 'team', 'menuSub:ai', 'menuSub:dl', 'menuSub:share', 'menuSub:backup', ...(wide ? [] : ['settings']), 'levelPick', 'menuSub:help', 'safety']), 'menu rows: ' + rows);
    const fits = await page.evaluate(() => { const r = document.querySelector('#menu').getBoundingClientRect(); return r.bottom <= innerHeight; });
    ok(fits, 'menu fits on screen');
    await page.click('#menu [data-act=menuSub][data-v=dl]');
    const sub = await page.$$eval('#menu [data-act], #menuFly [data-act]', bs => bs.filter(b => b.offsetParent).map(b => b.dataset.act));
    ok(['planPdf', 'img', 'pdf', 'video', 'print'].every(a => sub.includes(a)), 'Download & print items: ' + sub);
    ok(wide ? sub.includes('menuSub') : sub.includes('menuBack'), wide ? 'flies out beside the menu' : 'opens in place with Back');
    await page.keyboard.press('Escape');
    ok(!(await page.evaluate(() => document.querySelector('#menu').classList.contains('show') || !!document.querySelector('#menuFly'))), 'Esc closes it');
    ok(await page.isVisible('#btnSettings') === wide, '⚙︎ button only from 600px up');
    await page.evaluate(() => openSettings('center'));
    const tabs = await page.$$eval('.stabs button', bs => bs.map(b => b.dataset.v));
    ok(JSON.stringify(tabs) === JSON.stringify(['teams', 'rink', 'play', 'data', 'ai', 'lock']), 'tabs ' + tabs);
    ok(await page.evaluate(() => document.querySelector('.stabs .on').dataset.v === 'rink' && !!document.querySelector('.pane.on #centerTiles')), 'old Center tab opens Look');
    await playbackFolds(page, ok);
    await page.evaluate(() => { closeModal(); openSettings('sync'); });
    ok(await page.evaluate(() => document.querySelector('.stabs .on').dataset.v === 'data' && !!document.querySelector('.pane.on #syncBox')), 'old Sync tab opens Data & sync');
    await page.evaluate(() => closeModal());
    ok(await page.evaluate(() => !!document.querySelector('#drawer [data-act=clearDrill]')), 'Clear drill in This drill');
    const dt = await page.evaluate(() => { sideGo('plan'); planEdit(true); const r = document.querySelector('#pStart').getBoundingClientRect(), d = document.querySelector('#drawerBody').getBoundingClientRect(); return r.width > 0 ? r.right <= d.right + 1 : true; });
    ok(dt, 'Start time box is not cut off'); await page.evaluate(() => planEdit(false));
  });

  await test(D, 'Plans panel: one screen at a time, calendar', async () => { await sidePanel(page, ok); });
  await test(D, 'Playbook plays from a practice: From the Playbook, categories, Select all, pace', async () => { await playsFromPractice(page, ok); });

  await test(D, 'Plans panel: plan ⋯ menu, drag ⋮⋮ to reorder drills, minutes − / ＋', async () => {
    if (!(await page.evaluate(() => matchMedia('(min-width:1100px)').matches || document.querySelector('#drawer').classList.contains('open')))) { await page.click('#btnMenu'); await page.waitForTimeout(350); }
    const names = () => page.evaluate(() => plan.drills.map(d => d.name));
    const start = await names();
    ok(start.length >= 2, 'plan has two drills');
    await page.locator('#drillList').scrollIntoViewIfNeeded();
    const g = await page.locator('#drillList .grip').first().boundingBox(), last = await page.locator('#drillList .ditem').last().boundingBox();
    await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await page.mouse.down();
    await page.mouse.move(g.x + 4, last.y + last.height - 2, { steps: 6 }); await page.mouse.up();
    const moved = await names();
    ok(moved[moved.length - 1] === start[0], 'dragged the first drill to the end: ' + moved);
    await page.evaluate(() => { const d = plan.drills.pop(); plan.drills.unshift(d); renderDrillList(); }); // put it back
    await page.waitForTimeout(450); // the list ignores clicks just after a drag
    await page.click('#drillList .ditem.on .goin'); // its › opens the drill's screen
    const m0 = await page.evaluate(() => drill.minutes);
    await page.click('#drawer [data-act=minStep][data-v="1"]');
    ok(await page.evaluate(() => drill.minutes) === m0 + 1, 'minutes +1');
    await page.click('#drawer [data-act=minStep][data-v="-1"]');
    await page.click('#sideNav .bk');
    await page.click('#btnPlanMenu');
    const acts = await page.$$eval('#menu [data-act]', bs => bs.map(b => b.dataset.act));
    ok(JSON.stringify(acts) === JSON.stringify(['sendTeam', 'sharePlan', 'dupPlan', 'saveTpl', 'history', 'revOpen', 'delPlan']), 'plan menu: ' + acts);
    await page.click('#btnPlanMenu'); ok(!(await page.$eval('#menu', m => m.classList.contains('show'))), 'tap ⋯ again closes it');
    if (await page.isVisible('#btnCloseDrawer')) await page.click('#btnCloseDrawer');
  });

  if (D === 'Mac') await test(D, 'Plans panel hides and shows (button, ⌘\\, remembered, auto-hide)', async () => {
    const w = () => page.$eval('#drawer', d => d.offsetWidth);
    ok(await w() > 200 && !(await page.isVisible('#btnShow')), 'shown at first');
    const before = await page.$eval('#stage', s => s.offsetWidth);
    await page.click('#btnSide'); await page.waitForTimeout(100);
    ok(await w() === 0 && await page.isVisible('#btnShow'), 'hidden, show button at the top left');
    ok(await page.$eval('#stage', s => s.offsetWidth) > before + 200, 'the drawing area grows');
    await page.reload(); await page.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0); await page.evaluate(() => document.querySelector('#splash')?.remove());
    ok(await w() === 0, 'still hidden after reload');
    await page.keyboard.press('Meta+Backslash'); await page.waitForTimeout(100);
    ok(await w() > 200, '⌘\\ shows it again');
    await page.evaluate(() => { settings.plansPanel = 'auto'; applyPanel(); });
    const right = () => page.$eval('#drawer', d => d.getBoundingClientRect().right);
    await page.waitForTimeout(300); ok(await right() <= 0, 'auto-hide: tucked away');
    await page.mouse.move(600, 400); await page.mouse.move(3, 400); await page.waitForTimeout(300);
    ok(await right() > 200, 'slides out at the left edge');
    await page.mouse.move(700, 400); await page.mouse.move(900, 420); await page.waitForTimeout(700);
    ok(await right() <= 0, 'tucks away after moving off');
    await page.evaluate(() => { settings.plansPanel = 'button'; saveSettings(); applyPanel(); });
  });

  await test(D, 'Erase drawing asks first', async () => {
    let asked = '';
    page.removeAllListeners('dialog'); page.on('dialog', d => { asked = d.message(); d.dismiss(); });
    await page.evaluate(() => ACT.eraseLines());
    ok(/Erase everything/.test(asked), 'confirm shown: ' + asked);
    ok(await page.evaluate(() => drill.objects.length + drill.lines.length) > 0, 'Cancel keeps the drawing');
    page.removeAllListeners('dialog'); page.on('dialog', d => d.accept());
  });

  await test(D, '📲 Add to Home Screen: device buttons and ▶ Watch how', async () => { await installGuide(page, ok); });
  await test(D, '👆 Double-click a player opens ⋯ More, with the number to type', async () => {
    await playerMore(page, dev.hasTouch, ok);
    ok(page.errors.length === 0, page.errors.join('; '));
  });

  await test(D, '╱ Line / Free: straight by drag or two taps, freehand as before', async () => {
    await lineShape(page, ok);
    ok(page.errors.length === 0, page.errors.join('; '));
  });

  await test(D, '━ Line width: the next line, a selected line, undo, and the bar still fits', async () => {
    await lineWidth(page, ok);
    ok(page.errors.length === 0, page.errors.join('; '));
  });

  await test(D, '🔎 Long Plans list: upcoming, stars, months, search, keys; a short list stays plain', async () => {
    await longList(page, ok, { touch: D !== 'Mac' });
    await page.waitForTimeout(400); // let the save finish
  });

  await test(D, 'Reset the sample plan', async () => {
    const before = await page.evaluate(() => db.plans.filter(p => !p.book).length);
    const had = await page.evaluate(() => { const p = db.plans.find(p => p.sample) || db.plans.find(p => p.name === 'Sample practice'); if (p) { p.drills[0].name = 'Changed'; p.drills.pop(); } return !!p; });
    await page.evaluate(() => ACT.resetSample());
    const s = await page.evaluate(() => ({ n: db.plans.filter(p => !p.book).length, names: plan.drills.map(d => d.name), cur: plan.name }));
    ok(s.n === before + (had ? 0 : 1) && s.cur === 'Sample practice' && s.names.length === 3 && s.names[0] !== 'Changed', JSON.stringify(s));
  });

  await test(D, 'How to use opens the full guide', async () => {
        const [tab] = await Promise.all([page.context().waitForEvent('page'), page.evaluate(() => ACT.help())]);
    await tab.waitForLoadState();
    ok(/how-to\.html$/.test(tab.url()) && await tab.locator('[id="9-animation"]').count() === 1, tab.url());
    await tab.close();
  });

  await test(D, '◀ Back (Android back button) closes the window or menu on top, not the app', async () => {
    const url = page.url(), guarded = () => page.waitForFunction(() => !!(history.state && history.state.clsBack));
    const shown = s => page.evaluate(s => document.querySelector(s).classList.contains('show'), s);
    await page.evaluate(() => closeModal());
    await page.evaluate(() => ACT.whatsNew()); await guarded();
    await page.evaluate(() => history.back());
    await page.waitForFunction(() => !document.querySelector('#modal').classList.contains('show'));
    ok(page.url() === url, 'still in the app');
    // The ⋯ menu with a window over it: Back closes the window first, then the menu.
    await page.click('#btnMore'); await guarded();
    await page.evaluate(() => ACT.whatsNew());
    await page.evaluate(() => history.back());
    await page.waitForFunction(() => !document.querySelector('#modal').classList.contains('show'));
    if (await shown('#menu')) {
      await guarded(); await page.evaluate(() => history.back());
      await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('show'));
    }
    // Closed another way (✕, Escape): the extra history entry comes off, so Back leaves the app as before.
    await page.evaluate(() => ACT.whatsNew()); await guarded();
    await page.evaluate(() => closeModal());
    await page.waitForFunction(() => !(history.state && history.state.clsBack));
    ok(page.url() === url && !(await shown('#modal')) && !(await shown('#menu')), 'all closed, same page');
  });

  if (dev === DEVICES[0]) await test(D, 'can be installed on Android: manifest has 192 and 512 icons, a maskable icon, start page and id', async () => {
    const m = await page.evaluate(async u => { const r = await fetch(u); const j = await r.json();
      const img = async s => { const i = new Image(); i.src = new URL(s, u); await i.decode(); return i.naturalWidth + 'x' + i.naturalHeight; };
      return { ...j, real: await Promise.all(j.icons.map(i => img(i.src))) }; }, MANIFEST);
    const has = (sz, p) => m.icons.some((i, k) => i.sizes === sz && m.real[k] === sz && (i.purpose || 'any').split(' ').includes(p));
    ok(has('192x192', 'any') && has('512x512', 'any') && has('512x512', 'maskable'), JSON.stringify(m.icons) + m.real);
    ok(m.start_url && m.id && m.display === 'standalone' && (m.short_name || m.name), JSON.stringify(m));
  });

  await test(D, 'version shows in the bottom bar where it fits and opens What\'s new', async () => {
    await page.evaluate(() => closeModal());
    const v = await page.evaluate(() => { const e = document.querySelector('#animBar .ab.ver'), bar = document.querySelector('#animBar');
      return { has: !!e, text: e && e.textContent, shown: !!e && !e.hidden, overflow: bar.scrollWidth > bar.clientWidth + 1, ver: APP_VERSION }; });
    ok(v.has && v.text === 'v' + v.ver, JSON.stringify(v));
    if (D === 'Mac') ok(v.shown, 'shown on Mac');
    if (v.shown) ok(!v.overflow, 'never pushes the bar into scrolling');
    if (dev.phone) ok(!v.shown, 'hidden on phones');
    await page.evaluate(() => ACT.whatsNew());
    ok(await page.locator('#modal h3', { hasText: "What's new" }).count() === 1 && (await page.locator('#modal').innerText()).includes(v.ver), 'What\'s new opens');
    await page.evaluate(() => closeModal());
  });

  await test(D, '✨ Describe a drill: key setup, AI draft, Keep / Change / Discard (AI mocked)', async () => {
    await page.evaluate(() => closeModal());
    const drillJSON = { name: '2-on-0 from the corners', minutes: 10, view: 'full', notes: 'Pass tape to tape.\\nShoot far side.',
      objects: [{ id: 'F1', type: 'player', role: 'WR', team: 'A', num: 1, x: 14, y: 14 }, { id: 'F2', type: 'player', role: 'WR', team: 'A', num: 2, x: 14, y: 71 },
        { id: 'G1', type: 'player', role: 'S', team: 'B', num: 1, x: 185.5, y: 42.5 }, { id: 'zz', type: 'spaceship', x: 5, y: 5 }, { id: 'c1', type: 'cone', x: 999, y: -40 }],
      lines: [{ kind: 'carry', step: 1, by: 'F1', points: [[20, 20], [75, 13]] }, { kind: 'skate', step: 1, by: 'F2', points: [[14, 71], [75, 71]] },
        { kind: 'pass', step: 2, by: 'F1', to: 'F2', points: [[70, 10], [100, 100]] }, { kind: 'skate', step: 2, by: 'F2', points: [[75, 71], [110, 62]] },
        { kind: 'shot', step: 3, by: 'F2', points: [[110, 62], [188, 42]] }, { kind: 'warp', step: 1, points: [[0, 0], [1, 1]] }],
      captions: { 1: 'Up the boards', 2: 'Pass across', 3: 'Shoot' } };
    // The AI service is stubbed in the page (fetch), so no request leaves the test in any browser engine.
    await page.evaluate(reply => { window.__aiSent = []; window.__aiReply = { status: 200, body: reply }; const real = window.fetch;
      window.fetch = async (url, init) => { if (!/^https:\/\/api\.anthropic\.com\//.test(String(url))) return real(url, init);
        window.__aiSent.push({ b: JSON.parse(init.body), h: init.headers });
        return new Response(JSON.stringify(window.__aiReply.body), { status: window.__aiReply.status, headers: { 'content-type': 'application/json' } }); }; },
      { type: 'message', role: 'assistant', stop_reason: 'end_turn', content: [{ type: 'text', text: '```json\n' + JSON.stringify(drillJSON) + '\n```' }] });
    const sentNow = () => page.evaluate(() => window.__aiSent);
    // No key yet: the menu item explains the feature and offers setup
    await menuPick(page, 'ai', 'aiOpen');
    ok(await page.locator('#modal', { hasText: 'your own AI key' }).count() === 1, 'setup explainer');
    await page.click('#modal [data-act=aiSettings]');
    ok(await page.isVisible('#aiBox [data-act=aiKeyPaste]') && await page.getAttribute('#aiBox a.btn', 'href') === 'https://platform.claude.com/settings/keys', 'Get a key + Paste key');
    await page.evaluate(() => { document.querySelector('.aiman').open = true; });
    await page.fill('#aiKeyIn', 'sk-ant-api03-test-0123456789abcdef'); await page.click('[data-act=aiKeySave]');
    await page.waitForSelector('#aiKeyMsg.ok');
    ok(/Ready/.test(await page.textContent('#aiKeyMsg')), 'key checked');
    await page.evaluate(() => closeModal());
    // Describe → draft after the open drill, joined to players, clamped, cleaned
    const before = await page.evaluate(() => ({ n: plan.drills.length, i: plan.drills.indexOf(drill) }));
    await page.evaluate(() => ACT.aiOpen());
    await page.fill('#aiText', '2 on 0 from opposite corners, pass down the ice, shoot on the goalie');
    await page.click('#aiGo');
    await page.waitForFunction(() => drill.ai && !document.querySelector('#aiDraft').hidden);
    const d = await page.evaluate(() => { const by = id => drill.objects.find(o => o.id === id);
      const L = drill.lines.map(l => ({ k: l.kind, s: l.step, a: l.actor && by(l.actor) ? by(l.actor).role + by(l.actor).num : null, p0: l.points[0], p1: l.points[l.points.length - 1] }));
      return { name: drill.name, idx: plan.drills.indexOf(drill), n: plan.drills.length, types: drill.objects.map(o => o.type).sort().join(','), cone: drill.objects.find(o => o.type === 'cone'), L, cap: drill.captions[2] }; });
    ok(d.name === '2-on-0 from the corners' && d.n === before.n + 1 && d.idx === before.i + 1, JSON.stringify(d));
    ok(!/spaceship/.test(d.types) && /puck/.test(d.types) && d.L.length === 5, 'unknown types dropped, puck added: ' + d.types);
    ok(d.cone.x <= 200 && d.cone.y >= 0, 'clamped to the surface');
    ok(d.L[0].a === 'WR1' && d.L[0].p0.x === 14 && d.L[0].p0.y === 14, 'carry starts at F1: ' + JSON.stringify(d.L[0]));
    const pass = d.L.find(l => l.k === 'pass');
    ok(pass.p0.x === 75 && pass.p0.y === 13 && pass.p1.x === 110 && pass.p1.y === 62, 'pass from F1 to where F2 ends: ' + JSON.stringify(pass));
    ok(d.cap === 'Pass across', 'captions');
    let sent = await sentNow(); const req = sent[sent.length - 1];
    ok(req.h['x-api-key'] === 'sk-ant-api03-test-0123456789abcdef' && req.h['anthropic-dangerous-direct-browser-access'] === 'true' && /two lines|opposite corners/.test(req.b.messages[0].content), 'request');
    await page.screenshot({ path: path.join(out, `${D}-ai-draft.png`) });
    // Change… sends the current drill back with the request
    await page.click('#aiDraft [data-act=aiChange]'); await page.fill('#aiText', 'make it 3 on 0'); await page.click('#aiGo');
    await page.waitForFunction(() => !document.querySelector('#modal').classList.contains('show'));
    sent = await sentNow();
    ok(/Here is the current drill/.test(sent[sent.length - 1].b.messages[0].content) && /make it 3 on 0/.test(sent[sent.length - 1].b.messages[0].content), 'change request');
    ok(await page.evaluate(n => plan.drills.length === n, before.n + 1), 'change replaces the draft');
    // Discard removes it; a second draft can be kept
    await page.evaluate(() => animReset());
    await page.click('#aiDraft [data-act=aiDiscard]');
    ok(await page.evaluate(n => plan.drills.length === n && document.querySelector('#aiDraft').hidden, before.n), 'discarded');
    await page.evaluate(() => ACT.aiOpen()); await page.click('#aiGo');
    await page.waitForFunction(() => drill.ai);
    await page.evaluate(() => animReset());
    await page.click('#aiDraft [data-act=aiKeep]');
    ok(await page.evaluate(() => !drill.ai && document.querySelector('#aiDraft').hidden), 'kept');
    // The key stays on this device only
    ok(await page.evaluate(() => !JSON.stringify(db).includes('sk-ant-api03')), 'key not in saved plans/exports');
    // Bad key → plain message
    await page.evaluate(() => { window.__aiReply = { status: 401, body: { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } } }; });
    await page.evaluate(() => ACT.aiOpen()); await page.click('#aiGo');
    await page.waitForSelector('#aiStatus.err');
    ok(/not accepted/.test(await page.textContent('#aiStatus')), 'bad key message');
    await page.evaluate(() => closeModal());
    await page.evaluate(() => localStorage.removeItem(AI_KEY));
  });

  await test(D, '✨ Change any drill, Easier / Harder / age, Plan a practice, Photo of a sketch (AI mocked)', async () => {
    await page.evaluate(() => closeModal());
    const drillJSON = { name: 'AI change', minutes: 12, view: 'full', notes: 'Point one',
      objects: [{ id: 'WR1', type: 'player', role: 'WR', team: 'A', num: 1, x: 20, y: 20 }, { id: 'LB1', type: 'player', role: 'LB', team: 'A', num: 1, x: 60, y: 60 }],
      lines: [{ kind: 'skate', step: 1, by: 'WR1', points: [[20, 20], [90, 30]] }, { kind: 'pass', step: 2, by: 'WR1', to: 'LB1', points: [[90, 30], [60, 60]] }], captions: { 1: 'Go' } };
    const planJSON = { name: 'U12 breakouts', drills: [
      { name: 'Warm-up', minutes: 10, view: 'full', notes: 'Knees bent\nHeads up', draw: 'Lines in each corner skate the length of the rink.' },
      { name: 'Breakout 1', minutes: 15, view: 'half', notes: 'D to W', draw: 'D starts behind the net, passes to the winger on the wall.' },
      { name: 'Broken drill', minutes: 15, view: 'full', notes: 'Talk', draw: 'BREAK' },
      { name: 'Scrimmage', minutes: 20, view: 'full', notes: 'Have fun', draw: 'Two teams play.' }] };
    await page.evaluate(([dj, pj]) => { window.__aiSent = []; const real = window.fetch;
      const reply = o => new Response(JSON.stringify({ type: 'message', role: 'assistant', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(o) }] }), { status: 200, headers: { 'content-type': 'application/json' } });
      window.fetch = async (url, init) => { if (!/^https:\/\/api\.anthropic\.com\//.test(String(url))) return real(url, init);
        const b = JSON.parse(init.body); window.__aiSent.push(b); const u = JSON.stringify(b.messages[0].content);
        if (/You plan/.test(b.system)) return reply(pj);
        if (/BREAK/.test(u)) return new Response('{"type":"error","error":{"message":"overloaded"}}', { status: 529 });
        return reply(dj); };
      localStorage.setItem(AI_KEY, JSON.stringify({ provider: 'claude', keys: { claude: 'sk-ant-api03-test-0123456789abcdef' } })); }, [drillJSON, planJSON]);
    const last = () => page.evaluate(() => window.__aiSent[window.__aiSent.length - 1]);
    // Change an ordinary drill: a player with a roster name keeps it, Put back restores it
    const orig = await page.evaluate(() => { const d = newDrill('Mine'); d.objects.push({ id: 'p1', type: 'player', role: 'WR', team: 'A', num: 1, x: 30, y: 30, pname: 'Sam' });
      plan.drills.push(d); openDrill(d.id); return { n: plan.drills.length, json: JSON.stringify(d) }; });
    await page.evaluate(() => ACT.aiChange());
    ok(await page.locator('#modal h3', { hasText: 'Change this drill' }).count() === 1 && await page.isVisible('.aiquick'), 'change window with one-tap buttons');
    await page.fill('#aiText', 'add a defenseman'); await page.click('#aiGo');
    await page.waitForFunction(() => drill.ai && !document.querySelector('#aiDraft').hidden);
    let r = await last(); ok(/Here is the current drill/.test(r.messages[0].content) && /"id":"WR1"/.test(r.messages[0].content) && /add a defenseman/.test(r.messages[0].content), 'sends the drill + instruction');
    ok(!/Sam/.test(r.messages[0].content), 'no roster names sent');
    let st = await page.evaluate(() => ({ n: plan.drills.length, name: drill.name, sam: drill.objects.find(o => o.role === 'WR').pname, bar: document.querySelector('#aiDraft').textContent }));
    ok(st.n === orig.n && st.name === 'AI change' && st.sam === 'Sam' && /Put back/.test(st.bar), 'changed in place, roster kept: ' + JSON.stringify(st));
    await page.evaluate(() => animReset());
    await page.click('#aiDraft [data-act=aiDiscard]');
    ok(await page.evaluate(j => JSON.stringify(drill) === j && document.querySelector('#aiDraft').hidden, orig.json), 'Put back restores the drill exactly');
    // One tap: Easier, then Fit to age U10; Undo steps back too
    await page.evaluate(() => ACT.aiChange()); await page.click('.aiquick [data-v=easier]');
    await page.waitForFunction(() => drill.ai);
    r = await last(); ok(/Make this drill easier/.test(r.messages[0].content), 'easier instruction');
    await page.evaluate(() => { animReset(); ACT.aiChange(); });
    await page.selectOption('#aiAge', 'U10');
    await page.waitForFunction(() => !document.querySelector('#modal').classList.contains('show'));
    r = await last(); ok(/U10 players \(ages 9–10\)/.test(r.messages[0].content) && /"name":"AI change"/.test(r.messages[0].content), 'age instruction, chained on the change');
    const u = await page.evaluate(() => { animReset(); const a = [undoStack.length, drill.objects.length, drill.name]; ACT.undo(); return [...a, undoStack.length, drill.objects.length, drill.name]; });
    ok(u[4] === 3 && u[3] === u[0] - 1, 'undo steps back one change ' + JSON.stringify(u));
    await page.evaluate(() => { animReset(); ACT.aiKeep(); });
    ok(await page.evaluate(() => !drill.ai), 'kept');
    // Photo of a sketch: the image goes in the same call
    await page.evaluate(() => ACT.aiOpen());
    await page.setInputFiles('#aiFile', path.join(here, '..', 'apple-touch-icon.png'));
    await page.waitForSelector('#aiPic:not([hidden]) img');
    await page.click('#aiGo');
    await page.waitForFunction(() => drill.ai && !document.querySelector('#modal').classList.contains('show'));
    r = await last(); const c = r.messages[0].content;
    ok(Array.isArray(c) && c[0].type === 'image' && c[0].source.media_type === 'image/jpeg' && c[0].source.data.length > 100 && /photo of a coach/.test(c[1].text) && /write what it does in the notes/.test(c[1].text) && /what the drill does/.test(r.system), 'image sent, asks for a written description');
    await page.evaluate(() => { animReset(); ACT.aiDiscard(); });
    // Plan a practice: one planning call, then one call per drill; a drill that fails keeps its setup in the notes
    const nPlans = await page.evaluate(() => db.plans.filter(p => !p.book).length), prevPlan = await page.evaluate(() => plan.id);
    await menuPick(page, 'ai', 'aiPlanOpen');
    await page.fill('#aiText', '60 minutes, U12, breakouts'); await page.click('#aiGo');
    await page.waitForFunction(() => plan.ai && !document.querySelector('#modal').classList.contains('show'));
    const pl = await page.evaluate(() => ({ n: db.plans.filter(p => !p.book).length, name: plan.name, d: plan.drills.map(d => [d.name, d.minutes, d.objects.length, d.notes, !!d.ai]), bar: document.querySelector('#aiDraft').textContent, calls: window.__aiSent.length }));
    ok(pl.n === nPlans + 1 && pl.name === 'U12 breakouts' && pl.d.length === 4, JSON.stringify(pl));
    ok(pl.d[0][0] === 'Warm-up' && pl.d[0][1] === 10 && pl.d[0][2] >= 2 && pl.d[0][3] === 'Knees bent\nHeads up' && !pl.d[0][4], 'outline names/minutes/notes kept, drawn');
    ok(pl.d[2][2] === 0 && /Setup: BREAK/.test(pl.d[2][3]), 'failed drill keeps its setup');
    ok(/AI practice plan/.test(pl.bar), 'plan bar');
    await page.screenshot({ path: path.join(out, `${D}-ai-plan.png`) });
    await page.evaluate(() => animReset());
    await page.click('#aiDraft [data-act=aiPlanDiscard]');
    ok(await page.evaluate(([n, id]) => db.plans.filter(p => !p.book).length === n && plan.id === id, [nPlans, prevPlan]), 'plan discarded');
    await page.evaluate(() => { plan.drills = plan.drills.filter(d => d.name !== 'Mine'); if (!plan.drills.includes(drill)) openDrill(plan.drills[0].id); closeModal(); localStorage.removeItem(AI_KEY); });
  });


  await test(D, 'no script errors', async () => { ok(!page.errors.length, page.errors.join('; ')); });
  await ctx.close();
}

// Things that only need one screen size.
{
  const D = 'Mac';
  await test(D, 'opens plans and settings saved the older way (localStorage)', async () => {
    const ctx = await newCtx({ viewport: { width: 1200, height: 800 } });
    await ctx.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('footballPlanner.settings.v1', JSON.stringify({ teams: { A: { name: 'Lions', color: '#ca8a04' }, B: { name: 'Team B', color: '#dc2626' } }, field: 'team', printWhite: true, center: { type: 'shield', initials: 'LFC' } }));
      localStorage.setItem('footballPlanner.v1', JSON.stringify({ plans: [{ id: 'sp1', name: 'Old football', date: '2026-11-02', drills: [{ id: 'sd1', name: 'Field goals', minutes: 12, view: 'half', objects: [{ id: 'a', type: 'disc', x: 120, y: 30 }, { id: 'b', type: 'pole', x: 130, y: 30 }, { id: 'c', type: 'net', x: 150, y: 60, rot: 90 }, { id: 'd', type: 'puck', x: 140, y: 64 }], lines: [{ id: 'l', kind: 'shot', color: '#111827', step: 1, points: [{ x: 140, y: 64 }, { x: 199, y: 64 }] }] }] }], cur: 'sp1', curDrill: 'sd1' }));
    });
    const p = await openApp(ctx);
    const r = await p.evaluate(() => ({ name: plan.name, types: drill.objects.map(o => o.type).join(','), field: settings.field, print: settings.printStyle, center: settings.center.type, idb: !!store.idb, logo: !!document.querySelector('#rinkLayer text') }));
    ok(r.name === 'Old football' && r.types === 'disc,pole,net,puck' && r.field === 'team' && r.print === 'white' && r.center === 'shield' && r.idb && r.logo, JSON.stringify(r));
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, 'syncs plans between two devices through an encrypted gist', async () => {
    // A stand-in for the GitHub gist API, shared by both "devices". Its CORS headers match GitHub's documented ones.
    const gists = new Map(); let n = 0;
    const tag = c => '"' + c.length + '-' + [...c].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7) + '"';
    const fake = async route => {
      const req = route.request(), u = new URL(req.url()), auth = req.headers()['authorization'];
      const json = (status, body, headers = {}) => route.fulfill({ status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-expose-headers': 'ETag', ...headers }, body: body === null ? '' : JSON.stringify(body) });
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Authorization, Content-Type, If-Match, If-Modified-Since, If-None-Match, If-Unmodified-Since, X-Requested-With', 'access-control-allow-methods': 'GET,POST,PATCH' } });
      if (auth !== 'Bearer good-token') return json(401, { message: 'Bad credentials' });
      const m = u.pathname.match(/^\/gists(?:\/(\w+))?$/);
      if (!m) return json(404, {});
      if (!m[1] && req.method() === 'GET') return json(200, [...gists].map(([id, g]) => ({ id, files: { [g.name]: {} } })));
      if (!m[1] && req.method() === 'POST') { const b = JSON.parse(req.postData()), name = Object.keys(b.files)[0], id = 'g' + (++n); gists.set(id, { name, content: b.files[name].content, public: b.public }); return json(201, { id }); }
      const g = gists.get(m[1]); if (!g) return json(404, {});
      if (req.method() === 'PATCH') { const b = JSON.parse(req.postData()); g.content = b.files[g.name].content; }
      const et = tag(g.content);
      // Playwright can't answer 304 in WebKit, so there an unchanged gist comes back in full (the app handles both).
      if (BROWSER !== 'webkit' && req.method() === 'GET' && req.headers()['if-none-match'] === et) return json(304, null, { ETag: et });
      return json(200, { id: m[1], files: { [g.name]: { content: g.content, truncated: false } } }, { ETag: et });
    };
    // No service worker here: in WebKit, Playwright's routes miss requests from a page a service worker controls.
    const opts = { viewport: { width: 1200, height: 800 }, serviceWorkers: 'block' };
    const ctxA = await newCtx(opts), ctxB = await newCtx(opts);
    await ctxA.route('https://api.github.com/**', fake); await ctxB.route('https://api.github.com/**', fake);
    const a = await openApp(ctxA);
    // Device A turns sync on with a token from the Settings → Sync tab.
    await a.evaluate(() => openSettings('sync'));
    await a.click('[data-act=swTab][data-v=adv]'); await a.fill('#syTok', 'good-token');
    await a.click('[data-act=syncOn]');
    await a.waitForFunction(() => syncOn() && syncState().last);
    ok(gists.size === 1 && [...gists.values()][0].public === false, 'one secret gist');
    await a.evaluate(async () => { closeModal(); const p = newPlan('Sync test'); db.plans.push(p); await saveNow(); await syncNow(); });
    const stored = [...gists.values()][0].content;
    ok(!stored.includes('Sync test') && !stored.includes('Sample practice') && JSON.parse(stored).format === 1, 'gist holds only ciphertext');
    // Device B opens A's setup link: it gets A's plans and drops its own untouched sample plan.
    const link = await a.evaluate(() => setupLink());
    const b = await openApp(ctxB, link);
    await b.waitForFunction(() => db.plans.some(p => p.name === 'Sync test'));
    const bNames = await b.evaluate(() => db.plans.filter(p => !p.book).map(p => p.name).sort().join('|'));
    ok(bNames === 'Sample practice|Sync test', bNames);
    ok(await b.evaluate(() => !location.hash), 'setup link removed from the address');
    // A change on B reaches A; a deletion on B removes it on A.
    await b.evaluate(async () => { const p = db.plans.find(x => x.name === 'Sync test'); p.name = 'Renamed on B'; p.updated = Date.now(); await saveNow(); await syncNow(); });
    await a.evaluate(() => syncNow());
    ok(await a.evaluate(() => db.plans.some(p => p.name === 'Renamed on B')), 'rename synced');
    await b.evaluate(async () => { db.plans = db.plans.filter(p => p.name !== 'Renamed on B'); await saveNow(); await syncNow(); });
    await a.evaluate(() => syncNow());
    ok(await a.evaluate(() => !db.plans.some(p => p.name === 'Renamed on B')), 'deletion synced');
    // Both devices change the same plan before syncing: both versions are kept.
    await a.evaluate(async () => { const p = db.plans.filter(p => !p.book)[0]; p.notesA = 1; p.name = 'Edited on A'; p.updated = Date.now(); await saveNow(); });
    await b.evaluate(async () => { const p = db.plans.filter(p => !p.book)[0]; p.name = 'Edited on B'; p.updated = Date.now() + 5; await saveNow(); });
    await a.evaluate(() => syncNow()); await b.evaluate(() => syncNow()); await a.evaluate(() => syncNow());
    const aN = await a.evaluate(() => db.plans.filter(p => !p.book).map(p => p.name).sort().join('|')), bN = await b.evaluate(() => db.plans.filter(p => !p.book).map(p => p.name).sort().join('|'));
    ok(aN === bN && aN.includes('Edited on B') && aN.includes('Edited on A (other device)'), aN + ' / ' + bN);
    ok(!a.errors.length && !b.errors.length, a.errors.concat(b.errors).join('; '));
    // Device C is a Home Screen app that can't open links: it pastes the setup link in Settings → Sync.
    const ctxC = await newCtx(opts); await ctxC.route('https://api.github.com/**', fake);
    const c = await openApp(ctxC);
    await c.evaluate(() => openSettings('sync'));
    await c.click('[data-act=swTab][data-v=adv]'); await c.fill('#syLink', 'Here you go: ' + link);
    await c.click('[data-act=syncUseLink]');
    await c.waitForFunction(() => syncOn() && syncState().last);
    const cN = await c.evaluate(() => db.plans.filter(p => !p.book).map(p => p.name).sort().join('|'));
    ok(cN === aN, 'pasted link joins: ' + cN);
    // Two devices write at the same moment (gists are last-writer-wins): a deletion lost in the race comes back deleted.
    const victim = await a.evaluate(async () => { const p = newPlan('Delete me'); db.plans.push(p); await saveNow(); await syncNow(); return p.id; });
    await c.evaluate(() => syncNow());
    const stale = [...gists.values()][0].content;                  // what C pushes next, written over A's deletion
    await a.evaluate(async id => { db.plans = db.plans.filter(p => p.id !== id); await saveNow(); await syncNow(); }, victim);
    [...gists.values()][0].content = stale;
    await a.evaluate(() => syncNow());
    ok(await a.evaluate(id => !db.plans.some(p => p.id === id), victim), 'deletion stays deleted on A');
    await c.evaluate(() => syncNow());
    ok(await c.evaluate(id => !db.plans.some(p => p.id === id), victim), 'deletion repaired in the gist');
    // An edit on the other device wins even if its clock is behind.
    await c.evaluate(async () => { const p = db.plans.find(x => x.name === 'Edited on B'); p.name = 'Slow clock'; p.updated = 1000; await saveNow(); await syncNow(); });
    await a.evaluate(() => syncNow());
    ok(await a.evaluate(() => db.plans.some(p => p.name === 'Slow clock')), 'edit with an old timestamp synced');
    ok(!a.errors.length && !c.errors.length, a.errors.concat(c.errors).join('; '));
    // GitHub rate limits are not reported as a bad token (the browser logs the 403 itself).
    await ctxA.route('https://api.github.com/**', r => r.fulfill({ status: 403, headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'x-ratelimit-remaining', 'x-ratelimit-remaining': '0' }, body: '{}' }));
    await a.evaluate(() => syncNow());
    ok(await a.evaluate(() => syncOn() && !/token/.test(document.querySelector('#notice').textContent)), 'rate limit is not a token problem');
    await ctxA.unroute('https://api.github.com/**'); await ctxA.route('https://api.github.com/**', fake);
    // A token GitHub turns down stops sync with a notice.
    await a.evaluate(() => { const s = syncState(); s.token = 'expired'; localStorage.setItem(SYNC.key, JSON.stringify(s)); return syncNow(); });
    ok(await a.evaluate(() => /token/.test(document.querySelector('#notice').textContent)), 'expired token notice');
    await ctxA.close(); await ctxB.close(); await ctxC.close();
  });

  await test(D, 'saved plans that are slow to open are never replaced (library kept, nothing saved)', async () => {
    const ctx = await newCtx({ viewport: { width: 1200, height: 800 }, serviceWorkers: 'block' });
    let p = await openApp(ctx);
    await p.evaluate(async () => { plan.name = 'Mine'; db.library.push({ id: 'L1', tags: [], saved: Date.now(), drill: newDrill('Lib drill') }); touch(); await saveNow(); });
    // The database stops answering (Safari can, right after a reload or an update)
    await ctx.addInitScript(() => { window.__realOpen = indexedDB.open.bind(indexedDB); indexedDB.open = () => ({}); }); // a request that never answers
    await p.close(); p = await ctx.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push(e.message));
    await p.goto(APP); await p.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0, null, { timeout: 30000 });
    ok(await p.evaluate(() => store.down && !editMode && /didn't open/.test(document.querySelector('#notice').textContent)), 'shows the not-loaded notice, view only');
    await p.evaluate(() => saveNow());
    // A normal open still finds everything
    const raw = await p.evaluate(() => new Promise(res => { const r = window.__realOpen('footballPlanner'); const db0 = r; r.onsuccess = () => { const os = r.result.transaction('kv').objectStore('kv'); const l = os.get('library'), m = os.get('meta'); m.onsuccess = () => res({ lib: (l.result || []).length, cur: m.result.cur }); }; }));
    ok(raw.lib === 1, 'library still saved: ' + JSON.stringify(raw));
    await ctx.close();
  });

  await test(D, 'moves old localStorage plans into IndexedDB', async () => {
    const ctx = await newCtx({ viewport: { width: 1200, height: 800 } });
    await ctx.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('footballPlanner.v1', JSON.stringify({ plans: [{ id: 'old1', name: 'Old plan', date: '2026-01-05', drills: [{ id: 'd1', name: 'Old drill', minutes: 5, objects: [], lines: [] }] }], cur: 'old1', curDrill: 'd1' }));
    });
    const p = await openApp(ctx);
    ok(await p.evaluate(() => db.plans.filter(p => !p.book).length === 1 && plan.name === 'Old plan' && !!store.idb));
    const keys = await p.evaluate(() => store.getAll().then(a => Object.keys(a)));
    ok(keys.includes('plan:old1') && keys.includes('meta'), keys.join(','));
    await ctx.close();
  });

  await test(D, 'Playbook: opens first, formations, flip, tags, add to practice, print, merge', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } }); // a new device: no Practice-tab flag
    const p = await openApp(ctx);
    await p.waitForFunction(() => document.body.classList.contains('book'));
    let s = await p.evaluate(() => ({ book: plan.book, plays: plan.drills.length, list: document.querySelectorAll('#pbList .pbi').length, tabs: [...document.querySelectorAll('.pbtabs button')].map(b => b.textContent.trim()), title: document.querySelector('#title').textContent, inPlans: [...document.querySelectorAll('#planList .pitem')].some(e => /Playbook/.test(e.textContent)) }));
    ok(s.book && s.plays >= 8 && s.list === s.plays && /Playbook/.test(s.tabs[0]) && /Practice/.test(s.tabs[1]) && /Playbook/.test(s.title) && !s.inPlans, JSON.stringify(s));
    // Tag filter and search
    await p.evaluate(() => sideGo('plans')); await p.click('#pbChips [data-v="Run"]');
    const runs = await p.evaluate(() => [...document.querySelectorAll('#pbList .pbi b')].map(b => b.textContent));
    ok(runs.length >= 2 && runs.every(n => !/Slant|Mesh|Punt/.test(n)), runs.join(','));
    await p.evaluate(() => sideGo('plans')); await p.click('#pbChips [data-v=""]'); await p.evaluate(() => sideGo('plans')); await p.fill('#pbQ', 'mesh');
    ok(await p.evaluate(() => document.querySelectorAll('#pbList .pbi').length === 1), 'search');
    await p.evaluate(() => sideGo('plans')); await p.fill('#pbQ', '');
    // New play from a formation
    await p.evaluate(() => sideGo('plans')); await p.click('#pbSec [data-act=pbNew]'); await p.click('#modal .fcard[data-v="b1"]');
    s = await p.evaluate(() => ({ n: drill.objects.filter(o => o.type === 'player').length, f: drill.formation, name: drill.name, view: drill.view }));
    ok(s.n === 11 && s.f === 'Shotgun Trips' && /Shotgun Trips \d/.test(s.name) && s.view === 'half', JSON.stringify(s));
    await p.evaluate(() => sideGo('drill')); await p.fill('#pbCall', '77'); await p.evaluate(() => sideGo('drill')); await p.click('#pbPlay [data-act=pbTagT][data-v="Red zone"]');
    ok(await p.evaluate(() => drill.call === '77' && drill.tags.includes('Red zone') && /77/.test(document.querySelector('#drillSel').textContent)), 'call and tag');
    // Flip: a mirrored copy with Right and Left swapped
    await p.evaluate(() => sideGo('plans')); await p.click('#pbList .pbi >> nth=0');
    const before = await p.evaluate(() => ({ id: drill.id, name: drill.name, y: drill.objects.map(o => o.y), n: plan.drills.length }));
    await p.evaluate(() => sideGo('drill')); await p.click('#pbPlay [data-act=pbFlip]');
    const after = await p.evaluate(() => ({ id: drill.id, name: drill.name, y: drill.objects.map(o => o.y), n: plan.drills.length, H: AI_PACK.h }));
    ok(after.id !== before.id && after.n === before.n + 1 && after.name === before.name.replace('Right', 'Left') && after.y.every((y, i) => Math.abs(y - (after.H - before.y[i])) < .02), JSON.stringify([before.name, after.name]));
    // Add two plays to a practice, then change a play: the practice copy follows
    await p.evaluate(() => sideGo('plans')); await p.click('#pbList .pbi >> nth=0');
    const playId = await p.evaluate(() => drill.id);
    await p.evaluate(() => sideGo('drill')); await p.click('#pbPlay [data-act=pbAdd]'); await p.locator('#pbPick input').nth(1).check(); await p.fill('#pbMin', '12'); await p.click('#modal [data-act=pbAddGo]');
    await p.evaluate(() => sideGo('plans')); await p.click('.pbtabs [data-v=prac]');
    s = await p.evaluate(() => ({ book: !!plan.book, plays: drill.plays, min: drill.minutes, badge: !!document.querySelector('#drillList .ditem.on .pbadge'), lines: drill.lines.length, chips: document.querySelectorAll('#pbPlay .pblink .tag').length }));
    ok(!s.book && s.plays && s.plays.length === 2 && s.plays[0] === playId && s.min === 12 && s.badge && s.lines > 0 && s.chips === 2, JSON.stringify(s));
    await p.evaluate(id => { const b = db.plans.find(x => x.book), pl = b.drills.find(d => d.id === id); pl.objects[0].x += 3; renderAll(); }, playId);
    ok(await p.evaluate(id => { const b = db.plans.find(x => x.book), pl = b.drills.find(d => d.id === id); return drill.objects[0].x === pl.objects[0].x; }, playId), 'practice copy follows the play');
    await p.evaluate(() => sideGo('drill')); await p.click('#pbPlay [data-act=pbShow][data-v="1"]');
    ok(await p.evaluate(() => drill.playIx === 1 && drill.objects.length > 0), 'second play shows');
    // Run practice from the Playbook tab switches to the practice
    await p.evaluate(() => sideGo('plans')); await p.click('.pbtabs [data-v=book]');
    // Print: wristband, pictures, call sheet
    await p.evaluate(() => { window.print = () => {}; });
    for (const m of ['band', 'pics', 'sheet']) { await p.evaluate(m => ACT.pbPrintGo({ dataset: { v: m } }), m);
      ok(await p.evaluate(m => document.querySelector(m === 'sheet' ? '#printArea .cs section' : '#printArea .wb') !== null, m), 'print ' + m); }
    // Two playbooks (two devices edited before syncing): merged into one, nothing lost
    const merged = await p.evaluate(() => { const b = db.plans.find(x => x.book), c = JSON.parse(JSON.stringify(b)); c.id = 'other'; c.drills.push({ ...JSON.parse(JSON.stringify(c.drills[0])), id: 'newplay', name: 'From the other device' }); c.updated = Date.now(); db.plans.push(c); renderAll();
      const books = db.plans.filter(x => x.book); return { n: books.length, has: books[0].drills.some(d => d.id === 'newplay'), dup: books[0].drills.filter(d => d.id === b.drills[0].id).length }; });
    ok(merged.n === 1 && merged.has && merged.dup === 1, JSON.stringify(merged));
    // Settings → Look → hide the Practice tab
    await p.evaluate(() => sideGo('plans')); await p.click('.pbtabs [data-v=prac]');
    await p.evaluate(() => openSettings('rink')); await p.selectOption('#sPrac', 'hide'); await p.click('#modal [data-act=closeModal]');
    ok(await p.evaluate(() => !!plan.book && getComputedStyle(document.querySelector('.pbtabs')).display === 'none'), 'practice hidden');
    // It all survives a reload (saved like any plan)
    await p.reload(); await p.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0);
    ok(await p.evaluate(() => db.plans.filter(x => x.book).length === 1 && plan.book && db.plans.some(x => !x.book && x.drills.some(d => d.plays))), 'reload');
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, 'Playbook fits an iPhone with Display Zoom (320 pt)', async () => {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
    const p = await openApp(ctx);
    await p.waitForFunction(() => document.body.classList.contains('book'));
    await p.click('#btnMenu');
    const w = await p.evaluate(() => { const b = document.querySelector('#drawerBody'); return { sw: b.scrollWidth, cw: b.clientWidth }; });
    ok(w.sw <= w.cw + 1, JSON.stringify(w));
    await p.evaluate(() => sideGo('plans')); await p.click('#pbList .pbi >> nth=1');
    ok(await p.evaluate(() => !document.querySelector('#drawer').classList.contains('open')), 'picking a play closes the panel');
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, 'Library: formations, play pack, age playbooks, route tree, blocking, drill pack', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const p = await openApp(ctx);
    await p.waitForFunction(() => document.body.classList.contains('book'));
    // Every pack play and drill animates: each line finds the player (or ball) it moves.
    const info = await p.evaluate(() => { const bad = [], keep = G.drill;
      for (const e of [...PLAYBOOK.pack, ...STARTER_PACK]) { G.drill = clone(e.drill); for (const [i, st] of buildTimeline().entries()) for (const t of st.tracks) if (!t.actor) bad.push(`${e.id} step ${i + 1} ${t.l.kind}`); }
      G.drill = keep; const sides = s => PLAYBOOK.formations.filter(f => (f.side || 'offense') === s).length;
      return { bad, plays: PLAYBOOK.pack.length, ids: new Set(PLAYBOOK.pack.map(e => e.id)).size, drills: STARTER_PACK.length, off: sides('offense'), def: sides('defense'), flag: sides('flag'), sp: sides('special'),
        books: PLAYBOOK.books.every(b => b.plays.length && b.plays.every(id => PLAYBOOK.pack.some(e => e.id === id))), mins: STARTER_PLANS.map(t => t.drills.reduce((a, d) => a + d.minutes, 0)) }; });
    ok(!info.bad.length, info.bad.join(', '));
    ok(info.plays >= 60 && info.ids === info.plays && info.drills >= 30 && info.off >= 30 && info.def >= 12 && info.flag >= 10 && info.sp >= 5 && info.books, JSON.stringify(info));
    ok(info.mins.join() === '45,60,90,60,75,90,90,120', info.mins.join());
    // ＋ Play: grouped formations and a Flag tab
    await p.evaluate(() => sideGo('plans')); await p.click('#pbSec [data-act=pbNew]');
    ok(await p.evaluate(() => document.querySelectorAll('#modal .pbgrp').length >= 5), 'formation groups');
    await p.click('#modal [data-act=pbSide][data-v=flag]');
    ok(await p.evaluate(() => [...document.querySelectorAll('#modal .fcard')].some(b => /5v5 Spread/.test(b.textContent))), 'flag formations');
    // 📚 Play pack: filter, add one, then a whole age set
    await p.click('#modal [data-act=pbPack]');
    await p.click('#pbPackF [data-v=Defense]');
    ok(await p.evaluate(() => [...document.querySelectorAll('#pbPackList .pbprow b')].every(b => !/Zone Left|Smash/.test(b.textContent))), 'filter');
    await p.click('#pbPackF [data-v=""]'); await p.fill('#pbPackQ', 'four verticals');
    const n0 = await p.evaluate(() => plan.drills.length);
    await p.click('#pbPackList [data-act=pbPackAdd]');
    let s = await p.evaluate(() => ({ n: plan.drills.length, name: drill.name, pack: drill.packId, added: !!document.querySelector('#pbPackList .pbok') }));
    ok(s.n === n0 + 1 && s.name === 'Gun Four Verticals' && s.pack === 'pp-verts' && s.added, JSON.stringify(s));
    await p.click('#modal [data-act=pbBook][data-v="10u"]');
    s = await p.evaluate(() => ({ n: plan.drills.length, k: PLAYBOOK.books.find(b => b.id === '10u').plays.length, ids: new Set(plan.drills.map(d => d.id)).size }));
    ok(s.n === n0 + 1 + s.k && s.ids === s.n, JSON.stringify(s));
    // Route tree: select a receiver, give him a post; again replaces it
    // (↗ Route and 🧱 Blocking sit in the player bar, or in its ⋯ More on a narrow phone)
    const fbBtn = async act => { if (await p.isVisible(`#ctx [data-act=${act}]`)) return p.click(`#ctx [data-act=${act}]`); await p.click('#ctx [data-act=ctxPop][data-v=more]'); await p.click(`#ctxPop [data-act=${act}]`); };
    await p.evaluate(() => { const o = drill.objects.find(x => x.type === 'player' && x.role === 'WR'); G.selection = { kind: 'obj', id: o.id }; G.tool = 'select'; renderAll(); });
    await fbBtn('fbRoute'); await p.click('#modal [data-act=fbRouteGo][data-v="8"]');
    await p.evaluate(() => { const o = drill.objects.find(x => x.type === 'player' && x.role === 'WR'); G.selection = { kind: 'obj', id: o.id }; renderAll(); });
    const c0 = await p.evaluate(() => drill.lines.length);
    await fbBtn('fbRoute'); await p.click('#modal [data-act=fbRouteGo][data-v="2"]');
    s = await p.evaluate(() => { const o = drill.objects.find(x => x.type === 'player' && x.role === 'WR'), mine = drill.lines.filter(l => Math.hypot(l.points[0].x - o.x, l.points[0].y - o.y) < 2.5 && l.kind === 'skate'); return { n: drill.lines.length, mine: mine.length, fwd: mine[0] && mine[0].points.at(-1).x > o.x }; });
    ok(s.n === c0 && s.mine === 1 && s.fwd, JSON.stringify(s));
    // Blocking: power right on a play from the I formation draws a block for every lineman
    await p.evaluate(() => sideGo('plans')); await p.click('#pbSec [data-act=pbNew]'); await p.click('#modal [data-act=pbSide][data-v=offense]'); await p.click('#modal .fcard >> text="I-Form"');
    await p.evaluate(() => { const o = drill.objects.find(x => x.role === 'C'); G.selection = { kind: 'obj', id: o.id }; renderAll(); });
    await fbBtn('fbBlock'); await p.click('#modal [data-act=fbBlockGo][data-v=power]');
    s = await p.evaluate(() => ({ blocks: drill.lines.filter(l => l.kind === 'block').length, pull: drill.lines.some(l => l.kind === 'block' && l.points.length > 2) }));
    ok(s.blocks === 6 && s.pull, JSON.stringify(s));
    await p.evaluate(() => undo()); ok(await p.evaluate(() => !drill.lines.some(l => l.kind === 'block')), 'undo blocking');
    // Starter drills in the library and starter practices by age
    await p.evaluate(() => sideGo('plans')); await p.click('.pbtabs [data-v=prac]');
    await p.evaluate(() => openLibrary()); await p.selectOption('#libShow', 'starter');
    ok(await p.locator('.libitem').count() === info.drills, 'starter drills listed');
    ok(await p.evaluate(() => db.library.every(x => !x.starter)), 'pack not saved in the library');
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, 'Field sizes: hash marks, 8-man and flag fields, flag plays, links, undo', async () => {
    const ctx = await newCtx({ viewport: { width: 1200, height: 800 } });
    await ctx.addInitScript(() => { try { localStorage.removeItem('footballPlanner.playbook'); } catch (e) {} });
    const p = await openApp(ctx);
    await p.waitForFunction(() => document.body.classList.contains('book'));
    // Every flag pack play is on the flag field, inside its sidelines and goal lines; the others are full size.
    let s = await p.evaluate(() => { const g = fieldGeom('flag'), bad = [];
      for (const e of PLAYBOOK.pack) { const flag = (e.drill.tags || []).includes('Flag');
        if (flag !== (e.drill.fieldSize === 'flag')) bad.push(e.id + ' size');
        if (flag) for (const q of [...e.drill.objects, ...e.drill.lines.flatMap(l => l.points)]) if (q.y < g.y0 || q.y > g.y1 || q.x < g.gl - 1 || q.x > g.x1) { bad.push(e.id + ' outside'); break; } }
      return { bad, n: PLAYBOOK.pack.filter(e => e.drill.fieldSize === 'flag').length }; });
    ok(!s.bad.length && s.n >= 10, JSON.stringify(s));
    // Real sizes: flag 70 × 30 yards, 8-man 80 between the goal lines × 40, all at 1 yard = YD units.
    s = await p.evaluate(() => { const f = fieldGeom('flag'), e = fieldGeom('eight'), h = k => fieldGeom('full', k).hash / YD;
      return { fw: f.w / YD, fh: f.h / YD, ew: (e.gr - e.gl) / YD, eh: e.h / YD, hs: h('hs'), col: h('college'), nfl: h('nfl') }; });
    ok(Math.abs(s.fw - 70) < .05 && Math.abs(s.fh - 30) < .05 && Math.abs(s.ew - 80) < .05 && Math.abs(s.eh - 40) < .05 && Math.abs(s.hs - 17.78) < .01 && Math.abs(s.col - 20) < .01 && Math.abs(s.nfl - 23.58) < .01, JSON.stringify(s));
    // ＋ Play from a flag formation starts on the flag field, Full view; the field has NO RUN zones and no goalposts.
    await p.evaluate(() => sideGo('plans')); await p.click('#pbSec [data-act=pbNew]'); await p.click('#modal [data-act=pbSide][data-v=flag]'); await p.click('#modal .fcard >> text="5v5 Spread"');
    s = await p.evaluate(() => ({ size: drill.fieldSize, view: drill.view, noRun: (document.querySelector('#rinkLayer') || document.body).innerHTML.includes('NO RUN'), vb: getView('full').w }));
    ok(s.size === 'flag' && s.view === 'full' && s.noRun && s.vb < 140, JSON.stringify(s));
    // A share link keeps the size; a link without one opens full size.
    s = await p.evaluate(() => { const pk = packDrill(drill), back = unpackDrill(JSON.parse(JSON.stringify(pk))), old = { ...pk }; delete old.x; return { x: pk.x && pk.x.fieldSize, back: back.fieldSize, old: unpackDrill(old).fieldSize || 'full', bad: unpackDrill({ ...pk, x: { fieldSize: 'moon' } }).fieldSize || 'full' }; });
    ok(s.x === 'flag' && s.back === 'flag' && s.old === 'full' && s.bad === 'full', JSON.stringify(s));
    // Settings → Look → Field size: NFL moves the hash marks of a full-field play; a drawn play keeps its size.
    await p.evaluate(() => { pbPackAdd(['pp-smash']); renderAll(); });
    const hashY = () => p.evaluate(() => { const g = geom(); return g.hash; });
    const h0 = await hashY();
    await p.click('[data-act=settings]'); await p.click('#modal [data-act=setTab][data-v=rink], #modal [data-tab=rink]').catch(() => {});
    await p.evaluate(() => document.querySelector('#modal [data-act=fbFieldSize][data-v=nfl]').click());
    s = await p.evaluate(() => ({ set: G.settings.fieldSize, size: drill.fieldSize || 'full', on: document.querySelector('#modal [data-act=fbFieldSize].on').dataset.v }));
    ok(s.set === 'nfl' && s.size === 'full' && s.on === 'nfl' && (await hashY()) > h0, JSON.stringify(s));
    // Flag in Settings: a drawn play stays full; a new blank play starts on the flag field.
    await p.evaluate(() => document.querySelector('#modal [data-act=fbFieldSize][data-v=flag]').click());
    ok(await p.evaluate(() => !drill.fieldSize), 'drawn play kept its size');
    await p.evaluate(() => closeModal());
    await p.evaluate(() => sideGo('plans')); await p.click('#pbSec [data-act=pbNew]'); await p.click('#modal [data-act=pbForm][data-v=blank]');
    ok(await p.evaluate(() => drill.fieldSize === 'flag'), 'blank play on the flag field');
    // This drill → Field: 8-man moves the players to fit, undo puts them back.
    await p.evaluate(() => { pbPackAdd(['pp-verts']); renderAll(); });
    const before = await p.evaluate(() => JSON.stringify(drill.objects.map(o => [o.x, o.y])));
    await p.evaluate(() => document.querySelector('#fbSize [data-v=eight]').click());
    // The ball stays the same yards from the goal line it attacks.
    s = await p.evaluate(() => { const g = geom(); return { size: drill.fieldSize, inside: drill.objects.every(o => o.y > g.y0 && o.y < g.y1), gap: g.gr - drill.objects.find(o => o.type === 'puck').x, full: fieldGeom('full').gr - 133.5 }; });
    ok(s.size === 'eight' && s.inside && Math.abs(s.gap - s.full) < .1, JSON.stringify(s));
    await p.evaluate(() => undo());
    s = await p.evaluate(() => ({ size: drill.fieldSize || 'full', same: JSON.stringify(drill.objects.map(o => [o.x, o.y])) }));
    ok(s.size === 'full' && s.same === before, 'undo field size');
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, '🚩 Flag football: mode, plays, drills, no-run zones, 3D belts and girls', async () => {
    const ctx = await newCtx({ viewport: { width: 1200, height: 800 } });
    const p = await openApp(ctx);
    await p.evaluate(() => sideGo('plans')); await p.click('.pbtabs [data-v=book]');
    // Every flag play starts where its rules allow: only the no-run zone plays start in a no-run zone, and none of them is a run.
    let s = await p.evaluate(() => { const bad = []; for (const e of PLAYBOOK.pack.filter(e => e.drill.fieldSize === 'flag')) { const n = fbNoRun(e.drill); if (!!n !== e.tags.includes('No-run zone') || (n && n.run)) bad.push(e.id); if (e.drill.lines.some(l => l.kind === 'block' || l.kind === 'shot')) bad.push(e.id + ' block'); }
      return { bad, n5: PLAYBOOK.books.find(b => b.id === 'flag5').plays.length, n7: PLAYBOOK.books.find(b => b.id === '7v7').plays.length, drills: STARTER_PACK.filter(e => e.drill.fieldSize === 'flag').length }; });
    ok(!s.bad.length && s.n5 >= 20 && s.n7 >= 10 && s.drills >= 12, JSON.stringify(s));
    // Rushers line up at least 7 yards off the ball.
    ok(await p.evaluate(() => PLAYBOOK.formations.filter(f => f.side === 'flag').every(f => { const o = f.objs(), b = o.find(q => q.type === 'puck'); return o.filter(q => q.role === 'DL').every(q => q.x - b.x > 6.99 * YD); })), 'rushers at 7 yards');
    // Flag mode: ＋ Play and the play pack open on flag; turning it off goes back.
    await p.evaluate(() => PACK_ACT.fbFieldSize({ dataset: { v: 'flag' } })); await p.evaluate(() => sideGo('plans')); await p.click('#pbSec [data-act=pbNew]');
    ok(await p.evaluate(() => document.querySelector('#modal [data-act=pbSide].on').dataset.v === 'flag'), '＋ Play on the Flag tab');
    await p.click('#modal [data-act=pbPack]'); ok(await p.evaluate(() => document.querySelector('#pbPackF .on').dataset.v === 'Flag'), 'pack on Flag');
    await p.evaluate(() => { closeModal(); PACK_ACT.fbFieldSize({ dataset: { v: 'hs' } }); }); await p.evaluate(() => sideGo('plans')); await p.click('#pbSec [data-act=pbNew]');
    ok(await p.evaluate(() => document.querySelector('#modal [data-act=pbSide].on').dataset.v === 'offense'), 'back to Offense'); await p.evaluate(() => closeModal());
    // A run moved into the no-run zone gets a warning; the center can run a route and has no Blocking button.
    await p.evaluate(() => { pbPackAdd(['pf-dive']); renderAll(); }); ok(await p.evaluate(() => !document.querySelector('.fbnr')), 'no warning at the start');
    await p.evaluate(() => { const dx = geom().gr - 4 * YD - drill.objects.find(o => o.type === 'puck').x; for (const o of drill.objects) o.x += dx; for (const l of drill.lines) for (const q of l.points) q.x += dx; renderAll(); });
    ok(await p.evaluate(() => /No-run zone.*goal line.*looks like a run/.test((document.querySelector('.fbnr.bad') || {}).textContent || '')), 'warns about a run');
    await p.evaluate(() => { G.selection = { kind: 'obj', id: drill.objects.find(o => o.role === 'C').id }; renderAll(); });
    ok(await p.evaluate(() => { const h = objCtxTopH(drill.objects.find(o => o.role === 'C')); return h.includes('fbRoute') && !h.includes('fbBlock'); }), 'center is a receiver');
    if (process.env.WEBGL) {
      await p.evaluate(() => { const e = STARTER_PACK.find(e => e.id === 'fd-flagpull'); G.drill = clone(e.drill); G.plan.drills.push(G.drill); G.settings.players3d = 'm'; renderAll(); document.querySelector('#camSeg [data-v="3d"]').click(); });
      await p.waitForFunction(() => V3.group && V3.objs.size, null, { timeout: 60000 });
      ok(await p.evaluate(() => cam === '3d'), '3D fell back to Flat (a crash, not missing WebGL)');
      await p.waitForFunction(() => [...V3.objs.values()].some(e => e.ath), null, { timeout: 60000 }); // Lifelike first, then Simple
      const look = () => p.evaluate(() => [...V3.objs.values()].filter(e => e.legs).map(e => [(e.flags || []).length, !!e.tail]));
      ok((await look()).every(([f, t]) => f === 2 && !t), 'boys with two flags');
      await p.click('#v3bar [data-act=fb3who]'); await p.waitForTimeout(400); ok((await look()).every(([f, t]) => f === 2 && t), 'girls');
      await p.click('#v3bar [data-act=fb3who]'); await p.waitForTimeout(400); s = await look(); ok(s.some(x => x[1]) && s.some(x => !x[1]), 'mixed');
      await p.click('#btnPlay'); await p.waitForFunction(() => [...V3.objs.values()].some(e => e.pulls && e.pulls.length && !e.flags[1].visible === false), null, { timeout: 20000 });
      ok(await p.evaluate(() => [...V3.objs.values()].some(e => e.arms && e.arms[1].userData.held && e.arms[1].userData.held.visible)), 'the defender holds the flag');
      await p.evaluate(() => { const e = PLAYBOOK.pack.find(e => e.id === 'pp-smash'); G.drill = clone(e.drill); G.plan.drills.push(G.drill); resetEditor(); renderAll(); }); await p.waitForTimeout(500);
      ok((await look()).every(([f]) => f === 0), 'tackle players keep helmets and pads');
      await p.evaluate(() => { const e = STARTER_PACK.find(e => e.id === 'fd-flagpull'); G.settings.look3d = 'simple'; G.settings.players3d = 'w'; G.drill = clone(e.drill); G.plan.drills.push(G.drill); resetEditor(); SCENE3D.redress(); renderAll(); }); await p.waitForTimeout(500);
      ok((await look()).every(([f, t]) => f === 2 && t) && await p.evaluate(() => ![...V3.objs.values()].some(e => e.ath)), 'Simple girls with two flags');
    }
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, 'two windows stay in step and never lose edits', async () => {
    const ctx = await newCtx({ viewport: { width: 1200, height: 800 } });
    const a = await openApp(ctx), b = await openApp(ctx);
    await a.evaluate(() => { plan.name = 'Renamed in A'; touch(); return saveNow(); });
    await b.waitForFunction(() => plan.name === 'Renamed in A', null, { timeout: 5000 });
    // simultaneous edits: both windows change the same plan before hearing from each other
    await a.evaluate(() => { store.chan.onmessage = null; });
    await b.evaluate(() => { store.chan.onmessage = null; });
    await a.evaluate(() => { plan.name = 'A edit'; touch(); return saveNow(); });
    await b.evaluate(() => { plan.name = 'B edit'; touch(); return saveNow(); });
    const names = await b.evaluate(() => db.plans.filter(p => !p.book).map(p => p.name).sort());
    ok(names.includes('A edit') && names.some(n => n.startsWith('B edit')), names.join(' | '));
    await ctx.close();
  });

  await test(D, 'opens offline after the first visit and offers new versions', async () => {
    const ctx = await newCtx({ viewport: { width: 1200, height: 800 } });
    const p = await openApp(ctx, BASE);
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    await ctx.setOffline(true);
    await p.reload();
    await p.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0);
    await ctx.setOffline(false);
    await ctx.close();
  });

  await test(D, 'a changed guide alone does not show the Update ready popup', async () => {
    const ctx = await newCtx({ viewport: { width: 1200, height: 800 } });
    const p = await openApp(ctx, BASE);
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    guideEdit = '<!-- guide edited -->';
    try {
      const g = await ctx.newPage(); await g.goto(BASE + 'how-to.html'); await g.waitForTimeout(1500);
      ok(await p.evaluate(() => document.getElementById('updPop').hidden), 'popup appeared after opening the changed guide');
      await p.reload(); await p.waitForTimeout(1500);
      ok(await p.evaluate(() => document.getElementById('updPop').hidden), 'popup appeared after reload');
    } finally { guideEdit = ''; await ctx.close(); }
  });

  await test(D, 'Update ready only for a newer version, not when the server briefly serves an older copy', async () => {
    const ctx = await newCtx({ viewport: { width: 1200, height: 800 } });
    const p = await openApp(ctx, BASE);
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    const shown = () => p.evaluate(() => !document.getElementById('updPop').hidden);
    try {
      appVer = '2000.1.1'; // an older copy from a lagging server
      await p.reload(); await p.waitForTimeout(1500); ok(!(await shown()), 'no popup for an older copy');
      appVer = ''; await p.reload(); await p.waitForTimeout(1500); ok(!(await shown()), 'no popup when the current copy comes back');
      appVer = '2999.1.1'; await p.reload(); await p.waitForFunction(() => !document.getElementById('updPop').hidden, null, { timeout: 8000 });
    } finally { appVer = ''; await ctx.close(); }
  });

  await test(D, '🎓 tour makes a first drill, 🏟 bench mode, 💾 automatic backup', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 }, acceptDownloads: true });
    const p = await openApp(ctx);
    // Tour: a new drill, each step moves on once it's done, Keep it keeps the drill.
    const nDrills = await p.evaluate(() => { TOUR.startTour(); return plan.drills.length; });
    ok(await p.evaluate(() => drill.name.startsWith('My first') && TOUR.running()), 'tour started on a new drill');
    const bb = async sel => { const b = await p.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    await p.mouse.click(...await bb(`#tools [data-act="toolGroup"][data-v="${await p.evaluate(() => TOOL_GROUPS.find(g => g.tools.includes('player')).id)}"]`)); await p.waitForTimeout(500);
    const bd = await p.locator('#board').boundingBox(), at = (fx, fy) => [bd.x + bd.width * fx, bd.y + bd.height * fy];
    const [x1, y1] = at(.35, .55), [x2, y2] = at(.62, .35);
    await p.mouse.click(x1, y1); await p.waitForTimeout(150); await p.mouse.click(x2, y2); await p.waitForTimeout(500);
    await p.mouse.move(x1, y1); await p.mouse.down(); await p.mouse.move(x1 - 30, y1 + 30, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(500);
    await p.mouse.click(...await bb(`#tools [data-act="toolGroup"][data-v="${await p.evaluate(() => TOOL_GROUPS.find(g => g.tools.includes('pass')).id)}"]`)); await p.waitForTimeout(500);
    await p.mouse.move(x1 - 30, y1 + 30); await p.mouse.down(); await p.mouse.move(x2, y2, { steps: 10 }); await p.mouse.up(); await p.waitForTimeout(500);
    await p.click('#btnPlay'); await p.waitForSelector('#tourCard [data-act="tourKeep"]', { timeout: 6000 });
    await p.click('#tourCard [data-act="tourKeep"]');
    ok(await p.evaluate(n => !TOUR.running() && plan.drills.length === n && drill.lines.length === 1 && localStorage.getItem(TOUR.key) === 'done', nDrills), 'tour finished and kept the drill');
    // Bench mode: Run practice with big buttons; Esc leaves it and the practice keeps running.
    await p.evaluate(() => { openDrill(plan.drills[0].id); ACT.bench(); });
    ok(await p.evaluate(() => BENCH.benchOn() && !!run && getComputedStyle(document.querySelector('header')).display === 'none'), 'bench mode on');
    await p.click('#benchBar [data-act="benchGo"]'); await p.click('#benchBar [data-act="benchNext"]');
    ok(await p.evaluate(() => !run.paused && /^\d+\//.test(document.querySelector('#benchBar .bwho b').textContent)), 'bench timer and next');
    await p.click('#benchBar [data-act="benchSun"]'); ok(await p.evaluate(() => document.body.classList.contains('sun')), 'sun look');
    await p.keyboard.press('Escape'); // in full screen the browser takes Esc and leaves full screen, which leaves bench mode too
    await p.waitForFunction(() => !BENCH.benchOn(), null, { timeout: 3000 }).catch(() => {});
    ok(await p.evaluate(() => !BENCH.benchOn() && !!run), 'Esc leaves bench mode, practice still running');
    await p.evaluate(() => runStop());
    // Automatic backup: due after the interval when plans changed; it downloads one file.
    await p.evaluate(() => { db.created = Date.now() - 20 * 864e5; db.lastBackup = Date.now() - 9 * 864e5; plan.updated = Date.now(); });
    ok(await p.evaluate(() => backupDue()), 'weekly backup due');
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.evaluate(() => autoBackup())]);
    ok(/-plans-all-.*\.json$/.test(dl.suggestedFilename()), dl.suggestedFilename());
    ok(await p.evaluate(() => !backupDue() && Date.now() - db.lastBackup < 60000), 'backup recorded');
    await p.evaluate(() => { settings.backupEvery = 0; db.lastBackup = 1; }); ok(!(await p.evaluate(() => backupDue())), 'Never turns reminders off');
    ok(await p.evaluate(() => !STATS.statsOn()), 'usage counts off in test browsers');
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, '🔊 Drill sounds: off at first, then each line picks its own sound', async () => {
    const ctx = await newCtx({ viewport: { width: 1200, height: 800 } });
    const p = await openApp(ctx);
    await drillSounds(p, ok, 'football');
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, 'records the animation as a video', async () => {
    const ctx = await newCtx({ viewport: { width: 1200, height: 800 }, acceptDownloads: true });
    const p = await openApp(ctx);
    await p.evaluate(() => openDrill(plan.drills[1].id));
    if (!(await p.evaluate(() => videoMime()))) { results.push('  – Mac: video skipped: this browser cannot record'); await ctx.close(); return; }
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('[data-act=video]')]);
    const f = path.join(out, dl.suggestedFilename());
    await dl.saveAs(f);
    ok(/\.(mp4|webm)$/.test(f) && fs.statSync(f).size > 50000, f);
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });
}

// 🧊 3D view: a pass play opens on the 3D field, the ball leaves the ground on the throw, and the
// goalposts are there. WEBGL=1 turns on software WebGL (slow, so CI leaves it off). Without WebGL the
// app must fall back to Flat with its "can't show 3D" message; with WebGL a fall back to Flat is a
// crash, and fails (a crash and "no WebGL" both land on Flat, so only WEBGL=1 tells them apart).
await test('Mac', '🧊 3D view: field, goalposts, players, a pass in the air', async () => {
  appVer = ''; guideEdit = ''; // serve the app as built (an earlier test may have changed it)
  // The job's own engine (a WebKit run installs only WebKit, so it tests 3D in Safari's engine too).
  const b3 = await (isWebKit ? webkit : chromium).launch(!isWebKit && process.env.WEBGL ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } : {});
  const ctx = await b3.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' }); // no first-install reload mid-test
  await ctx.addInitScript(() => { try { localStorage.setItem('footballPlanner.playbook', '1'); } catch (e) {} });
  const p = await openApp(ctx);
  await p.evaluate(() => { const e = PLAYBOOK.pack.find(x => x.id === 'pp-slantflat'); const d = clone(e.drill); d.id = 'v3test'; const bk = db.plans.find(q => q.book); if (bk && plan !== bk) G.plan = bk; plan.drills.push(d); openDrill(d.id); });
  await p.evaluate(() => { const b = document.querySelector('#camSeg [data-v="3d"]'); b.scrollIntoView(); b.click(); });
  await p.waitForFunction(() => (cam === '3d' && window.V3 && V3.R && V3.objs.size) || (cam === 'flat' && /3D/.test(document.querySelector('#toast').textContent)), null, { timeout: 60000 });
  const s = await p.evaluate(() => ({ cam, toast: document.querySelector('#toast').textContent, err: V3.err }));
  // Fell back to Flat: fine where WebGL may be missing (no WEBGL=1, or WebKit), a crash where it is on.
  if (s.cam !== '3d') { ok(!process.env.WEBGL || isWebKit, '3D fell back to Flat (a crash, not missing WebGL): ' + JSON.stringify(s) + ' ' + p.errors.join('; '));
    ok(/can’t show 3D|Could not load/.test(s.toast), JSON.stringify(s)); results.push(`  – Mac: 3D checks skipped (no WebGL in ${BROWSER}; WEBGL=1 turns it on in Chromium)`); await b3.close(); return; }
  const g = await p.evaluate(() => { let posts = 0; V3.walls.traverse(m => { if (m.isMesh && m.material && m.material.color && m.material.color.getHexString() === 'facc15') posts++; });
    const players = [...V3.objs.values()].filter(e => e.legs).length, qb = G.drill.objects.find(o => o.role === 'QB'), e = V3.objs.get(qb.id);
    return { posts, players, want: G.drill.objects.filter(o => o.type === 'player').length, qbFig: !!(e && e.hd && e.tk) }; });
  ok(g.posts >= 10 && g.players === g.want && g.qbFig, JSON.stringify(g));
  // Play to the throw: the ball rises well off the grass.
  await p.click('[data-act=animPlay]'); let top = 0;
  for (let i = 0; i < 60; i++) { await p.waitForTimeout(100); const y = await p.evaluate(() => { const b = G.drill.objects.find(o => o.type === 'puck'); const e = V3.objs.get(b.id); return e ? e.g.position.y : 0; }); top = Math.max(top, y); }
  ok(top > 2, 'ball never left the ground: ' + top);
  await p.screenshot({ path: path.join(out, 'Mac-3d.png') });
  ok(!p.errors.length, p.errors.join('; '));
  await b3.close();
});

await browser.close();
server.close();
console.log(results.join('\n'));
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
