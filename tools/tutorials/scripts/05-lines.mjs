import { skipSplash, setupDrill, RUSH, deleteSel } from './_common.mjs';
export default {
  id: 'lines', order: 5, group: 'Drawing drills',
  title: 'Draw skates, passes and shots',
  blurb: 'The line tools, then change, reshape or delete a line.',
  sports: ['hockey'],
  async run(t) {
    await skipSplash(t);
    await setupDrill(t, 'Lines demo', RUSH);
    const W = (x, y) => t.world(x, y);
    await t.say('Lines show where players go. Skating lines are under Skating.');
    await t.tap(`#tools [data-act=toolGroup][data-v=skating]`, { after: 0.6 });
    await t.say('Skate is a solid line, Backward zig-zags, and With puck is wavy. Pick With puck.');
    await t.tap('#toolFly [data-v=carry]', { after: 0.3 });
    await t.say('Drag from the first skater to where they carry the puck.');
    await t.drag([await W(128, 24), await W(140, 19), await W(152, 20), await W(164, 28)], 1);
    await t.say('Now pick Skate, and drag the second skater to the net.');
    await t.pickTool('skate');
    await t.drag([await W(128, 62), await W(150, 66), await W(168, 58)], 0.9);
    await t.say('Under Pass and shoot, draw a pass from the puck carrier to the other skater.');
    await t.pickTool('pass');
    await t.drag([await W(164, 28), await W(168, 58)], 0.7);
    await t.say('Then pick Shot, and drag from the skater to the net.');
    await t.pickTool('shot');
    await t.drag([await W(168, 58), await W(188, 45)], 0.6);
    await t.say('To change a line, pick Select, and tap the line.');
    await t.pickTool('select');
    await t.tap(await t.onLine('shot', 0.5), { after: 0.4 });
    await t.say('The bar on top changes it. Tap the color, and pick red.');
    await t.tap('#ctx [data-act=ctxPop][data-v=color]', { after: 0.3 });
    await t.tap('#ctxPop [data-act=color][data-v="#dc2626"]', { after: 0.4 });
    await t.say('The dots on a line reshape it. Drag one to bend the line.');
    await t.tap(await t.onLine('skate', 0.5), { after: 0.3 });
    const h = await t.onLine('skate', 0.5);
    await t.drag([h, { x: h.x + 6, y: h.y + 22 }], 0.6);
    await t.say(t.phone ? 'Under More, Delete removes the selected line. Changed your mind? Undo brings it back.' : 'Delete removes the selected line. Changed your mind? Undo brings it back.');
    await deleteSel(t);
    await t.tap('#tools [data-act=undo]', { after: 0.6 });
    await t.say('Press Play to see the skates, pass and shot in order.');
    await t.tap('#btnPlay', { after: 0.1 });
    for (let i = 0; i < 30 * 12 && !(await t.js(() => window.A && A.done)); i++) await t.frame();
  },
};
