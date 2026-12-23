import { skipSplash, setupDrill, RUSH, RUSH_LINES1, toDrill, openRow, closeDrawer, setStep } from './_common.mjs';
export default {
  id: 'steps', order: 6, group: 'Drawing drills',
  title: 'Steps and captions',
  blurb: 'Make things happen in order, and add a line of coaching for each step.',
  sports: ['hockey'],
  async run(t) {
    await skipSplash(t);
    await setupDrill(t, '2-on-0 rush', RUSH, 'half', RUSH_LINES1);
    const W = (x, y) => t.world(x, y);
    await t.say('Drills happen in steps. Everything on Step 1 moves together, then Step 2 starts, and so on. Both skates here are Step 1.');
    await t.pickTool('pass');
    await t.say('Pick the pass. Before you draw it, tap plus, so it becomes Step 2.');
    await setStep(t, 2);
    await t.drag([await W(164, 28), await W(168, 58)], 0.7);
    await t.say('Then the shot. Tap plus again for Step 3, and draw it.');
    await t.pickTool('shot');
    await setStep(t, 3);
    await t.drag([await W(168, 58), await W(188, 45)], 0.6);
    await t.pickTool('select');
    await t.say(t.phone ? 'Captions say what to watch for in each step. Open the menu, tap the arrow on the drill, then Step captions.' : 'Captions say what to watch for in each step. Tap the arrow on the drill, then Step captions.');
    await toDrill(t); await openRow(t, 'cap');
    await t.type('#capBox [data-cap="1"]', 'Carry wide, drive the middle');
    await t.type('#capBox [data-cap="2"]', 'Pass across, tape to tape');
    await t.type('#capBox [data-cap="3"]', 'Shoot far side');
    await closeDrawer(t);
    await t.say('Now tap Step. It plays one step at a time, and shows its caption.');
    for (let s = 0; s < 3; s++) {
      await t.tap('[data-act=animNext]', { after: 0.2 });
      for (let i = 0; i < 30 * 4 && (await t.js(() => window.A && A.playing)); i++) await t.frame();
      await t.hold(1.2);
    }
    await t.say('Play runs all the steps in a row. Back goes one step back.');
  },
};
