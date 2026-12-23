// Smoke tests for the Hockey Practice Planner.
// Runs the real app in Chromium at iPhone, iPad and Mac sizes (or Android, with ANDROID=1) and checks the
// main flows: drawing, animation, saving, export/import, sharing, run mode,
// library, roster, zoom, multiple windows, offline and video.
//
//   cd hockey/tests && npm install && npx playwright install chromium
//   npm test                      (or: node smoke.mjs)
//
// Screenshots go to hockey/tests/out/.
import { chromium, webkit, devices } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { longList } from '../../shared/planner/tests/long-list.mjs';
import { sidePanel, playsFromPractice } from '../../shared/planner/tests/side-panel.mjs';
import { lineShape, lineWidth } from '../../shared/planner/tests/line-width.mjs';
import { playerMore } from '../../shared/planner/tests/player-more.mjs';
import { installGuide } from '../../shared/planner/tests/install-guide.mjs';
import { playbackFolds, openFold } from '../../shared/planner/tests/playback-folds.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');           // the hockey/ folder
const shared = path.resolve(root, '..', 'shared');
const out = path.join(here, 'out');
fs.mkdirSync(out, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let guideEdit = ''; // set by a test to act as if the guide changed on the server
let appVer = ''; // set by a test to serve the app with another APP_VERSION (an older or newer copy)
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
  // /hockey/ is the app; /shared/ holds the planner core the unbuilt modules in src/ load (SOURCE=1).
  let base = root;
  if (p.startsWith('/shared/')) { base = shared; p = p.slice('/shared/'.length); }
  else if (p.startsWith('/hockey/')) p = p.slice('/hockey/'.length) || 'index.html';
  else { res.writeHead(404); return res.end(); }
  const f = path.join(base, p);
  if (!f.startsWith(base)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, body) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(f.endsWith('how-to.html') ? body + guideEdit : appVer && f.endsWith('hockey.html') ? String(body).replace(/APP_VERSION='[\d.]+'/, `APP_VERSION='${appVer}'`) : body);
  });
});
await new Promise(r => server.listen(0, r));
const BASE = `http://localhost:${server.address().port}/hockey/`;
// SOURCE=1 tests the ES modules in src/ directly instead of the built hockey.html.
const SOURCE = !!process.env.SOURCE;
const APP = BASE + (SOURCE ? 'src/app.html' : 'hockey.html');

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

// PART runs some of the tests, so CI can share the slow Safari run between machines: a device's name
// (iPhone, iPad, Mac), Once (what needs only one screen size), or several with commas. Not set: everything.
const PARTS = process.env.PART ? process.env.PART.split(',') : null;
for (const p of PARTS || []) if (![...DEVICES.map(d => d.name), 'Once'].includes(p)) throw new Error('PART: no part named ' + p);
const inPart = name => !PARTS || PARTS.includes(name);

let passed = 0, failed = 0;
const results = [];
// Each result prints as it happens, with its seconds, so the log shows where a slow run spends its time.
// A test still going after TEST_LIMIT seconds is stuck: say which one, and stop instead of holding the job.
const TEST_LIMIT = +process.env.TEST_LIMIT || 2700, started = Date.now();
const finish = () => {
  console.log(`\n${results.filter(r => r.startsWith('  ✗')).join('\n')}\n${passed} passed, ${failed} failed in ${Math.round((Date.now() - started) / 1000)}s`);
  process.exit(failed ? 1 : 0);
};
// ONLY=regex runs just the tests whose names match (handy while working on one feature).
async function test(device, name, fn) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
  const t0 = Date.now(), done = line => { results.push(line); console.log(line.replace(/$/m, ` (${((Date.now() - t0) / 1000).toFixed(1)}s)`)); };
  const stuck = setTimeout(() => { failed++; done(`  ✗ ${device}: ${name}\n      still running after ${TEST_LIMIT} seconds, so the rest was not run`); finish(); }, TEST_LIMIT * 1000);
  try { await fn(); passed++; done(`  ✓ ${device}: ${name}`); }
  catch (e) { failed++; done(`  ✗ ${device}: ${name}\n      ${String(e && e.message || e).split('\n')[0]}`); }
  finally { clearTimeout(stuck); }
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
// WEBGL=1 turns on software WebGL in Chromium so the 🧊 3D checks run headless (slow: CI leaves it off,
// and the 3D test then checks the fallback to Flat when there is no WebGL).
const browser = await (isWebKit ? webkit : chromium).launch(!isWebKit && process.env.WEBGL ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } : {});
console.log(`Browser: ${BROWSER}`);

