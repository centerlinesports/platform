// Where the sport-neutral line and step tutorials put things, as fractions of the drawing area
// (AI_PACK.w × AI_PACK.h): two players, where each one moves, and the goal for the shot (null: no shot).
export const GEO = {
  hockey:     { view: 'half', p1: [0.64, 0.28], p2: [0.64, 0.73], c: [0.8, 0.3], s: [0.84, 0.7], goal: [0.945, 0.5] },
  soccer:     { view: 'half', p1: [0.62, 0.26], p2: [0.62, 0.72], c: [0.80, 0.2], s: [0.86, 0.6], goal: [0.995, 0.5] },
  lacrosse:   { view: 'half', p1: [0.56, 0.26], p2: [0.56, 0.72], c: [0.72, 0.22], s: [0.76, 0.6], goal: [0.855, 0.5] },
  basketball: { view: 'half', p1: [0.62, 0.2], p2: [0.62, 0.8], c: [0.78, 0.14], s: [0.84, 0.66], goal: [0.935, 0.5] },
  football:   { view: 'half', p1: [0.6, 0.62], p2: [0.6, 0.2], c: [0.74, 0.7], s: [0.8, 0.26], goal: null },
  // baseball: infield, a shortstop carries the ball to second, the first baseman runs to the bag, throw to first
  baseball:   { view: 'half', p1: [0.40, 0.627], p2: [0.64, 0.684], c: [0.49, 0.599], s: [0.632, 0.726], goal: null },
  volleyball: { view: 'full', p1: [0.2, 0.3], p2: [0.25, 0.7], c: [0.36, 0.34], s: [0.42, 0.62], goal: [0.78, 0.4], noCarry: true },
};
// a new drill with the two players and a ball at the first one's feet, opened, nothing selected
export async function geoDrill(t, name, lines = []) {
  const g = GEO[t.sport];
  await t.js(([name, g, lines]) => {
    const W = AI_PACK.w, H = AI_PACK.h, P = ([fx, fy]) => ({ x: Math.round(fx * W * 10) / 10, y: Math.round(fy * H * 10) / 10 });
    const d = blankDrill(name); d.minutes = 10; d.view = g.view;
    const a = P(g.p1), b = P(g.p2);
    d.objects = [{ id: uid(), type: 'player', ...a, role: '', num: 1, team: 'A' }, { id: uid(), type: 'player', ...b, role: '', num: 2, team: 'A' }, { id: uid(), type: 'puck', x: a.x + 2.5, y: a.y + 1 }];
    d.lines = lines.map(([kind, pts, step, color]) => ({ id: uid(), kind, color: color || '#111827', step, stop: false, actor: null, points: pts.map(P) }));
    G.plan.drills.push(d); openDrill(d.id); G.tool = 'select'; refresh();
  }, [name, g, lines]);
}
// a point given as fractions, on screen
export const geoAt = (t, [fx, fy]) => t.js(([fx, fy]) => ({ x: fx * AI_PACK.w, y: fy * AI_PACK.h }), [fx, fy]).then(p => t.world(p.x, p.y));
export const kindName = (t, k) => t.js(k => (KIND[k] && KIND[k].label) || k, k);
