import { skipSplash } from './_common.mjs';
import { officials, keepOrder, openBar, untilAsked, answer, finishQuietly } from './_officials.mjs';
export default {
  ...officials, id: 'of-offside', order: 4,
  title: 'Practice offside calls',
  blurb: 'Early, late, or the tag-up: call it at the blue line.',
  before: keepOrder,
  async run(t) {
    await skipSplash(t);
    await t.say('Now the blue line. Open All plans, tap Make the call, then Offside.');
    await openBar(t);
    await t.js(() => { window.__keepOrder = true; });
    await t.tap('#ofBar [data-act=ohCard][data-v=call]', { after: 0.6 });
    await t.tap('#modal [data-v=ofOffside]', { after: 0.1 });
    await t.say('Watch the skates and the puck together.');
    await untilAsked(t);
    await t.say('Blue 2 was still behind the line when the whole puck crossed it. Onside.');
    await answer(t, 'Onside');
    await t.hold(1);
    await t.tap('#ofCall [data-act=ofNext]', { after: 0.1 });
    await untilAsked(t);
    await t.say('This time both skates were over the line before the puck. Offside.');
    await answer(t, 'Offside');
    await t.hold(1);
    await t.tap('#ofCall [data-act=ofNext]', { after: 0.1 });
    await untilAsked(t);
    await t.say('Some plays ask a second question, like where the face-off goes.');
    await answer(t, 'Offside');
    await t.tap('#ofCall [data-act=ofMore]', { after: 0.5 });
    await answer(t, 'Nearest spot to where the pass started');
    await t.hold(1);
    await t.tap('#ofCall [data-act=ofNext]', { after: 0.1 });
    await t.say('Read the age group first. High school has the tag-up. 12U does not.');
    await untilAsked(t);
    await t.hold(0.6);
    await answer(t, 'Arm down: play on');
    await t.hold(1.2);
    await finishRest(t);
    await t.say('The plays come in a new order every time, with a score at the end.');
    await t.tap('#ofCall [data-act=ofNext]', { after: 0.6 });
    await t.hold(1.5);
  },
};
async function finishRest(t) { await t.tap('#ofCall [data-act=ofNext]', { after: 0.2 }); await finishQuietly(t); }