for (const dev of DEVICES) {
  const D = dev.name;
  if (!inPart(D)) continue;
  const ctx = await browser.newContext({ ...dev, acceptDownloads: true });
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

  await test(D, '💬 ✨ AI answers at 🟢 Rookie: the Claude app relay, guide + level sent, answer with guide links', async () => {
    const before = await page.evaluate(() => ({ lv: window.LEVEL.level(), ai: localStorage.getItem(Object.keys(localStorage).find(k => /\.ai\.v1$/.test(k)) || '') }));
    await page.evaluate(() => window.LEVEL.setLevel('rookie', { quiet: true }));
    await menuPick(page, 'help', 'ask');
    await page.check('#hcAi'); await page.waitForSelector('#askBody [data-hcact=app]');
    await page.click('#askBody [data-hcact=app]');
    await page.fill('#askBody form input', "why can't I see the 3D button?"); await page.press('#askBody form input', 'Enter');
    await page.waitForSelector('#aiRelay');
    const prompt = await page.inputValue('#arOut');
    ok(prompt.length > 40000 && /Level: 🟢 Rookie/.test(prompt) && /\{#9-animation\}/.test(prompt) && /QUESTION: why can't I see the 3D button\?/.test(prompt), 'prompt has the guide, the level and the question');
    await page.fill('#arIn', '```json\n' + JSON.stringify({ answer: 'The **🧊 3D view** is on **🟣 Pro**. Open **⚙︎ Settings → Level**.', see: ['14-settings', 'not-a-section'] }) + '\n```');
    await page.click('#aiRelay [data-r=use]');
    await page.waitForSelector('#askBody .msg.bot.ai .see');
    const links = await page.$$eval('#askBody .msg.bot.ai:last-child .see a', a => a.map(x => x.getAttribute('href')));
    ok(/(^|\/)how-to\.html#14-settings$/.test(links[0]) && !links.some(h => /not-a-section/.test(h)), links.join(' '));
    ok(/<b>🧊 3D view<\/b>/.test(await page.innerHTML('#askBody .msg.bot.ai:last-child')), 'bold rendered');
    await page.screenshot({ path: path.join(out, `${D}-ask-ai.png`) });
    await page.uncheck('#hcAi');
    await page.click('#modal [data-act=closeModal]');
    await page.evaluate(b => { window.LEVEL.setLevel(b.lv, { quiet: true }); const k = Object.keys(localStorage).find(k => /\.ai\.v1$/.test(k)); if (k) { if (b.ai) localStorage.setItem(k, b.ai); else localStorage.removeItem(k); } }, before);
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

  await test(D, 'toolbar groups open a flyout, remember the last tool, and close on a rink tap', async () => {
    const groups = await page.$$eval('#tools [data-act=toolGroup]', bs => bs.map(b => b.dataset.v));
    ok(groups.join() === 'people,gear,skating,passing,labels', groups.join());
    ok(!(await page.locator('#tools [data-act=tool][data-v=ref]').count()), 'Referee is in the People flyout, not loose');
    await page.click('#tools [data-act=toolGroup][data-v=people]');
    const items = await page.$$eval('#toolFly [data-v]', bs => bs.map(b => b.dataset.v));
    ok(items.join() === 'player,coach,ref,linesman,drop', items.join());
    const fr = await page.locator('#toolFly').boundingBox(), vw = page.viewportSize().width;
    ok(fr.x >= 0 && fr.x + fr.width <= vw, `flyout inside the window: ${JSON.stringify(fr)} / ${vw}`);
    await page.click('#toolFly [data-v=ref]');
    ok(!(await page.locator('#toolFly').count()), 'picking an item closes the flyout');
    ok(await page.getAttribute('#tools [data-act=toolGroup][data-v=people]', 'data-tool') === 'ref', 'group shows the last tool');
    // Tapping the group again re-opens it with Referee still picked; a rink tap closes it AND places a referee.
    await pickTool(page, 'select');
    await page.click('#tools [data-act=toolGroup][data-v=people]');
    ok(await page.locator('#toolFly [data-v=ref].on').count() === 1, 'Referee is picked again');
    const n = await page.evaluate(() => drill.objects.filter(o => o.type === 'ref').length);
    const c = await stageCenter(page);
    await page.mouse.click(c.x - 70, c.y + 60);
    ok(!(await page.locator('#toolFly').count()), 'rink tap closes the flyout');
    ok(await page.evaluate(() => drill.objects.filter(o => o.type === 'ref').length) === n + 1, 'rink tap placed a referee');
    await page.click('#tools [data-act=undo]');
    // Escape closes it; the last tool survives a reload (saved on this device).
    await page.click('#tools [data-act=toolGroup][data-v=passing]');
    await page.click('#toolFly [data-v=onetimer]');
    await page.click('#tools [data-act=toolGroup][data-v=gear]');
    await page.keyboard.press('Escape');
    ok(!(await page.locator('#toolFly').count()), 'Escape closes the flyout');
    ok(await page.evaluate(() => JSON.parse(localStorage.getItem('hockeyPlanner.toolLast')).passing) === 'onetimer', 'last tool saved');
    await pickTool(page, 'select');
    ok(page.errors.length === 0, page.errors.join('; '));
  });

  await test(D, 'Referee, Linesman, One-timer, Rebound and Lane draw; a lane moves nothing', async () => {
    const c = await stageCenter(page);
    const before = await page.evaluate(() => ({ o: drill.objects.length, l: drill.lines.length }));
    for (const [t, dx] of [['ref', -60], ['linesman', -30]]) { await pickTool(page, t); await page.mouse.click(c.x + dx, c.y + 40); }
    // Each has our own icon, the size of a player: orange armbands on the referee only, upright, with its tag under it.
    const offs = await page.evaluate(() => { const at = o => document.querySelector(`#stage [data-oid="${o.id}"]`), by = t => drill.objects.find(o => o.type === t), r = at(by('ref')), l = at(by('linesman')), m = objMarkup({ id: 'x', type: 'linesman', tag: 'L1' }, 0, 0, { rot: 90 });
      return { r: r.innerHTML.includes('#f26a1b'), l: l.innerHTML.includes('#f26a1b'), h: r.getBBox().height, up: /rotate\(-90\).*>L1</.test(m), big: /undefined|NaN/.test(r.outerHTML + l.outerHTML + m) }; });
    ok(offs.r && !offs.l && offs.h > 5 && offs.h < 11 && offs.up && !offs.big, 'official icons ' + JSON.stringify(offs));
    const drag = async (kind, pts) => { await pickTool(page, kind); await page.mouse.move(c.x + pts[0][0], c.y + pts[0][1]); await page.mouse.down();
      for (let i = 1; i < pts.length; i++) for (let j = 1; j <= 6; j++) await page.mouse.move(c.x + pts[i-1][0] + (pts[i][0] - pts[i-1][0]) * j / 6, c.y + pts[i-1][1] + (pts[i][1] - pts[i-1][1]) * j / 6);
      await page.mouse.up(); };
    await drag('onetimer', [[-80, 60], [-40, 20], [0, 50]]);
    await drag('rebound', [[10, 60], [60, 30], [40, 70]]);
    await drag('lane', [[-90, -30], [-20, -50]]);
    await pickTool(page, 'select');
    const r = await page.evaluate(() => ({ o: drill.objects.length, l: drill.lines.length, kinds: drill.lines.map(l => l.kind),
      offs: document.querySelectorAll('#objLayer [clip-path], #board [clip-path]').length,
      lane: !!document.querySelector('#linesLayer linearGradient'), star: [...document.querySelectorAll('#linesLayer path')].some(p => p.getAttribute('fill') === '#f59e0b'),
      laneTracks: buildTimeline().flatMap(s => s.tracks).filter(t => t.l.kind === 'lane').length }));
    ok(r.o === before.o + 2 && r.l === before.l + 3, JSON.stringify(r));
    ok(['onetimer', 'rebound', 'lane'].every(k => r.kinds.includes(k)), 'all three kinds saved: ' + r.kinds);
    ok(r.offs >= 2 && r.lane && r.star && r.laneTracks === 0, JSON.stringify(r));
    // Adjust the lane: it keeps only its two ends, the width handle widens it, and Solid / Strong stick.
    const lane = await page.evaluate(() => { const l = drill.lines.find(l => l.kind === 'lane'); selection = { kind: 'line', id: l.id }; tool = 'select'; refresh(); return { n: l.points.length, w: l.width || 1 }; });
    ok(lane.n === 2, 'a lane keeps only its two ends: ' + lane.n);
    const hb = await page.locator('[data-handle$=":w"] circle').boundingBox();
    const eb = await page.locator('[data-handle$=":1"]').boundingBox(); // the lane's far end, on screen (the rink may be turned)
    const e = { dx: hb.x - eb.x, dy: hb.y - eb.y }, n = Math.hypot(e.dx, e.dy) || 1;
    await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(hb.x + hb.width / 2 + e.dx / n * i * 4, hb.y + hb.height / 2 + e.dy / n * i * 4);
    await page.mouse.up();
    await page.click('#ctx [data-act=ctxPop][data-v=more]'); // Shade lives in the line menu's ⋯ More
    await page.click('[data-act=laneFade][data-v=solid]'); await page.click('[data-act=laneOp][data-v="0.65"]');
    const after = await page.evaluate(() => { const l = drill.lines.find(l => l.kind === 'lane'); return { w: l.width || 1, solid: !!l.solid, op: l.op }; });
    ok(after.w > lane.w && after.solid && after.op === 0.65, JSON.stringify({ lane, after }));
    await page.evaluate(() => { for (let i = 0; i < 8; i++) undo(); selection = null; refresh(); });
  });

  await test(D, '🎬 Video tutorials: Help menu lists the hockey videos and plays the right size', async () => {
    await menuPick(page, 'help', 'tutorials');
    await page.waitForSelector('#modal .tutrow');
    ok(/Create a drill and play it/.test(await page.textContent('#modal .tutlist')) && !(await page.$('#modal [data-v^="of-"]')), 'tutorial listed, no officiating ones');
    await page.click('#modal .tutrow');
    const src = await page.getAttribute('#modal video', 'src');
    ok(src.replace(/^\.\.\//, "") === `tutorials/create-drill-${dev.viewport.width < 700 ? 'iphone' : 'mac'}.mp4`, src);
    ok(!!(await page.getAttribute('#modal video track', 'src')), 'caption track');
    await page.click('#modal [data-act=closeModal]');
    ok(page.errors.length === 0, page.errors.join('; '));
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

  await test(D, 'setting hides skating lines while playing', async () => {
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

  await test(D, 'highlights the player who has the puck, not after a pass', async () => {
    // Sample 2-on-1: F1 carries (step 1), passes to F2 (step 2), F2 shoots (step 3).
    const who = (si, t) => page.evaluate(([si, t]) => { animInit(); A.si = si; A.t = t; animDraw();
      return [...frame.hl].map(id => objName(drill.objects.find(o => o.id === id)).split(' ')[0]).sort().join(','); }, [si, t]);
    ok(await who(0, 0) === 'F1', 'F1 starts with the puck: ' + await who(0, 0));
    const midPass = await page.evaluate(() => { animInit(); const st = A.steps[1], tr = st.tracks.find(x => x.l.kind === 'pass'); return tr.delay + tr.move / 2; });
    ok(await who(1, midPass) === '', 'nobody while the pass is in the air: ' + await who(1, midPass));
    ok(await who(1, 99) === 'F2', 'F2 after receiving: ' + await who(1, 99));
    ok(await page.evaluate(() => document.querySelectorAll('#objLayer .hl').length) === 1, 'one glow drawn');
    await page.screenshot({ path: path.join(out, `${D}-puck-highlight.png`) });
    // The other looks: Ring (with the pass target), Pressure, Spotlight (fades the rest), Off.
    const look = (st, si, t) => page.evaluate(([st, si, t]) => { settings.hlStyle = st; animInit(); A.si = si; A.t = t; animDraw();
      const L = document.querySelector('#objLayer .hlx'); return { st: L && L.dataset.hl, glow: document.querySelectorAll('#objLayer .hl').length,
        parts: L ? L.querySelectorAll('circle,path').length : 0, dim: document.querySelectorAll('#objLayer g[opacity=".3"]').length, hl: frame.hl.size }; }, [st, si, t]);
    for (const st of ['ring', 'pressure', 'focus']) {
      const r = await look(st, 0, 0.5);
      ok(r.st === st && r.glow === 0 && r.parts > 1, `${st} drawn instead of the glow: ` + JSON.stringify(r));
      if (st === 'focus') ok(r.dim > 0, 'spotlight fades the others');
      await page.screenshot({ path: path.join(out, `${D}-puck-highlight-${st}.png`) });
    }
    ok((await look('ring', 1, 99)).st === 'ring', 'ring follows the puck to F2');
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
    const other = await browser.newContext(dev);
    const p2 = await openApp(other, link);
    await p2.waitForSelector('[data-act=sharedAdd]');
    await p2.click('[data-act=sharedAdd]');
    const got = await p2.evaluate(() => ({ name: drill.name, lines: drill.lines.length, hash: location.hash }));
    ok(got.name === '2-on-1 rush' && got.lines === 6 && !got.hash, JSON.stringify(got));
    ok(!p2.errors.length, p2.errors.join('; '));
    await other.close();
  });

  await test(D, 'shares a whole plan by link; it opens and plays in a fresh browser', async () => {
    const link = await page.evaluate(() => planLink(plan));
    ok(/#plan=z/.test(link) && link.length < 4000, 'link ' + link.length);
    const want = await page.evaluate(() => ({ name: plan.name, d: plan.drills.map(d => [d.name, d.minutes, d.lines.length]) }));
    const other = await browser.newContext(dev);
    const p2 = await openApp(other, link);
    await p2.waitForSelector('[data-act=sharedPlanOpen]');
    ok(await p2.locator('.shplan .shrow').count() === want.d.length, 'preview lists every drill');
    await p2.screenshot({ path: path.join(out, `${D}-share-plan-preview.png`) });
    await p2.click('[data-act=sharedPlanOpen]');
    await p2.waitForFunction(() => G.A && G.A.playing, null, { timeout: 4000 });
    const got = await p2.evaluate(() => ({ name: plan.name, d: plan.drills.map(d => [d.name, d.minutes, d.lines.length]), shared: plan.shared, bar: document.querySelector('#aiDraft').textContent, hash: location.hash, n: db.plans.length }));
    ok(got.name === want.name && JSON.stringify(got.d) === JSON.stringify(want.d) && got.shared && /Shared plan/.test(got.bar) && !got.hash, JSON.stringify(got));
    await p2.evaluate(() => animReset());
    await p2.click('#aiDraft [data-act=sharedPlanKeep]');
    ok(await p2.evaluate(() => !plan.shared && document.querySelector('#aiDraft').hidden), 'kept');
    // Remove takes it back off this device
    await p2.evaluate(l => { location.hash = l.slice(l.indexOf('#')); }, link);
    await p2.waitForSelector('[data-act=sharedPlanOpen]'); await p2.click('[data-act=sharedPlanOpen]');
    await p2.evaluate(() => animReset());
    await p2.click('#aiDraft [data-act=sharedPlanRemove]');
    ok(await p2.evaluate(n => db.plans.length === n, got.n), 'removed');
    // The paste box takes plan links too
    await p2.evaluate(() => openPasteLink()); await p2.fill('#pasteUrl', link); await p2.click('[data-act=pasteGo]');
    await p2.waitForSelector('[data-act=sharedPlanOpen]');
    ok(!p2.errors.length, p2.errors.join('; '));
    await other.close();
  });

  await test(D, 'starter drill pack: every line moves a player or puck; library and starter practices by age', async () => {
    const bad = await page.evaluate(() => { const keep = G.drill, out = [];
      for (const e of STARTER_PACK) { G.drill = clone(e.drill); for (const [i, st] of buildTimeline().entries()) for (const t of st.tracks) if (!t.actor) out.push(`${e.id} step ${i + 1} ${t.l.kind}`); }
      G.drill = keep; return out; });
    ok(!bad.length, 'lines with nothing to move: ' + bad.join(', '));
    const info = await page.evaluate(() => ({ n: STARTER_PACK.length, ids: new Set(STARTER_PACK.map(e => e.id)).size, mins: STARTER_PLANS.map(t => t.drills.reduce((a, d) => a + d.minutes, 0)) }));
    ok(info.n === 52 && info.ids === info.n, JSON.stringify(info));
    // USA Hockey rule 604: no body checking at 12U and below, girls'/women's or non-check adult. Those drills say so and are never picked for the coach.
    const chk = await page.evaluate(() => { const b = STARTER_PACK.filter(e => e.tags.includes('Body checking')); return { n: b.length, ages: [...new Set(b.flatMap(e => e.tags.filter(t => /^U\d|Adult/.test(t))))].sort().join(), said: b.every(e => /^Body-checking hockey only/.test(e.drill.notes) && e.noAuto), rest: STARTER_PACK.every(e => e.tags.includes('Body checking') || !e.noAuto) }; });
    ok(chk.n === 2 && chk.ages === 'U14,U16+' && chk.said && chk.rest, JSON.stringify(chk));
    const carry = await page.evaluate(() => { const keep = G.drill, out = []; for (const e of STARTER_PACK) { G.drill = clone(e.drill); buildTimeline().forEach((st, i) => st.tracks.forEach(t => { if (t.l.kind === 'carry' && !t.puck) out.push(e.id + ' step ' + (i + 1)); })); } G.drill = keep; return out; });
    ok(!carry.length, 'carries with no puck: ' + carry.join(', '));
    const was = await page.evaluate(() => ({ plan: plan.id, drill: drill.id }));
    ok(JSON.stringify(info.mins) === '[45,60,60,75,75,60]', 'practice lengths ' + info.mins);
    await page.evaluate(() => openLibrary());
    await page.selectOption('#libShow', 'starter');
    ok(await page.locator('.libitem').count() === info.n, 'starter pack listed');
    await page.click('#libTagRow [data-v=U8]');
    await page.screenshot({ path: path.join(out, `${D}-starter-library.png`) });
    const n = await page.evaluate(() => plan.drills.length);
    await page.click('.libitem [data-act=libAdd]');
    ok(await page.evaluate(n => plan.drills.length === n + 1 && !drill.libId && drill.lines.length > 0, n), 'added a starter drill');
    await page.evaluate(() => { const d = drill; plan.drills = plan.drills.filter(x => x !== d); });
    ok(await page.evaluate(() => db.library.every(x => !x.starter)), 'pack not saved in the library');
    await page.evaluate(() => { G.libShow = 'all'; G.libTags = []; });
    const plans = await page.evaluate(() => db.plans.length);
    await page.evaluate(() => openNewPlan());
    await page.screenshot({ path: path.join(out, `${D}-new-plan-starters.png`) });
    await page.click('#pp-starter [data-v=sU10]');
    const sp = await page.evaluate(() => ({ n: db.plans.length, name: plan.name, d: plan.drills.length, drawn: plan.drills.every(d => d.lines.length > 0), min: sumMin(plan) }));
    ok(sp.n === plans + 1 && sp.d === 6 && sp.drawn && sp.min === 60, JSON.stringify(sp));
    await page.evaluate(w => { const p = plan; db.plans = db.plans.filter(x => x !== p); openPlan(w.plan); openDrill(w.drill); closeDrawer(); }, was);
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

  await test(D, '📝 practice review after Finish, and the next practice from it', async () => {
    const was = await page.evaluate(() => ({ plan: plan.id, drill: drill.id, n: db.plans.length }));
    await page.evaluate(() => { openDrill(plan.drills[plan.drills.length - 1].id); ACT.runStart(); });
    await page.click('[data-act=runNext]');
    await page.waitForSelector('#modal.show .revcard');
    const ids = await page.evaluate(() => plan.drills.map(d => d.id));
    await page.click('[data-act=revOverall][data-v=great]');
    await page.click(`[data-act=revDrill][data-id="${ids[0]}"][data-v=up]`);
    await page.click(`[data-act=revDrill][data-id="${ids[0]}"][data-v=easy]`);
    if (ids[1]) await page.click(`[data-act=revDrill][data-id="${ids[1]}"][data-v=down]`);
    await page.fill('#revNext', 'Backchecking');
    await page.screenshot({ path: path.join(out, `${D}-review.png`) });
    await page.click('[data-act=revSave]');
    const r = await page.evaluate(() => ({ rv: plan.review, txt: G.review.text(plan), min: sumMin(plan), names: plan.drills.map(d => d.name) }));
    ok(r.rv && r.rv.overall === 'great' && r.rv.drills[ids[0]].r === 'up' && r.rv.drills[ids[0]].lvl === 'easy' && /Backchecking/.test(r.txt), JSON.stringify(r.rv));
    await page.click('#modal [data-act=revNext]');
    const nx = await page.evaluate(() => ({ n: db.plans.length, min: sumMin(plan), rev: !!plan.review, name: plan.name, first: plan.drills[0].notes }));
    ok(nx.n === was.n + 1 && !nx.rev && /\(next\)$/.test(nx.name) && nx.min === r.min && nx.first.startsWith('⬆︎'), JSON.stringify(nx));
    await page.evaluate(w => { closeModal(); const p = plan; db.plans = db.plans.filter(x => x !== p); const o = db.plans.find(x => x.id === w.plan); delete o.review; o.ranAt = 0; openPlan(w.plan); openDrill(w.drill); }, was);
  });

  await test(D, 'saves a drill to the library and adds it to the plan', async () => {
    await page.evaluate(() => openLibSave());
    await page.click('#lsTags [data-v=Rushes]');
    await page.click('[data-act=libSaveGo]');
    await page.evaluate(() => openLibrary());
    await page.click('#libTagRow [data-v=Rushes]');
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

  await test(D, '👥 Team: positions, lines filled from the roster, Use lines names a drill by position', async () => {
    const r = await page.evaluate(() => {
      settings.roster.A = parseRoster('A', '9 Sam Cole LW\n17 Jake Smith C\n12 Max Ruiz RW\n4 Ava Lee D\n5 Kai Park D\n30 Lia Wong G\n8 Noor Ali');
      G.teamSide = 'A'; openTeam('lines'); ACT.linesFill();
      const L = linesData(), name = id => (rosterById(id) || {}).name || '';
      const line1 = L.f[0].map(name), pair1 = L.d[0].map(name), g1 = name(L.g[0][0]);
      // A drill with LW / C / RW / D / D / G players (Team A)
      const d = newDrill('Lines test'); const mk = (role, x) => ({ id: uid(), type: 'player', team: 'A', role, num: 1, x, y: 40 });
      d.objects = [mk('LW', 60), mk('C', 70), mk('RW', 80), mk('D', 90), mk('D', 100), mk('G', 185)]; plan.drills.push(d); openDrill(d.id);
      ACT.useLines(); document.querySelector('[data-ul=f]').value = '1'; document.querySelector('[data-ul=d]').value = '1'; document.querySelector('[data-ul=g]').value = '1'; ACT.useLinesGo();
      const names = drill.objects.map(o => o.pname || '');
      // Changing the lines updates the drill
      openTeam('lines'); const sel = document.querySelector('[data-ln="f.0.1"]'); sel.value = settings.roster.A.find(x => x.name === 'Noor Ali').id; sel.dispatchEvent(new Event('change', { bubbles: true }));
      const after = drill.objects[1].pname; closeModal();
      return { pos: settings.roster.A.map(x => x.pos).join(','), line1, pair1, g1, names, after, chip: useLinesText(drill), box: document.querySelector('#teamBox').textContent };
    });
    ok(r.pos === 'LW,C,RW,D,D,G,', 'positions ' + r.pos);
    ok(r.line1.join() === 'Sam Cole,Jake Smith,Max Ruiz' && r.pair1.join() === 'Ava Lee,Kai Park' && r.g1 === 'Lia Wong', JSON.stringify(r));
    ok(r.names.join() === 'Sam Cole,Jake Smith,Max Ruiz,Ava Lee,Kai Park,Lia Wong', 'drill names ' + r.names);
    ok(r.after === 'Noor Ali' && r.chip === 'Line 1 · D pair 1 · Goalie 1' && /Line 1/.test(r.box), JSON.stringify(r));
    ok(!(await page.evaluate(() => JSON.stringify(packDrill(drill)))).match(/Sam|Noor|useLines/), 'names leaked into share link');
    // The Players tab: one row per player, editing a row renames players on the drill
    await page.evaluate(() => { G.teamSide = 'A'; openTeam('players'); });
    ok(await page.locator('.rrow').count() === 7, 'rows');
    await page.screenshot({ path: path.join(out, `${D}-team-players.png`) });
    await page.evaluate(() => { const i = document.querySelector('.rrow .rname'); i.value = 'Sammy Cole'; i.dispatchEvent(new Event('change', { bubbles: true })); });
    ok(await page.evaluate(() => drill.objects[0].pname) === 'Sammy Cole', 'rename follows');
    await page.evaluate(() => openTeam('lines')); await page.screenshot({ path: path.join(out, `${D}-team-lines.png`) });
    await page.evaluate(() => closeModal());
  });

  await test(D, 'number + position labels (12F, 4D) from the roster, plain label without one', async () => {
    const r = await page.evaluate(() => {
      const was = settings.labelMode; settings.labelMode = 'jerseyPos';
      const labs = drill.objects.filter(o => o.type === 'player' && o.rid).map(innerLabel);
      const plain = innerLabel({ type: 'player', team: 'A', role: 'D', num: 2 });
      settings.labelMode = was; return { labs, plain };
    });
    ok(['9F', '4D', '30G'].every(x => r.labs.includes(x)), r.labs.join(','));
    ok(r.plain === 'D2', 'fallback ' + r.plain);
  });

  await test(D, '👪 Parent link: read-only page with drills, video link and Watch; names only when turned on', async () => {
    const link = await page.evaluate(async () => {
      drill.video = 'https://youtu.be/abc123'; for (const p of db.plans) delete p.parents; plan.parents = true; plan.date = today();
      G.settings.parentView = { notes: true, names: false, msg: 'Be dressed by 5:45' };
      return location.href.split('#')[0] + '#team=' + await linkCode(pvPayload(pvPlans(), pvOpts())); });
    ok(!/Sammy|Noor|Lia/.test(await page.evaluate(() => JSON.stringify(pvPayload(pvPlans(), pvOpts())))), 'no names by default');
    const other = await browser.newContext(dev);
    const p2 = await openApp(other, link);
    await p2.waitForSelector('#pview .pvd');
    const v = await p2.evaluate(() => ({ n: document.querySelectorAll('#pview .pvd').length, msg: document.querySelector('.pvmsg').textContent, vid: !!document.querySelector('#pview a[href="https://youtu.be/abc123"]'), hash: location.hash.slice(0, 6), plans: db.plans.length }));
    ok(v.n >= 2 && /5:45/.test(v.msg) && v.vid && v.hash === '#team=', JSON.stringify(v));
    await p2.screenshot({ path: path.join(out, `${D}-parent-view.png`) });
    await p2.click('#pview [data-act=pvWatch]');
    await p2.waitForFunction(() => G.A && G.A.playing, null, { timeout: 4000 });
    const w = await p2.evaluate(() => ({ edit: editMode, bar: document.querySelector('#pvBar').textContent, inDb: db.plans.includes(plan) }));
    ok(!w.edit && /Team page/.test(w.bar) && !w.inDb, JSON.stringify(w));
    await p2.screenshot({ path: path.join(out, `${D}-parent-watch.png`) });
    await p2.click('#pvBar [data-act=pvBack]');
    const back = await p2.evaluate(() => ({ open: document.body.classList.contains('pvopen'), edit: editMode, inDb: db.plans.includes(plan) }));
    ok(back.open && back.edit && back.inDb, JSON.stringify(back));
    ok(!p2.errors.length, p2.errors.join('; '));
    await other.close();
    // With names on, first names and numbers ride along and show on the players
    const named = await page.evaluate(() => { G.settings.parentView.names = true; const x = pvUnpack(JSON.parse(JSON.stringify(pvPayload(pvPlans(), pvOpts())))); G.settings.parentView.names = false;
      return x.plans[0].drills.flatMap(d => d.objects.filter(o => o.pname).map(o => o.pname + '#' + o.jersey)); });
    ok(named.includes('Sammy#9') && !named.some(n => /Cole/.test(n)), 'first names: ' + named);
    // The coach's window: tick practices, preview, copy a snapshot link
    await page.evaluate(() => { G.pvKind = 'snap'; openParentShare(); });
    await page.screenshot({ path: path.join(out, `${D}-parent-share.png`) });
    await page.click('[data-act=pvGo]'); await page.waitForSelector('#shareUrl');
    ok(/#team=z/.test(await page.inputValue('#shareUrl')), 'snapshot link');
    await page.evaluate(() => { closeModal(); delete drill.video; });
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
    // The end button flips back to the right end, and Half/Zone keep the end you are on.
    const back = await page.evaluate(() => { ACT.flipEnd(); const a = drill.view; ACT.flipEnd(); ACT.view({ dataset: { v: 'zone' } }); const b = drill.view; ACT.flipEnd(); const c = drill.view; ACT.flipEnd(); ACT.view({ dataset: { v: 'half' } }); return [a, b, c].join(','); });
    ok(back === 'half,zoneL,zone', back);
  });

  await test(D, 'captions, line timing and stations', async () => {
    await page.evaluate(() => { openDrill(plan.drills[1].id); drill.captions = { 1: 'Wide lane', 2: 'Backdoor pass' }; const l = drill.lines.find(x => x.kind === 'pass'); l.delay = 1; l.speed = 1.5; drill.stations.n = 3; refresh(); renderRink(); });
    await page.click('[data-act=animNext]');
    await page.waitForFunction(() => document.querySelector('#capView').textContent.includes('Wide lane'));
    const t = await page.evaluate(() => A.steps[1].tracks.map(x => x.delay));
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

  await test(D, 'stations: coach and focus, rotation chart, view split, Run practice groups', async () => {
    await page.evaluate(() => { openDrill(plan.drills[0].id); drill.minutes = 24; drill.view = 'full'; plan.groups = []; renderAll(); document.querySelector('#stnBox [data-act=stnN][data-v="3"]').click(); });
    ok(await page.evaluate(() => drill.stations.n === 3 && drill.stations.every === 8 && drill.minutes === 24), 'picking 3 keeps 24 min and rotates every 8');
    await page.evaluate(() => { const set = (sel, v) => { const e = document.querySelector(sel); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
      set('#stnEvery', '6'); set('[data-stn="0"]', 'Shooting'); set('[data-stc="0"]', 'Coach Mike'); set('[data-stf="0"]', 'Quick release'); });
    const s = await page.evaluate(() => ({ m: drill.minutes, st: drill.stations, rows: document.querySelectorAll('#stnChart tbody tr').length, tot: document.querySelector('#stnTot').textContent }));
    ok(s.m === 18 && s.st.coaches[0] === 'Coach Mike' && s.st.focus[0] === 'Quick release' && s.rows === 3 && /3 rotations × 6 min = 18 min/.test(s.tot), JSON.stringify(s));
    // on a half view the stations split what is on screen
    const half = await page.evaluate(() => { drill.view = 'half'; const L = stnLayout(drill, stnRegions()); drill.view = 'full'; return L.R.map(r => r.x); });
    ok(half.length === 3 && half.every(x => x >= 97), 'half-view stations ' + half);
    // Run practice: gold group chips, then the Rotate card when the timer goes off
    await page.evaluate(() => { runStart(); runToggle(); });
    await page.waitForFunction(() => document.querySelector('#rinkLayer, #stage').innerHTML.includes('Group 1'));
    await page.evaluate(() => { run.start -= 6 * 60e3 + 500; });
    await page.waitForFunction(() => { const b = document.querySelector('#rotBanner'); return b && !b.hidden; });
    ok(await page.evaluate(() => stnRot === 1 && /Group 3/.test(document.querySelector('#rotBanner').textContent) && /2\/3/.test(document.querySelector('#runRot').textContent)), 'rotation 2');
    await page.screenshot({ path: path.join(out, `${D}-stations-run.png`) });
    await page.evaluate(() => { runStop(); });
    ok(await page.evaluate(() => { doPrint('full'); return document.querySelector('#printArea table.stnc') && /Coach Mike/.test(document.querySelector('#printArea').textContent); }), 'stations on the printed plan');
    ok(page.errors.length === 0, page.errors.join('; '));
  });

  await test(D, '📄 Practice as PDF: one page, more pages for a long plan', async () => {
    const r = await page.evaluate(async () => { const one = await planPDFCanvases(); const b = pdfFromCanvases(one); const head = await b.slice(0, 5).text(), txt = await b.text();
      const save = plan.drills.slice(); while (plan.drills.length < 14) plan.drills.push({ ...JSON.parse(JSON.stringify(save[0])), id: 'pdf' + plan.drills.length });
      const many = await planPDFCanvases(); plan.drills = save; return { n: one.length, head, count: /\/Count 1\b/.test(txt), many: many.length, w: one[0].width, h: one[0].height }; });
    ok(r.n === 1 && r.head === '%PDF-' && r.count && r.many === 2 && r.w === 1700 && r.h === 2200, JSON.stringify(r));
    await page.evaluate(() => { drill.stations.n = 0; renderAll(); });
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

  await test(D, '🧊 3D view plays the drill on a 3D rink and goes back to Flat', async () => {
    await page.evaluate(() => { const b = document.querySelector('#camSeg [data-v="3d"]'); b.scrollIntoView(); b.click(); });
    // three.js loads on demand; a browser with no WebGL falls back to Flat with a message
    await page.waitForFunction(() => (cam === '3d' && document.querySelector('#v3 canvas')) || (cam === 'flat' && /3D/.test(document.querySelector('#toast').textContent)), null, { timeout: 15000 });
    if (await page.evaluate(() => cam === '3d')) {
      ok(await page.evaluate(() => getComputedStyle(document.querySelector('#board')).visibility === 'hidden'), 'flat board hidden behind the 3D view');
      // GitHub's machines have no graphics card, so in Safari's engine each 3D picture takes up to seconds, and this
      // test took 5 to 17 minutes, nearly all of it drawing. The checks read the scene, not the picture, so rest
      // nine times as long as the last picture took; draw3d() draws one for certain (screenshots, graphics memory).
      await page.evaluate(() => { const R = V3.R, draw = R.render, gl = R.getContext(), px = new Uint8Array(4); let next = 0, busy = false;
        // The ice's mirror draws itself from inside a picture: that is part of the same one.
        const now = (...a) => { if (busy) return draw.apply(R, a); const t = performance.now(); busy = true; try { draw.apply(R, a); } finally { busy = false; } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); /* waits until it is really drawn */ const e = performance.now(); next = e + 9 * (e - t); };
        window.__draw3d = () => now(V3.scene, V3.cam); window.__drawAll = on => { R.render = on ? now : (...a) => { if (busy || performance.now() >= next) now(...a); }; }; __drawAll(false); });
      const draw3d = () => page.evaluate(() => __draw3d());
      await page.click('#v3bar [data-v=goalie]');
      ok(await page.evaluate(() => document.querySelector('#v3bar [data-v=goalie]').classList.contains('on')), 'Goalie preset on');
      await page.evaluate(() => document.querySelector('#btnPlay').click()); await page.waitForTimeout(600);
      ok(await page.evaluate(() => !!(A && A.playing)), 'plays in 3D');
      await draw3d(); await page.screenshot({ path: path.join(out, `${D}-3d.png`) });
      await page.evaluate(() => document.querySelector('[data-act=animReset]').click());
      // 👁 Player's eye: a tap on a player rides along at their helmet
      // Aim only once the camera has stopped: on a slow test machine it can still be gliding from the
      // Goalie view after a fixed wait, and the tap then lands where the player no longer is.
      await page.click('#v3bar [data-v=tv]'); await page.waitForFunction(() => !V3.tw, null, { timeout: 15000 });
      const pt = await page.evaluate(() => { const e = [...V3.objs.values()].find(e => e.legs && e.o.type === 'player' && e.o.role !== 'G'); const v = new V3.T.Vector3(e.g.position.x, 3, e.g.position.z).project(V3.cam), r = V3.R.domElement.getBoundingClientRect();
        return { id: e.o.id, x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; });
      await page.mouse.click(pt.x, pt.y); await page.waitForFunction(id => V3.pov === id && !V3.objs.get(id).g.visible, pt.id, { timeout: 5000 }).catch(() => {}); // the next frame drawn
      ok(await page.evaluate(id => V3.preset === 'pov' && V3.pov === id && document.querySelector('#v3bar [data-v=pov]').classList.contains('on'), pt.id), 'tap a player → their eyes');
      ok(await page.evaluate(id => { const e = V3.objs.get(id), c = V3.cam.position; return !e.g.visible && Math.hypot(c.x - e.g.position.x, c.z - e.g.position.z) < 2 && c.y > 4 && c.y < 9; }, pt.id), 'camera at their helmet, their own figure hidden');
      await page.click('#v3bar [data-v=top]');
      ok(await page.evaluate(() => V3.preset === 'top' && !V3.pov), 'a preset leaves the player view');
      // 🔝 From above, the hanging lights and scoreboard are out of the way; from the stands they are back
      await page.waitForFunction(() => !V3.tw && !V3.over.visible, null, { timeout: 15000 });
      await page.click('#v3bar [data-act=v3preset][data-v=tv]'); await page.waitForFunction(() => !V3.tw && V3.over.visible, null, { timeout: 15000 });
      await page.click('#v3bar [data-act=v3preset][data-v=top]'); await page.waitForFunction(() => !V3.tw, null, { timeout: 15000 });
      // ✨ Highlight styles: glow → ring → pressure → focus → off → glow, saved in settings
      const seen = [];
      for (let i = 0; i < 5; i++) { await page.click('#v3bar [data-act=v3hl]'); seen.push(await page.evaluate(() => settings.hlStyle + ':' + document.querySelector('#v3bar [data-act=v3hl]').textContent)); }
      ok(seen.join() === 'ring:✨ Ring,pressure:✨ Pressure,focus:✨ Spotlight,off:✨ Off,glow:✨ Glow', 'cycles styles: ' + seen.join());
      await page.click('#v3bar [data-act=v3hl]'); await page.click('#v3bar [data-act=v3hl]'); // pressure
      await page.evaluate(() => { document.querySelector('#btnPlay').click(); }); await page.waitForTimeout(900);
      ok(await page.evaluate(() => settings.hlStyle === 'pressure' && V3.hlG && V3.hlG.parent === V3.scene), 'pressure marks layer in the scene');
      await page.evaluate(() => { document.querySelector('[data-act=animReset]').click(); settings.hlStyle = 'glow'; });
      // 🧍 Players' look: 🎮 Game (the HD model, painted uniforms) → Lifelike → Detailed → Simple, and the arena effects
      await page.waitForFunction(() => V3.hd || V3.hdFailed, null, { timeout: 15000 });
      ok(await page.evaluate(() => !!V3.hd && [...V3.objs.values()].some(e => e.game && e.g.getObjectByProperty('isSkinnedMesh', true) && e.stick.userData.low)), 'Game players are the HD skinned model with a flexing stick');
      // 🪖 Helmets and goalie masks: built on every head, and skaters share one geometry
      const gear = await page.evaluate(async () => { const out = [], wait = () => new Promise(r => setTimeout(r, 0)); if (!drill.objects.some(o => o.role === 'G')) out.push('nogoalie');
        for (let i = 0; i < 3; i++) { settings.face3d = ['visor', 'cage', 'none'][i]; V3.sig = ''; V3.tick(); await wait();
          const es = [...V3.objs.values()].filter(e => e.game && e.o.type === 'player'), sk = es.filter(e => !e.goalie).map(e => e.head.getObjectByName('gear')); out.push(es.length > 0 && es.every(e => e.head.getObjectByName('gear')) && new Set(sk.map(g => g.children[0].geometry)).size <= 1); }
        delete settings.face3d; V3.sig = ''; return out.filter(x => x !== 'nogoalie'); });
      ok(gear.length === 3 && gear.every(Boolean), 'the helmet with each face guard, and the goalie mask: ' + gear.join());
      // 🧤 Goalie gloves: the blocker's board and the catcher's opening face the way the goalie faces, and the stick hand is right behind the board
      const mitts = await page.evaluate(async () => { const added = !drill.objects.some(o => o.role === 'G'); if (added) drill.objects.push({ id: 'gtest', type: 'player', team: 'B', role: 'G', num: 1, x: 189, y: 42.5 });
        V3.sig = ''; V3.tick(); await new Promise(r => setTimeout(r, 300)); V3.dirty = true; V3.tick();
        const T = V3.T, e = [...V3.objs.values()].find(e => e.game && e.goalie), dir = o => new T.Vector3(1, 0, 0).transformDirection(o.matrixWorld), at = o => o.getWorldPosition(new T.Vector3()); e.g.updateMatrixWorld(true);
        const f = dir(e.g), s = e.g.scale.x, r = [dir(e.blocker).dot(f), dir(e.catcher).dot(f), at(e.blocker).distanceTo(at(e.arms[1].hand)) / s, at(e.catcher).distanceTo(at(e.arms[0].hand)) / s, ...e.legs.map(l => { const m = l.getObjectByName('pad'); return m ? dir(m).dot(f) : 0; })].map(v => +v.toFixed(2));
        if (added) { drill.objects = drill.objects.filter(o => o.id !== 'gtest'); V3.sig = ''; V3.tick(); } return r; });
      ok(mitts[0] > .95 && mitts[1] > .95 && mitts[2] < 1 && mitts[3] < 1 && mitts[4] > .8 && mitts[5] > .8, 'the blocker, catcher and leg pads face the shooter: ' + mitts.join());
      // 🏒 Both hands stay on the stick, puck or not: skating forward, backward and through the stop at the end
      const hands = await page.evaluate(async () => { const keep = [drill.objects, drill.lines, V3.manual], P = (id, y) => ({ id, type: 'player', team: 'A', role: 'F', num: 1, x: 40, y }), Ln = (kind, by, y) => ({ id: 'l' + by, kind, by, step: 1, color: '#111', points: [{ x: 40, y }, { x: 80, y: y + 4 }, { x: 120, y }] });
        drill.objects = [P('h1', 20), { id: 'hp', type: 'puck', x: 42, y: 20 }, P('h2', 42), P('h3', 62)]; drill.lines = [Ln('carry', 'h1', 20), Ln('skate', 'h2', 42), Ln('back', 'h3', 62)];
        const T = V3.T, draw = V3.R.render, worst = { h1: 0, h2: 0, h3: 0 }; V3.manual = true; cancelAnimationFrame(V3.raf); V3.clock = 1; V3.sig = ''; V3.R.render = () => {}; animInit(); A.playing = false; A.si = 0;
        for (let t = 0; t < A.steps[0].dur; t += 1 / 20) { A.t = t; animDraw(); V3.clock += 1 / 20; V3.dirty = true; V3.tick();
          for (const id in worst) { const e = V3.objs.get(id); e.g.updateMatrixWorld(true); const a = e.stick.localToWorld(new T.Vector3(0, 0, 0)), ax = e.stick.localToWorld(new T.Vector3(0, e.stick.userData.L, 0)).sub(a);
            e.arms.forEach((m, i) => { const h = m.hand.localToWorld(m.hold.clone()), u = Math.max(0, Math.min(1, h.clone().sub(a).dot(ax) / ax.lengthSq())); worst[id] = Math.max(worst[id], a.clone().addScaledVector(ax, u).distanceTo(h) / e.g.scale.x); }); } }
        V3.R.render = draw; [drill.objects, drill.lines, V3.manual] = keep; V3.sig = ''; document.querySelector('[data-act=animReset]').click(); V3.tick(); return worst; });
      ok(Object.values(hands).every(d => d < .1), 'the grip of both gloves within 0.1 ft of the shaft (with the puck, without, backward): ' + JSON.stringify(hands));
      // 🧤 Shots too: through a wrist shot and a slap shot both gloves stay closed on the shaft and out of the jersey, with the thumb toward the blade
      const swings = await page.evaluate(async () => { const keep = [drill.objects, drill.lines, V3.manual], T = V3.T, draw = V3.R.render, out = {}; V3.manual = true; cancelAnimationFrame(V3.raf); V3.clock = 1; V3.R.render = () => {};
        for (const [name, x] of [['wrist', 150], ['slap', 110]]) { if (A) document.querySelector('[data-act=animReset]').click();
          drill.objects = [{ id: 'h1', type: 'player', team: 'A', role: 'F', num: 1, x, y: 40 }, { id: 'hp', type: 'puck', x: x + 2, y: 40 }]; drill.lines = [{ id: 'ls', kind: 'shot', step: 1, color: '#111', points: [{ x: x + 2, y: 40 }, { x: 188, y: 42.5 }] }]; V3.sig = ''; animInit(); A.playing = false;
          let off = 0, inside = 0, thumb = 1, style = ''; for (let t = 0; t < A.steps[0].dur; t += 1 / 30) { A.t = t; animDraw(); V3.clock += 1 / 30; V3.dirty = true; V3.tick(); const e = V3.objs.get('h1'), act = V3.acts.get('h1'); if (act) style = act.style; e.g.updateMatrixWorld(true);
            const st = e.stick.matrixWorld.clone().invert(), ch = e.chest.matrixWorld.clone().invert(), blade = new T.Vector3(0, -1, 0).transformDirection(e.stick.matrixWorld);
            for (const m of e.arms) { const h = m.hand.localToWorld(m.hold.clone()), l = h.clone().applyMatrix4(st), c = h.clone().applyMatrix4(ch), q = 1 - (c.z / .9) ** 2; off = Math.max(off, Math.hypot(l.x, l.z)); thumb = Math.min(thumb, new T.Vector3(1, 0, 0).transformDirection(m.hand.matrixWorld).dot(blade));
              if (q > 0 && c.y > -1.5 && c.y < 1) inside = Math.max(inside, .62 * Math.sqrt(q) - c.x); } }
          out[name] = [style, +off.toFixed(2), +inside.toFixed(2), +thumb.toFixed(2)]; }
        V3.R.render = draw; document.querySelector('[data-act=animReset]').click(); [drill.objects, drill.lines, V3.manual] = keep; V3.sig = ''; V3.tick(); return out; });
      ok(swings.wrist[0] === 'wrist' && swings.slap[0] === 'slap' && Object.values(swings).every(([, off, inside, thumb]) => off < .15 && inside <= 0 && thumb > .9), 'gloves on the shaft and outside the jersey through a wrist and a slap shot: ' + JSON.stringify(swings));
      // 🏒 The puck rides on the blade: carried, waiting for a wrist shot, and once a pass arrives; the blade is flat on the ice and never jumps away from it
      const onBlade = await page.evaluate(async () => { const keep = [drill.objects, drill.lines, V3.manual], T = V3.T, draw = V3.R.render, out = {}; V3.manual = true; cancelAnimationFrame(V3.raf); V3.clock = 1; V3.R.render = () => {};
        const P = (id, x, y) => ({ id, type: 'player', team: 'A', role: 'F', num: 1, x, y }), run = { carry: ['h1', .3, .8, [[40, 40], [120, 40]]], shot: ['h1', .2, .26, [[150, 40], [188, 42.5]]], pass: ['h2', 1, 1.6, [[60, 30], [100, 55]]] };
        for (const [kind, [id, t0, t1, pts]] of Object.entries(run)) { if (A) document.querySelector('[data-act=animReset]').click();
          drill.objects = [P('h1', ...pts[0]), { id: 'hp', type: 'puck', x: pts[0][0] + 2, y: pts[0][1] }]; if (kind === 'pass') drill.objects.push(P('h2', ...pts[1])); drill.lines = [{ id: 'ls', kind, by: kind === 'carry' ? 'h1' : undefined, step: 1, color: '#111', points: pts.map(([x, y]) => ({ x, y })) }]; V3.sig = ''; animInit(); A.playing = false; const dur = A.steps[0].dur;
          let far = 0, step = 0, last = null; for (let t = 0; t < dur * t1; t += 1 / 60) { A.t = Math.min(t, dur); animDraw(); V3.clock += 1 / 60; V3.dirty = true; V3.tick(); const e = V3.objs.get(id), pk = V3.objs.get('hp').g; e.g.updateMatrixWorld(true);
            const l = e.stick.userData.blade.worldToLocal(pk.position.clone()); if (t > dur * t0 + .25 * (kind === 'pass')) far = Math.max(far, Math.hypot(Math.max(0, .3 - l.x, l.x - 1.15), l.z)); if (last) step = Math.max(step, last.distanceTo(pk.position)); last = pk.position.clone(); }
          out[kind] = [+far.toFixed(2), +step.toFixed(2)]; }
        V3.R.render = draw; document.querySelector('[data-act=animReset]').click(); [drill.objects, drill.lines, V3.manual] = keep; V3.sig = ''; V3.tick(); return out; });
      ok(Object.values(onBlade).every(([far, step]) => far < 1 && step < 3), 'the puck stays on the blade when carried, before a shot and after a pass: ' + JSON.stringify(onBlade));
      // 🦓 Officials: real human bodies, a man and a woman, armbands on the referee only, and the drawn official when a model can't load
      await page.evaluate(() => { drill.objects.push({ id: 'oft1', type: 'ref', x: 60, y: 30, num: 1 }, { id: 'oft2', type: 'linesman', x: 70, y: 30, num: 7 }); V3.offWho = { oft1: false, oft2: true }; V3.sig = ''; V3.dirty = true; V3.tick(); });
      // Nothing is drawn while the two models load: on a slow test machine a tablet-size software 3D picture takes seconds, and the second model never arrived in time.
      await page.evaluate(() => { V3.__draw = V3.R.render; V3.R.render = () => {}; });
      await page.waitForFunction(() => { V3.sig = ''; V3.dirty = true; V3.tick(); return ['oft1', 'oft2'].every(id => V3.objs.get(id) && V3.objs.get(id).real); }, null, { timeout: 60000, polling: 300 }).catch(() => {});
      await page.evaluate(() => { V3.R.render = V3.__draw; delete V3.__draw; });
      const offs = await page.evaluate(() => { const e = V3.objs.get('oft1'), f = V3.objs.get('oft2'), n = q => { let c = 0; q.g.traverse(m => { if (m.name === 'kit') c = m.geometry.index.count; }); return c; }; return [e.real && e.who.g, f.real && f.who.g, n(e) > 0 && n(f) > 0, !e.kit.num && !f.kit.num].join(); });
      ok(offs === 'm,w,true,true', 'officials are real human models, man and woman, no number: ' + offs);
      const drawn = await page.evaluate(async () => { const m = OR.m; OR.m = { failed: true }; for (let i = 0; i < 60; i++) { V3.sig = ''; V3.dirty = true; V3.tick(); const e = V3.objs.get('oft1'); if (e && e.official && !e.real) break; await new Promise(r => setTimeout(r, 200)); }
        const e = V3.objs.get('oft1'), r = !!(e.official && !e.real); OR.m = m; drill.objects = drill.objects.filter(o => !/^oft/.test(o.id)); delete V3.offWho; V3.sig = ''; V3.tick(); return r; });
      ok(drawn, 'the drawn official stands in when the human model cannot load');
      // Hockey has one look: no 🧍 button, and an older saved look shows as Game. Settings keeps Player names.
      const looks = await page.evaluate(() => { const keep = settings.look3d, r = ['simple', 'lifelike', 'detailed', undefined].map(l => { settings.look3d = l; V3.sig = ''; V3.dirty = true; V3.tick(); return [...V3.objs.values()].filter(e => e.legs && !e.official).every(e => e.game); }); settings.look3d = keep; V3.sig = ''; V3.tick(); return r.join(); });
      ok(looks === 'true,true,true,true' && !await page.locator('#v3bar [data-act=v3look]').count(), 'one 3D look, Game, also with an older saved look: ' + looks);
      // Low quality: lighter helmets and the drawn official. Auto goes there by itself when a drill plays slowly.
      const low = await page.evaluate(async () => { const n = () => { let c = 0; V3.group.traverse(m => { if (m.isMesh) c += (m.geometry.index || m.geometry.attributes.position).count / 3; }); return c; }, keep = settings.q3d;
        settings.q3d = 'auto'; V3.sig = ''; V3.tick(); const a = n(); V3.slow = 1; V3.sig = ''; V3.fxApply(); V3.tick(); const b = n(), arena = V3.fx.visible; V3.slow = 2; V3.fxApply(); const plain = !V3.fx.visible && !V3.R.shadowMap.enabled;
        delete V3.slow; settings.q3d = keep; V3.sig = ''; V3.fxApply(); V3.tick(); return [b < a * .85, arena, plain, V3.fx.visible].join(); });
      ok(low === 'true,true,true,true', 'a slow device gets lighter players, then a plain arena: ' + low);
      // Going from drill to drill gives the graphics memory back.
      const mem = await page.evaluate(() => { __drawAll(true); const go = () => { for (let i = 0; i < 4; i++) { const o = drill.objects.find(o => o.type === 'player'); o.color = ['#ff0000', '#00ff00', '#0000ff', undefined][i]; V3.sig = ''; V3.dirty = true; V3.tick(); } return V3.R.info.memory.textures + V3.R.info.memory.geometries; }; const a = go(); go(); const more = go() - a; __drawAll(false); return more; });
      ok(mem <= 2, 'changing drills keeps no old 3D figures in memory: ' + mem);
      ok(await page.evaluate(() => V3.R.shadowMap.enabled && V3.mirror.visible && V3.fx.visible), 'arena effects on: shadows, mirror, lights');
      ok(await page.evaluate(() => !!V3.score && /^\d+:\d\d$/.test(V3.score.clock) && V3.scoreNow && V3.scoreNow.A + V3.scoreNow.B === 0), 'scoreboard shows a clock and 0-0 before Play');
      // Player labels "… + first name below" show the first name under the 3D label too, like the flat rink
      const subs = await page.evaluate(async () => { const o = G.drill.objects.find(o => o.type === 'player'); const keep = [o.pname, o.jersey, settings.labelMode];
        o.pname = 'Sam Laroche'; o.jersey = '9'; settings.labelMode = 'jerseyName'; V3.sig = ''; V3.dirty = true; V3.tick(); await new Promise(r => setTimeout(r, 300));
        const e = V3.objs.get(o.id), got = e && e.lab && e.lab.userData.sub; settings.labelMode = 'role'; V3.sig = ''; V3.tick(); await new Promise(r => setTimeout(r, 300));
        const off = V3.objs.get(o.id).lab.userData.sub; [o.pname, o.jersey, settings.labelMode] = keep; V3.sig = ''; V3.tick(); return got + '|' + (off || ''); });
      ok(subs === 'Sam|', '3D label shows the first name below only when Player labels asks for names: ' + subs);
      // Settings → Playback → 3D view → Player names: white tag (default) or one-line pill, switched from the real menu
      const names = await page.evaluate(async () => { const o = G.drill.objects.find(o => o.type === 'player'), keep = [o.pname, o.jersey, settings.labelMode], out = [];
        const wait = () => new Promise(r => setTimeout(r, 300)), look = () => { V3.tick(); const u = V3.objs.get(o.id).lab.userData; out.push(u.nameStyle + ':' + (u.hk > 1 ? 'two rows' : 'one row')); };
        o.pname = 'Sam Laroche'; o.jersey = '9'; settings.labelMode = 'jerseyName'; delete settings.name3d; V3.sig = ''; V3.dirty = true; V3.tick(); await wait(); look();
        ACT.settings(); const s = document.querySelector('#sName3d'); out.push(s.value); s.value = 'pill'; s.dispatchEvent(new Event('change')); await wait(); look(); out.push(settings.name3d);
        ACT.closeModal(); [o.pname, o.jersey, settings.labelMode] = keep; delete settings.name3d; V3.sig = ''; V3.tick(); return out.join(' '); });
      ok(names === 'tag:two rows tag pill:one row pill', '3D name style follows Settings: ' + names);
      await page.evaluate(() => { settings.fx3d = false; V3.fxApply(); });
      ok(await page.evaluate(() => !V3.R.shadowMap.enabled && !V3.mirror.visible), 'arena effects off');
      await page.evaluate(() => { delete settings.fx3d; V3.fxApply(); });
      // A shot winds up: the shooter's stick goes back while the puck waits on the blade
      const shot = await page.evaluate(async () => { animInit(); const si = A.steps.findIndex(s => s.tracks.some(t => t.l.kind === 'shot')); if (si < 0) return 'no shot';
        const tr = A.steps[si].tracks.find(t => t.l.kind === 'shot'); A.playing = false; A.si = si; A.t = (tr.delay || 0) + tr.move * .1; animDraw();
        // wait for the 3D view to draw that frame (slow on software WebGL)
        for (let i = 0; i < 100 && !(V3.acts && [...V3.acts.values()].some(a => a.kind === 'shot')); i++) await new Promise(r => setTimeout(r, 50));
        return [...(V3.acts || new Map()).values()].some(a => a.kind === 'shot' && a.w < .27) ? 'ok' : 'no wind-up'; });
      ok(shot === 'ok' || shot === 'no shot', 'shot wind-up: ' + shot);
      await page.evaluate(() => document.querySelector('[data-act=animReset]').click());
      // 🎬 Video in 3D records the 3D view (stubbed so the test stays quick)
      ok(await page.evaluate(() => { let flat = 0; const v = ACT.video; return typeof v === 'function' && /v3Record|V3/.test(v.toString()); }), '🎬 Video switches to the 3D recorder in 3D');
      // Rink size: the 3D walls follow the International rink and come back for NHL
      await page.evaluate(() => PACK_ACT.hkRink({ dataset: { v: 'intl' } })); await page.waitForTimeout(500);
      ok(await page.evaluate(() => SCENE3D.h === 100 && V3.shape === [200, 100, SCENE3D.corner].join('x') && V3.walls.parent === V3.scene && V3.scene.children.filter(c => c === V3.walls).length === 1 && V3.scene.children.filter(c => c.name === 'arena').length === 1 && V3.fx.parent === V3.scene), '3D walls and arena rebuilt for the International rink');
      await draw3d(); await page.screenshot({ path: path.join(out, `${D}-3d-intl.png`) });
      await page.evaluate(() => PACK_ACT.hkRink({ dataset: { v: 'nhl' } })); await page.waitForTimeout(300);
      ok(await page.evaluate(() => SCENE3D.h === 85 && V3.shape === '200x85x28'), '3D walls back to NHL');
    }
    await page.evaluate(() => document.querySelector('#camSeg [data-v="flat"]').click());
    ok(await page.evaluate(() => cam === 'flat' && document.querySelector('#v3').hidden && getComputedStyle(document.querySelector('#board')).visibility === 'visible'), 'back to Flat');
  });
  // If that failed part way, leave 3D, or its drawing slows every later test on this device until they time out.
  await page.evaluate(() => { if (G.cam === '3d') document.querySelector('#camSeg [data-v="flat"]').click(); });

  await test(D, '🟢 Rookie / 🔵 Coach / 🟣 Pro: first-run picker, hidden features, Show everything, Settings', async () => {
    const c2 = await browser.newContext(dev);
    await c2.addInitScript(() => { window.__levelPicker = true; }); // test browsers skip the picker unless asked
    const p = await openApp(c2);
    await p.waitForSelector('#modal .lvpick', { timeout: 15000 });
    ok(await p.locator('#modal .lvtab input[type=radio]').count() === 3, 'three level radio tabs');
    ok(await p.isChecked('#modal input[name=lvpick][value=coach]') && await p.isVisible('#modal .lvpanel.on[data-p=coach]'), 'Coach picked first, its panel showing');
    ok((await p.textContent('#modal .lvpanel[data-p=pro]')).includes('3D'), 'Pro panel lists 3D');
    const h0 = await p.evaluate(() => document.querySelector('#modal .lvpanels').offsetHeight);
    await p.click('#modal .lvtab:has(input[value=pro])');
    ok(await p.evaluate(() => document.querySelector('#modal .lvpanel.on').dataset.p) === 'pro' && await p.isVisible('#modal .lvpick'), 'tapping a level only previews it');
    ok(await p.evaluate(() => document.querySelector('#modal .lvpanels').offsetHeight) === h0, 'panel keeps its height between levels');
    await p.click('#modal .lvtab:has(input[value=rookie])');
    ok((await p.textContent('#modal [data-act=levelOk]')).includes('Rookie'), 'button names the picked level');
    await p.click('#modal [data-act=levelOk]');
    const lv = () => p.evaluate(() => document.body.dataset.level);
    ok(await lv() === 'rookie', 'rookie picked: ' + await lv());
    ok(!(await p.isVisible('#camSeg [data-v="3d"]')), '3D hidden in Rookie');
    ok(await p.evaluate(() => { const t = document.querySelector('.pbtabs'); return !t || getComputedStyle(t).display === 'none'; }), 'Playbook tabs hidden in Rookie');
    ok(await p.evaluate(() => !toolGroup('passing').tools.includes('lane') && !toolGroup('people').tools.includes('ref')), 'Pro tools left out of the toolbar');
    await p.click('#btnMore');
    ok(!(await p.isVisible('#menu [data-act=menuSub][data-v=ai]')), 'AI tools hidden in Rookie');
    await p.click('#menu [data-act=showAll]');
    ok(await lv() === 'pro', 'Show everything shows Pro: ' + await lv());
    ok(await p.isVisible('#camSeg [data-v="3d"]') || dev.viewport.width < 600, '3D back after Show everything');
    ok(await p.evaluate(() => settings.level === 'rookie' && settings.showAll), 'level kept while showing everything');
    await p.click('#btnMore'); await p.click('#menu [data-act=showAll]');
    ok(await lv() === 'rookie', 'Back to Rookie');
    await p.evaluate(() => openSettings('ai'));
    ok(await p.isVisible('#modal .lvseg'), 'level row in Settings');
    ok(!(await p.isVisible('#modal .stabs [data-v=ai]')) && await p.isVisible('#modal .pane.on[data-tab=teams]'), 'hidden AI tab falls back to Teams');
    ok(!(await p.isVisible('#modal [data-feat~=roster]')), 'roster hidden in Rookie');
    await p.click('#modal .lvseg [data-v=coach]');
    ok(await lv() === 'coach' && await p.isVisible('#modal .stabs [data-v=ai]') && await p.isVisible('#modal [data-feat~=roster]'), 'Coach shows AI and roster');
    ok(!(await p.isVisible('#camSeg [data-v="3d"]')), 'Coach hides 3D');
    await p.reload(); await p.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0); await p.waitForTimeout(3200);
    ok(await lv() === 'coach' && !(await p.isVisible('#modal .lvpick')), 'level kept after reload, no second picker');
    ok(!p.errors.length, p.errors.join(' | '));
    await c2.close();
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

  await test(D, '⛸ Backward C-cuts, and Back + puck takes the puck along', async () => {
    const r = await page.evaluate(() => { const count = (kind, pts, x = {}) => { const h = lineMarkup({ id: 'q', kind, color: '#111827', points: pts, ...x }); return { arcs: (h.match(/stroke-linecap="butt"/g) || []).length && h.match(/<path d="([^"]*)"[^>]*linecap="butt"/)[1].split('M').length - 1, dots: (h.match(/<circle/g) || []).length, bad: /NaN|undefined/.test(h) }; };
      const line = [{ x: 20, y: 20 }, { x: 80, y: 20 }], tight = [{ x: 20, y: 20 }, { x: 32, y: 22 }, { x: 28, y: 38 }], tiny = [{ x: 20, y: 20 }, { x: 21.6, y: 20 }];
      const o = { back: count('back', line), puck: count('backpuck', line), rough: [tight, tiny].flatMap(p => [1, 2.5, 4].flatMap(w => ['back', 'backpuck'].map(k => count(k, p, { width: w })))) };
      const was = G.drill, d = newDrill('C-cuts'); d.objects = [{ id: 'f', type: 'player', role: 'F', num: 1, team: 'A', x: 20, y: 20 }, { id: 'k', type: 'puck', x: 22, y: 20 }];
      d.lines = [{ id: 'l', kind: 'backpuck', color: '#111827', step: 1, points: line }]; G.drill = d;
      G.A = { steps: buildTimeline(), si: 0, t: 99 }; computeFrame(); o.f = G.frame.pos.f; o.k = G.frame.pos.k; G.A = null; G.frame = null; G.drill = was; refresh();
      o.tools = TOOL_GROUPS.find(g => g.id === 'skating').tools.join(); return o; });
    ok(r.back.arcs > 10 && r.back.dots === 0, 'arcs, no dots: ' + JSON.stringify(r.back));
    ok(r.puck.arcs === r.back.arcs && r.puck.dots === Math.floor((r.puck.arcs - 1) / 2), 'the same arcs, a puck dot in every other one: ' + JSON.stringify(r.puck));
    ok(r.rough.every((q, i) => q.arcs >= 2 && !q.bad && (i % 2 ? q.dots >= 1 : !q.dots)), 'tight and tiny lines draw: ' + JSON.stringify(r.rough));
    ok(r.f.x > 79 && r.k.x > 79, 'the puck goes with the skater: ' + JSON.stringify([r.f, r.k]));
    ok(r.tools === 'skate,carry,back,backpuck', 'menu order: ' + r.tools);
  });

  await test(D, '🔎 Long Plans list: upcoming, stars, months, search, keys; a short list stays plain', async () => {
    await longList(page, ok, { touch: D !== 'Mac' });
    await page.waitForTimeout(400); // let the save finish
  });

  await test(D, 'Reset the sample plan', async () => {
    const before = await page.evaluate(() => db.plans.filter(p => !p.book).length);
    const had = await page.evaluate(() => { const p = db.plans.find(p => p.sample && !p.book) || db.plans.find(p => p.name === 'Sample practice'); if (p) { p.drills[0].name = 'Changed'; p.drills.pop(); } return !!p; });
    await page.evaluate(() => ACT.resetSample());
    const s = await page.evaluate(() => ({ n: db.plans.filter(p => !p.book).length, names: plan.drills.map(d => d.name), cur: plan.name }));
    ok(s.n === before + (had ? 0 : 1) && s.cur === 'Sample practice' && s.names.length === 2 && s.names[0] !== 'Changed', JSON.stringify(s));
  });

  await test(D, 'logo says Center Line Sports; How to use opens the full guide', async () => {
    ok(await page.evaluate(() => /S P O R T S/.test(logoSVG(false, 50)) && !/>ICE</.test(logoSVG(false, 50))), 'logo');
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
      objects: [{ id: 'F1', type: 'player', role: 'F', team: 'A', num: 1, x: 14, y: 14 }, { id: 'F2', type: 'player', role: 'F', team: 'A', num: 2, x: 14, y: 71 },
        { id: 'G1', type: 'player', role: 'G', team: 'B', num: 1, x: 185.5, y: 42.5 }, { id: 'zz', type: 'spaceship', x: 5, y: 5 }, { id: 'c1', type: 'cone', x: 999, y: -40 }],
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
    ok(d.L[0].a === 'F1' && d.L[0].p0.x === 14 && d.L[0].p0.y === 14, 'carry starts at F1: ' + JSON.stringify(d.L[0]));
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
      objects: [{ id: 'F1', type: 'player', role: 'F', team: 'A', num: 1, x: 20, y: 20 }, { id: 'D1', type: 'player', role: 'D', team: 'A', num: 1, x: 60, y: 60 }],
      lines: [{ kind: 'skate', step: 1, by: 'F1', points: [[20, 20], [90, 30]] }, { kind: 'pass', step: 2, by: 'F1', to: 'D1', points: [[90, 30], [60, 60]] }], captions: { 1: 'Go' } };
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
    const orig = await page.evaluate(() => { const d = newDrill('Mine'); d.objects.push({ id: 'p1', type: 'player', role: 'F', team: 'A', num: 1, x: 30, y: 30, pname: 'Sam' });
      plan.drills.push(d); openDrill(d.id); return { n: plan.drills.length, json: JSON.stringify(d) }; });
    await page.evaluate(() => ACT.aiChange());
    ok(await page.locator('#modal h3', { hasText: 'Change this drill' }).count() === 1 && await page.isVisible('.aiquick'), 'change window with one-tap buttons');
    await page.fill('#aiText', 'add a defenseman'); await page.click('#aiGo');
    await page.waitForFunction(() => drill.ai && !document.querySelector('#aiDraft').hidden);
    let r = await last(); ok(/Here is the current drill/.test(r.messages[0].content) && /"id":"F1"/.test(r.messages[0].content) && /add a defenseman/.test(r.messages[0].content), 'sends the drill + instruction');
    ok(!/Sam/.test(r.messages[0].content), 'no roster names sent');
    let st = await page.evaluate(() => ({ n: plan.drills.length, name: drill.name, sam: drill.objects.find(o => o.role === 'F').pname, bar: document.querySelector('#aiDraft').textContent }));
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
    await page.setInputFiles('#aiFile', path.join(here, '..', 'icon.png'));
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
    // Age-group presets: a tap on U10 picks 60 min; the plan call gets hockey's U10 rules, no typing needed
    await menuPick(page, 'ai', 'aiPlanOpen');
    await page.fill('#aiText', '');
    await page.click('#aiAges [data-v=U10]');
    ok(await page.evaluate(() => document.querySelector('#aiLens [data-v="60"]').classList.contains('on') && /Squirts|9–10/.test(document.querySelector('#aiAgeNote').textContent)), 'U10 picks 60 min');
    await page.click('#aiLens [data-v="75"]'); await page.click('#aiAges [data-v=U12]');
    ok(await page.evaluate(() => document.querySelector('#aiLens [data-v="75"]').classList.contains('on')), 'a tapped length stays');
    await page.screenshot({ path: path.join(out, `${D}-ai-plan-ages.png`) });
    await page.click('#aiGo');
    await page.waitForFunction(() => plan.ai && !document.querySelector('#modal').classList.contains('show'));
    const ap = await page.evaluate(() => { const b = window.__aiSent.filter(x => /You plan/.test(x.system)).pop(); return { sys: b.system, user: JSON.stringify(b.messages[0].content), saved: aiLoad() }; });
    ok(/AGE GROUP PRESET \(U12/.test(ap.sys) && /Peewees/.test(ap.sys) && /75 minutes\. Age group: U12/.test(ap.user) && ap.saved.lastAge === 'U12' && ap.saved.lastLen === 75, JSON.stringify(ap).slice(0, 300));
    await page.evaluate(() => animReset());
    await page.click('#aiDraft [data-act=aiPlanDiscard]');
    await page.evaluate(() => { plan.drills = plan.drills.filter(d => d.name !== 'Mine'); if (!plan.drills.includes(drill)) openDrill(plan.drills[0].id); closeModal(); localStorage.removeItem(AI_KEY); });
  });

  await test(D, '🎥 Practice from video: frames from a clip, one AI call with the images, plan draft (AI mocked)', async () => {
    const dj = { drills: [{ clip: 1, from: 0, to: 9, name: '2-on-1 rush', minutes: 10, view: 'half', notes: 'Two on one.\n\nDrive the middle\nCheck: who shoots',
      objects: [{ id: 'F1', type: 'player', role: 'F', team: 'A', num: 1, x: 122, y: 14 }, { id: 'F2', type: 'player', role: 'F', team: 'A', num: 2, x: 120, y: 50 }],
      lines: [{ kind: 'carry', step: 1, by: 'F1', points: [[122, 14], [160, 20]] }, { kind: 'pass', step: 2, by: 'F1', to: 'F2', points: [[160, 20], [120, 50]] }], captions: { 1: 'Go' } }] };
    await page.evaluate(dj => { window.__aiSent = []; const real = window.__realFetch || (window.__realFetch = window.fetch);
      window.fetch = async (url, init) => { if (!/^https:\/\/api\.anthropic\.com\//.test(String(url))) return real(url, init);
        window.__aiSent.push(JSON.parse(init.body)); return new Response(JSON.stringify({ type: 'message', role: 'assistant', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(dj) }] }), { status: 200, headers: { 'content-type': 'application/json' } }); };
      localStorage.setItem(AI_KEY, JSON.stringify({ provider: 'claude', keys: { claude: 'sk-ant-api03-test-0123456789abcdef' } })); }, dj);
    const before = await page.evaluate(() => ({ n: db.plans.length, id: plan.id }));
    await menuPick(page, 'ai', 'aiVideoOpen');
    await page.setInputFiles('#vpFile', path.join(here, 'clip.webm'));
    await page.waitForFunction(() => { const c = G.vp && G.vp.clips[0]; return c && (c.err || (c.frames.length && !c.busy)); }, null, { timeout: 30000 });
    const clip = await page.evaluate(() => { const c = G.vp.clips[0]; return { err: c.err, n: c.frames.length, dur: c.dur, strip: document.querySelectorAll('.vpstrip img').length, go: document.querySelector('#aiGo').disabled }; });
    ok(!clip.err && clip.n >= 6 && clip.strip === clip.n && clip.dur > 8 && !clip.go, 'frames sampled: ' + JSON.stringify(clip));
    await page.screenshot({ path: path.join(out, `${D}-video-clip.png`) });
    await page.click('#aiGo');
    await page.waitForFunction(() => plan.ai && !document.querySelector('#modal').classList.contains('show'));
    const r = await page.evaluate(() => { const b = window.__aiSent[0]; const c = b.messages[0].content; return { calls: window.__aiSent.length, imgs: c.filter(x => x.type === 'image').length, text: c[c.length - 1].text, sys: /STILL FRAMES/.test(JSON.stringify(b.system)) }; });
    ok(r.calls === 1 && r.imgs === clip.n && /clip\.webm/.test(r.text) && r.sys, 'one call with every frame: ' + JSON.stringify(r).slice(0, 200));
    const st = await page.evaluate(() => ({ n: db.plans.length, name: plan.name, drills: plan.drills.length, lines: drill.lines.length, notes: drill.notes, bar: document.querySelector('#aiDraft').textContent }));
    ok(st.n === before.n + 1 && st.drills === 1 && st.lines === 2 && /🎥 From video: clip\.webm, 0:00–0:09/.test(st.notes) && /1 drill,/.test(st.bar), 'plan draft: ' + JSON.stringify(st));
    await page.evaluate(() => animReset());
    await page.click('#aiDraft [data-act=aiPlanDiscard]');
    ok(await page.evaluate(id => plan.id === id, before.id), 'discard goes back');
    await page.evaluate(() => { if (window.__realFetch) window.fetch = window.__realFetch; localStorage.removeItem(AI_KEY); closeModal(); });
  });
  await test(D, '📅 Plan a season: outline, no repeats, library reuse, draw on demand, re-plan with reviews, delete (AI mocked)', async () => {
    await page.evaluate(() => closeModal());
    const mk = (i, n) => ({ title: 'Practice ' + i, focus: 'Focus ' + i, drills: Array.from({ length: n }, (_, j) => ({ name: `D${i}-${j}`, minutes: 15, view: 'full', what: `Lines in the corners, drill ${i}-${j}.` })) });
    const season = { name: 'Test season', arc: 'Builds up.', practices: [mk(1, 4), mk(2, 4), mk(3, 4), mk(4, 4), mk(5, 4), mk(6, 4)] };
    season.practices[0].drills[1] = { name: 'Edges', minutes: 15, view: 'full', what: '', lib: 'Figure-8 edges' };
    season.practices[2].drills[3] = { name: 'D1-0', minutes: 15, view: 'full', what: 'same again' }; // a repeat the app must catch
    const replan = { name: 'x', practices: [mk(7, 3), mk(8, 3), mk(9, 3), mk(10, 3)] };
    const drillJSON = { name: 'Drawn', minutes: 12, view: 'full', notes: 'Point', objects: [{ id: 'F1', type: 'player', role: 'F', team: 'A', num: 1, x: 20, y: 20 }], lines: [{ kind: 'skate', step: 1, by: 'F1', points: [[20, 20], [90, 30]] }], captions: {} };
    await page.evaluate(([sj, rj, dj]) => { window.__aiSent = []; const real = window.__realFetch || (window.__realFetch = window.fetch);
      const reply = o => new Response(JSON.stringify({ type: 'message', role: 'assistant', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(o) }] }), { status: 200, headers: { 'content-type': 'application/json' } });
      window.fetch = async (url, init) => { if (!/^https:\/\/api\.anthropic\.com\//.test(String(url))) return real(url, init);
        const b = JSON.parse(init.body); window.__aiSent.push(b); const u = JSON.stringify(b.messages[0].content);
        if (/whole .* season/.test(b.system)) return reply(/are done/.test(u) ? rj : sj);
        return reply(dj); };
      localStorage.setItem(AI_KEY, JSON.stringify({ provider: 'claude', keys: { claude: 'sk-ant-api03-test-0123456789abcdef' } })); }, [season, replan, drillJSON]);
    const before = await page.evaluate(() => db.plans.filter(p => !p.book).length);
    await menuPick(page, 'ai', 'aiSeasonOpen');
    ok(await page.isVisible('#ssSkills') && await page.isVisible('#ssDays'), 'season window');
    await page.click('#ssAge [data-v=U12]'); await page.click('#ssN [data-v="6"]'); await page.click('#ssLen [data-v="60"]');
    await page.click('#ssSkills .tag >> nth=2');
    await page.evaluate(() => { const i = document.querySelector('#ssStart'); i.value = '2027-01-04'; i.dispatchEvent(new Event('change')); }); // a Monday; Tue + Thu are on by default
    await page.click('#aiGo');
    await page.waitForFunction(() => plan.season && !G.seasonDraw && !G.aiBusy, null, { timeout: 15000 });
    const st = await page.evaluate(() => { const ps = db.plans.filter(p => p.season).sort((a, b) => a.season.i - b.season.i), o = window.__aiSent.find(b => /whole .* season/.test(b.system));
      return { n: ps.length, total: db.plans.filter(p => !p.book).length, dates: ps.map(p => p.date), first: plan.season.i, p1: ps[0].drills.map(d => [d.name, !!d.todo, d.objects.length]), p2todo: ps[1].drills.filter(d => d.todo).length,
        rep: ps[2].drills[3].todo, calls: window.__aiSent.length, ask: JSON.stringify(o.messages[0].content), sys: o.system, bar: document.querySelector('#seasonBar').textContent, list: document.querySelector('#planList').textContent }; });
    ok(st.n === 6 && st.total === before + 6 && st.first === 1, JSON.stringify(st).slice(0, 300));
    ok(st.dates.join() === '2027-01-05,2027-01-07,2027-01-12,2027-01-14,2027-01-19,2027-01-21', 'dated on Tue/Thu: ' + st.dates);
    ok(st.p1[1][0] === 'Figure-8 edges' && !st.p1[1][1] && st.p1[1][2] > 0, 'starter drill reused, drawn, no AI call');
    ok(st.p1.every(d => !d[1]) && st.p2todo === 4 && st.calls === 1 + 3, 'practice 1 drawn (3 calls), the rest wait: ' + st.calls);
    ok(/Plan 6 practices of 60 minutes each, 2 a week/.test(st.ask) && /Age group: U12/.test(st.ask) && /Passing/.test(st.ask) && /Figure-8 edges/.test(st.ask) && /NO DRILL REPEATS/.test(st.sys) && /AGE GROUP PRESET \(U12/.test(st.sys), 'outline prompt');
    ok(/1 of 6/.test(st.bar) && /Test season/.test(st.list), 'season bar and plans heading');
    // Next practice: ✨ Draw 4 draws only that practice
    await page.click('#seasonBar [aria-label="Next practice"]');
    ok(await page.evaluate(() => plan.season.i === 2 && /Draw 4/.test(document.querySelector('#seasonBar').textContent)), 'next practice shows Draw 4');
    await page.click('#seasonBar [data-act=aiSeasonDrawPlan]');
    await page.waitForFunction(() => !G.seasonDraw && plan.drills.every(d => !d.todo));
    ok(await page.evaluate(() => window.__aiSent.length === 8 && plan.drills.every(d => d.objects.length && /^D2-/.test(d.name) && d.minutes === 15)), 'practice 2 drawn, names and minutes kept');
    // Practice 3 repeats D1-0 (the AI slipped): it is copied from practice 1, so only 3 calls
    await page.click('#seasonBar [aria-label="Next practice"]'); await page.click('#seasonBar [data-act=aiSeasonDrawPlan]');
    await page.waitForFunction(() => !G.seasonDraw && plan.drills.every(d => !d.todo));
    ok(await page.evaluate(() => window.__aiSent.length === 11 && plan.drills[3].name === 'D1-0' && plan.drills[3].objects.length > 0), 'a repeated drill is copied, not drawn again');
    // Run practices 1-2, review practice 2, then re-plan the rest: reviews and used drills go along, dates stay
    await page.evaluate(() => { const ps = db.plans.filter(p => p.season).sort((a, b) => a.season.i - b.season.i); ps[0].ranAt = ps[1].ranAt = Date.now();
      ps[1].review = { at: Date.now(), overall: 'rough', drills: { [ps[1].drills[0].id]: { r: 'down' }, [ps[1].drills[1].id]: { r: 'up', lvl: 'hard' } }, note: 'Too much standing' }; ACT.aiSeasonView(); });
    ok(await page.isVisible('[data-act=aiSeasonReplan]') && /Re-plan the rest \(4\)/.test(await page.textContent('[data-act=aiSeasonReplan]')), 're-plan offers the 4 ahead');
    await page.screenshot({ path: path.join(out, `${D}-season-view.png`) });
    const dates = await page.evaluate(() => db.plans.filter(p => p.season).sort((a, b) => a.season.i - b.season.i).map(p => p.date));
    await page.click('[data-act=aiSeasonReplan]');
    await page.waitForFunction(() => !G.aiBusy && db.plans.some(p => p.season && /Practice 7/.test(p.name)));
    const rp = await page.evaluate(() => { const ps = db.plans.filter(p => p.season).sort((a, b) => a.season.i - b.season.i), b = window.__aiSent[window.__aiSent.length - 1];
      return { names: ps.map(p => p.name), dates: ps.map(p => p.date), ask: JSON.stringify(b.messages[0].content), kept: ps[1].drills.every(d => /^D2-/.test(d.name)) }; });
    ok(rp.names.join('|') === '1. Practice 1|2. Practice 2|3. Practice 7|4. Practice 8|5. Practice 9|6. Practice 10' && rp.dates.join() === dates.join() && rp.kept, JSON.stringify(rp.names));
    ok(/Plan 4 practices/.test(rp.ask) && /Practices 1 to 2 are done/.test(rp.ask) && /D2-0/.test(rp.ask) && /Did not work: D2-0/.test(rp.ask) && /Too much standing/.test(rp.ask) && /Do NOT use these drills.*D2-0/.test(rp.ask), 'reviews, used and bad drills sent');
    // Fold the season in the plans panel, then delete it
    await page.evaluate(() => { const b = document.querySelector('.pseason'); ACT.seasonFold(b); });
    ok(await page.evaluate(() => !document.querySelector('.pitem.inseason')), 'season folds');
    await page.evaluate(() => ACT.aiSeasonView()); await page.click('[data-act=aiSeasonDel]');
    ok(await page.evaluate(n => db.plans.filter(p => !p.book).length === n && !db.plans.some(p => p.season) && document.querySelector('#seasonBar').hidden, before), 'season deleted');
    await page.evaluate(() => { window.fetch = window.__realFetch; localStorage.removeItem(AI_KEY); closeModal(); });
  });

  await test(D, '🌐 Drill exchange: browse, copy, share, report, admin publish (network mocked)', async () => {
    await page.evaluate(() => closeModal());
    // The list, the relay Worker and GitHub are stubbed in the page (fetch), so nothing leaves the test.
    await page.evaluate(list => { const real = window.__exReal || window.fetch; window.__exReal = real; window.__ex = { list, submits: [], reports: [], puts: [] };
      const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
      window.fetch = async (url, init = {}) => { const u = String(url), X = window.__ex;
        if (/exchange\/hockey\.json/.test(u) && !/api\.github/.test(u)) return J(X.list);
        if (u.startsWith('https://drill-exchange.test/submit')) { X.submits.push(JSON.parse(init.body)); return J({ ok: true, id: 'new123' }); }
        if (u.startsWith('https://drill-exchange.test/report')) { X.reports.push(JSON.parse(init.body)); return J({ ok: true }); }
        if (u.startsWith('https://api.github.com/')) { if ((init.method || 'GET') === 'PUT') { X.puts.push({ u, b: JSON.parse(init.body) }); return J({ content: { sha: 'n' } }); }
          if (/contents\/exchange\/backups/.test(u)) return J([]);
          return J({ sha: 'abc', content: btoa(unescape(encodeURIComponent(JSON.stringify(X.list)))) }); }
        return real(url, init); };
      EXS.fetched = 0; EXS.list = null; EXS.svg.clear(); EXS.drills.clear(); localStorage.removeItem('cls.exchange.hockey.pending'); localStorage.removeItem('cls.exchange.hockey.mine'); }, {"v":1,"sport":"hockey","api":"https://drill-exchange.test","updated":"2026-12-18T12:00:00.000Z","drills":[{"id":"ex1000","added":"2026-12-18","ages":["U12","U14","U16+"],"tags":["Breakouts","D-zone"],"by":"Coach Ray M.","team":"River City 14U AA","pick":true,"d":{"n":"D-to-D breakout","m":12,"t":"Coach rims the puck. D1 gets it behind the net, D2 calls \"over\".\nD-to-D, then up the wall to the wing. Center swings low for support.\nRun both sides.","v":"zone","k":1,"o":[{"type":"coach","x":128,"y":42.5,"num":1},{"type":"pucks","x":126,"y":36},{"type":"player","x":172,"y":30,"role":"D","num":1,"team":"A"},{"type":"player","x":172,"y":56,"role":"D","num":2,"team":"A"},{"type":"player","x":158,"y":8,"role":"LW","num":1,"team":"A"},{"type":"player","x":158,"y":42.5,"role":"C","num":1,"team":"A"},{"type":"player","x":158,"y":77,"role":"RW","num":1,"team":"A"},{"type":"player","x":185.5,"y":42.5,"role":"G","num":1,"team":"A"}],"l":[{"k":"bank","c":"#111827","s":1,"p":[[130,42.5],[150,6],[192,26]]},{"k":"skate","c":"#dc2626","s":1,"p":[[172,30],[194,34]]},{"k":"carry","c":"#111827","s":2,"p":[[194,34],[195,50]]},{"k":"skate","c":"#2563eb","s":2,"p":[[172,56],[180,64]]},{"k":"pass","c":"#111827","s":3,"p":[[195,50],[180,64]]},{"k":"skate","c":"#16a34a","s":3,"p":[[158,77],[158,80]]},{"k":"pass","c":"#111827","s":4,"p":[[180,64],[158,80]]},{"k":"carry","c":"#111827","s":5,"p":[[158,80],[126,78]]},{"k":"skate","c":"#2563eb","s":4,"p":[[158,42.5],[146,58],[126,62]]}]}},{"id":"ex1001","added":"2026-12-17","ages":["U8","U10","U12"],"tags":["Skating","Warm-up"],"by":"Coach Jen K.","team":"Northside Mites","pick":true,"d":{"n":"Figure-8 edge work","m":8,"t":"Skate a figure 8 around the two cones.\nInside edge going in, outside edge coming out. Knees bent, stick on the ice.\nGo in waves of 3, then switch direction.","v":"full","k":1,"o":[{"type":"player","x":62,"y":42.5,"role":"F","num":1,"team":"A"},{"type":"player","x":55,"y":30,"role":"F","num":2,"team":"A"},{"type":"player","x":55,"y":55,"role":"F","num":3,"team":"A"},{"type":"cone","x":85,"y":42.5},{"type":"cone","x":115,"y":42.5}],"l":[{"k":"skate","c":"#2563eb","s":1,"p":[[62,42.5],[85,27],[100,42.5],[115,58],[132,42.5],[115,27],[100,42.5],[85,58],[64,44]]}]}},{"id":"ex1002","added":"2026-12-16","ages":["U12","U14","U16+"],"tags":["Shooting","Goalies"],"by":"Coach Sam T.","team":"","d":{"n":"Net-front tips and screens","m":8,"t":"D shoots low from the point, wide of the goalie.\nF stands on the edge of the crease, stick on the ice, and tips it.\n5 shots, then switch.","v":"zone","k":1,"o":[{"type":"player","x":132,"y":22,"role":"D","num":1,"team":"A"},{"type":"pucks","x":129,"y":27},{"type":"player","x":170,"y":52,"role":"F","num":1,"team":"A"},{"type":"player","x":185.5,"y":42.5,"role":"G","num":1,"team":"B"},{"type":"player","x":132,"y":64,"role":"D","num":2,"team":"A"},{"type":"coach","x":140,"y":80,"num":1}],"l":[{"k":"skate","c":"#2563eb","s":1,"p":[[170,52],[178,44]]},{"k":"shot","c":"#111827","s":2,"p":[[134,23],[177,41]]},{"k":"shot","c":"#dc2626","s":3,"p":[[177,41],[188.5,44.5]]}]}},{"id":"ex1003","added":"2026-12-15","ages":["U10","U12","U14"],"tags":["Small-area games","Battles"],"by":"Coach Pat O.","team":"Lakeside Squirts","pick":true,"d":{"n":"Cross-ice 3-on-3","m":12,"t":"Cross-ice game in one zone, small nets on the boards.\nUse the boards and the back of the net. 45-second shifts.\nCoach adds a new puck when one leaves.","v":"half","k":1,"o":[{"type":"player","x":130,"y":25,"role":"F","num":1,"team":"A"},{"type":"player","x":148,"y":40,"role":"F","num":2,"team":"A"},{"type":"player","x":140,"y":62,"role":"F","num":3,"team":"A"},{"type":"player","x":160,"y":18,"role":"F","num":1,"team":"B"},{"type":"player","x":172,"y":55,"role":"F","num":2,"team":"B"},{"type":"player","x":150,"y":52,"role":"F","num":3,"team":"B"},{"type":"puck","x":151,"y":42},{"type":"coach","x":104,"y":80,"num":1}],"l":[{"k":"carry","c":"#111827","s":1,"p":[[148,40],[160,46]]},{"k":"pass","c":"#111827","s":2,"p":[[160,46],[140,62]]},{"k":"skate","c":"#dc2626","s":2,"p":[[150,52],[143,59]]},{"k":"skate","c":"#2563eb","s":1,"p":[[130,25],[146,30]]}]}},{"id":"ex1004","added":"2026-12-14","ages":["U10","U12","U14"],"tags":["Passing","Rushes"],"by":"","team":"","d":{"n":"3-lane passing weave","m":10,"t":"Three lanes. Middle carries, passes wide and goes behind.\nEvery player touches the puck twice before the blue line.\nFinish with a shot on the far net.","v":"full","k":1,"o":[{"type":"player","x":30,"y":15,"role":"F","num":1,"team":"A"},{"type":"player","x":30,"y":42.5,"role":"F","num":2,"team":"A"},{"type":"player","x":30,"y":70,"role":"F","num":3,"team":"A"},{"type":"puck","x":33,"y":42.5},{"type":"player","x":185.5,"y":42.5,"role":"G","num":1,"team":"B"}],"l":[{"k":"carry","c":"#111827","s":1,"p":[[30,42.5],[55,42.5]]},{"k":"skate","c":"#2563eb","s":1,"p":[[30,15],[70,18],[100,40],[130,62]]},{"k":"skate","c":"#16a34a","s":1,"p":[[30,70],[70,67],[100,45],[132,24]]},{"k":"pass","c":"#111827","s":2,"p":[[55,42.5],[70,18]]},{"k":"pass","c":"#111827","s":3,"p":[[100,40],[132,24]]},{"k":"carry","c":"#111827","s":4,"p":[[132,24],[160,34]]},{"k":"shot","c":"#111827","s":5,"p":[[160,34],[188.5,42]]}]}},{"id":"ex1005","added":"2026-12-12","ages":["U12","U14","U16+"],"tags":["Battles","Puck control"],"by":"Coach Ray M.","team":"River City 14U AA","d":{"n":"Corner 1-on-1 battle","m":10,"t":"Coach dumps the puck into the corner. Both race for it.\nWin it, protect it, and take it to the net. 20-second shifts.","v":"zone","k":1,"o":[{"type":"coach","x":140,"y":42.5,"num":1},{"type":"pucks","x":138,"y":36},{"type":"player","x":150,"y":70,"role":"F","num":1,"team":"A"},{"type":"player","x":150,"y":55,"role":"D","num":1,"team":"B"},{"type":"player","x":185.5,"y":42.5,"role":"G","num":1,"team":"B"}],"l":[{"k":"shot","c":"#111827","s":1,"p":[[142,44],[192,78]]},{"k":"skate","c":"#2563eb","s":2,"p":[[150,70],[189,77]]},{"k":"skate","c":"#dc2626","s":2,"p":[[150,55],[184,70]]},{"k":"carry","c":"#111827","s":3,"p":[[189,77],[178,60],[176,47]]},{"k":"shot","c":"#111827","s":4,"p":[[176,47],[188.5,42.5]]}]}},{"id":"ex1006","added":"2026-12-10","ages":["U14","U16+"],"tags":["Power play"],"by":"Coach Lee W.","team":"Valley HS","d":{"n":"Power play umbrella","m":15,"t":"5-on-4 in the zone. Point walks the line, half walls stay wide.\nLook for the one-timer from the weak side. Net-front screens.\n2 minutes, then switch units.","v":"zone","k":1,"o":[{"type":"player","x":128,"y":42.5,"role":"D","num":1,"team":"A"},{"type":"player","x":152,"y":10,"role":"F","num":1,"team":"A"},{"type":"player","x":152,"y":75,"role":"F","num":2,"team":"A"},{"type":"player","x":178,"y":42.5,"role":"F","num":3,"team":"A"},{"type":"player","x":160,"y":42.5,"role":"F","num":4,"team":"A"},{"type":"player","x":150,"y":30,"role":"F","num":1,"team":"B"},{"type":"player","x":150,"y":55,"role":"F","num":2,"team":"B"},{"type":"player","x":170,"y":32,"role":"D","num":1,"team":"B"},{"type":"player","x":170,"y":53,"role":"D","num":2,"team":"B"},{"type":"player","x":185.5,"y":42.5,"role":"G","num":1,"team":"B"},{"type":"puck","x":153,"y":12}],"l":[{"k":"pass","c":"#111827","s":1,"p":[[153,12],[128,42.5]]},{"k":"pass","c":"#111827","s":2,"p":[[128,42.5],[152,73]]},{"k":"shot","c":"#dc2626","s":3,"p":[[152,73],[188.5,44]]}]}},{"id":"ex1007","added":"2026-12-08","ages":["U8","U10"],"tags":["Fun","Skating"],"by":"Coach Jen K.","team":"Northside Mites","d":{"n":"Sharks and minnows","m":6,"t":"Minnows skate from one end to the other. Sharks try to tag them.\nTagged minnows become sharks. Last minnow wins.\nAdd pucks for older groups.","v":"full","k":1,"o":[{"type":"player","x":18,"y":12,"role":"F","num":1,"team":"A"},{"type":"player","x":18,"y":30,"role":"F","num":2,"team":"A"},{"type":"player","x":18,"y":48,"role":"F","num":3,"team":"A"},{"type":"player","x":18,"y":66,"role":"F","num":4,"team":"A"},{"type":"player","x":100,"y":30,"role":"F","num":1,"team":"B"},{"type":"player","x":100,"y":56,"role":"F","num":2,"team":"B"}],"l":[{"k":"skate","c":"#2563eb","s":1,"p":[[18,12],[80,16],[182,14]]},{"k":"skate","c":"#2563eb","s":1,"p":[[18,30],[90,24],[182,32]]},{"k":"skate","c":"#2563eb","s":1,"p":[[18,48],[85,58],[182,50]]},{"k":"skate","c":"#2563eb","s":1,"p":[[18,66],[95,72],[182,68]]},{"k":"skate","c":"#dc2626","s":1,"p":[[100,30],[115,22]]},{"k":"skate","c":"#dc2626","s":1,"p":[[100,56],[110,66]]}]},"reports":1,"why":["Wrong age group"]},{"id":"ex1008","added":"2026-12-01","ages":["U10","U12","U14"],"tags":["Rushes","Shooting"],"by":"Center Line Sports","team":"","pick":true,"d":{"n":"2-on-1 rush","m":12,"t":"F1 carries wide, F2 drives the middle lane.\nD1 skates backward and takes away the pass.\nF1 passes across, F2 shoots far side.","v":"half","k":1,"o":[{"type":"player","x":128,"y":24,"role":"F","num":1,"team":"A"},{"type":"player","x":128,"y":62,"role":"F","num":2,"team":"A"},{"type":"player","x":150,"y":42.5,"role":"D","num":1,"team":"B"},{"type":"player","x":185.5,"y":42.5,"role":"G","num":1,"team":"B"},{"type":"puck","x":130.5,"y":25},{"type":"pucks","x":104,"y":42.5},{"type":"cone","x":112,"y":12},{"type":"cone","x":112,"y":73},{"type":"coach","x":106,"y":79,"num":1}],"l":[{"k":"carry","c":"#111827","s":1,"p":[[128,24],[145,20],[162,27]]},{"k":"skate","c":"#2563eb","s":1,"p":[[128,62],[148,67],[166,60]]},{"k":"back","c":"#dc2626","s":1,"p":[[150,42.5],[171,44]],"x":1},{"k":"pass","c":"#111827","s":2,"p":[[162,27],[166,60]]},{"k":"skate","c":"#111827","s":2,"p":[[162,27],[172,32],[180,36]]},{"k":"shot","c":"#111827","s":3,"p":[[166,60],[188.5,44.5]]}]}}]});
    const libWas = await page.evaluate(() => db.library.length);
    await page.evaluate(() => ACT.exOpen());
    await page.waitForSelector('#modal .exCard');
    ok(await page.locator('#modal .exCard').count() === 9, 'nine drills listed');
    await page.selectOption('#exAge', 'U8'); ok(await page.locator('#modal .exCard').count() === 2, 'age filter'); await page.selectOption('#exAge', '');
    await page.fill('#exQ', 'breakout'); ok(await page.locator('#modal .exCard').count() === 1, 'search'); await page.fill('#exQ', '');
    await page.screenshot({ path: path.join(out, `${D}-exchange.png`) });
    // open one and copy it into the plan and the library
    const n0 = await page.evaluate(() => plan.drills.length);
    await page.locator('#modal .exCard').first().click(); await page.waitForSelector('#modal .exBig');
    await page.click('#modal [data-act=exAdd]');
    ok(await page.evaluate(n => plan.drills.length === n + 1 && /drill exchange, shared by Coach Ray M\./.test(drill.notes) && drill.objects.length > 5, n0), 'copied into the plan');
    await page.evaluate(() => ACT.exOpen()); await page.waitForSelector('#modal .exCard'); await page.locator('#modal .exCard').nth(1).click(); await page.click('#modal [data-act=exLib]');
    ok(await page.evaluate(n => db.library.length === n + 1 && db.library[db.library.length - 1].tags.includes('Skating'), libWas), 'copied into the library');
    // share this drill
    await page.evaluate(() => ACT.exSend()); await page.waitForSelector('#exOwn');
    await page.click('#exAgesT [data-v=U12]'); await page.fill('#exBy', 'Coach Test');
    await page.click('#modal [data-act=exSendGo]'); ok(/tick the box/.test(await page.textContent('#exSMsg')), 'asks to confirm');
    await page.check('#exOwn'); await page.click('#modal [data-act=exSendGo]'); await page.waitForFunction(() => window.__ex.submits.length === 1 && /Shared/.test(document.querySelector('#modal h3').textContent));
    const sub = await page.evaluate(() => window.__ex.submits);
    ok(sub.length === 1 && sub[0].sport === 'hockey' && sub[0].ages[0] === 'U12' && sub[0].by === 'Coach Test' && sub[0].own === true && sub[0].d.o.length > 0, 'submitted');
    ok(!JSON.stringify(sub[0].d).includes('"pname"'), 'no roster names sent');
    await page.click('#modal >> text=See the exchange'); await page.waitForSelector('#modal .exYours');
    ok(await page.locator('#modal .exCard').count() === 10, 'own share shows right away');
    // report one
    await page.locator('#modal .exCard').nth(3).click(); await page.click('#modal [data-act=exReport]'); await page.click('#modal [data-act=exReportGo]');
    await page.waitForFunction(() => window.__ex.reports.length === 1); ok(await page.evaluate(() => window.__ex.reports[0].sport === 'hockey'), 'report sent');
    // admin: unlist one, publish with a backup first
    await page.evaluate(() => { localStorage.setItem('cls.exchange.admin', JSON.stringify('github_pat_test')); ACT.exAdmin(); }); await page.waitForSelector('#modal .exAdm');
    await page.locator('#modal [data-act=exAdmUnlist]').first().click(); await page.click('#modal [data-act=exPublish]');
    await page.waitForFunction(() => window.__ex.puts.length >= 2);
    const puts = await page.evaluate(() => window.__ex.puts.map(p => ({ u: p.u, sha: p.b.sha, n: /backups/.test(p.u) ? 0 : JSON.parse(decodeURIComponent(escape(atob(p.b.content)))).drills.length })));
    ok(/backups\/hockey-/.test(puts[0].u) && /contents\/exchange\/hockey\.json$/.test(puts[1].u) && puts[1].sha === 'abc' && puts[1].n === 8, 'backup, then the list without the unlisted drill');
    // a drill with unsafe values is cleaned before it is drawn
    const bad = await page.evaluate(() => { const d = unpackDrill({ n: 'x', o: [{ type: 'player', x: 1, y: 1, color: '"/><img src=x onerror=alert(1)>' }], l: [{ k: 'skate', c: 'red" x="', s: 1, p: [[1, 1], [2, 2]] }] }); return d.objects[0].color === undefined && d.lines[0].color === '#111827'; });
    ok(bad, 'unsafe colors dropped');
    await page.evaluate(() => { localStorage.removeItem('cls.exchange.admin'); window.fetch = window.__exReal; closeModal(); });
  });

  await test(D, 'Rink size: International rink, drills stretch to fit and come back, links stay NHL', async () => {
    await page.evaluate(() => { closeModal(); openSettings('rink'); });
    ok(await page.isVisible('#modal .hkrk [data-act=hkRink][data-v=intl]'), 'Rink size row in Look');
    const before = await page.evaluate(() => { const d = newDrill('Rink test'); d.objects.push({ id: 'rk1', type: 'player', team: 'A', role: 'C', x: 31, y: 20.5 }, { id: 'rk2', type: 'puck', x: 189, y: 42.5 });
      d.lines.push({ id: 'rkl', kind: 'shot', color: '#111827', step: 1, points: [{ x: 31, y: 20.5 }, { x: 188.5, y: 42.5 }] }); plan.drills.push(d); openDrill(d.id); return clone(d); });
    await page.click('#modal [data-act=hkRink][data-v=intl]');
    const s = await page.evaluate(() => ({ surf: drill.surf, p: drill.objects.find(o => o.id === 'rk1'), net: drill.objects.find(o => o.id === 'rk2'), vb: document.querySelector('#board').getAttribute('viewBox'), h: AI_PACK.h, rows: document.querySelectorAll('#rinkLayer circle[r="15"]').length, link: packDrill(drill), guide: /IIHF/.test(aiSystem()) }));
    ok(s.surf === 'intl' && s.h === 100 && s.guide, 'drill and AI on the International rink ' + JSON.stringify([s.surf, s.h]));
    ok(Math.abs(s.p.x - 33.33) < .02 && Math.abs(s.p.y - 26.67) < .02, 'player stays on the faceoff dot ' + JSON.stringify(s.p));
    ok(Math.abs(s.net.x - 186.67) < .02 && Math.abs(s.net.y - 50) < .02, 'puck stays on the goal line ' + JSON.stringify(s.net));
    ok(/ 105$| 105 /.test(' ' + s.vb + ' ') || s.vb.split(' ').includes('105'), 'board is 100 + margins tall: ' + s.vb);
    ok(s.rows === 5, 'five faceoff circles');
    ok(s.link.o[0].x === 31 && s.link.o[0].y === 20.5, 'share links carry NHL units');
    ok(await page.evaluate(() => /height="100"/.test(drillSVG(drill, 'rkt', 0))), 'thumbnail draws the wide rink');
    await page.screenshot({ path: path.join(out, `${D}-rink-intl-settings.png`) });
    await page.evaluate(() => closeModal());
    await page.screenshot({ path: path.join(out, `${D}-rink-intl.png`) });
    await page.evaluate(() => openSettings('rink'));
    await page.click('#modal [data-act=hkRink][data-v=nhl]');
    const back = await page.evaluate(() => { closeModal(); const d = drill; const r = { surf: d.surf, o: d.objects.map(o => [o.x, o.y]), l: d.lines[0].points.map(p => [p.x, p.y]), h: AI_PACK.h };
      plan.drills = plan.drills.filter(x => x !== d); openDrill(plan.drills[0].id); return r; });
    ok(back.surf === undefined && back.h === 85, 'back on NHL');
    ok(JSON.stringify(back.o) === JSON.stringify(before.objects.map(o => [o.x, o.y])) && JSON.stringify(back.l) === JSON.stringify(before.lines[0].points.map(p => [p.x, p.y])), 'NHL → International → NHL gives the same drill ' + JSON.stringify(back));
    ok(page.errors.length === 0, page.errors.join('; '));
  });

  await test(D, 'no script errors', async () => { ok(!page.errors.length, page.errors.join('; ')); });
  await ctx.close();
}

// Things that only need one screen size.
if (inPart('Once')) {
  const D = 'Mac';
  await test(D, '🦓 Hockey Officiating: a page of its own by its address, own plans, every line has an official or player, Make the call asks, scores and leaves the coach’s planner alone', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 }, serviceWorkers: 'block' });
    const p = await openApp(ctx);
    const team = await p.evaluate(() => plan.id);
    ok(await p.evaluate(() => document.querySelector('#ofBar').hidden && /Hockey Plans/.test(document.querySelector('#title2').textContent)), 'the usual address is the coach’s planner');
    await p.goto(APP + '?officials'); await p.waitForFunction(() => typeof plan !== 'undefined' && plan); await p.evaluate(() => document.querySelector('#splash')?.remove());
    ok(await p.evaluate(() => plan.officials && plan.drills.length === 8 && !document.querySelector('#ofBar').hidden && !/Teams/.test(document.querySelector('#ofBar').textContent)), 'officials clinic opens, no Teams button');
    ok(await p.evaluate(async () => document.title === 'Hockey Officiating' && (await (await fetch(document.querySelector('link[rel=manifest]').href)).json()).start_url === 'hockey.html?officials' && /\?officials#plan=/.test(await planLink(plan))), 'its own name, Home Screen app and links');
    const bad = await p.evaluate(() => { const out = [], keep = G.drill;
      for (const e of [...OFFICIAL_DRILLS, ...CALL_DRILLS]) { G.drill = clone(e.drill); const steps = buildTimeline(), last = Math.max(...G.drill.lines.map(l => l.step));
        if (steps.some(st => st.tracks.some(t => !t.actor))) out.push(e.id + ' line without a mover');
        for (const c of G.drill.calls || []) if (!(c.opts[c.ans] && c.why && c.after <= last && (!c.sig || signalById(c.sig)))) out.push(e.id + ' call'); }
      G.drill = keep; return out; });
    ok(!bad.length, bad.join(', '));
    await p.evaluate(() => sideGo('plans')); await p.click('#ofBar [data-act=tutorials]'); await p.waitForSelector('#modal .tutrow');
    const tuts = await p.$$eval('#modal .tutrow', r => r.map(x => x.dataset.v));
    ok(tuts.filter(x => x.startsWith('of-')).length === 9 && tuts[0] === 'of-start' && tuts.includes('create-drill') && !tuts.includes('playbook'), '🎬 officiating videos first, then the coach’s that apply: ' + tuts);
    await p.click('#modal .tutrow'); ok(/tutorials\/of-start-mac\.mp4$/.test(await p.getAttribute('#modal video', 'src')) && await p.evaluate(async () => (await fetch(document.querySelector('#modal video').src, { method: 'HEAD' })).ok), 'the video is there'); await p.click('#modal .pri');
    await p.evaluate(() => { ACT.ofTrain({ dataset: { v: 'ofIcing' } }); speedMul = 4; });
    const right = [], plays = await p.evaluate(() => plan.drills.length); ok(plays >= 19, 'icing plan holds every icing play');
    for (let i = 0; i < plays; i++) {
      await p.waitForSelector('#ofCall:not([hidden]) [data-act=ofAns]', { timeout: 20000 });
      const a = await p.evaluate(() => G.drill.calls[0].ans); right.push(a);
      if (!i) { const g = await p.evaluate(() => { const b = document.querySelector('#ofCall').getBoundingClientRect(), q = document.querySelector('#ofCall .ofq b').getBoundingClientRect(), o = [...document.querySelectorAll('#ofCall .ofpick button')].map(x => [x.getBoundingClientRect(), getComputedStyle(x.querySelector('i')).backgroundColor]); return { gap: o[0][0].top - q.bottom, h: Math.min(...o.map(x => x[0].height)), inside: o.every(x => x[0].bottom <= b.bottom), colors: new Set(o.map(x => x[1])).size, n: o.length }; });
        ok(g.gap >= 0 && g.gap < 24 && g.h >= 44 && g.inside && g.colors === g.n, 'the choices sit right under the question, each in its own color: ' + JSON.stringify(g)); }
      await p.click(`#ofCall [data-act=ofAns][data-v="${a}"]`); await p.click('#ofCall .pri');
    }
    await p.waitForFunction(n => document.body.textContent.includes(`${n} of ${n}`), plays, { timeout: 8000 });
    ok(right.includes(0) && right.includes(1), 'both answers come up');
    // One whistle at most in a run: with the answer when the call stops play, none when it is play on.
    const wh = await p.evaluate(async () => { closeModal(); G.settings.sound = true; const W = ['refTweet', 'longBlast', 'twoTweets', 'peaTrill'], keep = {}, out = {}; let log = []; for (const k of W) { keep[k] = SOUNDS[k]; SOUNDS[k] = () => log.push(k); }
      for (const [id, all] of [['oc-ic1', 1], ['oc-ic2', 1], ['oc-of2', 1], ['oc-of8', 1], ['of-goalline'], ['of-3faceoff'], ['of-icing'], ['of-noicing'], ['of-penalty']]) {
        log = []; animReset(true); G.drill = clone([...OFFICIAL_DRILLS, ...CALL_DRILLS].find(e => e.id === id).drill); resetEditor(); renderAll(); speedMul = 8; animPlay(); const t0 = performance.now();
        while (performance.now() - t0 < 12000) { await new Promise(r => setTimeout(r, 40)); if (OFQ.cur) { ACT.ofAns({ dataset: { v: String(OFQ.cur.c.ans) } }); const b = document.querySelector('#ofCall .pri').dataset.act; if (b !== 'ofDone') { ACT[b](); continue; } ofClose(); } if (G.A && G.A.done) break; }
        await new Promise(r => setTimeout(r, 60)); out[id] = log.length; }
      Object.assign(SOUNDS, keep); G.settings.sound = false; animReset(); return out; });
    ok(JSON.stringify(wh) === JSON.stringify({ 'oc-ic1': 1, 'oc-ic2': 0, 'oc-of2': 1, 'oc-of8': 0, 'of-goalline': 1, 'of-3faceoff': 1, 'of-icing': 1, 'of-noicing': 0, 'of-penalty': 1 }), 'one whistle: ' + JSON.stringify(wh));
    // Offside: the whistle, and the question, come as the puck gets over the blue line, not after it.
    const os = await p.evaluate(() => { const late = [], X = 125.5, D = [...OFFICIAL_DRILLS, ...CALL_DRILLS], keep = [G.drill, G.A, G.frame], at = (si, t, id) => { Object.assign(G.A, { si, t }); computeFrame(); return G.frame.pos[id].x; };
      for (const id of ['os2-offside', 'os3-offside', 'os4-offside', 'of-2intent']) { G.drill = clone(D.find(e => e.id === id).drill); animReset(true); animPlay(); animPause(); const k = G.drill.objects.find(o => o.type === 'puck').id; const e = stepEvents(G.A.steps, 1).find(x => x.name === 'refTweet'); const x = e && at(1, e.t, k); if (!e || x < X || x > X + 5) late.push([id, x]); Object.assign(G.A, { si: 2, t: .5 }); animDraw(); if (!document.querySelector('#ofArms path')) late.push([id, 'no point']); }
      for (const id of ['oc-of2', 'oc-of11', 'oc-of16', 'oc-of18']) { const e = D.find(e => e.id === id); G.drill = clone(e.drill); animReset(true); animPlay(); animPause(); const k = G.drill.objects.find(o => o.type === 'puck').id, s = ofStopAt(G.drill.calls[0]), x = s && at(...s, k); if (!s || x < X || x > X + 5) late.push([id, x]); }
      animReset(true); G.drill = keep[0]; renderAll(); return late; });
    ok(!os.length, 'offside: whistle and question as the puck gets over the line: ' + JSON.stringify(os));
    // 👁 Show me the call: every play the officials act out runs to its end with one whistle at most. A made-up clock, so it takes seconds.
    const q = await p.context().newPage(), qe = []; q.on('pageerror', e => qe.push(e.message)); await q.goto(APP + '?officials'); await q.waitForFunction(() => typeof plan !== 'undefined' && plan);
    const acts = await q.evaluate(() => { document.querySelector('#splash')?.remove(); Object.assign(G.settings, { ofMode: 'show', ofView: 'flat', sound: false });
      let now = performance.now(), raf = [], id = 1e6; const T = []; performance.now = () => now; window.requestAnimationFrame = f => raf.push(f);
      window.setTimeout = (f, ms = 0) => { T.push({ f, at: now + ms, id: ++id }); return id; }; window.clearTimeout = i => { const k = T.findIndex(x => x.id === i); if (k >= 0) T.splice(k, 1); };
      const step = () => { now += 40; for (const d of T.filter(x => x.at <= now)) { T.splice(T.indexOf(d), 1); d.f(); } const r = raf; raf = []; for (const f of r) f(now); };
      let n = 0; const bad = [], said = [];
      for (const e of CALL_DRILLS) { ofShowStop(); G.drill = clone(e.drill); resetEditor(); renderAll(); animReset(true); animPlay(); n++;
        let i = 0; while (i++ < 3000 && !(OFW.s && OFW.s.end)) step(); if (!OFW.s || !OFW.s.end) bad.push(e.id + ' never ends'); else if (OFW.s.evs.filter(x => x.w).length > 1) bad.push(e.id + ' whistles');
        const v = OFW.s ? OFW.s.evs.map(x => x.voice).filter(Boolean) : [], c = e.drill.calls[0]; said.push(...v);
        if (c.show === 'ice' && v[0] !== 'Icing!') bad.push(e.id + ' not called'); if (c.show === 'noice') { const l = OFW.s.evs[OFW.s.evs.length - 1]; if (v.join() !== 'Icing!,No!' || l.o.tag !== 'L2' || l.sig) bad.push(e.id + ' not waved off'); } }
      // Penalties the manual's way: color, number, foul at the stop; the minutes only at the bench.
      for (const v of said) if (/minutes/.test(v) && !/^(Red|Blue)( bench minor|, number \d+)/.test(v)) bad.push(v);
      // Officials never turn their backs: skating away from the players is backward, toward them forward.
      G.A = null; const ref = { x: 100, y: 40 }; G.drill = { objects: [{ id: 'p1', type: 'player', team: 'A', role: 'F', num: 1, x: 20, y: 40 }], lines: [] }; const F = { pos: {}, ghosts: [] };
      const a = V3.offWay({}, { x: 101, y: 40 }, ref, F), b = V3.offWay({}, { x: 99, y: 40 }, ref, F); if (!a.back || b.back || Math.cos(a.a) > -.8 || Math.cos(b.a) > -.8) bad.push('facing');
      // A faceoff: the NHL way stands a step further back than the USA Hockey way, and both skate backward out of the circle after the drop.
      const was = G.settings.foStance, far = w => { const p = { x: v3X(100), z: v3Z(30) }, e = { official: true, g: { position: p }, fo: { pe: { x: 100, y: 40 }, l: { kind: 'drop' }, w, off: true } }; v3FoSpot(e); return Math.hypot(p.x - v3X(100), p.z - v3Z(40)) / v3Size(); };
      const st = ['usa', 'nhl'].map(k => { G.settings.foStance = k; return [far(.3), far(.6), far(1)]; }); G.settings.foStance = was;
      if (!(st[1][0] > st[0][0] + .8) || st.some(q => Math.abs(q[0] - q[1]) > .01 || q[2] < q[0] + 4)) bad.push('faceoff ' + JSON.stringify(st));
      // The whistle comes before the drop, once, also when the drill opens with it; and the left hand has it while the right one signals.
      const blow = [.13, .4].map(w => foBlow({ w })), wd = [...OFFICIAL_DRILLS, ...CALL_DRILLS].filter(e => e.drill.lines.some(l => l.kind === 'drop')).map(e => { G.drill = clone(e.drill); G.A = null; animInit(); const k = G.A.steps.flatMap((s, i) => stepEvents(G.A.steps, i)).filter(x => x.name === 'refTweet').length; return k === G.drill.lines.filter(l => l.kind === 'drop' || l.snd && l.snd[1] === 'refTweet').length && !G.hooks.lead(); });
      if (blow[0] < .95 || blow[1] > .01 || !wd.length || wd.includes(false)) bad.push('ready whistle ' + JSON.stringify([blow, wd]));
      for (const k of ['stopup', 'delayed', 'armref', 'stopref']) { const q = SG_POSE[k].keys.at(-2)[1]; if (!(q.R.h[1] > 2 && q.L.h[1] < 1.2)) bad.push(k + ' is given with the wrong hand'); }
      // The release: only where a linesman comes back to the blue line and the partner then leaves it, with the arm closest to center ice.
      const rel = {}; for (const e of [...OFFICIAL_DRILLS, ...CALL_DRILLS]) { G.drill = clone(e.drill); G.A = null; animInit(); const r = releasesOf(G.A.steps); if (r.length) rel[e.id] = r.map(x => [G.drill.objects.find(o => o.id === x.id).tag, G.drill.objects.find(o => o.id === x.partner).tag, x.step + 1, x.arm]).join(); }
      if (JSON.stringify(rel) !== JSON.stringify({ 'of-faceoff': 'L1,L2,4,releaseL', 'of-noicing': 'L1,L2,4,release', 'of-3faceoff': 'L1,L2,4,releaseL', 'of-4faceoff': 'L1,L2,4,releaseL', 'of-eject': 'L1,L2,7,releaseL', 'of-goalcover': 'L1,L2,6,release' })) bad.push('release ' + JSON.stringify(rel));
      return { n, bad }; });
    // 🦓 Official's eyes: in every play the official, the players it names and the moment the clock starts are really there.
    const eyes = await q.evaluate(() => { const bad = []; for (const e of EYE_PLAYS) { G.drill = clone(e.drill); G.A = null; animInit(); const E = e.drill.eyes, S = G.A.steps, c = e.drill.calls[0], k = oeKey(E, S), sum = S.reduce((a, s) => a + s.dur, 0), at = S.slice(0, k[0]).reduce((a, s) => a + s.dur, 0) + k[1];
        if (!oeMe()) bad.push(e.id + ' official'); if (!(at > 1 && at <= sum + .001)) bad.push(e.id + ' moment ' + at.toFixed(2)); if (E.k.x && k[1] === S[S.length - 1].dur) bad.push(e.id + ' never gets there'); if (c.opts.length !== 2 || !c.opts[c.ans] || c.sig && !signalById(sigBy(c.sig, E.as === 'R'))) bad.push(e.id + ' answer');
        const who = [...(E.fall || []), ...(E.stick || [])].map(f => f.who).concat(E.look ? E.look.who : [], [...c.why.matchAll(/\{(\w+)\}/g)].map(m => m[1])); if (who.some(w => !oeWho(w))) bad.push(e.id + ' names ' + who); if (!E.watch || Math.min(...S.map(s => s.dur)) < .1) bad.push(e.id + ' words'); }
      const n = id => OFFICIAL_PLANS.find(p => p.id === id).drills.length; return { n: EYE_PLAYS.length, sum: n('ofEyesL') + n('ofEyesR') - n('ofEyes'), bad }; });
    // Offside: whistle and point to the face-off spot at once. The arm is out within a second, and Show me the call starts as the puck is in.
    const off = await q.evaluate(() => { const bad = [], K = SG_POSE.offside.keys; if (!(K[1][0] <= .06 && K[3][0] <= .22)) bad.push('slow signal'); for (const e of [...EYE_PLAYS, ...CALL_DRILLS]) { const c = e.drill.calls && e.drill.calls[0]; if (!c || c.show !== 'off') continue; if (!c.spot || c.sig !== 'offside') bad.push(e.id + ' spot'); G.drill = clone(e.drill); G.A = null; animInit(); const S = G.A.steps, w = ofWhen(S, 126.4), m = ofMoments(c, S)[0]; if (w && !(m.at[0] === w[0] && m.at[1] - w[1] < .05 && m.w && m.point)) bad.push(e.id + ' late'); }
      for (const e of EYE_PLAYS) if (e.drill.calls[0].sig === 'offside' && e.drill.eyes.k !== 'line') bad.push(e.id + ' clock'); return bad; });
    ok(!off.length, 'offside at once: ' + off);
    // The play itself, first time through (no 3D here, so the mode is set up by hand): the frame the puck is in, an offside stops, whistles and points; an onside goes on.
    const live = await q.evaluate(() => { const out = [], N = OscillatorNode.prototype, was = N.start; let snd = 0; N.start = function () { snd++; return was.apply(this, arguments); }; const keep = G.settings.sound; G.settings.sound = undefined;
      for (const id of ['oe-1', 'oe-2', 'oe-8', 'oe-9']) for (const pick of [0, 1, null]) { G.drill = clone(EYE_PLAYS.find(e => e.id === id).drill); G.A = null; animInit(); const S = G.A.steps, E = G.drill.eyes, k = oeKey(E, S), s = OE.s = { A: G.A, c: G.drill.calls[0], box: document.createElement('div'), next: () => '', fin: ok => { s.fin1 = ok; }, drill: G.drill, me: oeMe(), E, st: 'play', hot: null, pick: null, key: k, last: [S.length - 1, S[S.length - 1].dur] };
        const said = []; G.A.si = k[0]; G.A.t = k[1] - .05; oeWatch(s); if (pick != null) ACT.oeAns({ dataset: { v: pick } }); said.push(s.st, s.fin1 === undefined); G.A.t = k[1] + .01; G.A.playing = true; snd = 0; try { oeWatch(s); } catch (e) { said.push('3D'); } said.push(G.A.playing, G.A.t === k[1], s.fin1, s.how); G.A.playing = false; OE.s = null; out.push(id + ' ' + said.filter(x => x !== '3D').join()); }
      N.start = was; G.settings.sound = keep; return out; });
    const want = ['oe-1', 'oe-2', 'oe-8', 'oe-9'].flatMap((id, i) => [0, 1, null].map(p => `${id} play,true,${i % 2 ? 'true,false' : 'false,true'},${p === i % 2},${p == null ? 'none' : p === i % 2 ? 'ok' : 'no'}`));
    ok(live.join() === want.join(), 'offside stops the play: ' + live.filter((x, i) => x !== want[i]).join(' | '));
    ok(eyes.n === 29 && eyes.sum === 0 && !eyes.bad.length, 'official’s eyes: ' + JSON.stringify(eyes));
    await q.close(); ok(acts.n === 242 && !acts.bad.length && !qe.length, 'shown calls: ' + JSON.stringify(acts) + qe.slice(0, 3));
    // A link to one Official's eyes play opens that play alone, brings a plan saved with older plays up to date, and an unknown name still opens the page.
    const lk = await browser.newContext(), lp = await lk.newPage(), one = []; for (const [i, k] of ['rush-over-the-line-1', 'race-to-the-net-4', 'no-such-play'].entries()) {
      await lp.goto(p.url().split('?')[0].split('#')[0] + '?officials&eyes=' + k); await lp.waitForFunction(i => window.OFQ && (i > 1 ? document.querySelector('#toast')?.textContent.includes('isn') : OFQ.run?.one), i, { timeout: 15000 }).catch(() => {});
      one.push(await lp.evaluate(() => [OFQ.run ? drill.name : '-', OFQ.run ? OFQ.run.order.length : 0, G.db.plans.filter(x => x.ofTrain === 'ofEyes').length, plan.drills.length].join())); if (!i) await lp.evaluate(() => { plan.drills.splice(0, 5); plan.ofV = 1; return saveNow(); }); if (!i) await lp.waitForTimeout(800); }
    await lk.close(); const slugs = await p.evaluate(() => new Set(EYE_PLAYS.map(e => ofSlug(e.drill.name))).size);
    ok(slugs === 29 && one[0] === 'Rush over the line 1,1,1,29' && one[1] === 'Race to the net 4,1,1,29' && one[2].startsWith('-,0,1,'), 'link to one play: ' + one.join(' | ') + ' ' + slugs);
    // Show me the call: the view buttons at the bottom pick 3D or flat and the choice is kept (Long side and Short side are not 3D). The 3D button shows at every level.
    const sw = await p.evaluate(async () => { const keep = [G.settings.ofMode, G.settings.ofView, G.drill, G.cam], bad = [], all = q => [...document.querySelectorAll(q)];
      Object.assign(G.settings, { ofMode: 'show', ofView: 'flat' }); ACT.cam({ dataset: { v: 'flat' }, quiet: true }); G.drill = clone(CALL_DRILLS.find(e => e.id === 'oc-of2').drill); resetEditor(); renderAll(); animReset(true); animPlay(); await new Promise(r => setTimeout(r, 300)); animPause();
      const see = (n, want, cam) => { const b = all('#camSeg .on').map(x => x.dataset.v).join(); if (b !== cam || G.cam !== cam || G.settings.ofView !== want || all('[data-act=ofView]').length) bad.push([n, b, G.cam, G.settings.ofView]); };
      const lv = G.settings.level, vis = () => getComputedStyle(all('#camSeg [data-v="3d"]')[0]).display !== 'none'; G.settings.level = 'coach'; renderAll(); if (!vis()) bad.push('no 3D button in Coach'); G.settings.ofMode = 'ask'; renderAll(); if (vis()) bad.push('3D button in Coach outside Show me'); G.settings.ofMode = 'show'; G.settings.level = lv; renderAll();
      see('start', 'flat', 'flat');
      if (document.createElement('canvas').getContext('webgl')) {
        for (const v of ['3d', 'long', '3d', 'short', '3d', 'flat']) { all(`#camSeg [data-v="${v}"]`)[0].click(); see('bottom ' + v, v === '3d' ? '3d' : 'flat', v); if (!!document.querySelector('#ofCall .ofsig') === (v === '3d')) bad.push('signal ' + v); }
        G.settings.level = 'coach'; all('#camSeg [data-v="3d"]')[0].click(); renderAll(); see('stays in 3D in Coach', '3d', '3d'); G.settings.level = lv; renderAll();
      }
      animReset(true); G.settings.ofMode = keep[0]; G.settings.ofView = keep[1]; G.drill = keep[2]; ACT.cam({ dataset: { v: keep[3] }, quiet: true }); resetEditor(); renderAll(); return bad; });
    ok(!sw.length, 'the view buttons at the bottom run Show me the call: ' + JSON.stringify(sw));
    // The practices by manual: every drill exists and is from that manual or an easier one, and each practice fits in an hour.
    const man = await p.evaluate(() => { const all = [...OFFICIAL_DRILLS, ...CALL_DRILLS], bad = [];
      for (const t of OFFICIAL_PLANS) { const d = t.drills.map(id => all.find(e => e.id === id)); if (d.includes(undefined)) { bad.push(t.id + ' has a missing drill'); continue; }
        if (t.manual) { const m = d.reduce((n, e) => n + e.drill.minutes, 0); if (m < 45 || m > 60) bad.push(t.id + ' ' + m + ' min'); const lv = x => OF_LEVELS.findIndex(l => x.includes(l)); for (const e of d) if (lv(e.tags) > OF_LEVELS.indexOf(t.manual) && e.id !== 'of-boards') bad.push(t.id + ' ' + e.id + ' ' + e.tags); } }
      return { bad, n: OFFICIAL_PLANS.filter(t => t.manual).length, calls: OFFICIAL_PLANS.find(t => t.id === 'ofBasicCalls').drills.length }; });
    ok(!man.bad.length && man.n === 11 && man.calls === 50, 'plans by manual: ' + JSON.stringify(man));
    // ＋ New plan (offpick.js): every plan has one button, Make the call starts folded, folding is remembered, and 📘 Practices by manual opens it at the manuals.
    const pick = await p.evaluate(() => { const m = document.querySelector('#modal'), q = s => [...m.querySelectorAll(s)], shut = () => ['ice', 'man', 'call'].map(s => +(m.querySelector(`#pp-${s}`).lastElementChild.hidden)).join(''); ACT.newPlanMenu();
      const seen = q('[data-act=ofPlan]').map(b => b.dataset.v), all = seen.length === OFFICIAL_PLANS.length && new Set(seen).size === seen.length, first = shut(); q('[data-act=planFold]').forEach(b => b.click());
      const flip = shut(); m.querySelector('[data-act=planFold][data-v=ice]').click(); const wide = m.scrollWidth > m.clientWidth + 1 || q('.ppc button').some(b => b.scrollWidth > b.clientWidth + 1); closeModal(); ACT.newPlanMenu(); const kept = shut(); closeModal();
      document.querySelector('#ofBar [data-act=ofManuals]').click(); const man = shut(), at = m.querySelector('#pp-man').getBoundingClientRect().top - m.getBoundingClientRect().top < m.clientHeight / 2, heads = q('#pp-man h5').slice(0, 2).map(e => e.textContent).join('+');
      const n = G.db.plans.length, was = G.plan; m.querySelector('[data-v=ofB1]').click(); const got = [G.db.plans.length - n, G.plan.name]; G.db.plans.pop(); ofGo(was); return [all, first, flip, wide, kept, man, at, heads, ...got].join('|'); });
    ok(pick === 'true|001|110|false|010|000|true|Basic manual+Intermediate manual|1|Basic 1: skating and face-offs', '＋ New plan sections: ' + pick);
    // The USA Hockey manual each drill comes from is one of its tags; the pre-game checklist keeps its ticks; a center sent out of a face-off hears it once.
    const ex = await p.evaluate(() => { const bad = [], all = [...OFFICIAL_DRILLS, ...CALL_DRILLS]; for (const e of all) if (e.tags.filter(t => OF_LEVELS.includes(t)).length !== 1) bad.push(e.id); for (const l of OF_LEVELS) if (!all.some(e => e.tags.includes(l))) bad.push(l);
      ACT.pgOpen(); document.querySelector('.pgi').click(); if (Object.keys(G.settings.ofPregame).join() !== 'kit' || !/^1 of 15/.test(document.querySelector('#pgN').textContent)) bad.push('tick'); ACT.pgOpen(); if (document.querySelector('.pgi').getAttribute('aria-checked') !== 'true') bad.push('kept'); ACT.pgClear(); if (document.querySelector('.pgi[aria-checked=true]')) bad.push('clear'); closeModal();
      ACT.pgOpen({ dataset: { v: 'post' } }); document.querySelector('.pgi').click(); if (Object.keys(G.settings.ofPostgame).join() !== 'apart' || Object.keys(G.settings.ofPregame).length || !/^1 of 18/.test(document.querySelector('#pgN').textContent)) bad.push('after the game'); document.querySelector('[data-act=pgClear]').click(); if (document.querySelector('.pgi[aria-checked=true]') || !/After/.test(document.querySelector('#modal h3').textContent)) bad.push('clear after'); closeModal();
      const q = OF_QUIZ.flatMap(x => x[2]); if (OF_QUIZ.some(x => x[2].length < 10) || q.some(x => x.length !== 5 || x[2].includes(x[1])) || new Set(q.map(x => x[0])).size !== q.length) bad.push('quiz'); return bad; }); ok(!ex.length, 'manual tags, checklist, quiz: ' + ex);
    // 📖 ✋ Both quizzes: lettered choices, the keys, practice (told right away) and test (told at the end, a choice can be changed).
    const qz = await p.evaluate(() => { const bad = [], $$ = s => [...document.querySelectorAll('#modal ' + s)], key = (k, o) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...o })), best = G.settings.ofQuiz; G.settings.ofQuiz = {};
      const cur = () => QZ.s.qs[QZ.s.i], L = k => 'ABCD'[k];
      G.settings.ofQuizTest = false; ACT.rqOpen(); ACT.rqGo({ dataset: { v: '0' } });
      for (let i = 0; i < 10; i++) { const q = cur(), n = q.opts.length; if ($$('.qzo i').map(x => x.textContent).join('') !== 'ABCD'.slice(0, n) || $$('.qzbar .on').length !== i + 1 || $$('.qzbar i').length !== 10) bad.push('letters ' + i);
        if (new Set($$('.qzo .btn').map(b => b.getBoundingClientRect().top)).size !== n) bad.push('not one per line'); key('Enter'); if (QZ.s.i !== i) bad.push('went on unanswered'); key('a', { metaKey: true }); if (QZ.s.done) bad.push('⌘A chose');
        const k = i ? q.ans : (q.ans + 1) % n; key(i % 2 ? L(k) : L(k).toLowerCase()); key(L((k + 1) % n)); if (QZ.s.picks[i] !== k) bad.push('changed after the answer');
        const r = document.querySelector('#qzR').textContent; if (!r.startsWith(i ? `✓ Right, ${L(k)}.` : `✗ The answer is ${L(q.ans)}.`) || !r.includes(q.why) || $$('.qzo .ok i')[0].textContent !== '✓' || $$('.qzo .no').length !== (i ? 0 : 1)) bad.push('told ' + r); key('Enter'); }
      if (!/9 of 10 right/.test(modal.textContent) || $$('.qzv').length !== 1 || !$$('[data-act=rqMiss]').length || Object.values(G.settings.ofQuiz)[0] !== 9) bad.push('practice score');
      ACT.rqMiss(); if (QZ.s.qs.length !== 1) bad.push('missed'); closeModal(); key('a'); if (QZ.s && QZ.s.done) bad.push('a key chose with the window closed');
      ACT.rqOpen(); document.querySelector('[data-act=rqMode][data-v="1"]').click(); if (!G.settings.ofQuizTest) bad.push('test not kept'); ACT.rqGo({ dataset: { v: 'all' } });
      for (let i = 0; i < 10; i++) { const q = cur(), n = q.opts.length; key(L((q.ans + 1) % n)); if (i) $$('.qzo .btn')[q.ans].click(); if ($$('.qzo .ok,.qzo .no').length || $$('.qzo [aria-pressed=true]').length !== 1 || /Right|answer is/.test(document.querySelector('#qzR').textContent)) bad.push('test tells'); key('Enter'); }
      if (!/9 of 10 right/.test(modal.textContent) || $$('.qzv').length !== 10) bad.push('test score');
      for (const v of ['', 'test']) { ACT.ofSignals(); $$('[data-act=sgQuiz]')[v ? 1 : 0].click(); for (let i = 0; i < 10; i++) { if (!$$('.qzq sg-clip').length) bad.push('no clip'); key(L(cur().ans)); key('Enter'); } if (!/10 of 10 right/.test(modal.textContent) || $$('.qzv').length !== (v ? 10 : 0)) bad.push('signals ' + v); }
      for (const test of [false, true]) { const log = []; qzStart({ icon: '', test, qs: [{ item: 'x', text: 'Q', right: 'r', wrong: ['w', 'v'], why: '' }], answered: (i, ok) => log.push(i + ok), over: () => '' }); const a = cur().ans; key(L((a + 1) % 3)); key(L(a)); key('Enter'); if (log.join() !== (test ? 'xtrue' : 'xfalse')) bad.push('answered ' + test + log); }
      G.settings.ofQuiz = best; G.settings.ofQuizTest = false; closeModal(); return bad; });
    ok(!qz.length, 'quizzes: ' + qz.slice(0, 5));
    // 🔗 A shared play: the questions go along only when asked for, and somebody else's text comes out clean.
    const sh = await p.evaluate(async () => { const bad = []; for (const e of CALL_DRILLS) { const w = await readDrillCode(await drillLink(e.drill, true)), o = await readDrillCode(await drillLink(e.drill)); if (JSON.stringify(w.calls) !== JSON.stringify(e.drill.calls) || o.calls) bad.push(e.id); }
      const d = clone(CALL_DRILLS[0].drill); d.calls = [{ after: 1, q: '<img src=x>', opts: ['A"', 'B'], ans: 1, why: '', sig: 'x', show: 'pen' }]; const c = (await readDrillCode(await drillLink(d, true))).calls[0]; if (/[<>"]/.test(c.q + c.opts) || c.show || c.sig || c.ans !== 1) bad.push('clean');
      const was = G.drill; G.drill = d; await shareDrill(); if (document.querySelectorAll('[data-act=shareCalls]').length !== 2) bad.push('not asked'); closeModal(); G.drill = was; return bad; });
    ok(!sh.length, 'shared questions: ' + sh);
    await p.evaluate(async () => { closeModal(); await saveNow(); });
    await p.goto(p.url()); await p.waitForFunction(() => typeof plan !== 'undefined' && plan);
    ok(await p.evaluate(() => plan.officials && plan.drills.some(d => (d.calls || []).length)), 'calls are kept after a reload');
    const mine = await p.evaluate(() => { ACT.newPlan(); return plan.id; }); ok(await p.evaluate(() => plan.officials === true), 'a plan made here is an officials’ plan'); await p.evaluate(() => saveNow());
    await p.goto(APP); await p.waitForFunction(() => typeof plan !== 'undefined' && plan);
    ok(await p.evaluate(t => plan.id === t && document.querySelector('#ofBar').hidden && !document.body.classList.contains('offmode'), team), 'the coach’s address opens the team plan');
    ok(await p.evaluate(m => { const el = [...document.querySelectorAll('#planList .pitem')].find(e => e.dataset.id === m); return db.plans.some(x => x.id === m) && (!el || el.hidden); }, mine), 'officials’ plans are kept but not listed there');
    ok(!p.errors.length, p.errors.join('; ')); await ctx.close();
  });

  await test(D, '🦓 The officiating cards: every window opens from its card, the way back, Continue, and the switch next to the plays', async () => {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' }); const p = await openApp(ctx, APP + '?officials');
    const show = () => p.evaluate(() => { closeModal(); sideGo('plans'); document.querySelector('#drawer').classList.add('open'); renderDrawer(); });
    await show(); ok(await p.locator('#ofBar .ohc:visible').count() === 4 && !await p.locator('#ofBar .ohgo').count() && !await p.locator('#ofModeBox:visible').count(), 'four cards, nothing to continue, no switch');
    // Every window behind Learn and Game day opens, and Back returns to its card.
    for (const [card, acts] of [['learn', ['ofSignals', 'rqOpen', 'toughOpen', 'clockOpen']], ['game', ['pgOpen', 'pgOpen][data-v=post', 'glOpen']]]) for (const a of acts) {
      await show(); await p.click(`#ofBar [data-act=ohCard][data-v=${card}]`); const name = (await p.textContent(`#modal [data-act=${a}] b`)).replace('After the game', 'After-the-game'); await p.click(`#modal [data-act=${a}]`);
      ok((await p.textContent('#modal h3')).includes(name), a + ' opens'); ok(await p.evaluate(() => { const m = document.querySelector('.mcard'); return m.scrollWidth <= m.clientWidth; }), a + ' fits a small phone'); await p.click('#modal [data-act=ohCard]'); ok(await p.locator(`#modal .pp[data-card=${card}]`).count() === 1, a + ' goes back'); }
    await show(); await p.click('#ofBar [data-act=opOpen]'); ok(/My progress/.test(await p.textContent('#modal h3')), 'My progress opens');
    // Make the call has every set of plays once, and the switch there changes the mode without starting anything.
    await show(); await p.click('#ofBar [data-v=call]');
    ok(await p.evaluate(() => { const v = [...document.querySelectorAll('#modal [data-act=ofTrain]')].map(b => b.dataset.v), all = OFFICIAL_PLANS.filter(t => t.train).map(t => t.id); return v.length === all.length && all.every(id => v.includes(id)); }), 'every subject has one button');
    await p.click('#modal [data-act=ohMode][data-v=show]'); ok(await p.evaluate(() => ofShowOn() && !G.A && !OFQ.run && document.querySelector('#modal .pp[data-card=call]')), 'show me'); await p.click('#modal [data-act=ohMode][data-v=ask]');
    await p.click('#modal [data-act=ofTrain][data-v=ofOffside]'); ok(await p.evaluate(() => plan.ofTrain === 'ofOffside' && !!OFQ.run), 'offside starts');
    await p.evaluate(() => { animReset(); OFQ.run = null; document.querySelector('#drawer').classList.add('open'); sideGo('plan'); }); ok(await p.locator('#ofModeBox [data-act=ofMode]:visible').count() === 2 && !await p.locator('#ofBar:visible').count(), 'the switch is above the plays, the cards are not');
    // Continue: the last thing used, kept after a reload, with a name that matches; damaged settings show nothing.
    await show(); ok(await p.textContent('#ofBar .ohgo') === '▶Continue: Offside', 'continue offside');
    await p.evaluate(() => ACT.rqGo({ dataset: { v: '2' } })); await p.evaluate(() => saveNow()); await p.reload(); await p.waitForFunction(() => typeof plan !== 'undefined' && plan); await p.evaluate(() => document.querySelector('#splash')?.remove());
    await show(); ok(await p.textContent('#ofBar .ohgo') === '▶Continue: Rulebook quiz: ' + await p.evaluate(() => OF_QUIZ[2][0]), 'kept after a reload'); await p.click('#ofBar .ohgo'); ok(await p.locator('#modal [data-act=qzPick]').count() > 1, 'the quiz starts');
    const odd = await p.evaluate(() => [{ act: 'constructor', v: '' }, { act: 'wipe' }, { act: 'rqGo', v: '99' }, { act: 'ofTrain', v: '<b>' }, 'x', null, { act: 'opGo', v: 'icing', k: 'play' }].map(c => { G.settings.ofCont = c; renderDrawer(); return document.querySelectorAll('#ofBar .ohgo').length; }).join('')); ok(odd === '0000001', 'odd settings: ' + odd);
    // My progress says what to work on.
    ok(await p.evaluate(() => { G.ofScore({ mode: 'mixed', id: 'oc-ic1', ok: false }); renderDrawer(); return document.querySelector('#ofBar [data-act=opOpen] small').textContent === 'Work on: Icing'; }), 'what to work on');
    ok(!p.errors.length, p.errors.join('; ')); await ctx.close();
  });

  await test(D, '📈 My progress and 📓 Game log: answers count by subject, missed plays come back, games are kept, both go into backups and sync', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } }); const p = await openApp(ctx, APP + '?officials');
    ok(await p.evaluate(() => [...opAll().values()].every(x => ofSubjName(x.subj)) && [...opAll().values()].filter(x => x.kind === 'play').every(x => x.id.includes('#') || ofPlayId({ q: x.q, why: x.why }) === x.ref)), 'every question has a subject, every play is recognized in a plan');
    ok(await p.evaluate(() => { G.ofScore({ mode: 'mixed', id: 'oc-of3.2', ok: true }); G.ofScore({ mode: 'tough', id: 'co-boil.2', ok: false, subject: 'Managing the game' }); const a = OPS.all().map(x => x.id).join(); OPS.save([]); return a === 'p:oc-of3#1,t:co-boil.2'; }), 'answers from Mixed game and Tough moments land on the right question');
    await p.evaluate(() => { OFP_RUN.play(['oc-of4'], 'Delayed offside'); speedMul = 8; });
    const asked = () => p.waitForFunction(() => OFQ.cur && OFQ.cur.pick == null, null, { timeout: 15000 });
    const pick = right => p.evaluate(r => { const a = OFQ.cur.c.ans; ACT.ofAns({ dataset: { v: String(r ? a : 1 - a) } }); }, right);
    const rec = () => p.evaluate(() => { const r = OPS.all().find(x => x.id === 'p:oc-of4'); return r && [r.n, r.r, r.f, r.k].join(); });
    await asked(); await pick(false); ok(await rec() === '1,0,0,0', 'a miss is recorded');
    await p.click('#ofCall [data-act=ofAgain]'); await asked(); await pick(true); ok(await rec() === '1,0,0,0', 'watched again: not counted');
    await p.evaluate(() => { ofClose(); ACT.opOpen(); }); ok(/Delayed offside/.test(await p.textContent('#modal .opw')), 'listed to work on');
    await p.click('#modal .opw [data-act=opGo]'); ok(await p.evaluate(() => plan.drills.length === 5 && db.plans.filter(x => x.ofTrain === 'ofMine').length === 1), 'five plays, in the one practice plan');
    await p.evaluate(() => { const R = OFQ.run, d = plan.drills.find(d => ofPlayId(d.calls[0]) === 'oc-of4'); R.order = [d.id]; R.i = 0; ACT.ofMissed({ dataset: { id: d.id } }); }); await asked(); await pick(true); ok(await rec() === '2,1,0,1', 'right the next time');
    await p.evaluate(() => { ofClose(); ACT.rqGo({ dataset: { v: '2' } }); for (let i = 0; i < 10; i++) { ACT.qzPick({ dataset: { v: '0' } }); ACT.qzNext(); } ACT.sgQuiz({ dataset: { v: 'test' } }); for (let i = 0; i < 10; i++) { ACT.qzPick({ dataset: { v: '0' } }); ACT.qzNext(); } });
    ok(await p.evaluate(() => { const n = c => OPS.all().filter(x => x.id[0] === c).length; return n('q') === 10 && n('s') === 10; }), 'both quizzes count, practice and test');
    await p.evaluate(() => ACT.glOpen()); await p.click('.glnew'); await p.selectOption('[data-gl=level]', '14U'); await p.click('[data-k=role][data-v=Linesman]'); await p.fill('[data-gl=partners]', 'Sam <b>R'); await p.fill('[data-gl=work]', 'Tag-ups'); await p.selectOption('#glAdd', 'icing');
    await p.mouse.click(4, 4); await p.evaluate(() => ACT.glOpen()); await p.click('.glnew'); ok(await p.inputValue('[data-gl=work]') === 'Tag-ups', 'closed by accident: nothing lost');
    await p.click('[data-act=glSave]'); ok(/14U.*Linesman.*Sam <b>R.*Tag-ups.*Practice: Icing/s.test(await p.textContent('.gll')) && !(await p.$('.gll b b')), 'the game is listed, typed text stays text'); ok(await p.evaluate(() => ofWeak().some(s => s.id === 'icing' && s.games === 1)), 'its subject goes to My progress');
    const back = await p.evaluate(async () => { const d = {}, n = () => [GLS.all().length, OPS.all().length].join(), was = n(); for (const f of G.hooks.backup) f(d); GLS.save([]); OPS.save([]); for (const f of G.hooks.restore) f(JSON.parse(JSON.stringify(d))); const file = n(); for (const f of G.hooks.restore) f({ ofGames: 'x', ofAnswers: [null, { id: '<i>' }] });
      const code = gsNewCode(); await syncSetupCode(code, true); syncOff(); GLS.save([]); OPS.save([]); await syncSetupCode(code, false); const synced = n(); GLS.del(GLS.all()[0].id); await syncNow(false); await syncNow(false); const gone = GLS.all().length; syncOff(); return [was, file, synced, gone]; });
    ok(back[0] === '1,21' && back[1] === back[0] && back[2] === back[0] && back[3] === 0, 'backup and sync: ' + back);
    await p.evaluate(() => ACT.pgOpen({ dataset: { v: 'post' } })); await p.click('#modal [data-act=glEdit]'); ok(await p.$('[data-gl=work]'), 'the after-the-game checklist opens a new game'); await p.evaluate(() => ACT.pgOpen()); ok(!(await p.$('#modal [data-act=glEdit]')), 'not on the pre-game one');
    await p.setViewportSize({ width: 320, height: 568 }); for (const a of ['opOpen', 'glOpen', 'glEdit']) { await p.evaluate(a => ACT[a](), a); ok(await p.evaluate(() => { const m = document.querySelector('.mcard'); return m.scrollWidth <= m.clientWidth; }), a + ' fits a small phone'); }
    ok(!p.errors.length, p.errors.join('; ')); await ctx.close();
  });

  await test(D, '🎲 🗣 ⏱ Mixed game, tough moments and the penalty clock: right answers, scored once, your own plan comes back', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 }, serviceWorkers: 'block' }); const p = await openApp(ctx, APP + '?officials');
    // Every penalty clock answer that can be worked out is what the rules in penbox.js give.
    const pc = await p.evaluate(() => { const bad = []; for (const it of PEN_CLOCK) { const { ev, chk, to, wrong, right } = it.steps[0], S = pbAt(ev, ev.length, pbSec(ev.at(-1).t)), L = S.log.at(-1) || {};
      const got = { end: L.end, tie: L.tie, wiped: L.wiped, ice: '' + pbSkaters(S.A) + pbSkaters(S.B), box: ['A', 'B'].map(k => pbBox(S[k]).map(x => x.no).join(' ')) };
      for (const k in chk) if (k !== 'skip' && JSON.stringify(got[k]) !== JSON.stringify(chk[k])) bad.push(it.id + ' ' + k); if (pbSec(to) >= pbSec(ev.at(-1).t)) bad.push(it.id + ' to'); if (wrong.includes(right)) bad.push(it.id + ' twice'); }
      for (const [L, G2] of [[PEN_CLOCK, PEN_GROUPS], [TOUGH, TOUGH_GROUPS]]) if (new Set(L.map(i => i.id)).size !== L.length || G2.some(g => !L.some(i => i.g === g[0])) || L.some(i => !G2.some(g => g[0] === i.g))) bad.push('ids');
      for (const i of TOUGH) for (const s of i.steps) if (!(s.who && s.q && s.why && s.src && s.wrong.length === 3 && s.wrong.every(w => w.length === 2 && w[0] !== s.right))) bad.push(i.id); return [PEN_CLOCK.length, TOUGH.length, ...bad].join(); });
    ok(pc === '39,33', 'questions: ' + pc);
    const run = await p.evaluate(() => { const bad = [], log = window.LOG = []; const real = G.ofScore; G.ofScore = x => { log.push(x); if (real(x) === false) bad.push('not counted ' + x.id); }; PcBoard.still = true;
      for (const [act, items] of [['tough', TOUGH], ['clock', PEN_CLOCK]]) { ACT[act + 'Open'](); if (document.querySelectorAll(`#modal [data-act=${act}Go]`).length < 5) bad.push('groups'); log.length = 0; document.querySelector(`#modal [data-act=${act}Go]`).click(); const n = QZ.s.qs.length;
        for (let i = 0; i < n; i++) { const q = QZ.s.qs[i], k = i ? q.ans : (q.ans + 1) % q.opts.length; ACT.qzPick({ dataset: { v: String(k) } }); if (!document.querySelector('#qzR').textContent.includes(q.why)) bad.push('why'); if (act === 'tough' && !i && !q.why.startsWith(q.item[0].steps[0].wrong.find(w => w[0] === q.opts[k])[1])) bad.push('why not'); ACT.qzNext(); }
        const sub = act === 'tough' ? 'Managing the game' : 'Penalty clock'; if (n < 10 || log.length !== n || log.filter(x => x.ok).length !== n - 1 || log.some(x => x.mode !== act || x.subject !== sub || !items.some(i => i.id === x.id.split('.')[0]))) bad.push(act + ' reports');
        if (G.settings.ofBest[act + ':all'].join() !== [n - 1, n].join() || !document.querySelector(`#modal [data-act=${act}Miss]`)) bad.push(act + ' best'); closeModal(); } return bad; });
    ok(!run.length, 'trainers: ' + run);
    // The mix: ages kept apart, no play twice, never one kind three times running, the clock always down, nothing that names the subject.
    const mix = await p.evaluate(() => { const bad = []; for (let t = 0; t < 60; t++) for (const age of ['12U', 'HS']) { const e = mxPick(15, age), k = e.map(x => x.id.slice(3, 5)), T = mxTimes(15, 900); if (new Set(e).size !== 15) bad.push('twice'); if (k.some((x, i) => x === k[i + 1] && x === k[i + 2])) bad.push('three'); if (T.some((x, i) => x <= (T[i + 1] ?? 0)) || T[0] >= 900) bad.push('clock'); if (e.some(x => (age === 'HS' ? /12U|12 & under/ : /High school/).test(x.drill.calls[0].q))) bad.push('age'); } return [...new Set(bad)]; });
    ok(!mix.length, 'mix: ' + mix);
    const own = await p.evaluate(() => { LOG.length = 0; G.settings.ofMode = 'show'; ACT.mxGo({ dataset: { v: 'short' } }); const id = plan.id; ACT.mxDrop(); speedMul = 6; return [id, db.plans.length]; });
    for (let i = 0; i < 8; i++) for (let more = true; more;) { await p.waitForFunction(() => OFQ.cur && OFQ.cur.pick == null, null, { timeout: 20000 });
      more = await p.evaluate(i => { const c = OFQ.cur.c; if (!document.querySelector('#ofCall [data-act=ofAns]')) ACT.ofList(); if (!/Play \d of 8/.test(document.querySelector('#ofCall').textContent) || G.drill.name !== `Play ${i + 1}`) throw new Error('head'); ACT.ofAns({ dataset: { v: String(i ? c.ans : (+c.ans + 1) % c.opts.length) } }); const b = document.querySelector('#ofCall .pri'); ACT[b.dataset.act](b); return b.dataset.act === 'ofMore'; }, i); }
    const end = await p.evaluate(([id, n]) => { const m = LOG.every(x => x.mode === 'mixed' && CALL_DRILLS.some(e => e.id === x.id.split('.')[0])), out = [plan.id === id, db.plans.length === n, m, new Set(LOG.map(x => x.id)).size === LOG.length, document.querySelector('#modal h3').textContent.includes(`${LOG.filter(x => x.ok).length} of ${LOG.length} right`)]; document.querySelector('#modal [data-act=mxSee]').click(); out.push(!/^Play /.test(G.drill.name)); animReset(); return out.join(); }, own);
    ok(end === 'true,true,true,true,true,true', 'game over: ' + end);
    const rec = await p.evaluate(() => { const a = OPS.all(), n = c => a.filter(x => x.id[0] === c), pl = [...new Set(LOG.map(x => x.id))]; return n('p').length === pl.length && n('p').every(x => x.n === 1) && n('t').every(x => x.s === 'manage') && n('t').length >= 10 && n('c').length === 10 && n('c').every(x => x.s === 'clock'); });
    ok(rec, 'all three are in My progress, once');
    await p.waitForSelector('#modal [data-act=mxSee]'); ok(await p.evaluate(id => plan.id === id, own[0]), 'back after watching one again');
    await p.evaluate(() => { ACT.mxGo({ dataset: { v: 'short' } }); ACT.mxDrop(); }); await p.evaluate(() => animReset()); await p.waitForTimeout(50); ok(await p.evaluate(id => plan.id === id && !OFQ.run, own[0]), 'Stop leaves the game');
    ok(!p.errors.length, p.errors.join('; ')); await ctx.close();
  });

  await test(D, '✋ Signals: a clip for each, arrows on and off, the flat figure when a clip is missing, all of them offline', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } }); const p = await openApp(ctx, APP + '?officials');
    ok(await p.evaluate(async () => (await Promise.all(SIGNALS.map(s => fetch(sgUrl(s.id))))).every(r => r.ok)), 'a clip for every signal');
    await p.evaluate(() => ACT.ofSignals());
    ok(await p.evaluate(() => document.querySelectorAll('sg-clip').length === SIGNALS.length), 'all listed');
    const state = await p.waitForFunction(() => { const e = document.querySelector('sg-clip'); return e.classList.contains('flat') ? 'flat' : e.v && e.v.currentTime > 1.2 && +e.lastChild.style.opacity === 1 ? 'arrows' : ''; }).then(h => h.jsonValue());
    if (state === 'arrows') { // a browser without H.264 shows the flat figure
      await p.click('[data-act=sgArrows]'); await p.waitForFunction(() => +document.querySelector('sg-clip').lastChild.style.opacity === 0);
      ok(await p.evaluate(() => settings.sigArrows === false && /Off/.test(document.querySelector('[data-act=sgArrows]').textContent)), 'arrows off is remembered');
      await p.click('sg-clip'); ok(await p.evaluate(() => document.querySelector('sg-clip').v.paused), 'a tap pauses');
    }
    await p.evaluate(() => { document.querySelector('sg-clip').v?.onerror(); }); ok(await p.evaluate(() => !!document.querySelector('sg-clip.flat .sgsvg')), 'flat figure when a clip fails');
    if (!SOURCE) { // the unbuilt modules have no offline worker
      ok(await p.evaluate(async () => { for (let i = 0; i < 60; i++) { if ((await Promise.all(Object.keys(SIG_ARROWS).map(id => caches.match(sgUrl(id))))).every(Boolean)) return true; await new Promise(r => setTimeout(r, 500)); } }), 'all clips are kept');
      await ctx.setOffline(true); await p.reload(); await p.waitForFunction(() => typeof plan !== 'undefined' && plan && navigator.serviceWorker.controller);
      const off = await p.evaluate(async () => [document.title, await sgLoad('match').then(u => u.slice(0, 5))]); ok(off.join() === 'Hockey Officiating,blob:', 'opens and has the clips offline: ' + off);
    }
    ok(!p.errors.length, p.errors.join('; ')); await ctx.close();
  });

  await test(D, '👪 Team page: encrypted secret gist, families read it without a token, it follows the coach’s changes', async () => {
    const gists = new Map(); let n = 0;
    const fake = async route => {
      const req = route.request(), u = new URL(req.url()), auth = req.headers()['authorization'];
      const json = (status, body) => route.fulfill({ status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Authorization, Content-Type, If-None-Match', 'access-control-allow-methods': 'GET, POST, PATCH, DELETE' } });
      const m = u.pathname.match(/^\/gists(?:\/(\w+))?$/); if (!m) return json(404, {});
      // Like GitHub: anyone with a secret gist's id can read it; everything else needs the token.
      if (!(req.method() === 'GET' && m[1]) && auth !== 'Bearer good-token') return json(401, { message: 'Bad credentials' });
      if (!m[1] && req.method() === 'GET') return json(200, [...gists].map(([id, g]) => ({ id, files: { [g.name]: {} } })));
      if (!m[1] && req.method() === 'POST') { const b = JSON.parse(req.postData()), name = Object.keys(b.files)[0], id = 'abc' + (++n); gists.set(id, { name, content: b.files[name].content, public: b.public }); return json(201, { id }); }
      const g = gists.get(m[1]); if (!g) return json(404, {});
      if (req.method() === 'DELETE') { gists.delete(m[1]); return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } }); }
      if (req.method() === 'PATCH') { const b = JSON.parse(req.postData()); for (const [k, f] of Object.entries(b.files)) if (k === g.name) g.content = f.content; }
      return json(200, { id: m[1], files: { [g.name]: { content: g.content, truncated: false } } });
    };
    const opts = { viewport: { width: 1200, height: 800 }, serviceWorkers: 'block' };
    const ctxA = await browser.newContext(opts), ctxF = await browser.newContext(opts);
    await ctxA.route('https://api.github.com/**', fake); await ctxF.route('https://api.github.com/**', fake);
    const a = await openApp(ctxA);
    await a.evaluate(() => openSettings('sync')); await a.click('[data-act=swTab][data-v=adv]'); await a.fill('#syTok', 'good-token'); await a.click('[data-act=syncOn]');
    await a.waitForFunction(() => syncOn() && syncState().last);
    await a.evaluate(() => { closeModal(); for (const p of db.plans) delete p.parents; plan.parents = true; plan.date = today(); plan.name = 'Tuesday ice'; G.pvKind = 'live'; openParentShare(); });
    await a.screenshot({ path: path.join(out, `${D}-team-page-share.png`) });
    await a.click('[data-act=pvGo]'); await a.waitForSelector('#shareUrl', { timeout: 8000 }).catch(async e => { throw new Error('no link: ' + await a.evaluate(() => (document.querySelector('#pvSt') || {}).textContent) + ' ' + a.errors.join(';')); });
    const link = await a.inputValue('#shareUrl');
    const page_ = [...gists.values()].find(g => /team-page/.test(g.name));
    ok(/#teamg=abc\d+\./.test(link) && page_ && page_.public === false && !page_.content.includes('Tuesday'), 'secret, encrypted: ' + link);
    const f = await openApp(ctxF, link);
    await f.waitForSelector('#pview .pvp h3', { timeout: 8000 }).catch(async () => { throw new Error('family page: ' + await f.evaluate(() => (document.querySelector('#pview') || {}).textContent + ' | ' + location.hash.slice(0, 30)) + ' ' + f.errors.join(';')); });
    ok(await f.evaluate(() => document.querySelector('#pview .pvp h3').textContent) === 'Tuesday ice', 'family sees it');
    // The coach renames the practice and syncs: the page follows, the link stays the same
    await a.evaluate(async () => { closeModal(); plan.name = 'Tuesday ice (moved to rink 2)'; touch(); await saveNow(); await syncNow(); await new Promise(r => setTimeout(r, 2500)); });
    await f.reload(); await f.waitForSelector('#pview .pvp h3');
    ok(/rink 2/.test(await f.evaluate(() => document.querySelector('#pview .pvp h3').textContent)), 'updated');
    // Turned off: the family's device keeps the last copy and says so
    await a.evaluate(() => { G.pvKind = 'live'; openParentShare(); }); await a.click('[data-act=pvStop]');
    await f.reload(); await f.waitForSelector('#pview .pvwarn');
    ok(/turned this team page off/.test(await f.evaluate(() => document.querySelector('.pvwarn').textContent)), 'off notice');
    ok(!a.errors.length && !f.errors.filter(e => !/404/.test(e)).length, a.errors.concat(f.errors).join('; '));
    await ctxA.close(); await ctxF.close();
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
    const ctxA = await browser.newContext(opts), ctxB = await browser.newContext(opts);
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
    const ctxC = await browser.newContext(opts); await ctxC.route('https://api.github.com/**', fake);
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

  await test(D, '🔢 sync code: two devices sync through the sync-code Worker with no account', async () => {
    // The real Worker (workers/sync-code/worker.js) with an in-memory KV, answering both "devices".
    const { handle } = await import('../../workers/sync-code/worker.js');
    const kv = new Map(), env = { WRITES_PER_MIN: 500, BOXES: {
      async getWithMetadata(k) { const v = kv.get(k); return v ? { value: v.value, metadata: v.metadata } : { value: null, metadata: null }; },
      async put(k, value, o) { kv.set(k, { value, metadata: o.metadata }); }, async delete(k) { kv.delete(k); } } };
    const fake = async route => { const q = route.request(), body = q.postData();
      const r = await handle(new Request(q.url(), { method: q.method(), headers: q.headers(), body: ['GET', 'HEAD', 'OPTIONS'].includes(q.method()) ? undefined : body }), env);
      if (r.status === 304 && BROWSER === 'webkit') { const g = await handle(new Request(q.url()), env); return route.fulfill({ status: g.status, headers: Object.fromEntries(g.headers), body: await g.text() }); }
      return route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: r.status === 304 || r.status === 204 ? '' : await r.text() }); };
    const opts = { viewport: { width: 1200, height: 800 }, serviceWorkers: 'block' };
    const ctxA = await browser.newContext(opts), ctxB = await browser.newContext(opts);
    for (const c of [ctxA, ctxB]) { await c.route('https://sync.test/**', fake); await c.addInitScript(() => localStorage.setItem('centerlineSyncApi', 'https://sync.test')); }
    const a = await openApp(ctxA), b = await openApp(ctxB);
    await a.evaluate(() => openSettings('sync'));
    ok(await a.locator('[data-act=swTab][data-v=simple].on').count() === 1, 'Simple is the first tab');
    await a.click('[data-act=swCodeStart]');
    await a.waitForFunction(() => syncVia() === 'code' && syncState().last);
    const code = await a.locator('.swCode').textContent();
    ok(/^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/.test(code), 'code shown: ' + code);
    await a.evaluate(async () => { closeModal(); const p = newPlan('Code sync'); db.plans.push(p); await saveNow(); await syncNow(); });
    const all = [...kv.values()].map(v => v.value).join('');
    ok(kv.size === 2 && !all.includes('Code sync') && !all.includes(code.replace(/-/g, '')), 'server holds only ciphertext (plans box + marker)');
    // B: a typo is refused, then the right code (lower case, spaces) joins.
    await b.evaluate(() => openSettings('sync')); await b.click('[data-act=swCodeHave]');
    await b.fill('#scIn', 'ZZZZ-ZZZZ-ZZZZ-ZZZZ'); await b.click('[data-act=swCodeJoin]');
    await b.waitForFunction(() => /No synced plans/.test(document.querySelector('#scMsg').textContent));
    await b.fill('#scIn', code.toLowerCase().replace(/-/g, ' ')); await b.click('[data-act=swCodeJoin]');
    await b.waitForFunction(() => db.plans.some(p => p.name === 'Code sync'));
    ok(await b.evaluate(() => db.plans.filter(p => !p.book).map(p => p.name).sort().join('|')) === 'Code sync|Sample practice', 'B got A\'s plans and dropped its untouched sample');
    await b.evaluate(async () => { const p = db.plans.find(x => x.name === 'Code sync'); p.name = 'Renamed on B'; p.updated = Date.now(); await saveNow(); await syncNow(); });
    await a.evaluate(() => syncNow());
    ok(await a.evaluate(() => db.plans.some(p => p.name === 'Renamed on B')), 'rename synced back to A');
    // Only one automatic way at a time: Advanced shows GitHub as unavailable while the code is on.
    await a.evaluate(() => openSettings('sync')); await a.click('[data-act=swTab][data-v=adv]');
    ok(await a.locator('#syTok').count() === 0, 'GitHub setup hidden while a sync code is on');
    const errs = a.errors.concat(b.errors).filter(e => !/status of 404/.test(e)); // 404 = "no box yet", which the browser logs
    ok(!errs.length, errs.join('; '));
    await ctxA.close(); await ctxB.close();
  });

  await test(D, 'saved plans that are slow to open are never replaced (library kept, nothing saved)', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 }, serviceWorkers: 'block' });
    let p = await openApp(ctx);
    await p.evaluate(async () => { plan.name = 'Mine'; db.library.push({ id: 'L1', tags: [], saved: Date.now(), drill: newDrill('Lib drill') }); touch(); await saveNow(); });
    // The database stops answering (Safari can, right after a reload or an update)
    await ctx.addInitScript(() => { window.__realOpen = indexedDB.open.bind(indexedDB); indexedDB.open = () => ({}); }); // a request that never answers
    await p.close(); p = await ctx.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push(e.message));
    await p.goto(APP); await p.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0, null, { timeout: 30000 });
    ok(await p.evaluate(() => store.down && !editMode && /didn't open/.test(document.querySelector('#notice').textContent)), 'shows the not-loaded notice, view only');
    await p.evaluate(() => saveNow());
    // A normal open still finds everything
    const raw = await p.evaluate(() => new Promise(res => { const r = window.__realOpen('hockeyPlanner'); const db0 = r; r.onsuccess = () => { const os = r.result.transaction('kv').objectStore('kv'); const l = os.get('library'), m = os.get('meta'); m.onsuccess = () => res({ lib: (l.result || []).length, cur: m.result.cur }); }; }));
    ok(raw.lib === 1, 'library still saved: ' + JSON.stringify(raw));
    await ctx.close();
  });

  await test(D, 'moves old localStorage plans into IndexedDB', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    await ctx.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('hockeyPlanner.v1', JSON.stringify({ plans: [{ id: 'old1', name: 'Old plan', date: '2026-01-05', drills: [{ id: 'd1', name: 'Old drill', minutes: 5, objects: [], lines: [] }] }], cur: 'old1', curDrill: 'd1' }));
    });
    const p = await openApp(ctx);
    ok(await p.evaluate(() => db.plans.filter(p => !p.book).length === 1 && plan.name === 'Old plan' && !!store.idb));
    const keys = await p.evaluate(() => store.getAll().then(a => Object.keys(a)));
    ok(keys.includes('plan:old1') && keys.includes('meta'), keys.join(','));
    await ctx.close();
  });

  await test(D, 'Playbook: Plans stays first, power play / penalty kill formations, flip, add to practice, print', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } }); // a new device
    const p = await openApp(ctx);
    // Hockey opens on Plans (PLAYBOOK.first is false); the Playbook is the second tab
    let s = await p.evaluate(() => ({ book: !!plan.book, tabs: [...document.querySelectorAll('.pbtabs button')].map(b => b.textContent.trim()), books: db.plans.filter(x => x.book).length }));
    ok(!s.book && s.books === 1 && /Plans/.test(s.tabs[0]) && /Playbook/.test(s.tabs[1]), JSON.stringify(s));
    await p.evaluate(() => sideGo('plans')); await p.click('.pbtabs [data-v=book]'); await p.waitForFunction(() => document.body.classList.contains('book'));
    s = await p.evaluate(() => ({ plays: plan.drills.length, list: document.querySelectorAll('#pbList .pbi').length, calls: plan.drills.map(d => d.call), inPlans: [...document.querySelectorAll('#planList .pitem')].some(e => /Playbook/.test(e.textContent)) }));
    ok(s.plays === 12 && s.list === 12 && s.calls.includes('PP1') && s.calls.includes('PK1') && !s.inPlans, JSON.stringify(s));
    // Tag filter
    await p.evaluate(() => sideGo('plans')); await p.click('#pbChips [data-v="Penalty kill"]');
    const pk = await p.evaluate(() => [...document.querySelectorAll('#pbList .pbi b')].map(b => b.textContent));
    ok(pk.length === 2 && pk.every(n => /Box|Diamond/.test(n)), pk.join(','));
    await p.evaluate(() => sideGo('plans')); await p.click('#pbChips [data-v=""]');
    // New play: sides are 5 on 5 / Power play / Penalty kill
    await p.evaluate(() => sideGo('plans')); await p.click('#pbSec [data-act=pbNew]');
    const sides = await p.evaluate(() => [...document.querySelectorAll('#modal .pbseg button')].map(b => b.textContent));
    ok(sides.join('|') === '5 on 5|Power play|Penalty kill', sides.join('|'));
    await p.click('#modal .pbseg [data-v=special]');
    await p.click('#modal .fcard >> nth=0');
    s = await p.evaluate(() => ({ a: drill.objects.filter(o => o.type === 'player' && o.team === 'A').length, b: drill.objects.filter(o => o.type === 'player' && o.team === 'B').length, f: drill.formation, view: drill.view }));
    ok(s.a === 5 && s.b === 5 && s.f === 'PP 1-3-1' && s.view === 'half', JSON.stringify(s));
    // Flip mirrors top to bottom and swaps Right/Left in the name
    await p.evaluate(() => { drill.name = 'Right side overload'; });
    const before = await p.evaluate(() => ({ y: drill.objects.map(o => o.y), n: plan.drills.length }));
    await p.evaluate(() => sideGo('drill')); await p.click('#pbPlay [data-act=pbFlip]');
    const after = await p.evaluate(() => ({ name: drill.name, y: drill.objects.map(o => o.y), n: plan.drills.length }));
    ok(after.n === before.n + 1 && after.name === 'Left side overload' && after.y.every((y, i) => Math.abs(y - (85 - before.y[i])) < .02), JSON.stringify(after.name));
    // Add a play to a practice: a linked period in Plans
    await p.evaluate(() => sideGo('plans')); await p.click('#pbList .pbi >> nth=0');
    const playId = await p.evaluate(() => drill.id);
    await p.evaluate(() => sideGo('drill')); await p.click('#pbPlay [data-act=pbAdd]'); await p.click('#modal [data-act=pbAddGo]');
    await p.evaluate(() => sideGo('plans')); await p.click('.pbtabs [data-v=prac]');
    s = await p.evaluate(() => ({ book: !!plan.book, plays: drill.plays, badge: !!document.querySelector('#drillList .ditem.on .pbadge') }));
    ok(!s.book && s.plays && s.plays[0] === playId && s.badge, JSON.stringify(s));
    // Print
    await p.evaluate(() => sideGo('plans')); await p.click('.pbtabs [data-v=book]');
    await p.evaluate(() => { window.print = () => {}; });
    for (const m of ['band', 'pics', 'sheet']) { await p.evaluate(m => ACT.pbPrintGo({ dataset: { v: m } }), m);
      ok(await p.evaluate(m => document.querySelector(m === 'sheet' ? '#printArea .cs section' : '#printArea .wb') !== null, m), 'print ' + m); }
    // Saved like any plan: the new and flipped plays survive a reload
    await p.reload(); await p.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0);
    ok(await p.evaluate(() => db.plans.filter(x => x.book).length === 1 && db.plans.find(x => x.book).drills.length === 14), 'reload');
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, '🏒 Faceoff: the puck waits in the ref\'s hand, drops on the dot, and old playbooks get the new play', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const p = await openApp(ctx);
    // A playbook made before the faceoff play came out gets it once; deleting it keeps it deleted
    const add = await p.evaluate(() => { const b = db.plans.find(x => x.book), name = 'Center ice: win back to D';
      b.drills = b.drills.filter(d => d.name !== name); delete b.added; const c1 = ensureBook(), has1 = b.drills.some(d => d.name === name);
      b.drills = b.drills.filter(d => d.name !== name); const c2 = ensureBook(), has2 = b.drills.some(d => d.name === name);
      return { c1, has1, c2, has2, newIn: b.drills.some(d => 'newIn' in d) }; });
    ok(add.c1 && add.has1 && !add.c2 && !add.has2 && !add.newIn, JSON.stringify(add));
    // The flat animation: the puck sits with the ref for the hold, then lands on the dot
    const r = await p.evaluate(() => { const b = db.plans.find(x => x.book), d = PLAYBOOK.samples().find(d => /Center ice: win/.test(d.name)); delete d.newIn; b.drills.push(d); openPlan(b.id); openDrill(d.id);
      const pk = drill.objects.find(o => o.type === 'puck'), at = t => { A.si = 0; A.t = t; computeFrame(); return { ...frame.pos[pk.id] }; };
      animInit(); const st = A.steps[0]; return { dur: st.dur, a: at(1), b: at(st.dur) }; });
    ok(Math.abs(r.dur - 2.6) < .01 && r.a.y === 33.5 && Math.abs(r.b.y - 42.5) < .01, JSON.stringify(r));
    ok(await p.evaluate(() => KIND.drop && SPORT.proTools.includes('drop')), 'Faceoff is a Pro line tool');
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, '📚 Play pack: every play runs and stays onside, sets by age, a coach\'s own plays stay as they are', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const p = await openApp(ctx);
    const info = await p.evaluate(() => { const bad = [], keep = G.drill;
      for (const e of [...PLAYBOOK.pack, ...PLAYBOOK.samples().map(d => ({ id: d.name, drill: d }))]) { G.drill = clone(e.drill); const steps = buildTimeline(), puck = G.drill.objects.find(o => o.type === 'puck'); let was = null;
        for (const [i, st] of steps.entries()) { for (const t of st.tracks) if (!t.actor) bad.push(`${e.id} step ${i + 1} ${t.l.kind}: nothing to move`);
          // Offside: when the puck crosses a blue line, no attacker is over it already.
          for (let t = 0; t <= st.dur; t += .1) { G.A = { steps, si: i, t }; computeFrame(); const pos = G.frame.pos, x = pos[puck.id].x;
            for (const [line, dir, team] of [[125.5, 1, 'A'], [74.5, -1, 'B']]) if (was !== null && (was - line) * dir <= 0 && (x - line) * dir > 0) for (const o of G.drill.objects) if (o.type === 'player' && o.team === team && o.role !== 'G' && (pos[o.id].x - line) * dir > 1) bad.push(`${e.id} step ${i + 1}: ${o.role}${o.num || ''} offside`);
            was = x; } } }
      G.A = null; G.frame = null; G.drill = keep; const P = PLAYBOOK.pack;
      return { bad, n: P.length, ids: new Set(P.map(e => e.id)).size, forms: PLAYBOOK.formations.length, formIds: new Set(PLAYBOOK.formations.map(f => f.id)).size, books: PLAYBOOK.books.map(b => b.plays.length), ok: PLAYBOOK.books.every(b => new Set(b.plays).size === b.plays.length && b.plays.every(id => P.some(e => e.id === id))), filters: PLAYBOOK.packFilters.every(f => P.some(e => e.tags.includes(f))) }; });
    ok(!info.bad.length, info.bad.join(', '));
    ok(info.n === 62 && info.ids === 62 && info.forms === 46 && info.formIds === 46 && info.ok && info.filters && info.books.join() === '7,23,47,61,21', JSON.stringify(info));
    // A playbook the coach already has: one play renamed and moved, and a play of their own
    await p.evaluate(() => sideGo('plans')); await p.click('.pbtabs [data-v=book]'); await p.waitForFunction(() => document.body.classList.contains('book'));
    const was = await p.evaluate(() => { drill.name = 'My breakout'; drill.objects[0].x += 4; touch(); return JSON.stringify(plan.drills); });
    await p.evaluate(() => sideGo('plans')); await p.click('#pbSec [data-act=pbNew]'); await p.click('#modal [data-act=pbPack]');
    await p.click('#pbPackF [data-v=Forecheck]');
    ok(await p.evaluate(() => { const r = [...document.querySelectorAll('#pbPackList .pbprow b')].map(b => b.textContent); return r.length === 9 && r.some(x => /2-1-2/.test(x)) && !r.some(x => /Umbrella/.test(x)); }), 'filter');
    await p.click('#pbPackF [data-v=""]'); await p.fill('#pbPackQ', 'left wing lock'); await p.click('#pbPackList [data-act=pbPackAdd]');
    let s = await p.evaluate(() => ({ name: drill.name, pack: drill.packId, call: drill.call, n: plan.drills.length }));
    ok(s.name === 'Left wing lock' && s.pack === 'hy-lock' && s.call === 'LW lock' && s.n === 13, JSON.stringify(s));
    await p.click('#modal [data-act=pbBook][data-v="12u"]'); await p.click('#modal [data-act=pbBook][data-v="10u"]:not([disabled])').catch(() => {});
    s = await p.evaluate(() => ({ n: plan.drills.length, ids: new Set(plan.drills.map(d => d.id)).size, packs: plan.drills.map(d => d.packId).filter(Boolean), first: JSON.stringify(plan.drills.slice(0, 12)) }));
    ok(s.n === 36 && s.ids === 36 && new Set(s.packs).size === 24 && s.first === was, JSON.stringify([s.n, s.ids, s.packs.length, s.first === was]));
    // Breakouts start on the full rink, the penalty kill in our own end in blue
    s = await p.evaluate(() => { const f = n => PLAYBOOK.formations.find(x => x.name === n), k = f('PK box').objs().filter(o => o.type === 'player'); return { brk: f('Breakout').view, pk: f('PK box').view, us: k.filter(o => o.team === 'A').length, x: Math.max(...k.map(o => o.x)) }; });
    ok(s.brk === 'full' && s.pk === 'halfL' && s.us === 5 && s.x < 75, JSON.stringify(s));
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, 'two windows stay in step and never lose edits', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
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
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const p = await openApp(ctx, BASE);
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    await p.evaluate(() => fetch('../shared/vendor/models/human/lashes.png').then(r => r.blob()));
    await ctx.setOffline(true);
    await p.reload();
    await p.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0);
    ok(await p.evaluate(() => caches.match('../shared/vendor/three/three.min.js').then(r => !!r)), 'three.js for the 3D view is saved for offline');
    ok(await p.evaluate(() => fetch('../shared/vendor/models/human/lashes.png').then(r => r.ok && r.blob()).then(b => !!b && b.size > 1000).catch(() => false)), 'the real officials\' files, once seen, open offline');
    await ctx.setOffline(false);
    await ctx.close();
  });

  await test(D, 'a changed guide alone does not show the Update ready popup', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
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
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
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

  await test(D, '🔊 Drill sounds: off at first, then whistles, passes, skates, shots and saves picked from the drill', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const p = await openApp(ctx);
    const r = await p.evaluate(async () => { const log = []; for (const k of Object.keys(SOUNDS)) { const f = SOUNDS[k]; SOUNDS[k] = t => { log.push(k); return f(t); }; }
      const off = !G.settings.sound && !document.querySelector('#btnSound').classList.contains('on');
      openDrill(plan.drills[1].id); animReset(); animPlay(); await new Promise(r => setTimeout(r, 300)); const quiet = log.length; animReset();
      document.querySelector('#btnSound').click(); const on = G.settings.sound; await new Promise(r => setTimeout(r, 150)); log.length = 0;
      G.speedMul = 4; animPlay(); const t0 = performance.now();
      await new Promise(r => { const c = () => (G.A && G.A.done) || performance.now() - t0 > 15000 ? r() : setTimeout(c, 50); c(); });
      // A made-up drill for the picks: a pass over a defender is a saucer, a long pass is hard, a shot from
      // the point is a slap, a goalie makes a save, a rebound to the boards bangs them, a shot at the post pings.
      const o = (type, x, y, ex = {}) => ({ id: uid(), type, x, y, ...ex }), L = (kind, pts, step, ex = {}) => ({ id: uid(), kind, color: '#111', step, stop: false, actor: null, points: pts.map(([x, y]) => ({ x, y })), ...ex });
      const d = { id: uid(), name: 'Sound picks', minutes: 5, objects: [o('player', 40, 40, { role: 'F', team: 'A' }), o('player', 95, 41, { role: 'D', team: 'B' }), o('player', 150, 40, { role: 'F', team: 'A' }), o('player', 185.5, 42.5, { role: 'G', team: 'B' }), o('puck', 41, 41), o('player', 60, 70, { role: 'D', team: 'A' })],
        lines: [L('pass', [[41, 41], [149, 40]], 1), L('skate', [[60, 70], [100, 70], [120, 60]], 1, { stop: true }), L('shot', [[150, 40], [186, 42.5]], 2), L('rebound', [[126, 20], [185, 42], [175, 82]], 3), L('pass', [[30, 10], [120, 12]], 4), L('shot', [[120, 12], [189, 45.5]], 5)], captions: {} };
      const ev = []; G.drill = d; G.A = null; animInit(); G.A.steps.forEach((st, i) => ev.push(stepEvents(G.A.steps, i).map(e => e.name)));
      G.drill.objects[3].x = 100; G.A = null; animInit(); const noGoalie = stepEvents(G.A.steps, 1).map(e => e.name); G.A = null;
      return { off, quiet, on, log, ev, noGoalie }; });
    ok(r.off && r.quiet === 0, 'sounds start off'); ok(r.on, '🔊 turns sounds on');
    const L = r.log;
    ok(L[0] === 'refTweet' && L[L.length - 1] === 'longBlast', 'short tweet to start, long blast to end: ' + L.join(' '));
    for (const s of ['pass', 'receive', 'tick', 'stride']) ok(L.includes(s), s + ' missing: ' + L.join(' '));
    ok(L.indexOf('pass') < L.indexOf('snap'), 'pass before the shot: ' + L.join(' '));
    const E = r.ev.map(a => a.join(' '));
    ok(/saucer.*saucerLand/.test(E[0]) && /stop/.test(E[0]), 'saucer over the defender, skater stops: ' + E[0]);
    ok(/snap/.test(E[1]) && /(stickSave|pad|glove|blockerKick)/.test(E[1]), 'snap shot and a save: ' + E[1]);
    ok(/(stickSave|pad|glove)/.test(E[2]) && /boardBang/.test(E[2]), 'rebound off the goalie to the boards: ' + E[2]);
    ok(/passHard/.test(E[3]) && /slap/.test(E[4]) && /post/.test(E[4]), 'hard pass, slap shot at the post: ' + E[3] + ' / ' + E[4]);
    ok(/goal/.test(r.noGoalie.join(' ')), 'no goalie: a goal and the horn: ' + r.noGoalie.join(' '));
    // 🟣 Pro: pick a line's own sound. The test browser starts in Pro.
    const own = await p.evaluate(() => { openDrill(plan.drills[1].id); const l = G.drill.lines.find(x => x.kind === 'shot'); G.selection = { kind: 'line', id: l.id }; G.ctxPop = 'more'; renderCtx(); // the Sound picker lives in the line menu's ⋯ More
      const sels = [...document.querySelectorAll('#ctxPop select[data-act=lnSnd]')]; const s0 = sels.find(x => x.dataset.v === '0');
      s0.value = 'oneTimer'; s0.dispatchEvent(new Event('change', { bubbles: true })); const s1b = document.querySelector('select[data-act=lnSnd][data-v="1"]'); s1b.value = '-'; s1b.dispatchEvent(new Event('change', { bubbles: true }));
      const l2 = G.drill.lines.find(x => x.id === l.id); G.A = null; animInit(); const names = G.A.steps.flatMap((st, i) => stepEvents(G.A.steps, i).map(e => e.name)); G.A = null;
      const vis = !!document.querySelector('select[data-act=lnSnd]').offsetParent; G.settings.level = 'coach'; applyLevel(); renderCtx(); const coachHidden = [...document.querySelectorAll('select[data-act=lnSnd]')].every(x => !x.offsetParent);
      G.settings.level = 'pro'; applyLevel(); G.selection = null; G.ctxPop = null; renderCtx(); return { snd: l2.snd, names, vis, coachHidden }; });
    ok(own.snd && own.snd[0] === 'oneTimer' && own.snd[1] === '-', 'the pick is saved on the line: ' + JSON.stringify(own.snd));
    ok(own.names.includes('oneTimer') && !own.names.includes('snap') && !/stickSave|pad|glove|blockerKick/.test(own.names.join(' ')), 'the line plays the pick, and None is silent: ' + own.names.join(' '));
    ok(own.vis && own.coachHidden, 'line sound shows in Pro, hidden in Coach');
    await p.evaluate(() => openSettings('play')); await openFold(p, 'sound'); ok(await p.isVisible('#sSnd'), 'Settings → Playback has Sounds');
    ok(await p.locator('.sndboard li').count() >= 22, 'the sound board lists every hockey sound');
    await p.click('.sndlist>summary'); await p.click('[data-act=soundOne][data-v="14"]'); ok(await p.evaluate(() => document.querySelectorAll('.sndboard li.on').length === 1), '▶︎ plays one sound');
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, '🎲 Vary: a skater line bends a little each run, ends fixed, a kept look repeats, saved with the plan', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const p = await openApp(ctx);
    const r = await p.evaluate(() => { openDrill(plan.drills[1].id); const l = G.drill.lines.find(x => x.kind === 'skate' && x.step === 1);
      G.selection = { kind: 'line', id: l.id }; G.ctxPop = 'more'; renderCtx();
      const seg = !!document.querySelector('#ctxPop [data-act=varySet][data-v=lots]'); document.querySelector('#ctxPop [data-act=varySet][data-v=lots]').click();
      const l2 = G.drill.lines.find(x => x.id === l.id), out = { seg, vary: l2.vary, preview: document.querySelectorAll('#uiLayer path[stroke-dasharray]').length };
      const run = () => { animReset(true); animInit(); const tr = G.A.steps[0].tracks.find(t => t.l.id === l.id); return tr.S.pts; };
      const a = run(), b = run(), base = lineGeom(l2.points).pts, e = q => q.x.toFixed(3) + ',' + q.y.toFixed(3);
      out.ends = e(a[0]) === e(base[0]) && e(a.at(-1)) === e(base.at(-1)) && e(b.at(-1)) === e(base.at(-1));
      out.differs = JSON.stringify(a) !== JSON.stringify(b) && JSON.stringify(a) !== JSON.stringify(base);
      animDraw(); out.dots = !!document.querySelector('#varyRun path'); animReset(true);
      G.varyUsed[l.id] = 777; G.selection = { kind: 'line', id: l.id }; G.ctxPop = 'more'; renderCtx(); document.querySelector('#ctxPop [data-act=varyKeep][data-v="1"]').click();
      out.seed = G.drill.lines.find(x => x.id === l.id).seed; out.kept = JSON.stringify(run()) === JSON.stringify(run());
      const n = normDrill(JSON.parse(JSON.stringify(G.drill))).lines.find(x => x.id === l.id); out.saved = n.vary === 'lots' && n.seed === 777;
      G.selection = { kind: 'line', id: l.id }; G.ctxPop = 'more'; renderCtx(); document.querySelector('#ctxPop [data-act=varySet][data-v=off]').click();
      const l3 = G.drill.lines.find(x => x.id === l.id); out.off = !l3.vary && !l3.seed && JSON.stringify(run()) === JSON.stringify(base); animReset(true);
      G.settings.level = 'rookie'; applyLevel(); G.selection = { kind: 'line', id: l.id }; G.ctxPop = 'more'; renderCtx(); out.rookieHidden = !document.querySelector('.vryln')?.offsetParent;
      G.settings.level = 'pro'; applyLevel(); G.selection = null; G.ctxPop = null; renderCtx(); return out; });
    ok(r.seg && r.vary === 'lots', '⋯ More → Vary → Lots saves l.vary: ' + r.vary);
    ok(r.preview >= 2, 'selected line shows its widest and narrowest bends: ' + r.preview);
    ok(r.ends, 'start and end stay where they were drawn'); ok(r.differs, 'each run gets a new path, not the drawn one');
    ok(r.dots, 'this run\'s path is drawn dotted while playing');
    ok(r.seed === 777 && r.kept, '📌 Keep saves the seed and the look repeats'); ok(r.saved, 'vary and seed survive export/import');
    ok(r.off, 'Off clears it and the path is as drawn again'); ok(r.rookieHidden, 'hidden in 🟢 Rookie');
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, '🗣 Read aloud: off at first, reads name + notes + captions on Play, pause/resume/stop, only Kurt’s ♀/♂ voices', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    // A stand-in voice: the test browser has no real speech, so log what would be said.
    await ctx.addInitScript(() => { window.__say = []; const V = [['Samantha', 'en-US'], ['Daniel', 'en-GB'], ['Alex', 'en-US'], ['Mystery', 'en-US']].map(([n, l]) => ({ name: n, voiceURI: n, lang: l }));
      const ss = { speaking: false, getVoices: () => V, speak(u) { __say.push((u.voice ? u.voice.name + ': ' : '') + u.text); this.speaking = true; }, cancel() { __say.push('cancel'); this.speaking = false; }, pause() { __say.push('pause'); }, resume() { __say.push('resume'); }, addEventListener() {} };
      Object.defineProperty(window, 'speechSynthesis', { value: ss, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; });
    const p = await openApp(ctx);
    const r = await p.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms));
      openDrill(plan.drills[1].id); const d = G.drill; d.notes = '- Two lines ⚡\n- Shoot x3'; d.captions = { 1: 'Carry wide', 2: 'Pass across' };
      const off = !G.settings.voice; animReset(); animPlay(); await wait(200); const quiet = __say.length; animReset();
      document.querySelector('#btnVoice').click(); __say.length = 0; G.loop = false;
      animPlay(); await wait(150); const first = __say.slice(); animPause(); const paused = __say.includes('pause'); animPlay(); await wait(100); const resumed = __say.includes('resume');
      G.speedMul = 4; const t0 = performance.now(); await new Promise(r => { const c = () => (G.A && G.A.done) || performance.now() - t0 > 15000 ? r() : setTimeout(c, 50); c(); });
      const all = __say.slice(); animReset(); const stopped = __say[__say.length - 1] === 'cancel'; G.speedMul = 1;
      return { off, quiet, first, paused, resumed, all, stopped }; });
    ok(r.off && r.quiet === 0, 'read aloud starts off');
    ok(r.first[0] === `Samantha: ${await p.evaluate(() => G.drill.name)}. Two lines. Shoot times 3`, 'name + cleaned notes first, inside the Play tap: ' + r.first[0]);
    ok(r.first.some(s => /Step 1\. Carry wide/.test(s)), 'step 1 caption: ' + r.first.join(' | '));
    ok(r.paused && r.resumed, 'pause and resume follow the animation');
    ok(r.all.some(s => /Step 2\. Pass across/.test(s)), 'step 2 caption when step 2 starts: ' + r.all.join(' | '));
    ok(r.stopped, '⏮ stops the voice');
    // Say players as: F1 in the notes becomes the roster number or name; unknown players keep F1.
    const say = await p.evaluate(() => { const pl = G.drill.objects.filter(o => o.type === 'player'); const keep = JSON.stringify(G.settings.roster || {}), rids = pl.map(o => o.rid);
      G.settings.roster = { ...(G.settings.roster || {}), A: [{ id: 'rv1', name: 'Jake Smith', num: '17', pos: 'C' }] }; pl[0].team = 'A'; pl[0].rid = 'rv1';
      const a = playerLabel(pl[0]), t = `${a} shoots. X9 waits.`; const out = { a, name: voPlayers(t, 'name'), num: voPlayers(t, 'num'), both: voPlayers(t, 'numName'), as: voPlayers(t, 'label') };
      G.settings.roster = JSON.parse(keep); pl.forEach((o, i) => { o.rid = rids[i]; }); return out; });
    ok(say.name === 'Jake shoots. X9 waits.' && say.num === 'number 17 shoots. X9 waits.' && say.both === '17 Jake shoots. X9 waits.' && say.as === `${say.a} shoots. X9 waits.`, 'say players as name / number / both / as written: ' + JSON.stringify(say));
    await p.evaluate(() => openSettings('play')); await openFold(p, 'voice'); ok(await p.isVisible('#sVoice'), 'Settings → Playback has Read aloud');
    await p.click('#voSex [data-v=m]');
    const m = await p.evaluate(() => ({ opts: [...document.querySelectorAll('#sVoiceName option')].map(o => o.textContent), last: __say[__say.length - 1] }));
    ok(m.opts.length === 1 && m.opts[0].startsWith('♂ Daniel') && /^Daniel: /.test(m.last), '♂ Male lists only Kurt’s male pick (Daniel), Samantha by default: ' + m.opts.join(' | ') + ' / ' + m.last);
    await p.evaluate(() => { G.settings.level = 'rookie'; applyLevel(); }); ok(!(await p.isVisible('#btnVoice')), '🗣 hidden in Rookie');
    await p.evaluate(() => { G.settings.level = 'pro'; applyLevel(); G.settings.voice = false; G.settings.voiceSex = ''; saveSettings(); closeModal(); });
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, 'records the animation as a video', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 }, acceptDownloads: true });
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

  await test(D, '📤 Send to team: link, PDF and one video of the whole plan, through the Share sheet', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    await ctx.addInitScript(() => { window.__shared = []; navigator.canShare = () => true; navigator.share = async o => { window.__shared.push({ files: (o.files || []).map(f => f.name), text: o.text, url: o.url }); }; });
    const p = await openApp(ctx);
    await p.click('#btnMore'); await p.click('[data-act="menuSub"][data-v="share"]');
    const row = p.locator('[role=menuitem][data-act="sendTeam"]:visible'); ok(await row.count() === 1, '⋯ → Share lists Send to team'); await row.click();
    ok(await p.locator('#modal .sendopt').count() === 3, 'three choices: Link, PDF, Video');
    await p.fill('#sendMsg', 'See you at 5'); await p.click('[data-act="sendGo"]'); await p.waitForTimeout(300);
    let sh = await p.evaluate(() => window.__shared.pop());
    ok(sh && /#plan=/.test(sh.url) && sh.text === 'See you at 5', 'Link shares the plan link with the message: ' + JSON.stringify(sh && { ...sh, url: (sh.url || '').slice(0, 40) }));
    await p.evaluate(() => ACT.sendTeam({ dataset: { v: 'pdf' } }));
    ok(await p.inputValue('#sendMsg') === 'See you at 5', 'the message is remembered for this plan');
    await p.click('[data-act="sendGo"]'); await p.waitForSelector('[data-act="sendShare"]', { timeout: 30000 });
    ok(await p.evaluate(() => G.send.mime === 'application/pdf' && G.send.blob.size > 20000), 'PDF made');
    await p.click('[data-act="sendShare"]'); await p.waitForTimeout(300);
    sh = await p.evaluate(() => window.__shared.pop()); ok(sh && sh.files.length === 1 && /\.pdf$/.test(sh.files[0]) && sh.text === 'See you at 5', 'Send hands the PDF and message to the Share sheet: ' + JSON.stringify(sh));
    // a menu row on the plan ⋯ too
    await p.evaluate(() => { closeModal(); ACT.planMenu(); }); ok(await p.evaluate(() => !!document.querySelector('#menu.show [data-act="sendTeam"]')), 'This plan ⋯ lists Send to team'); await p.evaluate(() => closeMenu());
    if (await p.evaluate(() => videoMime())) {
      const r = await p.evaluate(async () => { G.speedMul = 4; const v = await recordPlanVideo(plan); G.speedMul = 1; closeModal(); return v && { name: v.name, size: v.blob.size, secs: v.secs, est: planVideoSecs(plan, 4) }; });
      ok(r && /-video\.(mp4|webm)$/.test(r.name) && r.size > 30000 && Math.abs(r.secs - r.est) < 1.5, 'one video of every drill: ' + JSON.stringify(r));
    } else results.push('  – Mac: plan video skipped: this browser cannot record');
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });
}

await browser.close();
server.close();
finish();
