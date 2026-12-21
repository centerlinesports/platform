import { skipSplash, openDrawer, closeDrawer, closeModal, playToEnd } from './_common.mjs';
// Game plays live in the Playbook, beside the practice plans. Football opens on it; hockey and the
// other sports have it as the second tab of the Plans panel.
const inDrawer = async (t, sel, after = 0.6) => { await openDrawer(t); await t.tap(`#drawer ${sel}:visible`, { after }); };
export default {
  id: 'playbook', order: 20, group: 'Game day',
  title: 'Your Playbook',
  blurb: 'Keep game plays beside your practices, add ready-made ones, flip them and print a call sheet.',
  sports: ['football'],
  async run(t) {
    const sport = t.sport;
    await skipSplash(t);
    const W = sport === 'football' ? 'formation' : 'setup';
    await t.say('The Playbook keeps the plays you call in games, beside your practice plans.');
    await inDrawer(t, '[data-act=pbTab][data-v=book]');
    await t.say('Start with the Play pack: ready-made plays, drawn and animated, and whole playbooks by age.');
    await inDrawer(t, '[data-act=pbNew]');
    if (await t.page.locator('#modal [data-act=pbPack]').count()) await t.tap('#modal [data-act=pbPack]', { after: 0.8 });
    else await t.tap('#modal [data-act=closeModal]', { after: 0.3 });
    if (await t.page.locator('#modal [data-act=pbPackAdd]').count()) {
      await t.say('Tap Add on any play. It becomes your own copy to change.');
      await t.tap('#modal [data-act=pbPackAdd] >> nth=0', { after: 0.6 });
      await t.tap('#modal [data-act=pbPackAdd] >> nth=0', { after: 0.6 });
      await closeModal(t);
    }
    await closeDrawer(t);
    await t.say('Press Play to watch it run, step by step.');
    await playToEnd(t, 12);
    await t.hold(0.6);
    await t.say(`Your own play: tap Play plus, pick a ${W}, then draw the routes like any drill.`);
    await inDrawer(t, '[data-act=pbNew]');
    await t.tap('#modal [data-act=pbForm] >> nth=0', { after: 1 });
    await closeDrawer(t);
    await t.hold(0.8);
    await t.say(`Need it the other way? Flip makes a mirror copy, Right becomes Left.`);
    await openDrawer(t); await t.tap('#drawer [data-act=pbOpen]:visible >> nth=0', { after: 0.6 });
    await t.tap('#drawer [data-act=pbFlip]:visible', { after: 1 });
    await closeDrawer(t);
    await t.hold(0.8);
    await t.say('Add to practice puts your plays into a practice as one team period.');
    await inDrawer(t, '[data-act=pbAdd]', 0.8);
    await t.tap('#modal [data-act=pbAddGo]', { after: 1 });
    await t.say('On game day, Print makes a call sheet of every play. Every sport has a Playbook tab, beside Plans.');
    await inDrawer(t, '[data-act=pbTab][data-v=book]', 0.4);
    await inDrawer(t, '[data-act=pbPrint]', 1);
    await t.hold(1.2);
    await closeModal(t);
  },
};
