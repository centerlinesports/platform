// 👥 Class on phones, end to end: a real PeerJS broker on this computer, the planner as the big screen, and phones that join
// over real WebRTC. Covers a wrong code, voting, changing an answer, a second vote, a phone that drops out, the score, the
// list, and a full room.
//
//   cd hockey/tests && npm install && node class.mjs        PHONES=30 for a full class, SHOTS=folder for pictures
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), PHONES = +(process.env.PHONES || 6), SHOTS = process.env.SHOTS;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };
const web = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); });
await new Promise(r => web.listen(0, r));
const bport = 19000 + Math.floor(Math.random() * 900), broker = PeerServer({ port: bport, host: '127.0.0.1', path: '/' });
const at = `http://localhost:${web.address().port}/`, B = `broker=127.0.0.1:${bport}`, page = process.env.SOURCE ? 'hockey/src/app.html' : 'hockey/hockey.html';
const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
let bad = 0; const ok = (v, m) => { console.log(`  ${v ? '✓' : '✗'} ${m}`); if (!v) bad++; };
const errs = [], watch = (p, n) => { p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const shot = async (p, n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); } };
const until = async (f, m, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise(r => setTimeout(r, 100)); } throw new Error('Waited too long: ' + m); };
const DEV = { mac: { viewport: { width: 1440, height: 900 } }, ipad: { viewport: { width: 1180, height: 820 }, isMobile: true, hasTouch: true }, upright: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, sideways: { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } }[process.env.HOST || 'mac'];

