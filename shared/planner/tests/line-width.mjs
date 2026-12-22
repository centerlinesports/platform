// ━ The four line width buttons on the line bar (render.js LINE_WIDTHS), checked the same way in
// every sport's smoke test:
//   import { lineWidth } from '../../shared/planner/tests/line-width.mjs';
// Sets the width of the next line and of a selected one, checks the bar still fits, then undoes it all.
// On a phone the Plans panel may still be sliding shut from the test before, and takes the tap. Wait until the
// slide is over, not only until the drawing is on top: Safari can say it is while the panel still covers it.
const clear = (page, x, y) => page.waitForFunction(([x, y]) => !document.querySelector('#drawer').getAnimations().length && [-45, 0, 45].every(d => { const e = document.elementFromPoint(x + d, y); return e && e.closest('#stage'); }), [x, y]);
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
  // Wait for each step before reading it. If it never comes, the message says what was under the pointer.
  const step = async (k, open, px, py) => {
    await page.waitForFunction(([k, open]) => G.drill.lines.length === k && !!G.drawing === open, [n + k, open], { timeout: 3000 }).catch(() => {});
    const s = await page.evaluate(([px, py]) => { const e = document.elementFromPoint(px, py), l = G.drill.lines[G.drill.lines.length - 1]; return { n: G.drill.lines.length, p: l ? l.points.length : 0, open: !!G.drawing, pts: G.drawing && G.drawing.points, drag: !!G.drag, tool: G.tool, on: e && (e.id || e.className.baseVal || e.className || e.tagName) }; }, [px, py]);
    return { ...s, right: s.n === n + k && s.open === open, say: JSON.stringify({ from: n, ...s }) }; };
  ok(await page.evaluate(() => G.lineShape) === 'free', 'starts on Free');
  await wobble(-30); let s = await step(1, false, x + 45, y - 30); ok(s.right && s.p > 2, 'Free follows the finger: ' + s.say);
  await page.click('#ctx .lsh [data-v=line]');
  await wobble(0); s = await step(2, false, x + 45, y); ok(s.right && s.p === 2, 'Line is straight: ' + s.say);
  await page.mouse.click(x - 45, y + 40); s = await step(2, true, x - 45, y + 40); ok(s.right, 'first tap starts it: ' + s.say);
  await page.mouse.click(x + 45, y + 40); s = await step(3, false, x + 45, y + 40); ok(s.right && s.p === 2, 'the second tap finishes it: ' + s.say);
  ok(await page.evaluate(() => localStorage.getItem(DBNAME + '.lineShape')) === 'line', 'remembered');
  await page.click('#ctx .lsh [data-v=free]');
  await page.evaluate(() => { undo(); undo(); undo(); ACT.tool({ dataset: { v: 'select' } }); });
  ok(await page.evaluate(() => G.drill.lines.length) === n, 'put back');
}
