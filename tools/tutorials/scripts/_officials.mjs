// Shared bits for the 🦓 Hockey Officiating tutorials (22-30). They are recorded at hockey.html?officials
// and listed only there: publish.mjs writes them to hockey/tutorials/officials.json.
import { toPlans } from './_common.mjs';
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
// the officiating box and ＋ New plan are on the All plans screen of the Plans panel
export const openBar = toPlans;
// film until the drill stops and asks
export async function untilAsked(t, max = 20) {
  for (let i = 0; i < 30 * max; i++) { if (await t.js(() => !!document.querySelector('#ofCall:not([hidden]) [data-act=ofAns]'))) return; await t.frame(); }
  throw new Error('the drill never asked for the call');
}
// tap a choice by its words (each button also shows a letter, A or B)
export const answer = async (t, text) => { const v = await t.js(text => OFQ.cur.c.opts.indexOf(text), text);
  if (v < 0) throw new Error('no such choice: ' + text); await t.tap(`#ofCall [data-act=ofAns][data-v="${v}"]`, { after: 0.4 }); };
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
