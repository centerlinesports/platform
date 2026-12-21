import { skipSplash } from './_common.mjs';
export default {
  id: 'share', order: 15, group: 'Team and sharing',
  title: 'Share a drill or a whole plan',
  blurb: 'Send a link: it opens and plays in any browser, no account.',
  sports: ['hockey', 'soccer', 'football', 'basketball', 'lacrosse', 'baseball', 'volleyball'],
  before: page => page.addInitScript(() => { if (navigator.clipboard) navigator.clipboard.writeText = async s => { window.__copied = s; }; }),
  async run(t) {
    await skipSplash(t);
    await t.say('Send your practice to another coach with a link. Open the menu, then Share.');
    await t.menu('share');
    await t.say('Share plan link sends the whole practice. Share drill link sends just this drill.');
    await t.tap('#menu [data-act=sharePlan]:visible, #menuFly [data-act=sharePlan]:visible', { after: 0.6 });
    await t.say('Tap Copy link, and paste it in a text or an email. It holds the drills and notes, never your players’ names.');
    await t.tap('#modal [data-act=copyShare]', { after: 0.8 });
    const url = await t.js(() => window.__copied); if (process.env.DEBUG) console.log('  share url:', String(url).slice(0, 90));
    await t.tap('#modal [data-act=closeModal]', { after: 0.3 });
    await t.say('This is what the other coach sees: a preview of every drill. They tap Open and play.');
    await t.goto(url);
    await t.until(() => document.querySelector('#modal [data-act=sharedPlanOpen]'), 10);
    await t.hold(1.5);
    await t.tap('#modal [data-act=sharedPlanOpen]', { after: 0.3 });
    await t.until(() => document.querySelector('[data-act=sharedPlanKeep]'), 10);
    for (let i = 0; i < 30 * 8 && !(await t.js(() => window.A && A.done)); i++) await t.frame();
    await t.say('They tap Keep plan, and it is theirs to change. Got a link someone sent you? Share, then Open a shared link.');
    await t.tap('[data-act=sharedPlanKeep]:visible', { after: 0.8 });
  },
};
