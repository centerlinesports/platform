// 👆 Double-click / double-tap a player opens its ⋯ More (input.js, render.js openMore), checked the same way in
// every sport's smoke test:
//   import { playerMore } from '../../shared/planner/tests/player-more.mjs';
// Places a player, opens the window, types a number, checks dragging and single taps are unchanged, then undoes it all.
export async function playerMore(page, touch, ok) {
  await page.evaluate(() => { closeDrawer(); ACT.tool({ dataset: { v: 'select' } }); G.selection = null; refresh(); });
  await page.waitForFunction(() => !document.querySelector('#drawer').getAnimations().length);
  const n = await page.evaluate(() => { const v = getView(G.drill.view), o = makeObj('player', { x: v.x + v.w * .5, y: v.y + v.h * .42 }); pushUndo(); G.drill.objects.push(o); window.G_pid = o.id; commit(); G.lastPlayerTap = null; return G.undoStack.length; });
  const at = async () => { const b = await page.locator(`#objLayer [data-oid="${await page.evaluate(() => G_pid)}"]`).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const tap = async (x, y) => touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
  const twice = async () => { const [x, y] = await at(); if (touch) { await tap(x, y); await tap(x, y); } else await page.mouse.dblclick(x, y); };
  const st = () => page.evaluate(() => { const o = G.drill.objects.find(x => x.id === G_pid); return { pop: G.ctxPop, shown: !ctxPopEl.hidden, sel: G.selection && G.selection.id === G_pid, tool: G.tool, num: o.num, x: o.x, undo: G.undoStack.length }; });
  const rest = () => page.waitForTimeout(500); // longer than a double tap

  let [x, y] = await at(); await tap(x, y); let s = await st();
  ok(s.sel && !s.shown, 'one tap only selects: ' + JSON.stringify(s)); await rest();
  await twice(); s = await st();
  ok(s.pop === 'more' && s.shown && s.sel && s.undo === n, 'opens ⋯ More: ' + JSON.stringify(s));
  const fit = await page.evaluate(() => { const r = ctxPopEl.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; });
  ok(fit, 'the window fits the screen');
  await page.click('#ctxPop .cpnum'); await page.keyboard.type('27'); s = await st();
  ok(s.num === 27 && s.undo === n + 1, 'typing sets the number in one Undo step: ' + JSON.stringify(s));
  ok(/#27/.test(await page.textContent('#ctx .stepper')), 'the bar shows it too');
  await page.click('#ctxPop [data-act=numInc]'); s = await st(); ok(s.num === 28 && s.shown, 'then + adds one: ' + JSON.stringify(s));
  await page.click('#ctxPop .cpnum'); await page.keyboard.press('Enter'); ok(!(await st()).shown, 'Enter closes it');
  await page.evaluate(() => { undo(); undo(); }); await rest();

  // With the Player tool, on a player already there: opens it and goes back to Select, and places nothing.
  const count = () => page.evaluate(() => G.drill.objects.length), c = await count();
  await page.evaluate(() => { G.selection = null; ACT.tool({ dataset: { v: 'player' } }); }); await twice(); s = await st();
  ok(s.shown && s.tool === 'select' && await count() === c, 'from the Player tool: ' + JSON.stringify(s));
  await page.keyboard.press('Escape'); await rest();

  // Second press that drags: moves the player, opens nothing.
  if (!touch) { [x, y] = await at(); const x0 = (await st()).x; await page.mouse.click(x, y); await page.mouse.down(); await page.mouse.move(x + 3, y); await page.mouse.move(x + 40, y + 5, { steps: 4 }); await page.mouse.up(); s = await st();
    ok(!s.shown && s.undo === n + 1 && (s.x !== x0 || (await at())[1] !== y), 'a drag still drags: ' + JSON.stringify(s)); await page.evaluate(() => undo()); }
  await page.evaluate(() => { undo(); G.selection = null; refresh(); });
  ok(await count() === c - 1, 'put back');
}
