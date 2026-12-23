// Shared bits for tutorial scripts (files starting with _ are not tutorials).
export const SURFACE = { hockey: 'rink', soccer: 'field', football: 'field', basketball: 'court', lacrosse: 'field', baseball: 'field', volleyball: 'court' };
export const words = sport => ({ app: `${sport} planner`, surface: SURFACE[sport] || 'field', one: sport === 'hockey' ? 'skater' : 'player', many: sport === 'hockey' ? 'skaters' : 'players',
  ball: sport === 'hockey' ? 'puck' : 'ball', at: sport === 'hockey' ? 'At the rink' : sport === 'basketball' || sport === 'volleyball' ? 'At the gym' : 'At the field', far: sport === 'hockey' ? 'the ice' : 'across the ' + (SURFACE[sport] || 'field') });
// tap the opening logo screen if the sport has one
export async function start(t) {
  if (await t.page.locator('#splash').count()) { await t.hold(0.6); await t.tap('#splash', { after: 0.6 }); }
}
// skip the logo screen without showing it (for tutorials that start mid-app)
// (football opens on its Playbook tab: tutorials start on the practice plans, like the other sports)
export async function skipSplash(t) {
  await t.js(() => { document.querySelector('#splash')?.remove();
    if (G.plan && G.plan.book) { const p = G.db.plans.find(x => !x.book); if (p) { G.plan = p; G.drill = p.drills[0]; resetEditor(); renderAll(); } } });
}
// iPhone: the plans drawer holds the plan and drill lists
export async function openDrawer(t) { if (t.phone && !(await t.js(() => document.querySelector('#drawer').classList.contains('open')))) await t.tap('[data-act=drawerOpen]', { after: 0.5 }); }
// The Plans panel shows one screen at a time: plans, plan (your practice) or drill (sidebar.js).
export async function toDrill(t) {   // › on the open drill's row
  await openDrawer(t);
  if (await t.js(() => document.querySelector('#drawer').dataset.scr) === 'plan') await t.tap('#drillList .ditem.on .goin', { after: 0.6 });
}
export async function toPlans(t) {   // ‹ back, as far as All plans
  await openDrawer(t);
  for (let i = 0; i < 2 && await t.page.locator('#sideNav .bk:visible').count(); i++) await t.tap('#sideNav .bk', { after: 0.5 });
}
// unfold a row on the drill's screen: cap, setup, team or more
export async function openRow(t, k) { if (!(await t.js(k => document.querySelector(`#drawer [data-row="${k}"]`).open, k))) await t.tap(`#drawer [data-row="${k}"] summary`, { after: 0.5 }); }
// ＋ Add a drill, then one of its choices: library or addDrill
export async function addMenu(t, act) { await openDrawer(t); await t.tap('#addDrillBox summary', { after: 0.6 }); await t.tap(`#addDrillBox [data-act=${act}]`, { after: 0.8 }); }
export async function closeDrawer(t) {
  if (!t.phone) return;
  const p = await t.js(() => { const d = document.querySelector('#drawer').getBoundingClientRect(); return { x: (d.right + innerWidth) / 2, y: innerHeight / 2 }; });
  await t.tap(p, { after: 0.5 });
}
// a ready-made drill (no drawing shown), for tutorials about other things: F1 carries, F2 skates, pass, shot
export async function quickDrill(t, name = 'Breakout pass', minutes = 10) {
  await t.js(([name, minutes]) => {
    const d = blankDrill(name); d.minutes = minutes; d.view = 'half';
    const o = (type, x, y, extra = {}) => ({ id: uid(), type, x, y, ...extra });
    const L = (kind, pts, step, color = '#111827') => ({ id: uid(), kind, color, step, stop: false, actor: null, points: pts.map(([x, y]) => ({ x, y })) });
    d.objects = [o('player', 128, 24, { role: 'F', num: 1, team: 'A' }), o('player', 128, 62, { role: 'F', num: 2, team: 'A' }), o('player', 185.5, 42.5, { role: 'G', num: 1, team: 'B' }), o('puck', 130.5, 25)];
    d.lines = [L('carry', [[128, 24], [148, 20], [164, 28]], 1), L('skate', [[128, 62], [150, 66], [168, 58]], 1, '#2563eb'), L('pass', [[164, 28], [168, 58]], 2), L('shot', [[168, 58], [188.5, 44.5]], 3)];
    d.notes = 'F1 carries wide, F2 drives the middle.\nPass across, shoot far side.';
    G.plan.drills.push(d); openDrill(d.id);
  }, [name, minutes]);
}
// a new drill with these objects and no lines (hockey feet), opened and ready
export async function setupDrill(t, name, objs, view = 'half', lines = []) {
  await t.js(([name, objs, view, lines]) => {
    const d = blankDrill(name); d.minutes = 10; d.view = view;
    d.objects = objs.map(([type, x, y, extra]) => ({ id: uid(), type, x, y, ...(extra || {}) }));
    d.lines = lines.map(([kind, pts, step, color]) => ({ id: uid(), kind, color: color || '#111827', step, stop: false, actor: null, points: pts.map(([x, y]) => ({ x, y })) }));
    G.plan.drills.push(d); openDrill(d.id); G.tool = 'select'; refresh();
  }, [name, objs, view, lines]);
}
export const RUSH = [['player', 128, 24, { role: 'F', num: 1, team: 'A' }], ['player', 128, 62, { role: 'F', num: 2, team: 'A' }], ['player', 185.5, 42.5, { role: 'G', num: 1, team: 'B' }], ['puck', 130.5, 25]];
// 🗑 Delete for the selected item: on the bar on wide screens, under ⋯ More on phones
export async function deleteSel(t) {
  if (await t.page.locator('#ctx [data-act=del]:visible').count()) return t.tap('#ctx [data-act=del]', { after: 0.5 });
  await t.tap('#ctx [data-act=ctxPop][data-v=more]', { after: 0.4 });
  await t.tap('#ctxPop [data-act=del]', { after: 0.5 });
}
export const RUSH_LINES1 = [['carry', [[128, 24], [148, 20], [164, 28]], 1], ['skate', [[128, 62], [150, 66], [168, 58]], 1, '#2563eb']];
export const RUSH_LINES = [...RUSH_LINES1, ['pass', [[164, 28], [168, 58]], 2], ['shot', [[168, 58], [188.5, 44.5]], 3]];
// set the step for the next line with the − / + on the bar (taps until the bar shows Step n)
export async function setStep(t, n) {
  for (let i = 0; i < 6; i++) {
    const cur = await t.js(() => +((document.querySelector('#ctx .stepper span') || {}).textContent || '').replace(/\D/g, ''));
    if (cur === n) return;
    await t.tap(`#ctx [data-act=${cur < n ? 'stepInc' : 'stepDec'}]`, { after: 0.3 });
  }
}
// ⚙︎ Settings, then a tab (phones reach Settings from the ⋯ menu)
export async function openSettings(t, tab) {
  if (await t.page.locator('#btnSettings:visible').count()) await t.tap('#btnSettings', { after: 0.5 });
  else { await t.tap('#btnMore', { after: 0.4 }); await t.tap('#menu [data-act=settings]', { after: 0.5 }); }
  if (tab) await t.tap(`#modal [data-act=stab][data-v=${tab}]`, { after: 0.5 });
}
export async function closeModal(t) {
  for (const sel of ['#modal button:text-is("Done"):visible', '#modal [data-act=closeModal]:visible'])
    if (await t.page.locator(sel).count()) return t.tap(sel, { after: 0.5 });
}
export async function playToEnd(t, max = 15) {
  await t.tap('#btnPlay', { after: 0.1 });
  for (let i = 0; i < 30 * max && !(await t.js(() => window.A && A.done)); i++) await t.frame();
}
export async function openSample(t, n = 1) { await t.js(n => { openDrill(plan.drills[n].id); }, n); }
// first page of a PDF as a PNG (poppler's pdftoppm)
import { execFileSync } from 'node:child_process';
export function pdfPage(pdf, dpi = 70) { execFileSync('pdftoppm', ['-png', '-r', String(dpi), '-f', '1', '-l', '1', '-singlefile', pdf, pdf + '.p1']); return pdf + '.p1.png'; }
// pick an option in a <select> (the phone's own picker isn't filmed, so the dot taps it and the value changes)
export async function choose(t, sel, value) {
  const p = await t.at(sel); await t.glide(p.x, p.y, 0.35);
  await t.page.locator(sel).first().selectOption(value); await t.wait(0.4);
}
