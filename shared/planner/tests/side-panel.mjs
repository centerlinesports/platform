// The Plans panel's screens (sidebar.js), checked the same way in every sport's smoke test:
//   import { sidePanel } from '../../shared/planner/tests/side-panel.mjs';
// All plans › practice › drill and back, ‹ ›, the calendar, the Playbook's plays, then the
// coach's own plans come back.
export async function sidePanel(page, ok) {
  await page.evaluate(() => {
    window.__sp = { plans: G.db.plans, cur: G.plan.id, view: G.settings.plansView };
    const day = k => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const mk = (name, date) => { const p = newPlan(name); p.date = date; p.startTime = '17:30'; p.drills = ['One', 'Two <b>', 'Three'].map(n => { const d = newDrill(n); d.minutes = 10; return d; }); return p; };
    const ps = [mk('Today plan', day(0)), mk('Other day', day(-40)), mk('Same day', day(0)), mk('No day', '')];
    G.db.plans = [...G.db.plans.filter(p => p.book), ...ps]; ACT.openPlan({ dataset: { id: ps[0].id } }); if (isNarrow()) openDrawer();
  });
  const see = () => page.evaluate(() => ({ scr: document.querySelector('#drawer').dataset.scr, secs: [...document.querySelectorAll('#drawerBody>.sec')].filter(e => e.offsetParent || e.getClientRects().length).map(e => e.dataset.sec).join(),
    foot: !!document.querySelector('#sideFoot').getClientRects().length, nav: document.querySelector('#sideNav').hidden ? '' : document.querySelector('#sideNav').textContent.trim(), drill: G.drill.name, open: isNarrow() ? document.querySelector('#drawer').classList.contains('open') : true, wide: document.querySelector('#drawerBody').scrollWidth - document.querySelector('#drawerBody').clientWidth }));
  let s = await see(); const is = (x, scr, secs, foot, nav, m) => ok(x.scr === scr && x.secs === secs && x.foot === foot && x.nav === nav && x.wide <= 0, m + ': ' + JSON.stringify(x));
  is(s, 'plan', 'plan', true, '‹ All plans', 'the practice');
  ok(/^Today, 5:30.to.6:00.PM$|^Today, 17:30/.test(await page.textContent('#pWhen')) && await page.textContent('#drillCount') === '3 drills' && await page.textContent('#totalMin') === '30 min', 'heading: ' + await page.textContent('#pWhen'));
  // › opens the drill and draws it; the panel stays open; ‹ › step through and stop at the ends
  await page.click('#drillList .goin >> nth=1'); s = await see(); is(s, 'drill', 'drill', false, '‹ Today plan‹2 of 3›', 'a drill'); ok(s.drill === 'Two <b>' && s.open, 'it is on the board');
  await page.click('#sideNav .st >> nth=1'); s = await see(); ok(s.drill === 'Three' && s.scr === 'drill' && s.open && await page.isDisabled('#sideNav .st >> nth=1'), 'next, the last one');
  // Rows say what they hold, and typing in one keeps the cursor
  await page.click('[data-row=setup] summary');
  if (await page.isVisible('#stnBox')) { await page.click('#stnBox [data-act=stnN][data-v="3"]'); await page.waitForFunction(() => /3 stations/.test(document.querySelector('[data-row=setup] summary').textContent)); }
  await page.click('[data-row=setup] summary');
  await page.fill('#dName', 'Three x'); ok(await page.evaluate(() => document.activeElement.id === 'dName' && G.drill.name === 'Three x'), 'name');
  // Back, one screen at a time (Android's Back does the first step too)
  ok(await page.evaluate(() => { const can = G.sideUp(true); if (can) G.sideUp(); return can; }), 'can go back'); s = await see(); is(s, 'plan', 'plan', true, '‹ All plans', 'back to the practice');
  ok(await page.evaluate(() => G.sideUp(true)) === false, 'then Back closes the panel');
  // ✎ shows the fields; another plan folds them again
  await page.click('#btnPlanEdit'); ok(await page.isVisible('#pName') && await page.isVisible('#pStart'), 'fields'); await page.fill('#pName', 'Renamed'); ok(await page.textContent('#pHead') === 'Renamed', 'heading follows');
  // ＋ Add a drill: a new one opens on its own screen; deleting it goes back
  await page.click('#addDrillBox summary'); await page.click('#addDrillBox [data-act=addDrill]'); s = await see(); ok(s.scr === 'drill' && /4 of 4/.test(s.nav), 'new drill: ' + s.nav);
  await page.evaluate(() => { const c = window.confirm; window.confirm = () => true; ACT.delDrill(); window.confirm = c; }); s = await see(); ok(s.scr === 'plan' && await page.textContent('#drillCount') === '3 drills', 'deleted: back to the practice');
  await page.click('#sideNav .bk'); s = await see(); is(s, 'plans', 'plans', false, '', 'all plans');
  // 📅 calendar: days with a practice, a day's plans, other months, and a plan opens from it
  await page.click('#planSeg [data-v=cal]'); ok(await page.isVisible('#planCal') && !(await page.isVisible('#planList')), 'calendar shows');
  await page.click('#planCal .now'); ok((await page.$$eval('#planCal .pitem b', e => e.map(x => x.textContent))).join() === 'Renamed,Same day', 'a day: its two plans');
  const m0 = await page.textContent('.calh b'); await page.click('.calh button >> nth=0'); ok(await page.textContent('.calh b') !== m0, 'the month before');
  await page.click('[data-act=calNow]'); ok(await page.textContent('.calh b') === m0, 'Today goes back');
  await page.evaluate(() => { const g = document.querySelector('.calg').getBoundingClientRect(), d = document.querySelector('#drawerBody').getBoundingClientRect(); window.__fit = g.right <= d.right && g.left >= d.left; }); ok(await page.evaluate(() => window.__fit), 'calendar fits');
  await page.click('#planCal .pitem:has-text("Same day")'); s = await see(); ok(s.scr === 'plan' && await page.textContent('#pHead') === 'Same day' && !(await page.isVisible('#pName')), 'opens the practice, fields folded');
  await page.click('#sideNav .bk'); await page.click('#planSeg [data-v=list]'); ok(await page.isVisible('#planList') && !(await page.isVisible('#planCal')), 'list again');
  // The Playbook tab: plays, one play, back to the same place in the list
  if (await page.isVisible('.pbtabs')) {
    await page.click('.pbtabs [data-v=book]'); s = await see(); is(s, 'plans', 'book', false, '', 'plays');
    const want = await page.$$eval('#pbList .pbi', e => e.map(x => x.dataset.id));
    await page.click('#pbList .goin >> nth=1'); s = await see(); ok(s.scr === 'drill' && s.secs === 'drill' && s.nav.startsWith('‹ Playbook') && s.open && await page.evaluate(() => G.drill.id) === want[1], 'a play: ' + JSON.stringify(s));
    await page.click('#sideNav .st >> nth=0'); ok(await page.evaluate(() => G.drill.id) === want[0], '‹ › follow the list');
    await page.click('#sideNav .bk'); await page.click('.pbtabs [data-v=prac]'); s = await see(); is(s, 'plans', 'plans', false, '', 'plans tab'); }
  await page.evaluate(() => { const w = window.__sp; G.db.plans = w.plans; if (w.view) G.settings.plansView = w.view; else delete G.settings.plansView; ACT.openPlan({ dataset: { id: w.cur } }); closeDrawer(); });
}

