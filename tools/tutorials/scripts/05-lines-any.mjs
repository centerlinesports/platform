import { skipSplash, deleteSel, words } from './_common.mjs';
import { GEO, geoDrill, geoAt, kindName } from './_geo.mjs';
// The line tools for every sport but hockey (05-lines.mjs), using each sport's own line names.
export default {
  id: 'lines', order: 5, group: 'Drawing drills',
  title: 'Draw runs, passes and shots',
  blurb: 'The line tools, line widths, then reshape or delete a line.',
  sports: Object.keys(GEO).filter(s => s !== 'hockey'), // hockey has its own
  async run(t) {
    await skipSplash(t);
    const g = GEO[t.sport], w = words(t.sport);
    await geoDrill(t, 'Lines demo');
    const A = f => geoAt(t, f);
    const grp = await t.group('skate'), K = { skate: await kindName(t, 'skate'), carry: await kindName(t, 'carry'), pass: await kindName(t, 'pass'), shot: await kindName(t, 'shot') };
    await t.say(`Lines show where ${w.many} go. Movement lines are under ${grp}.`);
    const first = g.noCarry ? 'skate' : 'carry';
    await t.pickTool(first);
    await t.say('Line draws it straight, and Free follows your finger. Keep Free.');
    await t.tap('#ctx [data-act=lineShape][data-v=line]', { after: 0.5 });
    await t.tap('#ctx [data-act=lineShape][data-v=free]', { after: 0.4 });
    await t.say(g.noCarry ? `Pick ${K.skate}, and drag from the first ${w.one} to where they go.` : `${K.carry} is the ${w.one} with the ball. Drag from the first ${w.one} to where they take it.`);
    const p1 = await A(g.p1), c = await A(g.c), mid = { x: (p1.x + c.x) / 2 + 6, y: (p1.y + c.y) / 2 - 4 };
    await t.drag([p1, mid, c], 1);
    await t.say(`Now pick ${K.skate}, and drag the second ${w.one} to a new spot.`);
    await t.pickTool('skate');
    const p2 = await A(g.p2), s = await A(g.s);
    await t.drag([p2, { x: (p2.x + s.x) / 2 - 4, y: (p2.y + s.y) / 2 + 5 }, s], 0.9);
    await t.say(`Under ${await t.group('pass')}, pick ${K.pass}, and drag from the ${w.one} with the ball to the other one.`);
    await t.pickTool('pass');
    await t.drag([c, s], 0.7);
    if (g.goal) {
      await t.say(`Then pick ${K.shot}, and drag to the ${await t.js(() => PLACE_TOOLS.find(x => x.id === 'net').label.toLowerCase())}.`);
      await t.pickTool('shot');
      await t.drag([s, await A(g.goal)], 0.6);
    }
    const last = g.goal ? 'shot' : 'pass';
    await t.say('To change a line, pick Select, and tap the line.');
    await t.pickTool('select');
    await t.tap(await t.onLine(last, 0.5), { after: 0.4 });
    await t.say('The bar on top changes it. Tap the color, and pick red.');
    await t.tap('#ctx [data-act=ctxPop][data-v=color]', { after: 0.3 });
    await t.tap('#ctxPop [data-act=color][data-v="#dc2626"]', { after: 0.4 });
    await t.say(t.phone ? 'The four line widths are under Color too. Tap a thicker one.' : 'The four buttons beside it set the line width. Tap a thicker one.');
    if (t.phone && !(await t.js(() => !!document.querySelector('#ctxPop [data-act=lineW]')?.offsetParent))) await t.tap('#ctx [data-act=ctxPop][data-v=color]', { after: 0.3 });
    await t.tap(`${t.phone ? '#ctxPop' : '#ctx'} [data-act=lineW][data-v="2"]`, { after: 0.6 });
    await t.say('The dots on a line reshape it. Drag one to bend the line.');
    await t.tap(await t.onLine('skate', 0.5), { after: 0.3 });
    const h = await t.onLine('skate', 0.5);
    await t.drag([h, { x: h.x + 6, y: h.y + 20 }], 0.6);
    await t.say(t.phone ? 'Under More, Delete removes the selected line. Changed your mind? Undo brings it back.' : 'Delete removes the selected line. Changed your mind? Undo brings it back.');
    await deleteSel(t);
    await t.tap('#tools [data-act=undo]', { after: 0.6 });
    await t.say('Press Play to see it all happen in order.');
    await t.tap('#btnPlay', { after: 0.1 });
    for (let i = 0; i < 30 * 12 && !(await t.js(() => window.A && A.done)); i++) await t.frame();
  },
};
