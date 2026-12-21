import { skipSplash } from './_common.mjs';
export default {
  id: 'parent-page', order: 16, group: 'Team and sharing',
  title: 'The parent and team page',
  blurb: 'A read-only page for families with the practices you pick.',
  sports: ['hockey'], shared: true, // app-wide: recorded in hockey, listed in every sport (publish.mjs)
  before: page => page.addInitScript(() => { if (navigator.clipboard) navigator.clipboard.writeText = async s => { window.__copied = s; }; }),
  async run(t) {
    await skipSplash(t);
    await t.say('Families can see what you’re working on. Open the menu, Share, then Parent and player link.');
    await t.menu('share', 'parentLink');
    await t.say('Tick the practices to show. Drill notes and players’ first names are your choice.');
    await t.tap('#modal input[type=checkbox] >> nth=1', { after: 0.4 });
    await t.say('Add a message, like what to bring.');
    await t.type('#modal textarea', 'Full gear by 5:45. Bring a water bottle!');
    await t.say('A team page keeps the same link all season, and needs Sync turned on. A snapshot shows the practices just as they are now. Pick Snapshot.');
    await t.tap('#modal [data-act=pvKind][data-v=live]', { after: 0.8 });
    await t.tap('#modal [data-act=pvKind][data-v=snap]', { after: 0.5 });
    await t.say('Tap Preview to see what families see: your message, each drill’s picture and notes, and Watch it move to play a drill.');
    await t.tap('#modal [data-act=pvPreview]', { after: 1 });
    await t.hold(1.2);
    await t.page.mouse.wheel(0, 300); await t.hold(1.2);
    await t.say('Looks good? Go back, tap Copy link, and send it to your team chat. No account or app needed.');
    await t.tap('[data-act=pvClose]:visible', { after: 0.6 });
    if (await t.page.locator('#modal [data-act=pvGo]:visible').count()) await t.tap('#modal [data-act=pvGo]', { after: 0.8 });
  },
};
