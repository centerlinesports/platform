import { skipSplash, openDrawer, closeDrawer } from './_common.mjs';
import { mockAI } from './_ai.mjs';
export default {
  id: 'season', order: 12, group: 'Planning practice',
  title: 'Plan a season with AI',
  blurb: 'A whole season of practices, skills spread out, no drill used twice.',
  sports: ['hockey'],
  before: page => mockAI(page),
  async run(t) {
    await skipSplash(t);
    await t.say('AI can plan your whole season at once. Open the menu, AI tools, then Plan a season.');
    await t.menu('ai', 'aiSeasonOpen');
    await t.say('Pick the age group, how many practices, how long each one is, and your practice days.');
    await t.tap('#modal [data-act=aiSeasonPick][data-k=age][data-v=U12]', { after: 0.2 });
    await t.tap('#modal [data-act=aiSeasonPick][data-k=n][data-v="12"]', { after: 0.2 });
    await t.tap('#modal [data-act=aiSeasonPick][data-k=len][data-v="60"]', { after: 0.2 });
    await t.say('Add anything else, like skills to work on, then tap Plan the season.');
    await t.type('#aiText', 'More passing, and teach breakouts before Christmas');
    await t.tap('#aiGo', { after: 0.4 });
    await t.until(() => G.db.plans.filter(p => p.season).length >= 12, 40);
    await t.hold(1);
    await t.say('Twelve practices appear, each with a date and a focus. Practice 1 is drawn right away.');
    await t.until(() => !G.seasonDraw && !G.aiBusy, 60);
    await openDrawer(t);
    await t.hold(1.2);
    await t.say('The season bar shows where you are. Draw the rest now, or one practice at a time as you go.');
    await closeDrawer(t);
    const bar = await t.js(() => { const b = document.querySelector('#notice'); if (!b || !b.offsetParent) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    if (bar) await t.glide(bar.x, bar.y);
    await t.hold(0.8);
    await t.say('After each practice, a quick review tells the next ones what to work on.');
  },
};