// Plays into a practice from the practice itself: ＋ Add a drill → From the Playbook.
export async function playsFromPractice(page, ok) {
  await page.evaluate(() => {
    window.__pp = { plans: G.db.plans, cur: G.plan.id }; const p = newPlan('Play night'); p.drills = [newDrill('Warm-up')];
    const other = newPlan('Newer plan'); other.updated = Date.now() + 5000; G.db.plans = [...G.db.plans, p, other]; ACT.openPlan({ dataset: { id: p.id } }); if (isNarrow()) openDrawer(); });
  const book = await page.evaluate(() => { const b = G.db.plans.find(p => p.book), n = {}; for (const d of b.drills) for (const t of new Set(d.tags || [])) n[t] = (n[t] || 0) + 1;
    const [tag, k] = Object.entries(n).filter(([, k]) => k < b.drills.length).sort((a, z) => z[1] - a[1])[0]; return { all: b.drills.length, tag, k }; });
  const open = async () => { await page.click('#addDrillBox summary'); await page.click('#addDrillBox [data-act=pbAdd]'); };
  const n = () => page.textContent('#pbPickN'), pick = v => page.evaluate(v => [...document.querySelectorAll('#pbPickF .tag')].find(t => t.dataset.v === v).click(), v);
  await open();
  ok(await page.evaluate(() => document.querySelector('#pbTo').selectedOptions[0].textContent) === 'Play night' && await n() === `0 of ${book.all} picked`, 'this practice is chosen, nothing ticked');
  await page.click('#modal [data-act=pbAddGo]'); ok(await page.isVisible('#pbPick'), 'needs a play');
  // One category, kept while another is on show
  await pick(book.tag); ok(await page.evaluate(() => [...document.querySelectorAll('#pbPick label')].filter(l => l.getClientRects().length).length) === book.k, 'only the category shows');
  ok(await page.textContent('#pbPickAll') === `Select all ${book.k} ${book.tag}`, await page.textContent('#pbPickAll')); await page.click('#pbPickAll');
  ok((await page.textContent('#pbPickAll')).startsWith('Clear') && await n() === `${book.k} of ${book.all} picked`, 'category ticked');
  await pick(''); ok(await n() === `${book.k} of ${book.all} picked` && await page.evaluate(() => document.querySelectorAll('#pbPick input:checked').length) === book.k, 'still ticked under All');
  // The whole Playbook: too many reps for 1 minute, and the offer fits them
  await page.click('#pbPickAll'); ok(await n() === `${book.all} of ${book.all} picked`, 'all ticked'); await page.fill('#pbReps', '2'); await page.fill('#pbMin', '1');
  ok(await page.evaluate(() => document.querySelector('#pbPace').classList.contains('fast')) && (await page.textContent('#pbPace')).includes(`${book.all * 2} reps`), await page.textContent('#pbPace'));
  await page.click('#pbPace [data-act=pbFit]'); ok(await page.inputValue('#pbMin') === String(book.all) && !(await page.evaluate(() => document.querySelector('#pbPace').classList.contains('fast'))), '30 seconds a rep');
  ok(await page.evaluate(() => { const c = document.querySelector('.mcard'); return c.scrollWidth <= c.clientWidth; }), 'window fits');
  await page.click('#modal [data-act=pbAddGo]');
  const s = await page.evaluate(() => ({ plan: G.plan.name, n: G.plan.drills.length, d: G.drill.name, plays: G.drill.plays.length, min: G.drill.minutes, drawn: G.drill.objects.length > 0, scr: document.querySelector('#drawer').dataset.scr, lines: G.drill.notes.split('\n').length }));
  ok(s.plan === 'Play night' && s.n === 2 && s.plays === book.all && s.min === book.all && s.drawn && s.scr === 'plan' && (book.all <= 10 || (s.d === `Team: whole Playbook (${book.all} plays)` && s.lines === 2)), JSON.stringify(s));
  // Clear, then two plays by hand
  await open(); await page.click('#pbPickAll'); await page.click('#pbPickAll'); ok((await n()).startsWith('0 of'), 'cleared');
  for (const i of [0, 1]) await page.locator('#pbPick input').nth(i).check(); await page.click('#modal [data-act=pbAddGo]');
  ok(await page.evaluate(() => { const b = G.db.plans.find(p => p.book), d = G.plan.drills[2]; return d.plays.join() === b.drills.slice(0, 2).map(x => x.id).join() && d.minutes === 10 && G.plan.drills[0].name === 'Warm-up'; }), 'two plays, in Playbook order');
  await page.evaluate(() => { const w = window.__pp; G.db.plans = w.plans; ACT.openPlan({ dataset: { id: w.cur } }); closeDrawer(); });
}
