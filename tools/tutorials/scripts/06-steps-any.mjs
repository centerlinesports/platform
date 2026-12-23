import { skipSplash, toDrill, openRow, closeDrawer, setStep, words } from './_common.mjs';
import { GEO, geoDrill, geoAt, kindName } from './_geo.mjs';
// Steps and captions for every sport but hockey (06-steps.mjs).
export default {
  id: 'steps', order: 6, group: 'Drawing drills',
  title: 'Steps and captions',
  blurb: 'Make things happen in order, and add a line of coaching for each step.',
  sports: Object.keys(GEO).filter(s => s !== 'hockey'), // hockey has its own
  async run(t) {
    await skipSplash(t);
    const g = GEO[t.sport], w = words(t.sport), f = ([x, y]) => [x, y];
    const mid = (a, b, dx, dy) => [(a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + dy];
    await geoDrill(t, 'Steps demo', [[g.noCarry ? 'skate' : 'carry', [g.p1, mid(g.p1, g.c, 0.01, -0.03), g.c], 1], ['skate', [g.p2, mid(g.p2, g.s, -0.01, 0.03), g.s], 1, '#2563eb']]);
    const A = p => geoAt(t, p), n = g.goal ? 3 : 2;
    await t.say(`Drills happen in steps. Everything on Step 1 moves together, then Step 2 starts, and so on. Both moves here are Step 1.`);
    await t.pickTool('pass');
    await t.say(`Pick ${await kindName(t, 'pass')}. Before you draw it, tap plus, so it becomes Step 2.`);
    await setStep(t, 2);
    await t.drag([await A(g.c), await A(g.s)], 0.7);
    if (g.goal) {
      await t.say(`Then ${await kindName(t, 'shot')}. Tap plus again for Step 3, and draw it.`);
      await t.pickTool('shot');
      await setStep(t, 3);
      await t.drag([await A(g.s), await A(g.goal)], 0.6);
    }
    await t.pickTool('select');
    await t.say(t.phone ? 'Captions say what to watch for in each step. Open the menu, tap the arrow on the drill, then Step captions.' : 'Captions say what to watch for in each step. Tap the arrow on the drill, then Step captions.');
    await toDrill(t); await openRow(t, 'cap');
    const caps = ['Move together, eyes up', 'Pass on time, to the front foot', 'Finish with a strong shot'];
    for (let i = 1; i <= n; i++) await t.type(`#capBox [data-cap="${i}"]`, caps[i - 1]);
    await closeDrawer(t);
    await t.say('Now tap Step. It plays one step at a time, and shows its caption.');
    for (let s = 0; s < n; s++) {
      await t.tap('[data-act=animNext]', { after: 0.2 });
      for (let i = 0; i < 30 * 4 && (await t.js(() => window.A && A.playing)); i++) await t.frame();
      await t.hold(1.2);
    }
    await t.say('Play runs all the steps in a row. Back goes one step back.');
  },
};
