// Settings → Playback (menu.js foldH): every section is one line, closed at first, with its current choice on
// it. Checked the same way in every sport's smoke test:
//   import { playbackFolds, openFold } from '../../shared/planner/tests/playback-folds.mjs';
// Settings must be open on any tab. Leaves the settings as they were and Playback showing.
export const openFold = async (page, id) => { if (!(await page.evaluate(i => document.querySelector(`.sfold[data-fold=${i}]`).open, id))) await page.click(`.sfold[data-fold=${id}]>summary`); };
export async function playbackFolds(page, ok) {
  await page.click('.stabs [data-v=play]');
  const line = id => page.textContent(`.sfold[data-fold=${id}] .sfv`);
  const at0 = await page.$$eval('.pane.on .sfold', ds => ds.map(d => [d.dataset.fold, d.open, d.querySelector('.sfv').textContent]));
  ok(['lines', 'v3', 'sound'].every(id => at0.some(d => d[0] === id)) && at0.every(d => !d[1] && d[2]), 'every section starts closed, with its choice on the line: ' + JSON.stringify(at0));
  ok(!(await page.isVisible('#sALines')) && !(await page.isVisible('.sndboard')), 'the pickers and the sound list are out of the way');

  await openFold(page, 'lines'); ok(await page.isVisible('#sALines') && await page.isVisible('#sSteps'), 'Lines and highlight opens');
  const lines0 = await page.inputValue('#sALines');
  await page.selectOption('#sALines', 'hide'); ok(/^Lines hidden/.test(await line('lines')), 'the line follows the pick: ' + await line('lines'));
  await page.selectOption('#sALines', lines0);

  await openFold(page, 'v3');
  if (await page.locator('#sName3d').count()) { const n0 = await page.inputValue('#sName3d');
    await page.selectOption('#sName3d', 'pill'); ok(/One-line pill/.test(await line('v3')), '3D view says ' + await line('v3')); await page.selectOption('#sName3d', n0); }

  await openFold(page, 'sound'); ok(await page.isVisible('#sSnd') && await page.isVisible('[data-act=soundTest]') && !(await page.isVisible('.sndboard')), 'Sounds opens without its list');
  await page.waitForFunction(() => { const b = document.querySelector('.sbody').getBoundingClientRect(), c = document.querySelector('#sSnd').getBoundingClientRect(); return c.top >= b.top && c.bottom <= b.bottom; }, null, { timeout: 3000 }); // scrolled up to where it can be seen
  const on = await page.isChecked('#sSnd'); await page.setChecked('#sSnd', true); ok(/^On · \d+%$/.test(await line('sound')), 'Sounds says ' + await line('sound'));
  await page.setChecked('#sSnd', false); ok(await line('sound') === 'Off', 'Sounds says Off'); await page.setChecked('#sSnd', on);
  await page.click('.sndlist>summary'); ok(await page.isVisible('.sndboard'), 'Listen to each sound shows the list');

  // Nothing is wider than the tab: Safari counted a picker's longest choice, and Settings scrolled sideways.
  await page.evaluate(() => document.querySelectorAll('.pane details').forEach(d => { d.open = true; }));
  for (const tab of ['teams', 'rink', 'data', 'ai', 'lock', 'play']) { await page.evaluate(t => setTab(t), tab);
    const w = await page.evaluate(() => { const b = document.querySelector('.sbody'); return [b.scrollWidth, b.clientWidth]; }); ok(w[0] <= w[1], `${tab} scrolls sideways: ${w}`); }

  // A section left open is still open the next time Settings opens (until a reload); the sound list closes again.
  await page.waitForFunction(() => foldOpen.size === document.querySelectorAll('.sfold').length);
  await page.evaluate(() => { closeModal(); openSettings('play'); });
  ok(await page.isVisible('#sALines') && !(await page.isVisible('.sndboard')), 'open sections stay open');
  await page.evaluate(() => { foldOpen.clear(); closeModal(); openSettings('play'); });
}
