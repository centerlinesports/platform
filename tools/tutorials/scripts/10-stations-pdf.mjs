import { skipSplash, setupDrill, toDrill, openRow, closeDrawer, pdfPage } from './_common.mjs';
const P = (n, x, y, team = 'A') => ['player', x, y, { role: 'F', num: n, team }];
export default {
  id: 'stations-pdf', order: 10, group: 'Planning practice',
  title: 'Stations, printing and PDF',
  blurb: 'Split the ice into stations that rotate, then print the plan or save a PDF.',
  sports: ['hockey'],
  async run(t) {
    await skipSplash(t);
    await setupDrill(t, 'Mite stations', [P(1, 40, 25), P(2, 40, 60), P(3, 95, 30), P(4, 105, 55), P(5, 160, 25), P(6, 160, 60), ['cone', 30, 42.5], ['cone', 50, 42.5], ['cone', 150, 42.5], ['cone', 170, 42.5]], 'full');
    await t.say('Stations split the ice, so small groups work at the same time and rotate.' + (t.phone ? ' Open the menu, tap the arrow on the drill, then Stations and setup.' : ' Tap the arrow on the drill, then Stations and setup.'));
    await toDrill(t); await openRow(t, 'setup');
    await t.say('Tap 3. The rink splits in three, and each station gets a name, a coach and a focus.');
    await t.tap('#stnBox [data-act=stnN][data-v="3"]', { after: 0.6 });
    for (const [i, n] of [[0, 'Edges'], [1, 'Passing'], [2, 'Shooting']]) await t.type(`#stnBox [data-stn="${i}"]`, n);
    await t.say('Set how often the groups rotate. The chart shows who goes where.');
    await t.type('#stnEvery', '4');
    const c = await t.at('#stnChart'); await t.glide(c.x, c.y);
    await closeDrawer(t);
    await t.hold(0.5);
    await t.say('To take the plan on the ice, open the menu, then Download and print. Practice as PDF puts the whole plan on one page.');
    await t.menu('dl');
    const pdf = await t.download('#menu [data-act=planPdf]:visible, #menuFly [data-act=planPdf]:visible', 3);
    await t.say('Here it is: every drill with its picture, minutes and notes. Print it, or send it to your coaches.');
    await t.showImage(pdfPage(pdf), 'Practice as PDF');
    await t.hold(1.5);
    await t.hideImage();
    await t.say('The same menu prints the plan, or saves one drill as a picture or a PDF.');
    await t.menu('dl');
    await t.hold(1);
    await t.page.keyboard.press('Escape');
  },
};
