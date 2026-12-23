// Shared bits for the 🦓 Hockey Officiating tutorials (22-30). They are recorded at hockey.html?officials
// and listed only there: publish.mjs writes them to hockey/tutorials/officials.json.
export const GROUP = 'Officiating';
export const officials = { sports: ['hockey'], page: 'officials', group: GROUP };
// The call trainer shuffles its plays. Filming needs the same plays every time, so while the page's
// __keepOrder is on, Math.random stays just under 1, which leaves a Fisher-Yates shuffle in order
// (it still changes a little on each call, so new ids stay unique).
// In ＋ New plan, open the section that holds a plan (hockey/src/offpick.js).
export const showPlan = async (t, id) => { const s = await t.js(id => opkSec(OFFICIAL_PLANS.find(x => x.id === id)), id);
  if (await t.js(s => document.querySelector(`#pp-${s}`).lastElementChild.hidden, s)) await t.tap(`#modal [data-act=planFold][data-v=${s}]`, { after: 0.4 }); };
export const keepOrder = page => page.addInitScript(() => {
  let n = 0, s = 7; Math.random = () => window.__keepOrder ? 0.99 + (n++ % 1e5) * 1e-8 : ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
});
export async function openBar(t) { if (t.phone && !(await t.js(() => document.querySelector('#drawer').classList.contains('open')))) await t.tap('[data-act=drawerOpen]', { after: 0.5 }); }
// film until the drill stops and asks
export async function untilAsked(t, max = 20) {
  for (let i = 0; i < 30 * max; i++) { if (await t.js(() => !!document.querySelector('#ofCall:not([hidden]) [data-act=ofAns]'))) return; await t.frame(); }
  throw new Error('the drill never asked for the call');
}
export const answer = (t, text) => t.tap(`#ofCall [data-act=ofAns]:text-is("${text}")`, { after: 0.4 });
// answer the rest of a trainer run correctly without filming, and stop on the last answer card
export async function finishQuietly(t) {
  for (let k = 0; k < 40; k++) {
    for (let i = 0; i < 400 && !(await t.js(() => !!document.querySelector('#ofCall:not([hidden]) [data-act=ofAns]'))); i++) await t.page.clock.runFor(60);
    const last = await t.js(() => { document.querySelector(`#ofCall [data-act=ofAns][data-v="${OFQ.cur.c.ans}"]`).click();
      const b = document.querySelector('#ofCall .pri'); if (b.dataset.act === 'ofNext' && OFQ.run.i === OFQ.run.order.length - 1) return true; b.click(); return false; });
    if (last) return;
  }
  throw new Error('the trainer never ended');
}
// film the drill playing until it ends
export async function play(t, max = 25) {
  await t.tap('#btnPlay', { after: 0.1 });
  for (let i = 0; i < 30 * max && !(await t.js(() => window.A && A.done)); i++) await t.frame();
}
