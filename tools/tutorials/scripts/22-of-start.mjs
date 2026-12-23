import { start, openDrawer } from './_common.mjs';
import { officials, openBar, play, showPlan } from './_officials.mjs';
export default {
  ...officials, id: 'of-start', order: 1,
  title: 'Get started with officiating',
  blurb: 'What is here, a ready-made clinic, and your first drill.',
  async run(t) {
    await t.say('Hockey Officiating is a practice planner for referees and linesmen. Tap to start.');
    await start(t);
    await t.say(t.phone ? 'Open the menu. A one-hour officials clinic is ready for you.' : 'On the left, a one-hour officials clinic is ready for you.');
    await openDrawer(t);
    await t.hold(0.6);
    await t.say('Tap All plans, at the top. This box is for practicing calls: icing, offside, the signals, and a rulebook quiz.');
    await openBar(t);
    for (const s of ['[data-v=ofIcing]', '[data-v=ofOffside]', '[data-act=ofSignals]', '[data-act=rqOpen]']) { const p = await t.at(`#ofBar ${s}`); await t.glide(p.x, p.y, 0.5); await t.hold(0.3); }
    await t.say('Below it are your plans. Tap the clinic to see its drills, then tap a drill. This is goal line movement.');
    await t.tap('#planList .pitem:visible >> nth=0', { after: 0.6 });
    await t.tap('#drillList .ditem:has-text("Goal line movement")', { after: 0.6 });
    if (t.phone && await t.js(() => document.querySelector('#drawer').classList.contains('open'))) await (await import('./_common.mjs')).closeDrawer(t);
    await t.say('On the ice, a referee has orange armbands and an R. A linesman has an L. Tap Play to watch where they skate.');
    await play(t);
    await t.say('For more, go back to All plans and tap plus New plan. There are more than thirty ready-made plans. Practices are drills for the ice, and By USA Hockey manual has the ones that follow USA Hockey’s manuals.');
    await openBar(t);
    await t.tap('#drawer [data-act=newPlanMenu]', { after: 1 });
    await t.hold(0.8);
    await t.say('The rest are plays to call: icing, face-off spots, goals, penalties, and more.');
    await showPlan(t, 'ofIcing');
    await t.scrollTo('#modal [data-v=ofIcing]', 1.2);
    await t.hold(1.2);
    await t.tap('#modal [data-act=closeModal]', { after: 0.4 });
  },
};
