import { skipSplash } from './_common.mjs';
import { officials, keepOrder, openBar, showPlan } from './_officials.mjs';
export default {
  ...officials, id: 'of-show', order: 5,
  title: 'Show me the call',
  blurb: 'Tap the face-off spot yourself, or watch the officials make the call in 3D.',
  before: keepOrder,
  async run(t) {
    await skipSplash(t);
    const plan = async id => { await openBar(t); await t.tap('#drawer [data-act=newPlanMenu]', { after: 0.6 }); await showPlan(t, id); await t.scrollTo(`#modal [data-act=ofPlan][data-v=${id}]`, 0.8); await t.js(() => { window.__keepOrder = true; }); await t.tap(`#modal [data-act=ofPlan][data-v=${id}]`, { after: 0.1 }); };
    await t.say('There are two ways to use a play. The first is Make the call. Here is one about face-off spots.');
    await plan('ofSpots');
    await until(t, () => !!document.querySelector('#ofCall .oftap'));
    await t.say('Some questions are answered on the rink. Tap the spot where the face-off goes.');
    { const s = await t.js(() => OFQ.cur.c.spot[0]); await t.tap(await t.world(s[0], s[1]), { after: 1.5 }); }
    await t.say('The second way is Show me the call. Now the officials do it, in 3D.');
    await openBar(t);
    await t.tap('#planList .pitem.on', { after: 0.6 });
    await t.tap('#ofModeBox [data-act=ofMode][data-v=show]', { after: 0.1 });
    await loaded(t);
    await untilEnd(t);
    await t.say('You see the whistle, the signal, and the face-off spot, with the reason underneath.');
    await t.hold(0.8);
    await t.say('On a penalty, the referee skates to the penalty bench to report it, and with the sound on, you hear it too.');
    await plan('ofPens');
    await loaded(t);
    await untilEnd(t);
    await t.hold(1);
    await t.say('Tap Flat for the view from above. Then switch back to Make the call, and try it yourself.');
    await t.tap('#ofCall [data-act=ofView][data-v=flat]', { after: 1.2 });
    await t.tap('#ofCall [data-act=ofMode][data-v=ask]', { after: 1.5 });
  },
};
async function until(t, f, max = 60) { for (let i = 0; i < 30 * max; i++) { if (await t.js(f)) return; await t.frame(); } throw new Error('waited too long: ' + f); }
const untilEnd = t => until(t, () => !!document.querySelector('#ofCall [data-act=ofNext], #ofCall [data-act=ofDone]'));
// the 3D officials load in real time: wait for them without filming the wait
async function loaded(t) {
  // one 3D picture per video frame, not two: drawing them without a graphics card is slow
  await t.js(() => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 33); window.cancelAnimationFrame = clearTimeout; });
  for (let i = 0; i < 500; i++) { if (await t.js(() => !!OFW.s && !OFW.s.gate)) return; await t.page.clock.runFor(20); await new Promise(r => setTimeout(r, 60)); }
  throw new Error('the 3D officials never loaded');
}
