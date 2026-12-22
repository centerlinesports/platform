import { skipSplash, closeDrawer } from './_common.mjs';
import { officials, openBar } from './_officials.mjs';
export default {
  ...officials, id: 'of-drills', order: 2,
  title: 'Find a drill and run practice',
  blurb: 'The officiating library, one step at a time, and the practice timer.',
  async run(t) {
    await skipSplash(t);
    await t.say('Every officiating drill is in the Library. Open your plans, and tap Library.');
    await openBar(t);
    await t.tap('#drawer [data-act=library]', { after: 0.7 });
    await t.say('Tap a tag to narrow it down. Here are the face-off drills.');
    await t.tap('#libTagRow [data-v="Face-offs"]', { after: 0.8 });
    await t.say('Tap Add to plan, and it goes into the practice you have open.');
    await t.tap('#libList .libitem:has-text("Face-off station") [data-act=libAdd]', { after: 0.8 });
    await closeDrawerIfOpen(t);
    await t.say('Tap Step to go through it one part at a time. The words on each step say what to do.');
    for (let s = 0; s < 4; s++) {
      await t.tap('[data-act=animNext]', { after: 0.2 });
      for (let i = 0; i < 30 * 6 && (await t.js(() => window.A && A.playing)); i++) await t.frame();
      await t.hold(1.6);
    }
    await t.say('On the ice, tap Run practice. Each station gets its own timer.');
    if (t.phone) await t.menu(null, 'runStart'); else await t.tap('#drawer [data-act=runStart]', { after: 0.6 });
    await t.tap('[data-act=runToggle]', { after: 0.3 });
    await t.hold(2.5);
    await t.say('Next goes to the next station. Notes has the teaching points.');
    await t.tap('[data-act=runNext]', { after: 0.8 });
    await t.tap('[data-act=runNotes]', { after: 1.8 });
  },
};
async function closeDrawerIfOpen(t) { if (t.phone && await t.js(() => document.querySelector('#drawer').classList.contains('open'))) await closeDrawer(t); }
