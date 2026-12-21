import { skipSplash, words } from './_common.mjs';
export default {
  id: 'run-practice', order: 13, group: 'Planning practice',
  title: 'Run practice, bench mode and review',
  blurb: 'A timer for every drill, big buttons for the bench, then a quick review.',
  sports: ['hockey', 'soccer', 'football', 'basketball', 'lacrosse', 'baseball', 'volleyball'],
  async run(t) {
    await skipSplash(t);
    const w = words(t.sport);
    await t.say((t.phone ? `${w.at}, open the menu, and tap Run practice.` : `${w.at}, tap Run practice.`) + ' It takes you through your plan, one drill at a time.');
    if (!t.phone) await t.tap('#drawer [data-act=runStart]', { after: 0.6 });
    else await t.menu(null, 'runStart');
    await t.say('Tap Start. The timer counts down this drill’s minutes, and beeps when time is up.');
    await t.tap('[data-act=runToggle]', { after: 0.3 });
    await t.hold(3);
    await t.say('Notes shows the coaching points. Next goes to the next drill.');
    await t.tap('[data-act=runNotes]', { after: 1.2 });
    await t.tap('[data-act=runNotes]', { after: 0.3 });
    await t.tap('[data-act=runNext]', { after: 0.8 });
    await t.say(`On the bench, tap Bench for big buttons and a huge timer you can read from ${w.far}. Sun makes it easy to see outdoors.`);
    await t.tap('[data-act=bench]:visible', { after: 0.8 });
    await t.tap('#benchBar [data-act=benchSun]', { after: 1 });
    await t.tap('#benchBar [data-act=benchSun]', { after: 0.6 });
    await t.say('When the last drill is done, tap Finish.');
    await t.page.keyboard.press('Escape'); await t.hold(0.5);
    for (let i = 0; i < 6 && (await t.js(() => !!window.run)); i++) await t.tap('[data-act=runNext]', { after: 0.5 });
    await t.until(() => document.querySelector('#modal [data-act=revSave]'), 5);
    await t.say('Then a quick review: how did it go, and which drills worked? It takes ten seconds.');
    await t.tap('#modal [data-act=revOverall] >> nth=0', { after: 0.3 });
    await t.tap('#modal [data-act=revDrill][data-v=up] >> nth=0', { after: 0.3 });
    await t.tap('#modal [data-act=revDrill][data-v=down] >> nth=1', { after: 0.3 });
    await t.type('#revNext', 'Passing under pressure');
    await t.say('Save it. Your next practice, and AI, use your reviews to plan what comes next.');
    await t.tap('#modal [data-act=revSave]', { after: 0.8 });
    await t.hold(1.5);
    await t.tap('#modal button:has-text("Done")', { after: 0.5 });
  },
};
