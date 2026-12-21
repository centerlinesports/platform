import { skipSplash, openDrawer, closeDrawer } from './_common.mjs';
export default {
  id: 'practice-plan', order: 9, group: 'Planning practice',
  title: 'Build a practice plan',
  blurb: 'Start a plan, add drills from the library, set minutes and the order.',
  sports: ['hockey', 'soccer', 'football', 'basketball', 'lacrosse', 'baseball', 'volleyball'],
  async run(t) {
    await skipSplash(t);
    await t.say('A practice plan is a list of drills, each with its minutes.' + (t.phone ? ' Open the menu to see your plans.' : ' Your plans are on the left.'));
    await openDrawer(t);
    await t.say('Tap New plan. Start from a blank plan, or a ready-made one for your age group.');
    await t.tap('[data-act=newPlanMenu]', { after: 0.6 });
    await t.tap('#modal [data-act=newFromTpl] >> nth=0', { after: 0.6 });
    await t.say('Give the plan a name, and set the date.');
    await t.type('#pName', 'Tuesday practice');
    const lib = async () => { if (t.phone && !(await t.js(() => document.querySelector('#drawer').classList.contains('open')))) await openDrawer(t); await t.tap('[data-act=library]', { after: 0.8 }); };
    await t.say('Now add drills. Tap Library: it has ready-made drills, and every drill you save.');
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
    await t.say('The drills are in your plan, with the total time at the top. Tap minus or plus to change a drill’s minutes.');
    const mins = t.page.locator('#drawer [data-act=minStep]');
    if (await mins.count()) { await t.tap('#drawer [data-act=minStep] >> nth=1', { after: 0.4 }); await t.tap('#drawer [data-act=minStep] >> nth=1', { after: 0.4 }); }
    await t.say('Drag the dots on the left of a drill to move it up or down. Tap a drill to open it.');
    const rows = await t.js(() => [...document.querySelectorAll('#drawer .drow, #drawer [data-act=openDrill]')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return { x: r.x + 14, y: r.y + r.height / 2 }; }));
    if (rows.length > 2) await t.drag([rows[rows.length - 1], { x: rows[1].x, y: rows[1].y - 4 }], 0.9);
    if (rows.length > 1) await t.tap(rows[1] && { x: rows[1].x + 120, y: rows[1].y }, { after: 0.6 });
    await closeDrawer(t);
    await t.say(`Your plan saves by itself, on this device. ${H ? 'When it’s time to skate' : 'At practice'}, Run practice takes you through it with a timer.`);
  },
};
