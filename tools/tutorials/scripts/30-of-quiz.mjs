import { skipSplash } from './_common.mjs';
import { officials, keepOrder, openBar } from './_officials.mjs';
export default {
  ...officials, id: 'of-quiz', order: 9,
  title: 'The rulebook quiz',
  blurb: 'Ten questions at a time, with the reason and the rule number.',
  before: keepOrder,
  async run(t) {
    await skipSplash(t);
    await t.say('How well do you know the rulebook? Open All plans, tap Learn, then Rulebook quiz.');
    await openBar(t);
    await t.tap('#ofBar [data-act=ohCard][data-v=learn]', { after: 0.6 });
    await t.tap('#modal [data-act=rqOpen]', { after: 0.8 });
    await t.say('Pick one part of the rules, or take questions from all of it.');
    await t.hold(0.8);
    await t.js(() => { window.__keepOrder = true; });
    await t.tap('#modal [data-act=rqGo][data-v="0"]', { after: 0.6 });
    await t.say('Tap your answer, A, B, C or D.');
    await t.hold(1.5);
    await pick(t, true);
    await t.say('You see if you were right, the reason, and the rule number, so you can look it up.');
    await t.hold(0.8);
    await t.tap('#modal [data-act=qzNext]', { after: 1.2 });
    await pick(t, false);
    await t.say('Get one wrong, and the right answer turns green.');
    await t.hold(1);
    await t.tap('#modal [data-act=qzNext]', { after: 0.3 });
    // the rest answered correctly, not filmed
    await t.js(() => { const F = OF_QUIZ.flatMap(p => p[2]); while (!document.querySelector('#modal .rqm')) { const q = F.find(x => x[0] === document.querySelector('#modal .rqq').textContent);
      [...document.querySelectorAll('#modal [data-act=qzPick]')].find(b => b.lastChild.textContent === q[1]).click(); document.querySelector('#modal [data-act=qzNext]').click(); } });
    await t.say('After ten you get your score, and the ones you missed. Take only those again, or go on to another part.');
    await t.hold(2);
  },
};
// tap the right answer, or the first wrong one
async function pick(t, ok) {
  const v = await t.js(ok => { const F = OF_QUIZ.flatMap(p => p[2]), q = F.find(x => x[0] === document.querySelector('#modal .rqq').textContent); return [...document.querySelectorAll('#modal [data-act=qzPick]')].find(b => (b.lastChild.textContent === q[1]) === ok).dataset.v; }, ok);
  await t.tap(`#modal [data-act=qzPick][data-v="${v}"]`, { after: 0.8 });
}
