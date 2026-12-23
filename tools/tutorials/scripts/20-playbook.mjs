import { skipSplash, openDrawer, toPlans, addMenu, closeDrawer, closeModal, playToEnd } from './_common.mjs';
// Game plays live in the Playbook, beside the practice plans. Football opens on it; hockey and the
// other sports have it as the second tab of the Plans panel.
const inDrawer = async (t, sel, after = 0.6) => { await openDrawer(t); await t.tap(`#drawer ${sel}:visible`, { after }); };
export default {
  id: 'playbook', order: 20, group: 'Game day',
  title: 'Your Playbook',
  blurb: 'Keep game plays beside your practices, add ready-made ones, flip them, and practice them as a team period.',
  sports: ['hockey', 'soccer', 'football', 'basketball', 'lacrosse', 'baseball', 'volleyball'],
  async run(t) {
    const sport = t.sport;
    await skipSplash(t);
    const W = sport === 'football' ? 'formation' : 'starting setup';
    await t.say('The Playbook keeps the plays you call in games, beside your practice plans.');
    await toPlans(t);
    await inDrawer(t, '[data-act=pbTab][data-v=book]');
    const pack = await t.js(() => (PLAYBOOK.pack || []).length > 0);
    if (pack) {
      await t.say('Start with the Play pack: ready-made plays, drawn and animated' + (await t.js(() => (PLAYBOOK.books || []).length > 0) ? ', and whole playbooks by age.' : '.'));
      await inDrawer(t, '[data-act=pbNew]');
      await t.tap('#modal [data-act=pbPack]', { after: 0.8 });
    } else await t.say('It comes with a few plays to start from. Tap one to open it.');
    if (await t.page.locator('#modal [data-act=pbPackAdd]').count()) {
      await t.say('Tap Add on any play. It becomes your own copy to change.');
      await t.tap('#modal [data-act=pbPackAdd] >> nth=0', { after: 0.6 });
      await t.tap('#modal [data-act=pbPackAdd] >> nth=0', { after: 0.6 });
      await closeModal(t);
    }
    if (!pack) { await openDrawer(t); await t.tap('#drawer [data-act=pbOpen]:visible >> nth=0', { after: 0.6 }); }
    await closeDrawer(t);
    await t.say('Press Play to watch it run, step by step.');
    await playToEnd(t, 12);
    await t.hold(0.6);
    await t.say(`Your own play: tap Play plus, pick a ${W}, then draw the routes like any drill.`);
    await toPlans(t);
    await inDrawer(t, '[data-act=pbNew]');
    await t.tap('#modal [data-act=pbForm] >> nth=0', { after: 1 });
    await closeDrawer(t);
    await t.hold(0.8);
    await toPlans(t);
    if (await t.page.locator('#drawer [data-act=pbFlip]').count()) {
      await t.say('Need it the other way? Tap the arrow on a play, then Flip. It makes a mirror copy, Right becomes Left.');
      await t.tap('#pbList .goin >> nth=0', { after: 0.7 });
      await t.tap('#drawer [data-act=pbFlip]:visible', { after: 1 });
      await closeDrawer(t);
      await t.hold(0.8);
    }
    await t.say(`Now practice them. Go to your practice, tap Add a drill, then From the Playbook.`);
    await toPlans(t);
    await t.tap('.pbtabs [data-v=prac]', { after: 0.5 });
    await t.tap('#planList .pitem:visible >> nth=0', { after: 0.6 });
    await addMenu(t, 'pbAdd');
    await t.say('Pick plays one at a time, or tap Select all. It shows the time for each rep. They go in as one team period.');
    await t.tap('#pbPick label >> nth=0', { after: 0.5 });
    await t.tap('#pbPickAll', { after: 1 });
    { const p = await t.at('#pbPace'); await t.glide(p.x, p.y, 0.4); await t.hold(1); }
    await t.tap('#modal [data-act=pbAddGo]', { after: 1.2 });
    await t.say('On game day, Print makes a call sheet of every play. Every sport has a Playbook tab, beside Plans.');
    await toPlans(t);
    await inDrawer(t, '[data-act=pbTab][data-v=book]', 0.4);
    await inDrawer(t, '[data-act=pbPrint]', 1);
    await t.hold(1.2);
    await closeModal(t);
  },
};
