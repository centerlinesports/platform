// Shared bits for tutorial scripts (files starting with _ are not tutorials).
export const SURFACE = { hockey: 'rink', soccer: 'field', football: 'field', basketball: 'court', lacrosse: 'field', baseball: 'field', volleyball: 'court' };
export const words = sport => ({ app: `${sport} planner`, surface: SURFACE[sport] || 'field', one: sport === 'hockey' ? 'skater' : 'player', many: sport === 'hockey' ? 'skaters' : 'players' });
// tap the opening logo screen if the sport has one
export async function start(t) {
  if (await t.page.locator('#splash').count()) { await t.hold(0.6); await t.tap('#splash', { after: 0.6 }); }
}
// skip the logo screen without showing it (for tutorials that start mid-app)
export async function skipSplash(t) { await t.js(() => document.querySelector('#splash')?.remove()); }
// iPhone: the plans drawer holds the plan and drill lists
export async function openDrawer(t) { if (t.phone) await t.tap('[data-act=drawerOpen]', { after: 0.5 }); }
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
