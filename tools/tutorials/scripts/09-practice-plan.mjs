import { skipSplash, openDrawer, closeDrawer, toPlans, addMenu } from './_common.mjs';
export default {
  id: 'practice-plan', order: 9, group: 'Planning practice',
  title: 'Build a practice plan',
  blurb: 'Start a plan, add drills from the library, set minutes and the order.',
  sports: ['hockey', 'soccer', 'football', 'basketball', 'lacrosse', 'baseball', 'volleyball'],
  async run(t) {
    await skipSplash(t);
    await t.say('A practice plan is a list of drills, each with its minutes.' + (t.phone ? ' Open the menu, and tap All plans to see them.' : ' Tap All plans to see them.'));
    await toPlans(t);
    await t.say('Tap New plan. Start from a blank plan, or a ready-made one for your age group.');
    await t.tap('[data-act=newPlanMenu]', { after: 0.6 });
    await t.tap('#modal [data-act=newFromTpl] >> nth=0', { after: 0.6 });
    await t.say('Give the plan a name, and set the date.');
    await t.type('#pName', 'Tuesday practice');
    const lib = () => addMenu(t, 'library');
    await t.say('Now tap Add a drill, then From the library. It has ready-made drills, and every drill you save.');
    await lib();
    const H = t.sport === 'hockey';
    const adds = H ? [['Figure-8', 'Search for what you need, like a warm-up, and tap Add to plan.'], ['3-on-2', 'Then a rush drill,'], ['Cross-ice', 'and finish with a small game.']]
      : [[0, 'Search for what you need, or pick from the list, and tap Add to plan.'], [3, 'Then another drill,'], [6, 'and one more.']];
    for (let i = 0; i < adds.length; i++) {
      const [q, line] = adds[i];
      if (i) { await t.say(line); await lib(); } else await t.say(line);
      if (typeof q === 'string') { await t.type('#libQ', q); await t.tap('#modal [data-act=libAdd] >> nth=0', { after: 0.6 }); }
      else { const n = await t.page.locator('#modal [data-act=libAdd]').count(); await t.tap(`#modal [data-act=libAdd] >> nth=${Math.min(q, Math.max(0, n - 1))}`, { after: 0.6 }); }
    }
    await openDrawer(t);
    await t.say('The drills are in your plan, with the total time at the top. Drag the dots on the left of a drill to move it up or down.');
    const g = await t.js(() => [...document.querySelectorAll('#drillList .ditem .grip')].map(e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }));
    if (g.length > 2) await t.drag([g[g.length - 1], { x: g[1].x, y: g[1].y - 6 }], 0.9);
    await t.say('Tap a drill to see it. Tap its arrow to change its minutes and notes.');
    await t.tap('#drillList .ditem >> nth=0', { after: 0.6 });
    await openDrawer(t);
    await t.tap('#drillList .goin >> nth=1', { after: 0.7 });
    await t.tap('#drawer [data-act=minStep] >> nth=1', { after: 0.4 }); await t.tap('#drawer [data-act=minStep] >> nth=1', { after: 0.6 });
    await t.tap('#sideNav .bk', { after: 0.8 });
    await closeDrawer(t);
    await t.say(`Your plan saves by itself, on this device. ${H ? 'When it’s time to skate' : 'At practice'}, Run practice takes you through it with a timer.`);
  },
};
