import { skipSplash, quickDrill, openDrawer, closeDrawer, closeModal } from './_common.mjs';
// The real exchange list (exchange/hockey.json) is empty for now, so the video shows a demo
// list made from the starter drills, under made-up coach names. Sharing is answered here too,
// so nothing reaches the real relay.
const COACHES = [['Coach Sam R.', 'Northside 12U'], ['Coach Lee', 'Lakeview Bantam'], ['Coach Jo M.', ''], ['Coach Pat', 'River City 10U'], ['Coach Ana T.', 'Westfield Girls 14U'], ['', 'Pinecrest Mites']];
export default {
  id: 'exchange', order: 17, group: 'Team and sharing',
  title: 'The drill exchange',
  blurb: 'Copy drills other coaches shared, and share one of yours.',
  sports: ['hockey'],
  async run(t) {
    await skipSplash(t);
    const list = await t.js(C => {
      const ages = ['U8', 'U10', 'U12', 'U14', 'U16+', 'Adult'];
      const drills = STARTER_DRILLS.slice(0, 18).map((e, i) => ({
        id: 'demo' + i, d: packDrill(e.drill), by: C[i % C.length][0], team: C[i % C.length][1],
        ages: e.tags.filter(x => ages.includes(x)), tags: e.tags.filter(x => !ages.includes(x) && !/ice$/.test(x)),
        added: new Date(Date.now() - i * 86400e3 * 2).toISOString().slice(0, 10), pick: i === 4 || i === 12,
      }));
      return { v: 1, sport: 'hockey', api: 'https://drill-exchange.centerlinesportsapp.workers.dev', updated: new Date().toISOString(), drills };
    }, COACHES);
    await t.page.route('**/exchange/hockey.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(list) }));
    await t.page.route('https://drill-exchange.centerlinesportsapp.workers.dev/**', r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, id: 'demo-mine' }) }));
    await t.js(() => { EXS.list = null; EXS.fetched = 0; });

    await t.say('The drill exchange is a shared shelf of drills from other coaches. Copy any of them, free.');
    await openDrawer(t);
    await t.tap('[data-act=library]:visible', { after: 0.6 });
    await t.say('In the Library, tap the Exchange tab.');
    await t.tap('#modal [data-act=exTab][data-v=ex]', { after: 1 });
    await t.until(() => document.querySelectorAll('#exList .exCard').length > 3, 10);
    await t.hold(1);
    await t.say('Search, or pick an age group and a skill. A star marks a coach pick.');
    await t.tap('#exQ', { after: 0.2 });
    await t.type('#exQ', 'pass');
    await t.hold(1.2);
    await t.say('Tap a drill to see it bigger, with its notes and who shared it.');
    await t.tap('#exList .exCard >> nth=0', { after: 1.2 });
    await t.say('Add it to your plan. It becomes your own copy, so change anything you like.');
    await t.tap('#modal [data-act=exAdd]', { after: 1.2 });
    await t.say('To share one of yours, open the drill, then the menu, Share, Share to the exchange.');
    if (await t.js(() => document.querySelector('#drawer').classList.contains('open'))) await closeDrawer(t);
    await t.menu('share', 'exSend');
    await t.wait(0.8);
    await t.say('Pick the ages and skills, add your name if you want, and tick the box that it is yours to share.');
    await t.tap('#exAgesT .tag >> nth=2', { after: 0.3 });
    await t.tap('#exTagsT .tag >> nth=2', { after: 0.3 });
    await t.tap('#exOwn', { after: 0.4 });
    await t.say('Tap Share. It goes live right away. Your plans and players’ names are never shared.');
    await t.tap('#modal [data-act=exSendGo]', { after: 0.3 });
    await t.until(() => /Shared/.test(document.querySelector('#modal h3')?.textContent || ''), 10);
    await t.hold(1.5);
    await closeModal(t);
  },
};
