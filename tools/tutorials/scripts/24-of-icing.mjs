import { skipSplash } from './_common.mjs';
import { officials, keepOrder, openBar, untilAsked, answer, finishQuietly } from './_officials.mjs';
export default {
  ...officials, id: 'of-icing', order: 3,
  title: 'Practice icing calls',
  blurb: 'Watch the play, make the call, and see why. Scored at the end.',
  before: keepOrder,
  async run(t) {
    await skipSplash(t);
    await t.say('Icing, or no icing? Open All plans, tap Make the call, then Icing.');
    await openBar(t);
    await t.js(() => { window.__keepOrder = true; });
    await t.tap('#ofBar [data-act=ohCard][data-v=call]', { after: 0.6 });
    await t.tap('#modal [data-v=ofIcing]', { after: 0.1 });
    await t.say('Watch the play. It stops when it is time to make the call.');
    await untilAsked(t);
    await t.say('Blue let it go before the red line, and nobody is close. That is icing.');
    await answer(t, 'Icing');
    await t.say('You see if you were right, the reason, the rule number, and the signal. Tap Next play.');
    await t.hold(1);
    await t.tap('#ofCall [data-act=ofNext]', { after: 0.1 });
    await untilAsked(t);
    await t.say('This time Blue had already gained the red line. No icing.');
    await answer(t, 'No icing');
    await t.hold(1.2);
    await t.tap('#ofCall [data-act=ofNext]', { after: 0.1 });
    await untilAsked(t);
    await t.say("Get one wrong, and it tells you why. Here, the puck touched a Red player's stick, so the icing is off.");
    await answer(t, 'Icing');
    await t.hold(1);
    await t.say('Watch again replays it. Then keep going, through the rest of the plays.');
    { const p = await t.at('#ofCall [data-act=ofAgain]'); await t.glide(p.x, p.y, 0.4); await t.hold(0.4); }
    await t.tap('#ofCall [data-act=ofNext]', { after: 0.4 });
    await finishQuietly(t);
    await t.say('At the end you get your score, and the plays you missed. Tap one to see it again, or shuffle and go again.');
    await t.tap('#ofCall [data-act=ofNext]', { after: 0.6 });
    await t.hold(1.5);
  },
};
