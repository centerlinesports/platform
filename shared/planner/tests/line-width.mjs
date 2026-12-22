// ━ The four line width buttons on the line bar (render.js LINE_WIDTHS), checked the same way in
// every sport's smoke test:
//   import { lineWidth } from '../../shared/planner/tests/line-width.mjs';
// Sets the width of the next line and of a selected one, checks the bar still fits, then undoes it all.
// On a phone the Plans panel may still be sliding shut from the test before: wait until the drawing is on top.
const clear = (page, x, y) => page.waitForFunction(([x, y]) => [-45, 0, 45].every(d => { const e = document.elementFromPoint(x + d, y); return e && e.closest('#stage'); }), [x, y]);
export async function lineWidth(page, ok) {
  const narrow = await page.evaluate(() => innerWidth <= 600);
  const set = async v => { // on the bar, behind the ━ button (up to 760px) or in Color (up to 600px)
    if (narrow) { await page.click('#ctx [data-act=ctxPop][data-v=color]'); return page.click(`#ctxPop .cplw [data-act=lineW][data-v="${v}"]`); }
    if (await page.isVisible('#ctx .lwp')) { await page.click('#ctx .lwp'); return page.click(`#ctxPop [data-act=lineW][data-v="${v}"]`); }
    return page.click(`#ctx .lws [data-v="${v}"]`); };
  const fits = async what => { const o = await page.evaluate(() => { const c = document.querySelector('#ctx'); return [c.scrollWidth, c.clientWidth]; }); ok(o[0] <= o[1] + 1, `${what} fits the bar: ${o}`); };
  const n = await page.evaluate(() => { closeDrawer(); G.selection = null; ACT.tool({ dataset: { v: 'skate' } }); return G.drill.lines.length; });
  await set(2);
  ok(await page.evaluate(() => G.lineWidth) === 2, 'the next line is thick');
  const r = await page.locator('#stage').boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2;
  await clear(page, x, y);
  await page.mouse.move(x - 40, y); await page.mouse.down(); await page.mouse.move(x, y + 25, { steps: 5 }); await page.mouse.move(x + 40, y, { steps: 5 }); await page.mouse.up();
  const w = () => page.evaluate(() => G.drill.lines[G.drill.lines.length - 1].width);
  ok(await page.evaluate(() => G.drill.lines.length) === n + 1 && await w() === 2, 'drawn thick: ' + await w());
  await page.evaluate(() => { ACT.tool({ dataset: { v: 'select' } }); G.selection = { kind: 'line', id: G.drill.lines[G.drill.lines.length - 1].id }; refresh(); });
  await fits('a selected line');
  await set(2.5); ok(await w() === 2.5, 'selected line is extra thick: ' + await w());
  await set(1); ok(await w() === undefined, 'normal width saves nothing extra: ' + await w());
  await page.evaluate(() => undo()); ok(await w() === 2.5, 'undo brings the width back');
  await page.evaluate(() => { undo(); undo(); G.lineWidth = 1; G.selection = null; refresh(); });
  ok(await page.evaluate(() => G.drill.lines.length) === n, 'put back');
}

// ╱ Line / Free (render.js isStraight, input.js): a wobbly drag is straight in Line and curved in Free, two
// taps draw a straight line, and the pick is remembered. Undoes its lines and goes back to Free.
export async function lineShape(page, ok) {
  const n = await page.evaluate(() => { closeDrawer(); G.selection = null; ACT.tool({ dataset: { v: 'skate' } }); return G.drill.lines.length; });
  const r = await page.locator('#stage').boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2;
  await clear(page, x, y);
  const wobble = async dy => { await page.mouse.move(x - 45, y + dy); await page.mouse.down(); await page.mouse.move(x - 15, y + dy + 25, { steps: 5 }); await page.mouse.move(x + 15, y + dy - 20, { steps: 5 }); await page.mouse.move(x + 45, y + dy, { steps: 5 }); await page.mouse.up(); };
  const last = () => page.evaluate(() => ({ n: G.drill.lines.length, p: G.drill.lines[G.drill.lines.length - 1].points.length, open: !!G.drawing }));
  ok(await page.evaluate(() => G.lineShape) === 'free', 'starts on Free');
  await wobble(-30); let s = await last(); ok(s.n === n + 1 && s.p > 2, 'Free follows the finger: ' + JSON.stringify(s));
  await page.click('#ctx .lsh [data-v=line]');
  await wobble(0); s = await last(); ok(s.n === n + 2 && s.p === 2, 'Line is straight: ' + JSON.stringify(s));
  await page.mouse.click(x - 45, y + 40); ok((await last()).open, 'first tap starts it'); await page.mouse.click(x + 45, y + 40);
  await page.waitForFunction(n => G.drill.lines.length === n, n + 3, { timeout: 3000 }).catch(() => {}); // Safari can report the tap a moment late
  s = await last(); ok(s.n === n + 3 && s.p === 2 && !s.open, 'the second tap finishes it: ' + JSON.stringify({ from: n, ...s, ...await page.evaluate(([x, y]) => ({ pts: G.drawing && G.drawing.points, drag: !!G.drag, on: (document.elementFromPoint(x, y) || {}).id }), [x + 45, y + 40]) }));
  ok(await page.evaluate(() => localStorage.getItem(DBNAME + '.lineShape')) === 'line', 'remembered');
  await page.click('#ctx .lsh [data-v=free]');
  await page.evaluate(() => { undo(); undo(); undo(); ACT.tool({ dataset: { v: 'select' } }); });
  ok(await page.evaluate(() => G.drill.lines.length) === n, 'put back');
}
