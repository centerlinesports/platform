// Tutorial: Create a drill and play it.
// Every planner shares the same tool ids (player, skate, pass), so one script covers all seven
// sports; words() supplies each sport's own names (rink/field/court, skaters/players, the
// toolbar group labels come from the app itself, so a renamed group is spoken correctly).
const SURFACE = { hockey: 'rink', soccer: 'field', football: 'field', basketball: 'court', lacrosse: 'field', baseball: 'field', volleyball: 'court' };
const PLAYERS = { hockey: ['skater', 'skaters', 'skate'] };

import { addMenu } from './_common.mjs';

export default {
  id: 'create-drill', order: 1, group: 'Getting started',
  title: 'Create a drill and play it',
  blurb: 'Add a drill, place players, draw a skate and a pass, then press Play.',
  sports: ['hockey', 'soccer', 'football', 'basketball', 'lacrosse', 'baseball', 'volleyball'],
  words: sport => {
    const [one, many, move] = PLAYERS[sport] || ['player', 'players', 'go'];
    return { app: `${sport} planner`, surface: SURFACE[sport] || 'field', one, many, move };
  },
  async run(t, w) {
    await t.say(`Here's how to make a new drill, and watch it play, in the ${w.app}.`);
    if (await t.page.locator('#splash').count()) {   // hockey opens on a logo screen: tap to start
      await t.hold(0.9);
      await t.tap('#splash', { after: 0.6 });
    }
    // football opens on its Playbook tab: show the practice plans, where drills live
    if (await t.js(() => !!(G.plan && G.plan.book))) {
      if (t.phone) await t.tap('[data-act=drawerOpen]', { after: 0.5 });
      await t.tap('#drawer [data-act=pbTab][data-v=prac]:visible', { after: 0.5 });
      await t.tap('#planList .pitem >> nth=0', { after: 0.5 });
      if (t.phone) await t.tap(await t.page.evaluate(() => { const d = document.querySelector('#drawer').getBoundingClientRect(); return { x: (d.right + innerWidth) / 2, y: innerHeight / 2 }; }), { after: 0.4 });
    }

    if (t.phone) {
      await t.say('Tap the menu button to open your practice.');
      await t.tap('[data-act=drawerOpen]', { after: 0.5 });
    }
    await t.say('Tap Add a drill, then Draw a new one. A new, empty drill opens.');
    await addMenu(t, 'addDrill');

    await t.say('Give it a name.');
    await t.type('#dName', 'Breakout pass');
    if (t.phone) await t.tap(await t.page.evaluate(() => { const d = document.querySelector('#drawer').getBoundingClientRect(); return { x: (d.right + innerWidth) / 2, y: innerHeight / 2 }; }), { after: 0.5 });

    const p1 = await t.board(0.32, 0.62), p2 = await t.board(0.66, 0.36);
    const s1 = await t.board(0.22, 0.74), s2 = await t.board(0.36, 0.84);
    await t.say(`Tap ${await t.group('player')}, then tap the ${w.surface} twice to place two ${w.many}.`);
    await t.pickTool('player');
    await t.tap(p1, { after: 0.2 }); await t.tap(p2, { after: 0.2 });

    await t.say(`Now tap ${await t.group('skate')}, and drag from the first ${w.one} to show where they ${w.move}.`);
    await t.pickTool('skate');
    await t.drag([p1, s1, s2], 1.1);

    await t.say(`Tap ${await t.group('pass')}. Drag from the end of that line to the other ${w.one} to draw a pass.`);
    await t.pickTool('pass');
    await t.drag([s2, p2], 0.9);
    await t.pickTool('select');

    await t.say('Now tap Play, and watch your drill come to life.');
    await t.tap('#btnPlay', { after: 0.1 });
    for (let i = 0; i < 30 * 15 && !(await t.page.evaluate(() => window.A && A.done)); i++) await t.frame();
    await t.wait(0.5);

    await t.say(`That's it. Your drill saves on this device by itself. Tap Play any time to run it again.`);
  },
};
