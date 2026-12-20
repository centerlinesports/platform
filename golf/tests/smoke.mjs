// Smoke tests for Golf Stats.
// Runs the real app at iPhone, iPad and Mac sizes (or Android phones and a tablet, ANDROID=1) and checks the main flows:
// adding a course, playing a round hole by hole, the scorecard and its totals,
// stats over time, export/import, sample rounds and printing. Also checks the
// golf math (GIR, scrambling, sand saves, handicap differential and index).
//
//   cd golf/tests && npm install && npx playwright install chromium
//   npm test                      (or: node smoke.mjs; BROWSER=webkit for Safari's engine)
//
// Screenshots go to golf/tests/out/.
import { chromium, webkit, devices } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');           // the golf/ folder
const out = path.join(here, 'out');
fs.mkdirSync(out, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
// Set by a test to act as if a file changed on the server: { 'how-to.html': body => newBody }
const serverEdit = {};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
  if (!p.startsWith('/golf/')) { res.writeHead(404); return res.end(); }
  p = p.slice('/golf/'.length) || 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, body) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    const ed = serverEdit[p];
    res.end(ed ? ed(body.toString()) : body);
  });
});
await new Promise(r => server.listen(0, r));
const APP = `http://localhost:${server.address().port}/golf/`;

const ONLY = process.env.ONLY;
// ANDROID=1 runs the same checks as Chrome on Android instead: two phones (a common
// 360-wide one and a 412-wide Pixel) and a tablet, with each device's real user agent,
// touch and pixel density (Playwright's device list).
const ANDROID = !!process.env.ANDROID;
const MANIFEST = APP + 'manifest.webmanifest';
const DEVICES = ANDROID ? [
  { name: 'Android phone', ...devices['Galaxy S24'], phone: true },
  { name: 'Pixel', ...devices['Pixel 7'], phone: true },
  { name: 'Android tablet', ...devices['Galaxy Tab S9'] },
] : [
  { name: 'iPhone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, phone: true },
  { name: 'iPad', viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  { name: 'Mac', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
];
const BROWSER = process.env.BROWSER || 'chromium';
const browser = await (BROWSER === 'webkit' ? webkit : chromium).launch();
console.log(`Browser: ${BROWSER}`);

let passed = 0, failed = 0;
const results = [];
let current = null;
async function test(device, name, fn) {
  if (process.env.VERBOSE) console.log("…", device, name);
  try { await fn(); passed++; results.push(`  ✓ ${device}: ${name}`); }
  catch (e) { if (current) await current.screenshot({ path: path.join(out, `FAILED-${device}-${name.replace(/\W+/g, '-').slice(0, 40)}.png`) }).catch(() => {}); failed++; results.push(`  ✗ ${device}: ${name}\n      ${String(e && e.message || e).split("\n").slice(0, process.env.VERBOSE ? 30 : 1).join("\n      ")}`); }
}
function ok(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }

async function openApp(ctx, url = APP) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
  await page.goto(url);
  await page.waitForFunction(() => window.golf && document.querySelector('#play').innerHTML.length > 0);
  return page;
}
const tap = (page, sel) => page.locator(sel).first().click();
// Click after scrolling the element to the middle (the bottom bar on phones can cover the very bottom).
const cc = async (page, sel) => { const l = page.locator(sel).first(); await l.evaluate(el => el.scrollIntoView({ block: 'center' })); await l.click(); };
const visible = (page, sel) => page.locator(sel).first().isVisible();

// Golf math, checked once (no browser layout needed).
{
  const ctx = await browser.newContext();
  const page = await openApp(ctx);
  await test('Math', 'GIR, scrambling, sand saves, putts per GIR', async () => {
    const s = await page.evaluate(() => golf.stats([
      { par: 4, strokes: 4, putts: 2, fw: 'hit', done: true },              // GIR, par
      { par: 4, strokes: 4, putts: 1, fw: 'left', sand: true, done: true }, // missed GIR, up and down from sand
      { par: 3, strokes: 4, putts: 3, fw: null, done: true },               // GIR (1 shot), 3-putt bogey
      { par: 5, strokes: 7, putts: 2, fw: 'short', pen: 1, done: true },    // missed GIR, double
      { par: 5, strokes: 4, putts: 1, fw: 'hit', done: true },              // GIR, birdie... 3 shots to green = par-2
      { par: 4, strokes: 9, putts: 2, done: false },                        // not entered: ignored
    ]));
    ok(s.n === 5 && s.strokes === 23 && s.par === 21 && s.toPar === 2, JSON.stringify(s));
    ok(s.gir === 3 && s.puttsGir === 6, 'gir ' + s.gir + ' puttsGir ' + s.puttsGir);
    ok(s.fwN === 4 && s.fwHit === 2 && s.fwL === 1 && s.fwS === 1, 'fairways');
    ok(s.scrN === 2 && s.scrY === 1, 'scrambling');
    ok(s.sandN === 1 && s.sandY === 1, 'sand');
    ok(s.pen === 1 && s.three === 1, 'pen/three');
    ok(s.dist.birdie === 1 && s.dist.par === 2 && s.dist.bogey === 1 && s.dist.dbl === 1, 'dist');
  });
  await test('Math', 'handicap differential and index (WHS)', async () => {
    const r = await page.evaluate(() => {
      const holes = Array.from({ length: 18 }, () => ({ par: 4, strokes: 5, putts: 2, done: true })); // 90
      const mk = (id, strokes) => ({ id, courseId: 'c', course: { name: 'T', rating: 70, slope: 130, size: 18 }, date: '2026-01-0' + id, finished: true, updated: 1,
        holes: holes.map((h, i) => ({ ...h, strokes: i === 0 ? strokes - 85 : 5 })) });
      const d = golf.differential(mk(1, 90));
      golf.db.rounds.push(mk(1, 90), mk(2, 95), mk(3, 85));
      const hi = golf.handicapIndex();
      golf.reset();
      return { d, hi };
    });
    ok(r.d === 17.4, 'differential ' + r.d);            // (90-70)*113/130 = 17.38
    ok(r.hi.n === 3 && r.hi.value === 11, 'index ' + JSON.stringify(r.hi)); // 3 rounds: lowest differential (85 → 13.0) minus 2
  });
  await test('Math', 'handicap: capped holes, 9-hole rounds, sample rounds left out', async () => {
    const x = await page.evaluate(() => {
      const mk = (id, first, n = 18, more = {}) => ({ id: 'r' + id, courseId: 'c', course: { name: 'T', rating: 70, slope: 130, size: 18 }, date: '2026-01-0' + id, finished: true, updated: 1,
        holes: Array.from({ length: n }, (_, i) => ({ n: i + 1, par: 4, hcp: i + 1, strokes: i ? 5 : first, putts: 2, done: true })), ...more });
      const load = (...rs) => { golf.reset(); golf.db.rounds.push(...rs); return rs.map(r => golf.differential(r)); };
      const out = {};
      out.noIndex = load(mk(1, 14));                                 // capped at par + 5 = 9 → 94
      out.nines = load(mk(1, 5, 9), mk(2, 5, 9)); out.ninesN = golf.handicapIndex().n;
      out.one = load(mk(1, 5, 9));
      out.full = load(mk(1, 5), mk(2, 10), mk(3, 0), mk(4, 12), mk(5, 5, 9)); out.hi = golf.handicapIndex();
      golf.db.rounds.push(mk(6, -20, 18, { sample: true })); out.hi2 = golf.handicapIndex();
      load(mk(1, 5, 18, { sample: true }), mk(2, 5, 18, { sample: true }), mk(3, 5, 18, { sample: true })); out.onlySample = golf.handicapIndex();
      golf.reset(); return out;
    });
    ok(x.noIndex[0] === 20.9, 'par + 5 before an index ' + x.noIndex);
    ok(x.nines[1] === 17.4 && x.ninesN === 1 && x.one[0] === null, 'two nines make one score ' + JSON.stringify([x.nines, x.one]));
    ok(x.full[3] === 19.1, 'net double bogey: 12 counts as 7 ' + x.full);         // index 11 → 11 strokes, 1 on hole 1
    ok(x.full[4] === 16.1, 'nine holes plus the expected nine ' + x.full);        // 8.69 + 0.52 × 12.0 + 1.2
    ok(x.hi.n === 5 && x.hi.value === 13 && !x.hi.sample && x.hi2.value === 13 && x.hi2.n === 5, 'samples left out ' + JSON.stringify([x.hi, x.hi2]));
    ok(x.onlySample.sample === true && x.onlySample.value === 15.4, 'samples alone still show ' + JSON.stringify(x.onlySample));
  });
  await test('Math', 'handicap strokes in skins, Nassau and the money', async () => {
    const x = await page.evaluate(() => {
      const mk = (mine, pat, n = 18, hole = {}) => ({ hcp: mine, players: [{ name: 'Pat', hcp: pat }], games: { skins: true, skinAmt: 1, nassau: true, nassauAmt: 5, strokes: true },
        holes: Array.from({ length: n }, (_, i) => ({ n: i + 1, par: 4, hcp: i + 1, strokes: 4, putts: 2, done: true, ps: [4], ...hole })) });
      const r = mk(10, 14), no = mk(10, undefined), noH = mk(10, 14, 18, { hcp: null });
      return { s: golf.skins(r), n: golf.nassau(r).map(s => s.winner), m: golf.settle(r), nine: golf.gameStrokes(mk(10, 15, 9)).give, plus: golf.gameStrokes(mk(-2, 3)).give,
        lots: golf.allot(r.holes, 20).slice(0, 3), back: golf.allot(r.holes, -2).slice(-3), no: [golf.gameStrokes(no).why, golf.settle(no)], noH: [golf.gameStrokes(noH).why, golf.settle(noH)] };
    });
    ok(x.s.won.join() === '0,4' && x.s.carry === 14, 'Pat wins the 4 hardest holes ' + JSON.stringify(x.s.won));
    ok(x.n.join() === '1,-1,1' && x.m.join() === '-14,14', 'Nassau and money ' + x.n + ' / ' + x.m);
    ok(x.nine.join() === '0,3' && x.plus.join() === '0,5', 'half on 9 holes, plus players ' + x.nine + ' / ' + x.plus);
    ok(x.lots.join() === '2,2,1' && x.back.join() === '0,-1,-1', 'allotment ' + x.lots + ' / ' + x.back);
    ok(/Pat/.test(x.no[0]) && x.no[1].join() === '0,0' && /hole handicaps/.test(x.noH[0]) && x.noH[1].join() === '0,0', 'gross when something is missing ' + JSON.stringify([x.no, x.noH]));
  });
  await test('Math', 'strokes gained: parts add up to the total, scaled to 18', async () => {
    const g = await page.evaluate(() => {
      const holes = [4, 4, 3, 5, 4, 4, 3, 4, 5].map((par, i) => ({ par, strokes: par + (i % 3 === 0 ? 1 : 0), putts: 2, fw: par > 3 ? (i % 2 ? 'hit' : 'left') : null, pen: i === 4 ? 1 : 0, done: true }));
      return [golf.strokesGained(holes, 'scratch'), golf.strokesGained(holes, 'bogey')];
    });
    for (const x of g) ok(Math.abs(x.tee + x.approach + x.short + x.putting - x.total) < 0.25, JSON.stringify(x));
    ok(g[0].total === -6 && g[1].total === 12, 'totals ' + g[0].total + ' ' + g[1].total); // +3 over 9 holes = +6 per 18
  });
  await test('Math', 'skins carry over on ties; Nassau front, back, overall; money', async () => {
    const x = await page.evaluate(() => {
      // You vs Pat: tie on 1 carries, you win 2 (2 skins), Pat wins 3, ties on 4-10 carry, Pat wins 11 (8 skins), 12-18 carry 7.
      const holes = Array.from({ length: 18 }, (_, i) => ({ n: i + 1, par: 4, strokes: i === 1 ? 3 : 4, putts: 2, done: true, ps: [i === 2 ? 3 : 4] }));
      holes[10].ps = [3]; // Pat wins hole 11 on the back nine
      const r = { players: [{ name: 'Pat' }], games: { skins: true, skinAmt: 1, nassau: true, nassauAmt: 5 }, holes };
      return { s: golf.skins(r), n: golf.nassau(r), m: golf.settle(r) };
    });
    ok(x.s.won[0] === 2 && x.s.won[1] === 9 && x.s.carry === 7, 'skins ' + JSON.stringify(x.s.won) + ' carry ' + x.s.carry);
    ok(x.n[0].winner === -1 && x.n[1].winner === 1 && x.n[2].winner === 1, 'nassau ' + x.n.map(s => s.winner)); // front tied, Pat wins back and overall
    ok(x.m[0] === -17 && x.m[1] === 17, 'money ' + x.m);
  });
  await test('Math', 'yards between GPS points and per-club stats', async () => {
    const x = await page.evaluate(() => {
      const y = golf.yardsBetween({ lat: 44.5, lng: -93.2 }, { lat: 44.5 + 0.002, lng: -93.2 }); // 0.002° of latitude ≈ 222.4 m ≈ 243 yds
      const cs = golf.clubStats([
        { par: 4, strokes: 4, putts: 2, done: true, fw: 'hit', tee: 'Driver', appr: '8i', shots: [{ club: 'Driver', yds: 240 }, { club: '8i', yds: 150 }] },
        { par: 4, strokes: 5, putts: 2, done: true, fw: 'left', tee: 'Driver', appr: '6i', shots: [{ club: 'Driver', yds: 260 }] },
        { par: 3, strokes: 3, putts: 2, done: true, fw: null, tee: '7i', shots: [] }]);
      return { y, cs };
    });
    ok(Math.abs(x.y - 243.2) < 1, 'yards ' + x.y);
    const d = x.cs.find(c => c.club === 'Driver'), i8 = x.cs.find(c => c.club === '8i'), i7 = x.cs.find(c => c.club === '7i');
    ok(d.avg === 250 && d.long === 260 && d.fwN === 2 && d.fwHit === 1 && d.miss === 'left', 'driver ' + JSON.stringify(d));
    ok(i8.appr === 1 && i8.gir === 1 && i7.appr === 1 && i7.gir === 1, 'approach clubs');
  });
  await test('Math', 'scorecard paste: labeled rows, split nines, totals skipped', async () => {
    const pc = await page.evaluate(() => golf.parseScorecard(`Hole 1 2 3 4 5 6 7 8 9 Out
Blue 402 365 158 512 388 371 166 420 530 3312
Par 4 4 3 5 4 4 3 4 5 36
Handicap 7 1 15 11 3 13 17 5 9
Hole 10 11 12 13 14 15 16 17 18 In Tot
Blue 380 410 172 545 395 360 150 415 505 3332 6644
Par 4 4 3 5 4 4 3 4 5 36 72
Handicap 8 2 16 12 4 14 18 6 10
Rating 71.2 / Slope 128`));
    ok(pc.par.length === 18 && pc.par.reduce((a, b) => a + b, 0) === 72, 'par ' + pc.par);
    ok(pc.yards.length === 18 && pc.yards[0] === 402 && pc.yards[17] === 505, 'yards ' + pc.yards);
    ok(pc.hcp.length === 18 && pc.hcp[1] === 1, 'hcp ' + pc.hcp);
    ok(pc.rating === 71.2 && pc.slope === 128, 'rating/slope');
    const bare = await page.evaluate(() => golf.parseScorecard('4 4 3 5 4 4 3 4 5'));
    ok(bare.par.length === 9, 'unlabeled par row');
  });
  await ctx.close();
}

for (const dev of DEVICES.filter(d => !ONLY || d.name === ONLY)) {
  const D = dev.name;
  const TEE = { latitude: 44.5, longitude: -93.2, accuracy: 4 };
  const ctx = await browser.newContext({ ...dev, acceptDownloads: true, geolocation: TEE, permissions: ['geolocation'] });
  const page = await openApp(ctx);
  current = page;
  const wide = dev.viewport.width >= 700;

  await test(D, 'opens on the start screen with no errors', async () => {
    ok(await page.locator('#play svg[aria-label^="A golf scorecard"]').count() === 1, 'Scorecard picture by default');
    ok(await page.getByText('Track every hole').isVisible(), 'start card');
    ok(!page.errors.length, page.errors.join('; '));
    await page.screenshot({ path: path.join(out, `${D}-1-start.png`) });
  });

  await test(D, '◀ Back (Android back button) closes the ⋯ menu, not the app', async () => {
    const url = page.url(), guarded = () => page.waitForFunction(() => !!(history.state && history.state.clsBack));
    await tap(page, '#menuBtn'); await guarded();
    await page.evaluate(() => history.back());
    await page.waitForFunction(() => !document.querySelector('#sheet'));
    ok(page.url() === url && await page.getByText('Track every hole').isVisible(), 'still in the app');
    // Closed with ✕ instead: the extra history entry comes off, so Back leaves the app as before.
    await tap(page, '#menuBtn'); await guarded();
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#sheet') && !(history.state && history.state.clsBack));
    ok(!page.errors.length, page.errors.join('; '));
  });

  if (dev === DEVICES[0]) await test(D, 'can be installed on Android: manifest has 192 and 512 icons, a maskable icon, start page and id', async () => {
    const m = await page.evaluate(async u => { const r = await fetch(u); const j = await r.json();
      const img = async s => { const i = new Image(); i.src = new URL(s, u); await i.decode(); return i.naturalWidth + 'x' + i.naturalHeight; };
      return { ...j, real: await Promise.all(j.icons.map(i => img(i.src))) }; }, MANIFEST);
    const has = (sz, p) => m.icons.some((i, k) => i.sizes === sz && m.real[k] === sz && (i.purpose || 'any').split(' ').includes(p));
    ok(has('192x192', 'any') && has('512x512', 'any') && has('512x512', 'maskable'), JSON.stringify(m.icons) + m.real);
    ok(m.start_url && m.id && m.display === 'standalone' && (m.short_name || m.name), JSON.stringify(m));
  });

  await test(D, '💬 Ask a question answers from the guide', async () => {
    await tap(page, '#menuBtn'); await tap(page, '[data-act="ask"]');
    await page.waitForSelector('#askBody .hclog');
    await page.fill('#askBody form input', 'How do skins work?'); await page.press('#askBody form input', 'Enter');
    await page.waitForSelector('#askBody .msg.bot .ans');
    const a = await page.textContent('#askBody .msg.bot:last-child .ans');
    ok(/Skins/.test(a) && /ties/.test(a) && /skins and Nassau/.test(a), a);
    ok(/how-to\.html#playing-with-others-skins-and-nassau$/.test(await page.getAttribute('#askBody .msg.bot:last-child .ans a', 'href')), 'guide link');
    await page.fill('#askBody form input', 'banana smoothie recipe'); await page.press('#askBody form input', 'Enter');
    await page.waitForFunction(() => /couldn't find/.test(document.querySelector('#askBody .msg.bot:last-child').textContent));
    await page.screenshot({ path: path.join(out, `${D}-ask.png`) });
    await tap(page, '#sheet [data-act="close"]');
    ok(!page.errors.length, page.errors.join('; '));
  });

  await test(D, 'Settings: pick a start picture, kept after reload', async () => {
    await tap(page, '#menuBtn');
    await tap(page, '#sheet [data-act=settings]');
    ok(await page.locator('#sheet [data-act=setArt]').count() === 5, 'five pictures');
    await page.locator('#sheet [data-act=setArt][data-v="4"]').click();
    ok(await page.locator('#sheet [data-v="4"][aria-checked=true]').count() === 1, 'checked');
    await page.screenshot({ path: path.join(out, `${D}-1b-settings.png`) });
    await tap(page, '#sheet [data-act=closeSettings]');
    await page.reload();
    await page.waitForFunction(() => window.golf);
    ok(await page.locator('#play svg[aria-label^="Map of a golf hole"]').count() === 1, 'hole map on start screen');
  });

  await test(D, 'course quick fill: common layout and pasted scorecard', async () => {
    await page.locator('[data-go=courses]:visible').first().click();
    await tap(page, '#courses [data-act=newCourse]');
    await page.locator('#sheet [data-act=layout][data-v="Par 70"]').click();
    ok((await page.locator('#courseForm h3').textContent()).includes('par 70'), 'par 70 layout');
    await page.fill('#pasteCard', 'Par 4 4 3 5 4 4 3 4 5\nYards 400 380 150 520 410 390 160 420 530\nRating 35.6 Slope 121');
    await page.locator('#sheet [data-act=pasteFill]').click();
    ok((await page.locator('#courseForm h3').textContent()).includes('par 36'), '9 holes pasted');
    ok(await page.locator('#courseForm [data-h="3"][data-f=yards]').inputValue() === '520', 'yards filled');
    ok(await page.locator('#courseForm [data-k=slope]').inputValue() === '121', 'slope filled');
    await page.screenshot({ path: path.join(out, `${D}-2a-quickfill.png`) });
    await page.keyboard.press('Escape');
    await page.locator('[data-go=play]:visible').first().click();
  });

  await test(D, 'first round asks for a course, then tees off', async () => {
    await tap(page, '[data-act=newRound]');
    await page.waitForSelector('#sheet #fcList');                  // Find a course opens first
    await tap(page, '#sheet [data-act=newCourseFromFind]');
    await page.fill('[data-k=name]', 'Maple Ridge');
    ok(JSON.stringify(await page.locator('[data-k=tees] option').allTextContents()) === JSON.stringify(['Black', 'Blue', 'Gold', 'Copper', 'White', 'Red', 'Silver', 'Bronze', 'Green']), 'tees list');
    await page.selectOption('[data-k=tees]', 'Blue');
    await page.fill('[data-k=rating]', '71.2');
    await page.fill('[data-k=slope]', '128');
    await page.fill('[data-h="0"][data-f=yards]', '402');
    await page.screenshot({ path: path.join(out, `${D}-2-course.png`) });
    await tap(page, '[data-act=saveCourse]');
    await page.waitForSelector('#nrCourse');
    const [d1, h1] = [await page.locator('#nrDate').boundingBox(), await page.locator('#nrHoles').boundingBox()];
    ok(d1.x + d1.width <= h1.x + 1, `Date (right edge ${Math.round(d1.x + d1.width)}) overlaps Holes (left ${Math.round(h1.x)})`);
    await page.locator('#sheet details.more summary').click();
    await page.fill('[data-pname="0"]', 'Pat');
    await page.locator('[data-game=skins]').check();
    await page.fill('[data-amt=skinAmt]', '2');
    await page.screenshot({ path: path.join(out, `${D}-2b-start-round.png`) });
    await tap(page, '[data-act=startRound]');
    await page.waitForSelector('.holecard');
    ok((await page.locator('.roundnav .mid b').textContent()).includes('Hole 1'), 'hole 1');
    ok(await page.evaluate(() => golf.db.courses.length === 1 && golf.db.rounds.length === 1), 'saved');
    ok(await page.evaluate(() => golf.db.courses[0].tees === 'Blue'), 'tees saved');
    ok(!(await page.locator('#play .holepic').count()), 'no hole picture');
    const r = await page.evaluate(() => golf.db.rounds[0]);
    ok(r.players.length === 1 && r.players[0].name === 'Pat' && r.games.skins && r.games.skinAmt === 2 && !r.games.nassau, 'players and games saved ' + JSON.stringify([r.players, r.games]));
    ok(r.holes.every(h => h.ps.length === 1 && h.ps[0] === h.par), 'partner starts at par');
    await page.locator('[data-act=pstroke][data-p="0"][data-d="1"]').click();
    ok(await page.evaluate(() => golf.db.rounds[0].holes[0].ps[0] === 5), 'partner + works');
  });

  await test(D, 'clubs and Mark ball: GPS measures the drive', async () => {
    await page.locator('#play [data-act=teeClub][data-v=Driver]').click();
    ok(await page.evaluate(() => golf.db.rounds[0].holes[0].tee === 'Driver'), 'tee club saved');
    await page.waitForFunction(() => /GPS ready/.test(document.querySelector('#shotPanel .gps').textContent), null, { timeout: 5000 });
    await page.locator('#play [data-act=markBall]').click();
    ok(await page.evaluate(() => !!golf.db.rounds[0].gpsFrom), 'start marked');
    await ctx.setGeolocation({ latitude: 44.5 + 250 / 1.0936133 / 111195, longitude: -93.2, accuracy: 4 }); // 250 yds north
    await page.waitForTimeout(400);
    await page.locator('#play [data-act=markBall]').click();
    const sh = await page.evaluate(() => golf.db.rounds[0].holes[0].shots);
    ok(sh && sh.length === 1 && Math.abs(sh[0].yds - 250) <= 2 && sh[0].club === 'Driver', 'shot ' + JSON.stringify(sh));
    ok(/250 yds/.test(await page.locator('#shotPanel .shotlist').textContent()), 'shot shown');
    await page.screenshot({ path: path.join(out, `${D}-3a-markball.png`) });
    await page.locator('#play [data-act=cancelMark]').click();
    await ctx.setGeolocation(TEE);
  });

  await test(D, 'my bag: only bag clubs show, and the picked club sits in the middle', async () => {
    const mid = sel => page.evaluate(s => { const row = document.querySelector(s), b = row.querySelector('[data-mid]'); const a = row.getBoundingClientRect(), c = b.getBoundingClientRect(); return Math.abs((c.left + c.width / 2) - (a.left + a.width / 2)); }, sel);
    await page.waitForTimeout(500);
    ok(await mid('#play .clubs.pick[aria-label="Club off the tee"]') < 3, 'Driver centered off the tee');
    await page.locator('#play .bagedit').first().click();
    ok(/Set up my bag|My bag/.test(await page.locator('#sheet h2').textContent()), 'bag sheet opens');
    await page.locator('#sheet [data-act=bagClub][data-v="3W"]').click();
    await page.locator('#sheet [data-act=bagClub][data-v="3H"]').click();
    await page.locator('#sheet [data-act=bagClub][data-v="56°"]').click();
    ok(/14/.test(await page.locator('#sheet .bagcount').textContent()), 'count updates');
    await page.screenshot({ path: path.join(out, `${D}-3b-bag.png`) });
    await page.locator('#sheet [data-act=closeBag]').click();
    const tee = await page.locator('#play .clubs.pick[aria-label="Club off the tee"] button').allTextContents();
    ok(!tee.includes('3W') && tee.includes('3H') && tee.includes('56°') && !tee.includes('2i'), 'picker shows only bag clubs ' + tee.join(','));
    await page.locator('#play [data-act=teeClub][data-v="7i"]').click();
    await page.waitForTimeout(700);
    ok(await mid('#play .clubs.pick[aria-label="Club off the tee"]') < 3, '7i glides to the middle');
    await page.screenshot({ path: path.join(out, `${D}-3c-centered.png`) });
    await page.locator('#play [data-act=teeClub][data-v="Driver"]').click();
    await page.evaluate(() => { golf.settings.bag = null; localStorage.setItem('clsGolf.settings', JSON.stringify(golf.settings)); });
  });

  await test(D, 'hole 1: bogey, missed left, two putts, GIR worked out', async () => {
    await tap(page, '[data-act=strokes][data-d="1"]');
    await tap(page, '[data-act=fw][data-v=left]');
    if (!wide) { ok(!(await visible(page, '.s2')), 'one step at a time on phones'); await tap(page, '[data-act=step2]'); }
    else ok(await visible(page, '.s2') && await visible(page, '.s3'), 'three cards side by side');
    await page.screenshot({ path: path.join(out, `${D}-3-hole.png`) });
    await tap(page, '[data-act=putts][data-v="2"]');
    ok((await page.locator('.gir').textContent()).includes('No'), 'GIR no (3 shots to the green on a par 4)');
    ok((await page.locator('.sofar').textContent()).includes('Missed left'), 'so far');
    await page.screenshot({ path: path.join(out, `${D}-4-putts.png`) });
    await tap(page, '[data-act=next]');
    const h = await page.evaluate(() => golf.db.rounds[0].holes[0]);
    ok(h.strokes === 5 && h.putts === 2 && h.fw === 'left' && h.done, JSON.stringify(h));
    ok((await page.locator('.roundnav .mid b').textContent()).includes('Hole 2'), 'moved to hole 2');
  });

  await test(D, 'round bar stays pinned at the top with Back and Next', async () => {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(100);
    const box = await page.locator('#play .pinned').boundingBox();
    const top = await page.evaluate(() => document.querySelector('.top').getBoundingClientRect().bottom);
    ok(box.y >= top - 2 && box.y <= top + 30, `bar at ${Math.round(box.y)}, header ends at ${Math.round(top)}`);
    ok(await page.locator('#play .pinned [data-act=next]:visible, #play .pinned [data-act=step2]:visible').count() === 1, 'one Next button visible');
    ok(!(await page.locator('#play .navbtns').count()), 'no buttons left at the bottom');
    for (const w of [320, 375, dev.viewport.width]) {   // 320 = iPhone with Display Zoom (larger text)
      await page.setViewportSize({ width: w, height: dev.viewport.height });
      const gap = await page.evaluate(() => { const t = document.querySelector('.roundnav .mid b').getBoundingClientRect(); const n = [...document.querySelectorAll('.roundnav .btn.pri')].find(b => b.offsetParent).getBoundingClientRect(); return n.left - t.right; });
      ok(gap >= 0, `title runs under the Next button by ${-gap}px at ${w}px wide`);
    }
    await page.setViewportSize(dev.viewport);
    await page.evaluate(() => scrollTo(0, 0));
  });

  await test(D, 'putts can never be more than strokes minus one; par 3 hides fairway', async () => {
    await page.evaluate(() => { const r = golf.db.rounds[0]; });
    await page.locator('.holedots button').nth(2).click();          // hole 3 is a par 3
    ok(await page.locator('.par3note').isVisible(), 'par 3 note');
    ok(!(await page.locator('[data-act=fw]').count()), 'no fairway buttons on a par 3');
    for (let i = 0; i < 2; i++) await tap(page, '[data-act=strokes][data-d="-1"]'); // 1 = ace
    if (!wide) await tap(page, '[data-act=step2]');
    ok(await page.locator('[data-act=putts][data-v="1"]').isDisabled(), '1 putt disabled on an ace');
    const h = await page.evaluate(() => golf.db.rounds[0].holes[2]);
    ok(h.strokes === 1 && h.putts === 0, JSON.stringify(h));
    await page.locator('.holedots button').nth(1).click();
  });

  await test(D, 'plays the rest of the round and finishes', async () => {
    for (let i = 1; i < 18; i++) {
      if (i === 15) {
        const vis = await page.evaluate(() => { const s = document.querySelector('.holedots'), c = s.querySelector('.cur'); const a = s.getBoundingClientRect(), b = c.getBoundingClientRect(); return b.left >= a.left - 1 && b.right <= a.right + 1; });
        ok(vis, 'current hole visible in the hole strip');
      }
      if (!wide && await visible(page, '[data-act=step2]')) await tap(page, '[data-act=step2]');
      await tap(page, '[data-act=next]');
    }
    await page.waitForSelector('#summary.on table.sc');
    const r = await page.evaluate(() => golf.db.rounds[0]);
    ok(r.finished && r.holes.every(h => h.done), 'all holes done');
    const total = r.holes.reduce((a, h) => a + h.strokes, 0);
    ok(total === 72 + 1 - 2, 'total ' + total);          // bogey on 1, ace on a par 3
    ok((await page.locator('#summary .scorebox').textContent()).includes(String(total)), 'score shown');
    const card = await page.locator('#summary .card').nth(1).textContent();
    ok(/GIR\s*\d+ \/ 18 · \d+%/.test(card) && /Fairways hit\s*\d+ \/ \d+ · \d+%/.test(card), 'GIR and fairway percentages');
    ok(await page.locator('.sv.bogey').count() >= 1 && await page.locator('.sv.eagle').count() >= 1, 'colored scores');
    await page.screenshot({ path: path.join(out, `${D}-5-scorecard.png`), fullPage: true });
  });

  await test(D, 'tapping a hole on the scorecard reopens it for editing', async () => {
    await page.locator('table.sc [data-act=openHole]').nth(4).click();
    await page.waitForSelector('#play.on .holecard');
    ok((await page.locator('.roundnav .mid b').textContent()).includes('Hole 5'), 'hole 5');
    await tap(page, '[data-act=strokes][data-d="1"]');
    await page.locator('[data-go=summary]:visible').first().click();
    ok(await page.locator('#summary .scpend').isVisible(), 'open round: card says fairway, GIR and putts fill in at the finish');
    ok(await page.locator('#summary .scA tr.ann .gd, #summary .scA tr.ann .gn').count() === 0, 'open round: no GIR marks yet');
    await tap(page, '[data-act=finish]');
    ok(await page.locator('#summary .scA tr.ann .gd, #summary .scA tr.ann .gn').count() === 18, 'finished: a GIR mark per hole');
    const r = await page.evaluate(() => golf.db.rounds[0]);
    ok(r.finished && r.holes[4].strokes === r.holes[4].par + 1, 'edited');
  });

  await test(D, 'sample rounds fill the stats screen with charts', async () => {
    await tap(page, '#menuBtn');
    await tap(page, '#sheet [data-act=sample]');
    await page.waitForSelector('#stats.on .tiles');
    ok(await page.locator('#stats .chart svg').count() >= 3, 'charts');
    ok(await page.locator('.tile').count() === 8, 'tiles');
    await page.selectOption('[data-act=statCourse]', 'sample-course');
    ok(await page.getByText('Average to par, hole by hole').isVisible(), 'hole by hole');
    const hi = await page.locator('.tile').nth(1).textContent();
    ok(/\d/.test(hi), 'handicap estimate ' + hi);
    const clubs = page.locator('#stats .clubscard');
    ok(await clubs.count() === 1 && /Driver/.test(await clubs.textContent()), 'clubs card on stats');
    await page.screenshot({ path: path.join(out, `${D}-6-stats.png`), fullPage: true });
  });

  await test(D, 'goals: turn one on in Settings, see ✓/✗ on round cards and the scorecard', async () => {
    await tap(page, '#menuBtn'); await tap(page, '#sheet [data-act=settings]');
    await page.check('#sheet [data-goal=score]');
    for (let i = 0; i < 2; i++) await page.locator('#sheet [data-act=goalT][data-k=score][data-d="1"]').click();
    ok((await page.locator('#sheet .goalrow').first().textContent()).includes('Score under 92'), 'target changed');
    await tap(page, '#sheet [data-act=closeSettings]');
    const gr = await page.evaluate(() => golf.goalResults(golf.stats(golf.db.rounds.find(r => r.sample).holes)).map(x => x.g.k));
    ok(gr.includes('score') && gr.includes('putts'), 'score and putts goals on: ' + gr);
    await page.locator('[data-go=rounds]:visible').first().click();
    ok(await page.locator('#rounds .rcard .goal').count() >= 2, 'goal chips on cards');
    await page.locator('#rounds .rcard').first().click();
    ok(await page.getByText('Your goals').first().isVisible(), 'goals card on scorecard');
  });

  await test(D, 'scorecard styles: Classic, Hole by hole and Picture, remembered', async () => {
    ok(await page.locator('#summary .scA').count() === 1, 'Classic is the default');
    ok(await page.locator('#summary .scA tr.ann .fw').count() >= 1, 'fairway marks on a finished round');
    await page.locator('#summary .cardstyle [data-act=setCard][data-v=list]').click();
    ok(await page.locator('#summary .scB td.n').count() === 18 && await page.locator('#summary .scB svg.fwi').count() >= 1, 'a row per hole with fairway pictures');
    await page.screenshot({ path: path.join(out, `${D}-5b-card-list.png`), fullPage: true });
    await page.locator('#summary .cardstyle [data-act=setCard][data-v=picture]').click();
    ok(await page.locator('#summary .scC .tile').count() === 18 && await page.locator('#summary .scC .tile svg.gri').count() === 18, 'a tile per hole with a green');
    await page.screenshot({ path: path.join(out, `${D}-5c-card-picture.png`), fullPage: true });
    ok(await page.evaluate(() => JSON.parse(localStorage.getItem('clsGolf.settings')).card) === 'picture', 'saved in settings');
    await tap(page, '#menuBtn'); await tap(page, '#sheet [data-act=settings]');
    ok(await page.locator('#sheet [data-act=setCard][data-v=picture][aria-checked=true]').count() === 1, 'Settings shows the style');
    await page.locator('#sheet [data-act=setCard][data-v=classic]').click();
    await tap(page, '#sheet [data-act=closeSettings]');
    ok(await page.locator('#summary .scA').count() === 1, 'back to Classic');
  });

  await test(D, 'share image: draws the round card and offers save', async () => {
    await page.locator('#summary [data-act=share]').click();
    await page.waitForSelector('#sheet img.sharepreview');
    const w = await page.locator('#sheet img.sharepreview').evaluate(i => i.naturalWidth);
    ok(w === 1080, 'image width ' + w);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#sheet [data-act=saveShare]').click()]);
    ok(/\.png$/.test(dl.suggestedFilename()), dl.suggestedFilename());
    await page.keyboard.press('Escape');
  });

  await test(D, 'strokes gained card on stats with scratch/bogey switch', async () => {
    await page.locator('[data-go=stats]:visible').first().click();
    const card = page.locator('#stats .card', { hasText: 'Where your strokes go' });
    ok(await card.locator('.sgrow').count() === 5, 'four parts and total');
    await card.locator('[data-act=sgBase][data-v=bogey]').click();
    ok(await page.evaluate(() => golf.settings.sgBase === 'bogey'), 'saved');
    ok(await page.locator('#stats [data-act=sgBase][data-v=bogey][aria-pressed=true]').count() === 1, 'pressed');
  });

  await test(D, 'playing partners: leaderboard, skins, Nassau and money on the scorecard', async () => {
    await page.locator('[data-go=rounds]:visible').first().click();
    await page.locator('#rounds .rcard', { hasText: 'With Alex, Sam, Jordan' }).click();
    await page.waitForSelector('#summary .gamescard');
    const card = page.locator('#summary .gamescard');
    ok(await card.locator('.skinstrip span').count() === 18, 'a skins cell per hole');
    ok(/Front 9[\s\S]*Back 9[\s\S]*Overall/.test(await card.textContent()), 'three Nassau bets');
    ok(await page.locator('#summary table.sc tr.pscrow').count() === 6, 'a scorecard row per partner on both nines');
    const net = await page.evaluate(() => golf.settle(golf.db.rounds.find(r => r.id === 'sample-7')));
    ok(Math.abs(net.reduce((a, b) => a + b, 0)) < 0.001, 'money adds to zero ' + net);
    await page.screenshot({ path: path.join(out, `${D}-6b-group.png`), fullPage: true });
    // Edit players: remove Jordan, keep Alex's scores.
    const before = await page.evaluate(() => golf.db.rounds.find(r => r.id === 'sample-7').holes.map(h => h.ps[0]).join());
    await page.locator('#summary [data-act=editPlayers]').first().click();
    await page.fill('[data-pname="2"]', '');
    await page.locator('#sheet [data-act=savePlayers]').click();
    const after = await page.evaluate(() => { const r = golf.db.rounds.find(r => r.id === 'sample-7'); return { n: r.players.length, a: r.holes.map(h => h.ps[0]).join(), len: r.holes[0].ps.length }; });
    ok(after.n === 2 && after.len === 2 && after.a === before, 'Jordan removed, Alex kept ' + JSON.stringify(after));
  });

  await test(D, 'handicap strokes: typed in Players and games, shown on the card and the hole, remembered', async () => {
    await page.locator('#summary [data-act=editPlayers]').first().click();
    ok(!(await page.locator('[data-phcp="1"]').isVisible()), 'handicap boxes hidden until asked for');
    await page.locator('[data-game=strokes]').check();
    await page.fill('[data-phcp="0"]', '8'); await page.fill('[data-phcp="1"]', '12'); await page.fill('[data-phcp="2"]', '+1');
    const [nm, hc] = [await page.locator('[data-pname="0"]').boundingBox(), await page.locator('[data-phcp="0"]').boundingBox()];
    ok(nm.width >= 150 && hc.width >= 44, `boxes fit: name ${nm.width}, handicap ${hc.width}`);
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll');
    await page.screenshot({ path: path.join(out, `${D}-6c-strokes-form.png`) });
    await page.locator('#sheet [data-act=savePlayers]').click();
    const r = await page.evaluate(() => { const r = golf.db.rounds.find(r => r.id === 'sample-7'); return { me: r.hcp, ps: r.players, g: golf.gameStrokes(r).give, net: golf.settle(r) }; });
    ok(r.me === 8 && r.ps[0].hcp === 12 && r.ps[1].hcp === -1 && r.g.join() === '9,13,0', 'saved ' + JSON.stringify(r));
    ok(Math.abs(r.net.reduce((a, b) => a + b, 0)) < 0.001, 'money adds to zero ' + r.net);
    const t = await page.locator('#summary .gamescard').textContent();
    ok(/Handicap strokes/.test(t) && / net /.test(t) && /net scores/.test(t), t);
    await page.screenshot({ path: path.join(out, `${D}-6d-strokes-card.png`), fullPage: true });
    await page.evaluate(() => { const r = golf.db.rounds.find(r => r.id === 'sample-7'); r.finished = false; r.cur = r.holes.findIndex(h => h.hcp === 1); golf.db.active = r.id; });
    await page.locator('[data-go=play]:visible').first().click();
    ok(/Strokes here: .*You.* 1, .*Alex.* 1/.test(await page.locator('#play .holestrokes').textContent()), 'strokes on the hole screen');
    await page.screenshot({ path: path.join(out, `${D}-6e-strokes-hole.png`) });
    await page.evaluate(() => { const r = golf.db.rounds.find(r => r.id === 'sample-7'); r.finished = true; golf.db.active = null; });
    // A new round: Alex's handicap comes back with the name.
    await page.locator('[data-go=rounds]:visible').first().click();
    await page.locator('[data-act=newRound]:visible').first().click();
    await page.locator('#sheet details.more summary').click();
    await page.locator('[data-game=strokes]').check();
    await page.fill('[data-pname="0"]', 'alex'); await page.locator('[data-pname="1"]').click();
    ok(await page.inputValue('[data-phcp="1"]') === '12', 'handicap remembered');
    await page.locator('#sheet [data-act=close]').first().click();
  });

  await test(D, 'export then import restores everything', async () => {
    await tap(page, '#menuBtn');
    const [dl] = await Promise.all([page.waitForEvent('download'), tap(page, '[data-act=export]')]);
    const f = path.join(out, `${D}-backup.json`);
    await dl.saveAs(f);
    const data = JSON.parse(fs.readFileSync(f, 'utf8'));
    ok(data.app === 'centerline-golf' && data.rounds.length === 9 && data.courses.length === 2, 'backup contents');
    await page.evaluate(() => golf.reset());
    await page.setInputFiles('#importFile', f);
    await page.waitForFunction(() => golf.db.rounds.length === 9);
    ok(await page.evaluate(() => golf.db.courses.length === 2), 'courses back');
  });

  await test(D, 'rounds list, courses list and print layout', async () => {
    await page.locator('[data-go=rounds]:visible').first().click();
    ok(await page.locator('#rounds .rcard').count() === 9, 'rounds listed');
    ok(/FW/.test(await page.locator('#rounds .rcard').first().textContent()), 'round card tiles');
    await page.screenshot({ path: path.join(out, `${D}-7-rounds.png`) });
    await page.locator('#rounds .rcard').first().click();
    await page.waitForSelector('#summary.on');
    await page.emulateMedia({ media: 'print' });
    ok(await page.locator('#summary table.sc').first().isVisible(), 'scorecard prints');
    ok(!(await page.locator('.top').isVisible()), 'toolbar hidden in print');
    if (D === 'Mac') await page.pdf?.({ path: path.join(out, 'scorecard.pdf') }).catch(() => {});
    await page.emulateMedia({ media: 'screen' });
    await page.locator('[data-go=courses]:visible').first().click();
    ok(await page.locator('#courses .item').count() === 2, 'courses listed');
    ok(!page.errors.length, page.errors.join('; '));
  });

  await test(D, '⋯ menu: grouped into This round, Your app and Backup', async () => {
    await page.locator('[data-go=rounds]:visible').first().click();
    await page.locator('#rounds .rcard').first().click();
    await tap(page, '#menuBtn');
    const groups = await page.locator('#sheet .mgt').allTextContents();
    ok(JSON.stringify(groups) === JSON.stringify(['This round', 'Your app', 'Backup']), 'groups ' + groups);
    for (const a of ['share', 'printFromMenu', 'editPlayers', 'settings', 'howto', 'export', 'import']) ok(await page.locator(`#sheet .mrow[data-act=${a}]`).count() === 1, 'row ' + a);
    await page.screenshot({ path: path.join(out, `${D}-8-menu.png`) });
    await page.locator('#sheet [data-act=editPlayers]').click();
    ok(await page.locator('#sheet [data-act=savePlayers]').count() === 1, 'Players and games opens from the menu');
    await page.keyboard.press('Escape');
    await page.locator('[data-go=play]:visible').first().click();
    await tap(page, '#menuBtn');
    ok(await page.locator('#sheet .mgt').count() === 3, 'This round shows the last round viewed');
    await tap(page, '#sheet [data-act=close]');
  });

  await test(D, 'fits the screen (no sideways scrolling)', async () => {
    for (const v of ['play', 'summary', 'stats', 'rounds', 'courses']) {
      await page.locator(`[data-go=${v}]:visible`).first().click();
      const w = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      ok(w <= 1, `${v} overflows by ${w}px`);
    }
  });
  await ctx.close();
}

// Sync between devices, checked once at Mac size against a stand-in for GitHub's gist API.
if (!ONLY || ONLY === 'Mac') {
  const D = 'Mac';
  await test(D, 'syncs courses and rounds between devices through an encrypted gist', async () => {
    const gists = new Map(); let n = 0;
    const tag = c => '"' + c.length + '-' + [...c].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7) + '"';
    const fake = async route => {
      const req = route.request(), u = new URL(req.url()), auth = req.headers()['authorization'];
      const json = (status, body, headers = {}) => route.fulfill({ status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-expose-headers': 'ETag', ...headers }, body: body === null ? '' : JSON.stringify(body) });
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Authorization, Content-Type, If-None-Match', 'access-control-allow-methods': 'GET,POST,PATCH' } });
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
    // No service worker: in WebKit, Playwright's routes miss requests from a page a service worker controls.
    const opts = { viewport: { width: 1200, height: 800 }, serviceWorkers: 'block' };
    const ctxA = await browser.newContext(opts), ctxB = await browser.newContext(opts);
    await ctxA.route('https://api.github.com/**', fake); await ctxB.route('https://api.github.com/**', fake);
    const a = await openApp(ctxA); current = a;
    await a.evaluate(() => window.golfSyncReady);
    // Device A has a real course and round, plus sample rounds (which stay on A).
    await a.evaluate(() => { const g = window.golf.db, t = Date.now();
      g.courses.push({ id: 'c1', name: 'Home Club', tees: 'White', rating: 70, slope: 120, holes: Array.from({ length: 9 }, () => ({ par: 4, yards: 380, hcp: 1 })), updated: t });
      g.rounds.push({ id: 'r1', courseId: 'c1', course: { name: 'Home Club', tees: 'White', rating: 70, slope: 120, size: 9 }, date: '2026-12-01', holes: Array.from({ length: 9 }, (_, i) => ({ n: i + 1, par: 4, strokes: 5, putts: 2, fw: 'hit', pen: 0, sand: false, done: true })), cur: 8, finished: true, updated: t }); });
    await tap(a, '#menuBtn'); await tap(a, '#sheet [data-act=sync]');
    ok(await visible(a, '#syTok'), 'sync sheet shows the token field');
    await a.fill('#syTok', 'good-token');
    await a.click('[data-act=syncOn]');
    await a.waitForFunction(() => window.golf.sync.on() && window.golf.sync.state().last);
    ok(gists.size === 1 && [...gists.values()][0].public === false, 'one secret gist');
    await a.screenshot({ path: path.join(out, `${D}-sync-on.png`) });
    const stored = [...gists.values()][0].content;
    ok(!stored.includes('Home Club') && JSON.parse(stored).format === 1, 'gist holds only ciphertext');
    // Sample rounds are loaded on A after sync is on: they must not reach the gist.
    await a.evaluate(() => { document.querySelector('#sheet') && document.querySelector('#sheet').remove(); });
    await tap(a, '#menuBtn'); await tap(a, '#sheet [data-act=sample]');
    await a.evaluate(() => window.golf.sync.now());
    // Device B pastes A's setup link (the Home Screen app way): it gets the course and round, not the samples.
    const link = await a.evaluate(() => window.golf.sync.link());
    ok(/#sync=/.test(link), 'setup link');
    const b = await openApp(ctxB); current = b;
    await b.evaluate(() => window.golfSyncReady);
    await tap(b, '#menuBtn'); await tap(b, '#sheet [data-act=sync]');
    await b.fill('#syLink', 'Here you go: ' + link);
    await b.click('[data-act=syncUseLink]');
    await b.waitForFunction(() => window.golf.db.rounds.some(r => r.id === 'r1'));
    const bData = await b.evaluate(() => ({ c: window.golf.db.courses.map(c => c.name).join('|'), r: window.golf.db.rounds.length }));
    ok(bData.c === 'Home Club' && bData.r === 1, JSON.stringify(bData));
    // An edit on B reaches A; A keeps its sample rounds.
    await b.evaluate(async () => { const r = window.golf.db.rounds[0]; r.holes[0].strokes = 3; r.updated = Date.now(); await window.golf.sync.now(); });
    await a.evaluate(() => window.golf.sync.now());
    ok(await a.evaluate(() => window.golf.db.rounds.find(r => r.id === 'r1').holes[0].strokes === 3), 'edit synced');
    ok(await a.evaluate(() => window.golf.db.rounds.filter(r => r.sample).length === 8), 'samples kept on A');
    // A round played on A while B also played one: both end up on both.
    await a.evaluate(async () => { const g = window.golf.db, r = JSON.parse(JSON.stringify(g.rounds.find(x => x.id === 'r1'))); r.id = 'rA'; r.date = '2026-12-05'; r.updated = Date.now(); g.rounds.push(r); });
    await b.evaluate(async () => { const g = window.golf.db, r = JSON.parse(JSON.stringify(g.rounds.find(x => x.id === 'r1'))); r.id = 'rB'; r.date = '2026-12-06'; r.updated = Date.now(); g.rounds.push(r); });
    await a.evaluate(() => window.golf.sync.now()); await b.evaluate(() => window.golf.sync.now()); await a.evaluate(() => window.golf.sync.now());
    const ids = p => p.evaluate(() => window.golf.db.rounds.filter(r => !r.sample).map(r => r.id).sort().join(','));
    ok(await ids(a) === 'r1,rA,rB' && await ids(b) === 'r1,rA,rB', (await ids(a)) + ' / ' + (await ids(b)));
    // Deleting a round on B deletes it on A.
    await b.evaluate(async () => { const g = window.golf.db; g.rounds.splice(g.rounds.findIndex(r => r.id === 'rB'), 1); await window.golf.sync.now(); });
    await a.evaluate(() => window.golf.sync.now());
    ok(await ids(a) === 'r1,rA', 'deletion synced: ' + await ids(a));
    // The ⋯ menu says sync is on.
    await a.evaluate(() => { const s = document.querySelector('#sheet'); if (s) s.remove(); });
    await tap(a, '#menuBtn');
    ok(/last synced/.test(await a.locator('[data-act=sync]').innerText()), 'menu shows sync status');
    ok(!a.errors.length && !b.errors.length, a.errors.concat(b.errors).join('; '));
    // A token GitHub turns down stops sync with a message.
    await a.evaluate(() => { const s = window.golf.sync.state(); s.token = 'expired'; localStorage.setItem('clsGolf.sync', JSON.stringify(s)); return window.golf.sync.now(); });
    await a.evaluate(() => { const s = document.querySelector('#sheet'); if (s) s.remove(); });
    await tap(a, '#menuBtn');
    ok(/Needs attention/.test(await a.locator('[data-act=sync]').innerText()), 'expired token shows in the menu');
    await ctxA.close(); await ctxB.close();
  });
}

// Shared course list: Find a course (Near me, search, tees) and the admin editor that publishes to GitHub.
// A made-up list for the tests; the real golf/courses.json is edited in the app.
const T18 = (a, b) => Array.from({ length: 18 }, (_, i) => a + ((i * b) % 120));
const LIST = { version: '2026-12-10T10:00Z', updated: '2026-12-10', courses: [
  { id: 'aspen-meadows', name: 'Aspen Meadows', city: 'Lakeview', state: 'CO', lat: 39.76, lon: -105.0, holes: 18, par: [4,4,3,5,4,4,3,4,5,4,4,3,5,4,4,3,4,5], hcp: [7,1,15,11,3,13,17,5,9,8,2,16,12,4,14,18,6,10],
    tees: [{ name: 'Blue', rating: 71.2, slope: 128, yards: T18(300, 37) }, { name: 'White', rating: 69.1, slope: 121, yards: T18(280, 31) }] },
  { id: 'cedar-flats', name: 'Cedar Flats', city: 'Millbrook', state: 'CO', lat: 39.85, lon: -105.05, holes: 9, par: [4,4,3,5,4,4,3,4,5], hcp: [1,3,5,7,9,2,4,6,8],
    tees: [{ name: 'White', rating: 34.5, slope: 113, yards: [350,360,150,480,370,340,160,390,500] }] },
  { id: 'pine-hollow', name: 'Pine Hollow', city: 'Far Town', state: 'MT', lat: 46.5, lon: -112.0, holes: 18, par: [4,4,3,5,4,4,3,4,5,4,4,3,5,4,4,3,4,5], hcp: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18],
    tees: [{ name: 'Gold', rating: 70, slope: 125, yards: T18(310, 29) }] },
] };
{
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const page = await openApp(ctx);
  await test('Math', 'course list: scorecard paste with a row per tee, map links, miles', async () => {
    const r = await page.evaluate(() => {
      const G = window.GolfCourses;
      const pc = G.parseCard(`Hole 1 2 3 4 5 6 7 8 9 Out\nBlack 431 388 176 548 410 395 189 445 561 3543\nBlue 402 365 158 512 388 371 166 420 530 3312\nPar 4 4 3 5 4 4 3 4 5 36\nHandicap 7 1 15 11 3 13 17 5 9\nBlack 431 388 176 548 410 395 189 445 561\nBlue 410 172 545 380 395 415 190 405 520 3432\nPar 4 3 5 4 4 4 3 4 5\nHandicap 8 16 2 12 4 10 18 6 14\nBlue rating 71.2 slope 128\nBlack 73.4/135`);
      return { holes: pc.holes, par: pc.par.length, tees: pc.tees.map(t => `${t.name}:${t.yards.length}:${t.rating}/${t.slope}`).join(' '),
        g: G.parseLatLon('https://www.google.com/maps/place/X/@39.9,-104.8,17z/data=!3m1!4b1!4m6!3m5!8m2!3d39.9512!4d-104.8401'),
        a: G.parseLatLon('https://maps.apple.com/?ll=48.8642,-115.0517&q=Club'), plain: G.parseLatLon('39.7, -105.0'), bad: G.parseLatLon('no numbers'),
        mi: G.miles({ lat: 39.7392, lon: -104.9903 }, { lat: 40.015, lon: -105.2705 }),
        ids: G.applyChanges([{ id: 'oak-park', name: 'Oak Park', holes: 9, par: [], hcp: [], tees: [] }], { 'new-1': { ...G.blankCourse('new-1'), name: 'Oak Park' } }).courses.map(c => c.id).join(',') };
    });
    ok(r.holes === 18 && r.par === 18, 'pars ' + JSON.stringify(r));
    ok(r.tees === 'Black:18:73.4/135 Blue:18:71.2/128', r.tees);
    ok(r.g.lat === 39.9512 && r.g.lon === -104.8401, 'google pin ' + JSON.stringify(r.g));
    ok(r.a.lat === 48.8642 && r.plain.lon === -105 && r.bad === null, 'apple and plain');
    ok(Math.abs(r.mi - 24.4) < 0.5, 'Denver to Boulder ' + r.mi);
    ok(r.ids === 'oak-park,oak-park-2', 'new ids stay unique: ' + r.ids);
  });
  await ctx.close();
}
for (const D of ['iPhone 320', 'Mac']) {
  if (ONLY && !D.startsWith(ONLY)) continue;
  const vp = D === 'Mac' ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true };
  // Near Aspen Meadows (about 1 mile) and Cedar Flats (about 7 miles); Pine Hollow is far away.
  const ctx = await browser.newContext({ ...vp, serviceWorkers: 'block', geolocation: { latitude: 39.75, longitude: -105.01 }, permissions: ['geolocation'] });
  let listBody = JSON.stringify(LIST);
  await ctx.route('**/golf/courses.json*', r => r.fulfill({ status: 200, headers: { 'content-type': 'application/json' }, body: listBody }));
  const page = await openApp(ctx); current = page;
  await page.waitForFunction(() => window.golf.shared.courses.length === 3);
  await test(D, 'find a course: near me, search, pick tees, then tee off there', async () => {
    await page.click('[data-act=newRound]');
    await page.waitForSelector('#sheet #fcList .item');
    await page.waitForFunction(() => /within 10 miles/.test(document.querySelector('#fcList').textContent));
    const names = await page.locator('#fcList .item b').allTextContents();
    ok(names.join('|') === 'Aspen Meadows|Cedar Flats', 'nearest first, far course hidden: ' + names.join('|'));
    ok(/mi/.test(await page.locator('#fcList .dist').first().textContent()), 'distance shown');
    await page.screenshot({ path: path.join(out, `${D}-find-near-me.png`) });
    await page.fill('#fcQ', 'pine');
    ok((await page.locator('#fcList .item b').allTextContents()).join() === 'Pine Hollow', 'search finds the far course');
    await page.fill('#fcQ', '');
    await page.click('#fcList [data-c="aspen-meadows"]');
    await page.click('#fcList [data-act=findTee][data-t="White"]');
    await page.waitForSelector('#sheet #nrCourse');
    ok(await page.$eval('#nrCourse', s => s.options[s.selectedIndex].text) === 'Aspen Meadows · White', 'new round has the course picked');
    const c = await page.evaluate(() => window.golf.db.courses[0]);
    ok(c.id === 'cl-aspen-meadows-white' && c.rating === 69.1 && c.holes.length === 18 && c.holes[0].yards === 280 && c.src.tee === 'White', JSON.stringify(c).slice(0, 200));
    await page.click('[data-act=startRound]');
    ok(await page.evaluate(() => window.golf.db.rounds[0].course.name === 'Aspen Meadows'), 'round started');
  });
  await test(D, 'Reload picks up a new list and the added course follows it', async () => {
    const l2 = JSON.parse(JSON.stringify(LIST)); l2.version = '2026-12-11T10:00Z'; l2.updated = '2026-12-11'; l2.courses[0].tees[1].rating = 69.5;
    listBody = JSON.stringify(l2);
    await page.evaluate(() => document.querySelector('#sheet') && document.querySelector('#sheet').remove());
    await tap(page, '#menuBtn');
    ok(/3 courses/.test(await page.locator('#sheet [data-act=reloadCourses]').innerText()), 'menu shows the list');
    await page.click('#sheet [data-act=reloadCourses]');
    await page.waitForFunction(() => window.golf.shared.version === '2026-12-11T10:00Z');
    ok(await page.evaluate(() => window.golf.db.courses[0].rating === 69.5), 'copied course updated');
    ok(await page.evaluate(() => window.golf.db.rounds[0].course.rating === 69.1), 'the round keeps what it was played with');
  });
  await test(D, 'course list par is locked: fix this round only, admins edit the list', async () => {
    await page.route('https://api.github.com/**', r => r.fulfill({ status: 401, body: '{"message":"Bad credentials"}' }));
    await page.click('[data-go=play] >> visible=true');
    await page.click('.holedots [data-i="0"]');
    ok(/From the course list/.test(await page.locator('.holecard .meta .lockpar').textContent()), 'lock note');
    ok(await page.locator('.holecard [data-act=editHole]').innerText() === 'Fix this round', 'player button');
    await page.click('.holecard [data-act=editHole]');
    ok(/this round only/.test(await page.locator('#sheet .note').textContent()), 'sheet says round only');
    await page.click('#sheet [data-act=setPar][data-v="3"]');
    await page.screenshot({ path: path.join(out, `${D}-fix-this-round.png`) });
    await page.click('#sheet [data-act=saveHole]');
    const r = await page.evaluate(() => ({ rp: window.golf.db.rounds[0].holes[0].par, cp: window.golf.db.courses[0].holes[0].par, src: !!window.golf.db.courses[0].src }));
    ok(r.rp === 3 && r.cp === 4 && r.src, 'round changed, course untouched and still follows the list ' + JSON.stringify(r));
    await page.evaluate(() => { window.golf.admin.token = 'test-token'; });
    await page.click('.holedots [data-i="1"]');
    ok(await page.locator('.holecard [data-act=editInList]').count() === 1 && await page.locator('.holecard [data-act=editHole]').count() === 0, 'admin button');
    await page.screenshot({ path: path.join(out, `${D}-edit-in-list-button.png`) });
    await page.click('.holecard [data-act=editInList]');
    await page.waitForSelector('#admEd [data-hf="par"][data-i="1"]');
    ok(await page.evaluate(() => document.activeElement.matches('[data-hf="par"][data-i="1"]')), 'hole 2 par focused in the editor');
    ok(/Aspen Meadows/.test(await page.locator('#admEd').textContent()), 'right course open');
    await page.evaluate(() => { window.golf.admin.token = ''; });
    await page.unroute('https://api.github.com/**');
    await page.click('[data-go=play] >> visible=true');
  });
  await test(D, 'Settings: Near me distance', async () => {
    await tap(page, '#menuBtn'); await page.click('#sheet [data-act=settings]');
    await page.click('#sheet [data-act=radius][data-v="5"]');
    ok(await page.evaluate(() => window.golf.settings.radius === 5), 'saved');
    await page.click('[data-act=closeSettings]');
    await page.click('[data-go=courses] >> visible=true');
    await page.click('#courses [data-act=findCourse]');
    await page.waitForFunction(() => /within 5 miles/.test(document.querySelector('#fcList').textContent));
    ok((await page.locator('#fcList .item b').allTextContents()).join() === 'Aspen Meadows', 'only the closest one now');
    await page.click('[data-act=findNear][data-v="0"]');
    ok(await page.locator('#fcList .item').count() === 3, 'All courses');
    const sw = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    ok(sw, 'no sideways scrolling');
    await page.evaluate(() => document.querySelector('#sheet').remove());
  });
  await ctx.close();

  // Admin: a stand-in for GitHub's contents API holds the repo's files.
  const files = new Map([['golf/courses.json', { sha: 's1', text: JSON.stringify(LIST) }]]); let shaN = 1, conflictOnce = true;
  const gh = async route => {
    const req = route.request(), u = new URL(req.url());
    const json = (status, body) => route.fulfill({ status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Authorization, Content-Type, Accept, X-GitHub-Api-Version', 'access-control-allow-methods': 'GET,PUT,DELETE' } });
    if (req.headers()['authorization'] !== 'Bearer admin-token') return json(401, { message: 'Bad credentials' });
    const p = decodeURIComponent(u.pathname.replace('/repos/centerlinesports/platform/contents/', ''));
    if (req.method() === 'GET') {
      if (p === 'golf/backups') return json(200, [...files].filter(([k]) => k.startsWith('golf/backups/')).map(([k, v]) => ({ name: k.split('/').pop(), path: k, sha: v.sha })));
      const f = files.get(p); if (!f) return json(404, { message: 'Not Found' });
      return json(200, { sha: f.sha, content: Buffer.from(f.text).toString('base64') });
    }
    const b = JSON.parse(req.postData());
    if (req.method() === 'DELETE') { files.delete(p); return json(200, {}); }
    const f = files.get(p);
    if (p === 'golf/courses.json' && conflictOnce) { conflictOnce = false; files.set(p, { sha: 's-other', text: f.text }); return json(409, { message: 'conflict' }); }
    if (f && b.sha !== f.sha) return json(409, { message: 'sha mismatch' });
    const sha = 's' + (++shaN); files.set(p, { sha, text: Buffer.from(b.content, 'base64').toString(), message: b.message });
    return json(f ? 200 : 201, { content: { sha } });
  };
  const actx = await browser.newContext({ ...vp, serviceWorkers: 'block', geolocation: { latitude: 48.8642, longitude: -115.0517 }, permissions: ['geolocation'] });
  await actx.route('**/golf/courses.json*', r => r.fulfill({ status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify(LIST) }));
  await actx.route('https://api.github.com/**', gh);
  const a = await openApp(actx); current = a;
  await test(D, 'course list admin: token in Settings, then the admin list', async () => {
    await tap(a, '#menuBtn'); await a.click('#sheet [data-act=settings]');
    await a.click('#sheet details.quick summary >> text=Keep the shared course list');
    await a.fill('#admTok', 'wrong');
    await a.click('[data-act=admSaveTok]');
    await a.waitForFunction(() => /turned down the token/.test(document.querySelector('#admTokMsg').textContent));
    await a.fill('#admTok', 'admin-token');
    await a.click('[data-act=admSaveTok]');
    await a.waitForSelector('#admin.on #admList .item');
    await a.waitForFunction(() => /On GitHub: 3 courses/.test(document.querySelector('#admStatus').textContent));
    ok(await a.locator('#admList .item').count() === 3, 'three courses');
    if (D === 'Mac') ok(await a.locator('.tabs .admtab').isVisible(), 'Course list tab on the Mac');
  });
  await test(D, 'course list admin: new course from a pasted scorecard and a map link', async () => {
    await cc(a, '[data-act=admNew]');
    await a.fill('[data-af=name]', 'Wilderness Club');
    await a.fill('[data-af=city]', 'Eureka'); await a.fill('[data-af=state]', 'MT');
    await a.fill('#admPaste', 'Blue 402 365 158 512 388 371 166 420 530\nWhite 371 340 139 480 360 344 148 392 498\nPar 4 4 3 5 4 4 3 4 5\nHandicap 7 1 15 11 3 13 17 5 9\nBlue 410 172 545 380 395 415 190 405 520\nWhite 380 150 500 350 360 380 170 370 480\nPar 4 3 5 4 4 4 3 4 5\nHandicap 8 16 2 12 4 10 18 6 14\nBlue rating 71.2 slope 128\nWhite 69.0/122');
    await cc(a, '[data-act=admPaste]');
    ok(/Filled/.test(await a.locator('#admFound').textContent()), 'paste filled');
    await cc(a, '[data-act=admTee][data-ti="1"]');
    ok(await a.inputValue('[data-hf=yds][data-i="0"]') === '371', 'White yards on hole 1');
    await a.fill('#admMap', 'https://maps.apple.com/?ll=48.8642,-115.0517&q=Wilderness');
    ok(await a.inputValue('[data-af=lat]') === '48.8642', 'location from the link');
    const checks = await a.locator('#admChecks').innerText();
    ok(/18 pars, par 72/.test(checks) && /Handicaps 1 to 18/.test(checks) && /Every tee has 18 yardages/.test(checks), checks);
    // A custom tee from the tee dropdown: kept for next time and published with the list.
    await cc(a, '[data-act=admAddTee]');
    await a.selectOption('[data-tf=name][data-ti="2"]', '__custom');
    await a.fill('#ctName', 'combo');
    await cc(a, '[data-act=ctAdd]');
    ok(await a.$eval('[data-tf=name][data-ti="2"]', s => s.value) === 'Combo', 'custom tee picked');
    ok(await a.locator('[data-tf=name][data-ti="0"] option', { hasText: 'Combo' }).count() === 1, 'custom tee offered on the other tees too');
    await a.fill('[data-tf=rating][data-ti="2"]', '67.5');
    await a.screenshot({ path: path.join(out, `${D}-admin-edit.png`), fullPage: true });
    ok(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling');
    await cc(a, '[data-act=admDone] >> nth=0');
    ok(/NEW/.test(await a.locator('#admList .item', { hasText: 'Wilderness Club' }).innerText()), 'NEW badge');
  });
  await test(D, 'course list admin: edit, delete, review and publish to GitHub', async () => {
    await cc(a, '#admList [data-c="aspen-meadows"]');
    await a.fill('[data-hf=yds][data-i="6"]', '182');
    await cc(a, '[data-act=admDone] >> nth=0');
    await cc(a, '#admList [data-c="pine-hollow"]');
    await cc(a, '[data-act=admDel]'); await a.click('[data-act=confirmYes]');
    ok(/3 changes/.test(await a.locator('.pubbar').innerText()), 'bar counts changes');
    await cc(a, '[data-act=admReview]');
    const rv = await a.locator('#sheet').innerText();
    ok(/Added\s+Wilderness Club/.test(rv) && /Changed\s+Aspen Meadows/.test(rv) && /Blue tees, hole 7: \d+ → 182 yds/.test(rv) && /Deleted\s+Pine Hollow/.test(rv), rv.slice(0, 300));
    await a.screenshot({ path: path.join(out, `${D}-admin-review.png`) });
    await a.fill('#admNote', 'Added Wilderness Club');
    await cc(a, '[data-act=admPublish]');
    await a.waitForFunction(() => !document.querySelector('#sheet') && !document.querySelector('.pubbar'));
    const f = JSON.parse(files.get('golf/courses.json').text);
    ok(f.courses.map(c => c.id).join() === 'aspen-meadows,cedar-flats,wilderness-club-eureka-mt', f.courses.map(c => c.id).join());
    const w = f.courses[2];
    ok(w.lat === 48.8642 && w.tees.length === 3 && w.tees[2].name === 'Combo' && w.tees[2].rating === 67.5 && f.customTees.join() === 'Combo' && w.tees[0].yards[9] === 410 && w.tees[1].rating === 69 && w.hcp[17] === 14, JSON.stringify(w).slice(0, 200));
    ok(f.courses[0].tees[0].yards[6] === 182, 'edit published');
    ok(files.get('golf/courses.json').message === 'Golf course list: Added Wilderness Club', 'commit message');
    ok([...files.keys()].some(k => /^golf\/backups\/courses-\d{8}-\d{6}\.json$/.test(k)), 'backup saved');
    ok(await a.evaluate(() => window.golf.shared.courses.length === 3 && !Object.keys(window.golf.admin.changes).length), 'app uses the new list right away');
    const errs = a.errors.filter(e => !/Failed to load resource/.test(e));   // the 401 and 409 above are on purpose
    ok(!errs.length, errs.join('; '));
  });
  await actx.close();
}

// Online course search (OpenGolfAPI) and two nines as one round. A stand-in answers for the database,
// with the kinds of mistakes the real one has: another nine's holes, 21 holes, missing ratings.
{
  const nine = (par, hcp, blue, white) => par.map((p, i) => ({ number: i + 1, par: p, handicap_index: hcp[i], yardages: { blue: blue[i], web: blue[i], ...(white ? { white: white[i] } : {}) } }));
  const PAR = [4, 5, 4, 3, 4, 3, 5, 4, 4], HCP = [17, 9, 7, 15, 5, 13, 3, 1, 11], BLUE = [350, 510, 350, 180, 385, 190, 550, 430, 410], WHITE = [320, 470, 300, 160, 330, 160, 515, 400, 360];
  const tee = (name, total, rating, slope, gender = 'Male') => ({ tee_key: name.toLowerCase(), tee_name: name, tee_color: name.toLowerCase(), gender, course_rating: rating, slope, yardage: total });
  const DB = {
    creek: { c: { id: 'creek', course_name: 'Creek Golf Course At Elk Run Golf Club', city: 'Elk Run', state: 'CO', holes: 9, par: 36, lat: 39.76, lng: -105.02 }, holes: nine(PAR, HCP, BLUE, WHITE), tees: [tee('Blue', 3355, 35.5, 131), tee('White', 3015, 34.1, 125), tee('White', 3015, 37.9, 139, 'Female')] },
    mesa: { c: { id: 'mesa', course_name: 'Mesa Golf Course At Elk Run Golf Club', city: 'Elk Run', state: 'CO', holes: 9, par: 36, lat: 39.76, lng: -105.02 }, holes: nine(PAR, HCP, BLUE), tees: [tee('Blue', 3564, null, 129)] }, // holes belong to another nine
    odd: { c: { id: 'odd', course_name: 'Twenty One Links', city: 'Farville', state: 'CO', holes: 18, par: 71, lat: 39.9, lng: -105.0 }, holes: Array.from({ length: 21 }, (_, i) => ({ number: i + 1, par: 4, yardages: null })), tees: [tee('Gold', 6200, 70.1, 120)] },
    far: { c: { id: 'far', course_name: 'Beyond The Radius', city: 'Elsewhere', state: 'CO', holes: 18, par: 72, lat: 40.4, lng: -105.0 }, holes: [], tees: [] },
  };
  for (const [D, vp] of [['iPhone 320', { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }], ['Mac', { viewport: { width: 1440, height: 900 } }]]) {
    if (ONLY && !D.startsWith(ONLY)) continue;
    const ctx = await browser.newContext({ ...vp, serviceWorkers: 'block', geolocation: { latitude: 39.75432, longitude: -105.01234 }, permissions: ['geolocation'] });
    const asked = []; let mode = 'ok';
    await ctx.route('https://api.opengolfapi.org/**', r => {
      const u = new URL(r.request().url()), json = (status, b) => r.fulfill({ status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
      asked.push(u.pathname + u.search);
      if (mode === 'limit') return json(429, {});
      if (mode === 'down') return r.abort();
      if (u.pathname.endsWith('/search')) { const q = (u.searchParams.get('q') || '').toLowerCase(); return json(200, { courses: Object.values(DB).map(x => x.c).filter(c => !q || c.course_name.toLowerCase().includes(q)) }); }
      const [, id, what] = /courses\/([^/]+)\/(holes|tees)$/.exec(u.pathname); return json(200, { [what]: DB[id][what] });
    });
    const page = await openApp(ctx); current = page; page.setDefaultTimeout(8000);
    const open = async () => { await page.evaluate(() => { const s = document.querySelector('#sheet'); if (s) s.remove(); }); await page.click('[data-go=courses] >> visible=true'); await page.click('#courses [data-act=findCourse]'); await page.fill('#fcQ', ''); await page.waitForSelector('#fcList .ogl .btn, #fcList .ogl .item'); };
    const names = () => page.locator('.ogl .item b').allTextContents();

    await test(D, 'online search near me: only after a tap, rough location, nearest first', async () => {
      await open();
      ok(!asked.length, 'nothing sent before the tap: ' + asked);
      ok(/rough location/.test(await page.locator('.ogl').textContent()), 'says what is sent');
      await page.click('[data-act=oglSearch]'); await page.waitForSelector('.ogl .item');
      ok(/lat=39\.75&lng=-105\.01&/.test(asked[0]) && asked.length === 1, 'rounded location ' + asked[0]);
      ok((await names()).join('|') === 'Elk Run Golf Club: Creek|Elk Run Golf Club: Mesa', 'in range only: ' + (await names()).join('|'));
      ok(/OpenStreetMap/.test(await page.locator('.ogl .oglcredit').textContent()), 'credit line');
      await page.screenshot({ path: path.join(out, `${D}-online-near-me.png`) });
    });
    await test(D, 'online course opens the form to check, and saves only on Save', async () => {
      await page.click('.ogl [data-c=creek]'); await page.waitForSelector('[data-act=oglTee]');
      ok(await page.locator('[data-act=oglTee]').count() === 3 && /White \(women\)/.test(await page.locator('.ogl .teepick').textContent()), 'tees for men and women');
      await page.screenshot({ path: path.join(out, `${D}-online-tees.png`) });
      await page.locator('[data-act=oglTee]').nth(1).click();
      ok(/Check this against the scorecard/.test(await page.locator('.checknotes').textContent()), 'check first');
      ok(await page.locator('.checknotes li').count() === 0, 'nothing wrong with this one');
      ok(await page.evaluate(() => golf.db.courses.length) === 0, 'not saved yet');
      ok(await page.inputValue('[data-k=name]') === 'Elk Run Golf Club: Creek' && await page.inputValue('[data-k=tees]') === 'White' && await page.inputValue('[data-k=rating]') === '34.1' && await page.inputValue('[data-h="1"][data-f=yards]') === '470' && await page.inputValue('[data-h="7"][data-f=hcp]') === '1', 'filled in');
      await page.click('[data-act=saveCourse]');
      const c = await page.evaluate(() => golf.db.courses[0]);
      ok(c.og === 'creek' && !c.src && c.holes.length === 9 && c.holes[3].par === 3, JSON.stringify(c).slice(0, 160));
      ok(/OpenStreetMap/.test(await page.locator('#courses').textContent()), 'credit on Courses');
    });
    await test(D, 'online search by name warns when the holes don\'t add up, and leaves gaps blank', async () => {
      await open(); await page.fill('#fcQ', 'mesa');
      ok(/not your location/.test(await page.locator('.ogl').textContent()), 'only the words are sent');
      await page.click('[data-act=oglSearch]'); await page.waitForSelector('.ogl .item');
      ok(!/lat=/.test(asked[asked.length - 1]), 'no location in a name search');
      await page.click('.ogl [data-c=mesa]'); await page.waitForSelector('.checknotes');    // one tee: straight to the form
      const t = await page.locator('.checknotes').textContent();
      ok(/add up to 3,355 yards, but the listed total is 3,564/.test(t) && /wrong holes/.test(t) && /left blank: course rating/.test(t), t);
      await page.screenshot({ path: path.join(out, `${D}-online-check.png`) });
      await page.click('[data-act=cpar][data-i="0"][data-v="5"]');
      ok(await page.locator('.checknotes').count() === 1, 'notes stay while editing');
      await page.click('[data-act=saveCourse]');
      await open(); await page.fill('#fcQ', 'twenty'); await page.click('[data-act=oglSearch]'); await page.waitForSelector('.ogl .item');
      await page.click('.ogl [data-c=odd]'); await page.waitForSelector('.checknotes');
      ok(/lists 21 holes/.test(await page.locator('.checknotes').textContent()) && await page.locator('.holes-edit tbody tr').count() === 18, '21 holes are not used');
    });
    await test(D, 'online search: limit reached, offline and no match say so', async () => {
      await open(); await page.fill('#fcQ', 'zzz'); await page.click('[data-act=oglSearch]');
      await page.waitForFunction(() => /0 found online/.test(document.querySelector('.ogl').textContent));
      mode = 'limit'; await page.fill('#fcQ', 'creek'); await page.click('[data-act=oglSearch]');
      await page.waitForFunction(() => /lookups are used up/.test(document.querySelector('.ogl').textContent));
      mode = 'down'; await page.click('[data-act=oglSearch]');
      await page.waitForFunction(() => /Couldn't reach/.test(document.querySelector('.ogl').textContent));
      mode = 'ok';
    });
    await test(D, 'two nines play as one 18, and fixing a hole saves to the right nine', async () => {
      await page.evaluate(() => document.querySelector('#sheet').remove());
      const ids = await page.evaluate(() => golf.db.courses.map(c => c.id));
      await page.click('[data-go=play] >> visible=true'); await page.click('[data-act=newRound]');
      await page.selectOption('#nrCourse', ids[0]);
      ok((await page.locator('#nrHoles option').allTextContents()).join('|') === '9 holes|+ Mesa · Blue|+ this nine again', 'choices ' + (await page.locator('#nrHoles option').allTextContents()).join('|'));
      await page.selectOption('#nrHoles', 'with:' + ids[1]);
      await page.screenshot({ path: path.join(out, `${D}-two-nines.png`) });
      await page.click('[data-act=startRound]');
      const r = await page.evaluate(() => golf.db.rounds[0]);
      ok(r.courseId === ids.join('+') && r.holes.length === 18 && r.holes[17].n === 18 && r.course.name === 'Elk Run Golf Club: Creek / Mesa' && r.course.tees === 'White / Blue', JSON.stringify(r.course));
      ok([...r.holes.map(h => h.hcp)].sort((a, b) => a - b).every((v, i) => v === i + 1) && r.holes[7].hcp === 1 && r.holes[16].hcp === 2, 'handicaps 1 to 18 once each ' + r.holes.map(h => h.hcp));
      ok(r.course.rating === null && r.course.slope === 127, 'no rating when one nine has none');
      await page.click('.holedots [data-i="10"]'); await page.click('.holecard [data-act=editHole]');
      await page.fill('#ehY', '499'); await page.click('[data-act=saveHole]');
      const cs = await page.evaluate(() => golf.db.courses);
      ok(cs[1].holes[1].yards === 499 && cs[1].holes[1].hcp === 9 && cs[0].holes[1].yards === 470, 'hole 11 is hole 2 of the second nine');
      const j = await page.evaluate(() => GolfCourses.joinNines({ name: 'A', tees: 'Blue', rating: 35.5, slope: 131, holes: Array(9).fill({ par: 4 }) }, { name: 'A', tees: 'Blue', rating: 36.1, slope: 128, holes: Array(9).fill({ par: 4 }) }));
      ok(j.rating === 71.6 && j.slope === 130 && j.name === 'A (twice)' && j.holes[0].hcp === null, 'rating adds, slope averages ' + JSON.stringify([j.rating, j.slope, j.name]));
      for (const v of ['play', 'summary', 'stats', 'courses']) { await page.click(`[data-go=${v}] >> visible=true`); ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), v + ' no sideways scrolling'); }
      ok((await page.locator('#courses .item').allTextContents()).every(t => /1 round/.test(t)), 'both nines count the round');
      const errs = page.errors.filter(e => !/Failed to load resource/.test(e)); ok(!errs.length, errs.join('; '));   // 429 and offline are on purpose
    });
    await ctx.close();
  }
}

// Update ready: only a new app version shows it, never the guide that 💬 Ask a question reads.
{
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  const p = await openApp(ctx);
  await test('Offline', 'a changed guide (Ask a question) does not show Update ready; a new version does', async () => {
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    serverEdit['how-to.html'] = b => b + '<!-- guide edited -->';
    serverEdit['helpchat.js'] = b => b + '\n// edited';
    try {
      await p.evaluate(() => document.querySelector('#menuBtn').click());
      await p.locator('[data-act="ask"]').first().click();
      await p.fill('#askBody form input', 'How do skins work?'); await p.press('#askBody form input', 'Enter');
      await p.waitForSelector('#askBody .msg.bot .ans'); await p.waitForTimeout(1500);
      ok(!(await p.$('#updPop')), 'popup appeared after Ask a question read the changed guide');
      await p.reload(); await p.waitForTimeout(1500);
      ok(!(await p.$('#updPop')), 'popup appeared after reload');
      serverEdit['golf.js'] = b => b.replace(/const VERSION = '[^']+'/, "const VERSION = '99.0'");
      await p.reload(); await p.waitForSelector('#updPop', { timeout: 5000 });
      ok(/99\.0|version/i.test(await p.textContent('#updPop')), 'popup for the new version');
    } finally { for (const k of Object.keys(serverEdit)) delete serverEdit[k]; }
  });
  await ctx.close();
}

await browser.close();
server.close();
console.log(results.join('\n'));
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
