import { skipSplash } from './_common.mjs';
import { officials, keepOrder, openBar } from './_officials.mjs';
export default {
  ...officials, id: 'of-signals', order: 8,
  title: 'Signals and the quiz',
  blurb: 'Every signal, given by a real-looking official, and a ten-question quiz.',
  before: keepOrder,
  async run(t) {
    await skipSplash(t);
    await t.say('Open All plans, tap Learn, then Signals.');
    await openBar(t);
    await t.tap('#ofBar [data-act=ohCard][data-v=learn]', { after: 0.6 });
    await t.tap('#modal [data-act=ofSignals]', { after: 0.8 });
    await t.say('Each signal comes with how to do it. The whistle is in the left hand, and the right hand gives the signal.');
    await t.wait(1.5);
    await t.say('The orange arrows follow the hands. Tap Arrows to turn them off, or on.');
    await t.wait(1.5);
    await t.tap('#modal [data-act=sgArrows]', { after: 1.2 });
    await t.tap('#modal [data-act=sgArrows]', { after: 0.5 });
    await t.say('Play and line signals come first. Scroll down for the penalties.');
    await t.scrollTo( '.sgc:has([aria-label^="Tripping"])', 2.5);
    await t.hold(1);
    await t.say('Ready? Tap Quiz me.');
    await t.scrollTo( '[data-act=sgQuiz]', 0.8);
    await t.tap('#modal [data-act=sgQuiz]', { after: 0.6 });
    await t.say('Which signal is this? Tap your answer.');
    await t.hold(1.8);
    await pick(t, true);
    await t.say('It tells you right away, and reminds you how to give it.');
    await t.tap('#modal [data-act=qzNext]', { after: 1.5 });
    await pick(t, false);
    await t.say('Miss one, and it shows you the right one. There are ten questions, then your score.');
    await t.hold(1);
    await t.tap('#modal [data-act=qzNext]', { after: 0.5 });
    for (let i = 2; i < 10; i++) await t.js(() => { document.querySelector(`#modal [data-act=qzPick][data-v="${QZ.s.qs[QZ.s.i].ans}"]`).click(); document.querySelector('#modal [data-act=qzNext]').click(); });
    await t.hold(2);
  },
};
const right = () => QZ.s.qs[QZ.s.i].ans;
// tap the right answer, or the first wrong one
async function pick(t, ok) {
  const id = await t.js(right), sel = ok ? `#modal [data-act=qzPick][data-v="${id}"]` : `#modal [data-act=qzPick]:not([data-v="${id}"])`;
  await t.tap(sel, { after: 0.8 });
}
