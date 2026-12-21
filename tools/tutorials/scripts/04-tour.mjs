import { skipSplash, words } from './_common.mjs';
export default {
  id: 'tour', order: 4, group: 'Getting started',
  title: 'Take the tour',
  blurb: 'A one-minute guided first drill, right in the app.',
  sports: ['hockey', 'soccer', 'football', 'basketball', 'lacrosse', 'baseball', 'volleyball'],
  async run(t) {
    await skipSplash(t);
    const w = words(t.sport);
    await t.say('The tour walks you through your first drill, one step at a time. Open the menu, tap Help, then Take the tour.');
    await t.menu('help', 'tour');
    await t.hold(0.5);
    const card = () => t.js(() => document.querySelector('#tourCard b, #tourCard h3, #tourCard .tt')?.textContent || '');
    const g = id => t.js(id => TOOL_GROUPS.find(g => g.tools.includes(id)).id, id);
    await t.say(`A card shows what to do, and a ring lights up the button. First, tap ${await t.group('player')}.`);
    await t.tap(`#tools [data-act=toolGroup][data-v="${await g('player')}"]`, { after: 0.5 });
    const p1 = await t.board(0.35, 0.58), p2 = await t.board(0.64, 0.36);
    await t.say(`Tap the ${w.surface} in two places. Each tap adds a ${w.one}.`);
    await t.tap(p1, { after: 0.2 }); await t.tap(p2, { after: 0.4 });
    await t.say(`Drag a ${w.one} somewhere new. Anything on the ${w.surface} moves this way.`);
    const p1b = await t.board(0.28, 0.7);
    await t.drag([p1, p1b], 0.8);
    await t.say(`Tap ${await t.group('pass')}. That's where the pass and shot lines are.`);
    await t.tap(`#tools [data-act=toolGroup][data-v="${await g('pass')}"]`, { after: 0.5 });
    await t.say(`Drag from one ${w.one} to the other, and lift your finger. The pass is drawn.`);
    await t.drag([p1b, p2], 0.9);
    await t.say(`Last step: press Play, and watch the ${w.ball} follow the pass.`);
    await t.tap('#btnPlay', { after: 0.2 });
    for (let i = 0; i < 30 * 8 && !(await t.js(() => !!document.querySelector('#tourCard [data-act=tourKeep]'))); i++) await t.frame();
    await t.wait(0.6);
    await t.say('Done! Tap Keep it to save your drill, and take the tour again any time from Help.');
    await t.tap('#tourCard [data-act=tourKeep]', { after: 0.8 });
  },
};
