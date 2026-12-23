import { skipSplash, setupDrill, toDrill, openRow, closeDrawer, choose } from './_common.mjs';
import { officials, untilAsked, answer } from './_officials.mjs';
export default {
  ...officials, id: 'of-add-call', order: 6,
  title: 'Add your own call',
  blurb: 'Draw any play, and have it stop and ask.',
  async run(t) {
    await skipSplash(t);
    await setupDrill(t, 'Tight at the line', [['linesman', 127, 5.5, { tag: 'L1' }], ['player', 104, 52, { role: 'F', num: 1, team: 'A' }], ['puck', 106, 52], ['player', 107, 26, { role: 'F', num: 2, team: 'A' }], ['player', 185.5, 42.5, { role: 'G', num: 1, team: 'B' }]], 'half',
      [['carry', [[104, 52], [142, 56]], 1, '#2563eb'], ['skate', [[107, 26], [144, 25]], 1, '#2563eb']]);
    await t.say('Seen a play worth teaching? Draw it like any drill, then make it ask for the call.');
    await t.hold(0.5);
    await t.say(t.phone ? 'Open your plans. Tap the arrow on the drill, then Captions and calls, and tap plus Add a call.' : 'Tap the arrow on the drill, then Captions and calls, and tap plus Add a call.');
    await toDrill(t); await openRow(t, 'cap');
    await t.tap('#ofCallBox [data-act=ofAddCall]', { after: 0.6 });
    await t.say('Choose the step to stop after, the question, and the right answer.');
    { const p = await t.at('#ofcStep'); await t.glide(p.x, p.y, 0.4); await t.hold(0.3); }
    await choose(t, '#ofcKind', 'offside');
    await choose(t, '#ofcAns', '0');
    await t.say('Type what to ask, and why. The reason shows after they answer.');
    await t.type('#ofcQ', 'Did Blue 2 go too early?');
    await t.type('#ofcWhy', 'Both skates were in before the puck.');
    await t.tap('#modal [data-act=ofSaveCall]', { after: 0.6 });
    await closeDrawer(t);
    await t.say('Tap Play to try it.');
    await t.tap('#btnPlay', { after: 0.1 });
    await untilAsked(t);
    await t.hold(0.6);
    await answer(t, 'Offside');
    await t.hold(1.5);
    await t.say('Questions are saved with your plan. When you share it, you choose if they go along.');
  },
};