try {
  const host = watch(await (await browser.newContext({ ...DEV, deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: 'block' })).newPage(), 'host');
  await host.addInitScript(() => { window.__levelPicker = false; });
  await host.goto(`${at}${page}?officials&${B}`); await host.waitForFunction(() => window.CR && typeof plan !== 'undefined' && plan); await host.evaluate(() => { document.querySelector('#splash')?.remove(); closeModal(); });
  const S = f => host.evaluate(f), phase = p => until(() => host.evaluate(p => CR.phase === p, p), 'phase ' + p, 40000);
  const mine = await S(() => plan.id);
  await S(() => { ACT.ohCard({ dataset: { v: 'call' } }); }); await shot(host, 'h0-card');
  await host.click('#modal [data-act=crOpen]'); await shot(host, 'h1-setup');
  await host.selectOption('#crN', '5'); await host.selectOption('#crLim', '0'); await host.click('[data-act=crGo]');
  await until(() => S(() => CR.code && CR.qr && CR.up), 'a code'); const code = await S(() => CR.code);
  ok(/^[A-HJ-NP-Z]{4}$/.test(code), 'a four-letter code: ' + code); ok(await host.isDisabled('#crStartB'), 'nobody in yet: Start waits');

  const phones = [], NAMES = ['Sam', 'Alex', 'Jordan', 'Riley', 'Casey', 'Morgan', 'Taylor', 'Quinn', 'Avery', 'Drew', 'Jamie', 'Reese'];
  const phone = async (name, c = code, size = [390, 844]) => { const p = watch(await (await browser.newContext({ viewport: { width: size[0], height: size[1] }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1 })).newPage(), name); await p.goto(`${at}class/index.html?c=${c}&${B}`); await p.fill('#name', name); return p; };
  const wrong = await phone('Lost', code === 'ZZZZ' ? 'YYYY' : 'ZZZZ'); await wrong.click('.go'); await wrong.waitForFunction(() => /No class with that code/.test(document.querySelector('#err').textContent)); ok(true, 'a wrong code says so'); await wrong.context().close();
  const t0 = Date.now();
  await Promise.all([...Array(PHONES)].map(async (_, i) => { const p = phones[i] = await phone(i === 1 ? 'sam' : i === 2 ? '<img src=x onerror=alert(1)>' : NAMES[i % 12] + (i >= 12 ? ' ' + i : ''), code, i === 0 ? [320, 568] : i === 1 ? [820, 1180] : [390, 844]); if (!i) await shot(p, 'p0-join'); }));
  for (const p of phones) await p.click('.go');
  await until(() => S(`[...CR.men.values()].filter(s=>s.cl).length===${PHONES}`), 'everyone in', 60000); ok(true, `${PHONES} phones in (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  const names = await S(() => [...CR.men.values()].map(s => s.name)); ok(new Set(names.map(n => n.toLowerCase())).size === names.length, 'two Sams get different names'); ok(await S(() => !document.querySelector('#crNames img')), 'a name with HTML in it is only text');
  await shot(host, 'h2-lobby'); await shot(phones[0], 'p1-in');

  await host.click('#crStartB'); await phase('watch'); await S(() => { speedMul = 1.5; }); await phones[0].waitForSelector('text=Watch the play'); await shot(host, 'h3-watch'); await shot(phones[0], 'p2-watch');
  const vote = async (p, k) => { await p.waitForSelector('.opt:not(:disabled)'); await p.locator('.opt').nth(k).click(); await p.waitForFunction(k => document.querySelectorAll('.opt')[k]?.getAttribute('aria-pressed') === 'true', k); };
  await phase('ask'); let q = await S(() => ({ ans: CR.q.c.ans, n: CR.q.opts.length, q: CR.q.c.q })); const no = q.ans ? 0 : 1;
  ok((await phones[1].textContent('h2')) === q.q, 'the phone shows the same question');
  await phones[0].waitForSelector('.opt'); await shot(phones[0], 'p3-ask'); await vote(phones[0], no); await vote(phones[0], q.ans); // changed their mind
  await shot(phones[0], 'p4-picked'); await shot(phones[1], 'p4-ipad');
  for (let i = 1; i < PHONES - 1; i++) await vote(phones[i], i % 2 ? no : q.ans);
  await host.waitForFunction(n => document.querySelector('#crNow').textContent === `${n - 1} of ${n} answered`, PHONES); ok(true, 'the screen counts answers'); ok(await S(() => !document.querySelector('#ofCall em') && !/✓/.test(document.querySelector('#ofCall').textContent)), 'and gives nothing away'); await shot(host, 'h4-ask');
  await host.click('[data-act=crClose]'); await phase('votes'); await phones[0].waitForSelector('.opt:disabled'); ok(await S(() => !document.querySelector('.crt.yes')), 'the votes come before the right call'); await shot(host, 'h5-votes');
  await host.click('[data-act=crAgain]'); await phase('ask'); await phones[0].waitForSelector('text=Vote again'); ok(await phones[0].evaluate(() => !document.querySelector('.opt[aria-pressed=true]')), 'the second vote starts empty');
  for (const p of phones) await vote(p, q.ans); await shot(host, 'h6-all'); await host.click('[data-act=crClose]'); await phase('votes'); await host.click('[data-act=crShowCall]'); await phase('shown');
  await phones[1].waitForSelector('.res.ok'); await shot(host, 'h7-shown'); await shot(phones[0], 'p5-right');
  ok((await phones[1].textContent('#score')) === '0 of 1 right' && (await phones[0].textContent('#score')) === '1 of 1 right', 'the first vote is the score');
  // Watch again keeps what was decided.
  await host.click('#ofCall [data-act=ofAgain]'); await phase('watch'); await phase('shown'); ok(await S(() => CR.log.length === 1 && !!document.querySelector('.crt.yes')), 'Watch again comes back to the same answer');

  await host.click('[data-act=ofNext]'); await phase('watch'); await phase('ask'); q = await S(() => ({ ans: CR.q.c.ans }));
  await vote(phones[0], q.ans ? 0 : 1); await phones[0].reload(); await phones[0].waitForFunction(() => document.querySelector('.opt[aria-pressed=true]')); ok(await S(`CR.men.size===${PHONES}`), 'a phone that reloads has its seat and its vote');
  await phones[2].context().close(); await until(() => S(`[...CR.men.values()].filter(s=>s.cl).length===${PHONES - 1}`), 'one gone', 15000); ok(true, 'a phone that leaves is not waited for');
  const evil = await phones[1].evaluate(async ([code, b]) => { const { joinRoom } = await import('/shared/class/link.js'); return new Promise(done => { const l = joinRoom({ app: 'class', code, onState() {}, onOpen() { for (const m of [{ t: 'vote', k: '2.1', v: 0 }, { t: 'join', id: 5 }, { t: 'join' }, { t: 'x' }, { t: 'host' }]) l.send(m); setTimeout(() => { l.leave(); done(true); }, 800); }, onMsg() {} }); }); }, [code, B]);
  ok(evil && await S(`CR.men.size===${PHONES}&&CR.q.votes[0].size===1`), 'odd messages change nothing');
  await host.click('[data-act=crClose]'); await host.click('[data-act=crShowCall]'); await phones[0].waitForSelector('.res:not(.ok)'); await shot(phones[0], 'p6-wrong');
  await host.click('#ofCall [data-act=crJoin]'); await shot(host, 'h8-code'); await host.click('[data-act=crHide]');

  await S(() => { animReset(); }); await host.waitForSelector('text=The class is waiting'); await shot(host, 'h9-pause'); await host.click('[data-act=crSkip]'); await phase('ask'); ok(true, 'Stop pauses the class, and it goes on');
  await S(() => { CR.lim = 3; }); await host.click('[data-act=crClose]'); await host.click('[data-act=crAgain]'); await host.click('[data-act=crMore]'); ok(await S(() => +document.querySelector('#crT').textContent > 10), 'ten seconds more'); await shot(host, 'h12-clock'); await shot(phones[0], 'p8-clock'); await S(() => { CR.q.till = Date.now() + 1500; }); await phase('votes'); ok(true, 'the clock locks the answers');
  await host.click('[data-act=crAgain]'); await S(() => { CR.q.till = Date.now() + 60000; }); const t1 = Date.now(); for (const p of phones) if (!p.isClosed()) await vote(p, 0); await phase('votes'); ok(Date.now() - t1 < 15000, 'or as soon as everyone has answered'); await host.click('[data-act=crShowCall]');
  await host.click('#ofCall [data-act=crStop]'); await phase('over'); await phones[0].waitForSelector('.score'); await shot(host, 'h10-results'); await shot(phones[0], 'p7-score');
  ok(await S(() => !/Sam/.test(document.querySelector('#crRoom').textContent)), 'names stay hidden on the big screen'); ok(await S(m => plan.id === m, mine) || await host.evaluate(m => plan.id === m, mine), 'your own plan is back');
  await host.click('[data-act=crNames]'); ok(/Sam/.test(await host.textContent('#crRoom')), 'until you ask'); await shot(host, 'h11-names');
  const csv = await S(() => typeof crCsv === 'function' ? crCsv() : ''); ok(csv.split('\r\n').length >= PHONES && /"Sam","1","3"/.test(csv), 'the list has everyone');
  await host.click('#crRoom .crr[data-act=crSee]'); await host.waitForSelector('#ofCall [data-act=ofAns], #ofCall .oftap', { timeout: 40000 }); await S(() => animReset()); await host.waitForSelector('.crscore'); ok(true, 'a missed play runs again and comes back to the results');
  await host.click('#crRoom [data-act=crOpen]'); await host.selectOption('#crN', '5'); await host.click('[data-act=crGo]'); await phase('watch'); ok(await S(() => CR.log.length === 0 && CR.men.size > 0), 'more plays, same class');
  await phones[0].waitForSelector('text=Watch the play'); await S(() => ACT.crEnd()); await host.click('[data-act=crEndGo]'); await until(() => S(() => !CR.live && !document.querySelector('#modal.show')), 'ended'); await phones[0].waitForSelector('#join:not([hidden])'); ok(await host.evaluate(m => plan.id === m && !db.plans.some(p => p.mix), mine), 'the class ends and leaves nothing behind');
} catch (e) { bad++; console.log('  ✗ ' + e.message.split('\n')[0]); console.log(e.stack.split('\n').filter(l => /class\.mjs/.test(l))[0]); }
ok(!errs.length, 'no errors on any page' + (errs.length ? ': ' + [...new Set(errs)].join(' | ') : ''));
await browser.close(); web.close(); console.log(bad ? `${bad} failed` : 'All passed'); process.exit(bad ? 1 : 0);
