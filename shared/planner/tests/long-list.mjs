// 🔎 The long Plans list (planlist.js), checked the same way in every sport's smoke test:
//   import { longList } from '../../shared/planner/tests/long-list.mjs';
// Adds made-up plans, checks the groups, search, stars and keys, then puts the coach's plans back.
export async function longList(page, ok, { touch = false } = {}) {
  await page.evaluate(() => {
    window.__ll = { plans: G.db.plans, cur: G.plan.id };
    const day = k => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const mk = (name, date, x = {}) => { const p = newPlan(name); p.date = date; Object.assign(p, x); return p; };
    const ps = [];
    for (let i = 0; i < 6; i++) ps.push(mk('Next ' + i, day(i * 2)));           // today and ahead
    for (let i = 1; i <= 24; i++) ps.push(mk('Old ' + i, day(-i * 10)));         // about 8 months back
    ps[10].drills[0].name = 'Zebra <b>relay</b>'; ps[11].drills[0].notes = 'Bring the quokka cones';
    ps.push(mk('Someday', ''));
    for (let i = 1; i <= 3; i++) ps.push(mk('S' + i, day(i), { season: { id: 'llS', name: 'Test run', i, n: 3 } }));
    G.db.plans = [...G.db.plans.filter(p => p.book), ...ps]; ACT.openPlan({ dataset: { id: ps[0].id } });
    sideGo('plans'); if (isNarrow()) openDrawer();
  });
  const see = () => page.evaluate(() => ({ heads: [...document.querySelectorAll('#planList .plhead')].map(e => e.textContent.trim()), rows: [...document.querySelectorAll('#planList .pitem b')].map(e => e.textContent), months: document.querySelectorAll('#planList .plfold[data-k^="m:"]').length, text: document.querySelector('#planList').textContent }));
  let s = await see();
  ok(s.heads[0] === 'Upcoming 9' && s.rows.join() === 'Next 0,S1,Next 1' && /Show 6 more/.test(s.text), 'the next 3 first: ' + JSON.stringify(s.heads) + s.rows);
  ok(s.heads.includes('Seasons') && s.heads.includes('Past practices 24') && s.months === 3 && /No date/.test(s.text), 'groups: ' + s.heads);
  // A month opens and closes; a star adds the plan to ★ Starred; an open plan in a folded month is listed on top
  await page.evaluate(() => document.querySelectorAll('#planList .plfold[data-k^="m:"]')[1].click());
  ok((await see()).rows.length > 3, 'a month opens'); await page.evaluate(() => document.querySelectorAll('#planList .plfold[data-k^="m:"]')[1].click());
  await page.click('#planList .plstar >> nth=0'); s = await see();
  ok(s.heads.includes('★ Starred 1') && await page.evaluate(() => G.db.plans.find(p => p.name === 'Next 0').star === true), 'starred');
  await page.click('#planList .plstar >> nth=0'); ok(!(await see()).heads.some(h => /Starred/.test(h)), 'star off');
  await page.evaluate(() => ACT.openPlan({ dataset: { id: G.db.plans.find(p => p.name === 'Old 20').id } })); ok(await page.evaluate(() => sideScreen()) === 'plan', 'a plan opens its practice'); await page.evaluate(() => sideGo('plans')); s = await see();
  ok(s.heads[0] === 'Open now' && s.rows[0] === 'Old 20', 'open plan on top: ' + s.heads);
  // Search: drill names, notes, dates; typed HTML stays text
  const find = async q => { await page.fill('#planQ', q); return see(); };
  s = await find('zebra'); ok(s.rows.join() === 'Old 5' && /Drill: Zebra <b>relay<\/b>/.test(s.text), 'by drill: ' + s.text.slice(0, 120));
  s = await find('cones quokka'); ok(s.rows.join() === 'Old 6' && /Notes:/.test(s.text), 'by notes, any word order: ' + s.text.slice(0, 120));
  s = await find('no date'); ok(s.rows.includes('Someday'), 'by date');
  s = await find('<img'); ok(/No plans match/.test(s.text) && await page.locator('#planList img').count() === 0, 'no match');
  await page.click('#planFind button'); ok((await see()).heads[0] === 'Open now', 'cleared');
  if (!touch) { // Mac and PC: / then arrows then Enter
    await page.evaluate(() => { document.activeElement.blur(); sideGo('plan'); }); await page.keyboard.press('/'); await page.keyboard.type('old 1');
    ok(await page.inputValue('#planQ') === 'old 1', '/ goes to search'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
    const want = (await see()).rows[1]; await page.keyboard.press('Enter');
    ok(await page.evaluate(() => G.plan.name) === want, 'arrows and Enter open ' + want); await page.evaluate(() => ACT.plClear()); }
  // A cleared date stays cleared
  ok(await page.evaluate(() => normPlan({ name: 'x', date: '' }).date === '' && !!normPlan({ name: 'x' }).date), 'no date is kept');
  // Few plans: the plain list, no search box. Then the coach's own plans come back.
  await page.evaluate(() => { G.db.plans = window.__ll.plans; ACT.openPlan({ dataset: { id: window.__ll.cur } }); closeDrawer(); });
  if (await page.evaluate(() => G.db.plans.filter(p => !p.book).length <= 10)) ok(await page.locator('#planFind').count() === 0 && await page.locator('#planList .plhead').count() === 0, 'a short list stays plain');
}
