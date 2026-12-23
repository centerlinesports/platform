import { start } from './_common.mjs';
export default {
  id: 'level', order: 2, group: 'Getting started',
  title: 'Pick your level: Rookie, Coach or Pro',
  blurb: 'Choose how many tools you see, and change it any time.',
  sports: ['hockey'], shared: true, // app-wide: recorded in hockey, listed in every sport (publish.mjs)
  before: page => page.addInitScript(() => { window.__levelPicker = true; }),
  async run(t) {
    await t.say('The first time you open the planner, it asks how much you want to see.');
    await start(t);
    await t.hold(0.6);
    await t.say('Rookie keeps it simple: draw, play, plan and print.');
    await t.tap('#modal .lvtab:has([value=rookie])', { after: 0.4 });
    await t.say('Coach adds the tools most coaches use, like the roster, stations and the 3D view.');
    await t.tap('#modal .lvtab:has([value=coach])', { after: 0.4 });
    await t.say('Pro shows everything. Tap the one that fits you, then the blue button.');
    await t.tap('#modal .lvtab:has([value=pro])', { after: 0.4 });
    await t.tap('#modal .lvtab:has([value=coach])', { after: 0.5 });
    await t.tap('#modal [data-act=levelOk]', { after: 0.8 });
    await t.say('You can change it any time. Open the menu and tap Level.');
    await t.tap('#btnMore', { after: 0.4 });
    await t.tap('#menu [data-act=levelPick]', { after: 0.6 });
    await t.say("Pick Rookie, and the toolbar gets smaller. Nothing you've made is lost.");
    await t.tap('#modal .lvtab:has([value=rookie])', { after: 0.6 });
    await t.tap('#modal [data-act=levelOk]', { after: 1.2 });
    await t.say("Need something from a higher level just once? In Settings, turn on Show everything for now.");
    if (t.phone) { await t.tap('#btnMore', { after: 0.4 }); await t.tap('#menu [data-act=settings]', { after: 0.6 }); }
    else await t.tap('[data-act=settings]', { after: 0.6 });
    await t.tap('#lvAll', { after: 1 });
  },
};
