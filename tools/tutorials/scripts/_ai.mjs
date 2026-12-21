// A stand-in for the AI service, so the ✨ AI tutorials can be recorded with no key and no cost.
// The app sends its normal request to api.anthropic.com; Playwright answers it here with a
// ready-made drill, plan or season in the same JSON the real AI returns. The video says it
// is a demo of the flow; a coach's own key gives real answers.
const P = (id, role, num, team, x, y) => ({ id, type: 'player', role, num, team, x, y });
const L = (kind, points, step, by, to, extra = {}) => ({ kind, points, step, by, to, ...extra });
// a few hockey drills (feet, 200 × 85 rink), picked by name or by turn
const DRILLS = [
  { name: '2-on-1 rush', minutes: 12, view: 'half', notes: 'F1 carries wide, F2 drives the middle.\nD1 takes away the pass.\nShoot far side.',
    objects: [P('f1', 'F', 1, 'A', 128, 24), P('f2', 'F', 2, 'A', 128, 62), P('d1', 'D', 1, 'B', 152, 42), P('g1', 'G', 1, 'B', 185.5, 42.5), { id: 'pk', type: 'puck', x: 130, y: 25 }],
    lines: [L('carry', [[128, 24], [148, 20], [164, 27]], 1, 'f1'), L('skate', [[128, 62], [150, 66], [167, 59]], 1, 'f2'), L('back', [[152, 42], [170, 44]], 1, 'd1', null, { end: 'stop' }), L('pass', [[164, 27], [167, 59]], 2, 'f1', 'f2'), L('shot', [[167, 59], [188.5, 44.5]], 3, 'f2')],
    captions: { 1: 'Attack with speed, wide and middle', 2: 'Pass across, tape to tape', 3: 'Shoot far side' } },
  { name: 'Breakout to the wing', minutes: 10, view: 'half', notes: 'D retrieves behind the net, wheels, passes up the wall.\nWinger posts up at the hash marks.',
    objects: [P('d1', 'D', 1, 'A', 175, 40), P('w1', 'F', 1, 'A', 160, 10), P('c1', 'F', 2, 'A', 150, 50), { id: 'pk', type: 'puck', x: 194, y: 42 }],
    lines: [L('skate', [[175, 40], [192, 46], [190, 60], [178, 70]], 1, 'd1'), L('skate', [[160, 10], [168, 8]], 1, 'w1', null, { end: 'stop' }), L('pass', [[178, 70], [168, 8]], 2, 'd1', 'w1'), L('carry', [[168, 8], [140, 12], [118, 20]], 3, 'w1'), L('skate', [[150, 50], [130, 40], [112, 38]], 3, 'c1')],
    captions: { 1: 'D wheels, winger posts up', 2: 'Hard pass up the wall', 3: 'Wing carries, center supports' } },
  { name: 'Figure-8 edges', minutes: 8, view: 'half', notes: 'Figure-8 around the two circles.\nKnees bent, lean on the edges.',
    objects: [P('a', 'F', 1, 'A', 160, 42), P('b', 'F', 2, 'A', 150, 46), { id: 'c1', type: 'cone', x: 169, y: 20.5 }, { id: 'c2', type: 'cone', x: 169, y: 64.5 }],
    lines: [L('skate', [[160, 42.5], [154, 30], [160, 10], [178, 8], [184, 22], [169, 42.5], [154, 60], [160, 76], [178, 77], [184, 63], [171, 44]], 1, 'a')], captions: {} },
  { name: 'Cross-ice 3-on-3', minutes: 12, view: 'zone', notes: 'Small nets, quick shifts.\nSupport the puck, move after you pass.',
    objects: [P('a1', 'F', 1, 'A', 150, 25), P('a2', 'F', 2, 'A', 160, 55), P('b1', 'F', 1, 'B', 170, 35), P('b2', 'F', 2, 'B', 140, 60), { id: 'n1', type: 'net', x: 130, y: 42.5 }, { id: 'n2', type: 'net', x: 196, y: 42.5, rot: 180 }, { id: 'pk', type: 'puck', x: 152, y: 27 }],
    lines: [L('carry', [[150, 25], [162, 22]], 1, 'a1'), L('pass', [[162, 22], [160, 55]], 2, 'a1', 'a2'), L('shot', [[160, 55], [195, 43]], 3, 'a2')], captions: { 1: 'Protect the puck', 2: 'Find the open player', 3: 'Shoot quick' } },
];
const reply = obj => ({ id: 'msg_demo', type: 'message', role: 'assistant', model: 'demo', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(obj) }] });

// installs the stand-in; opts.queue = drills to answer next (in order), else it picks by name or turn
export async function mockAI(page, opts = {}) {
  let n = 0;
  await page.addInitScript(() => {
    for (const k of Object.keys(localStorage)) if (/\.ai\.v1$/.test(k)) return;
    localStorage.setItem((window.__aiKeyName || 'hockeyPlanner') + '.ai.v1', JSON.stringify({ provider: 'claude', keys: { claude: 'sk-ant-demo-key' }, models: {} }));
  });
  await page.route('https://api.anthropic.com/**', async route => {
    const body = route.request().postData() || '', j = JSON.parse(body || '{}');
    const msg = JSON.stringify(j.messages || ''), sys = JSON.stringify(j.system || '');
    let out;
    if (/Plan this practice/.test(msg)) out = { name: 'Tuesday U12 practice', drills: [['Figure-8 edges', 8], ['Breakout to the wing', 12], ['2-on-1 rush', 14], ['Cross-ice 3-on-3', 12]].map(([name, minutes]) => ({ name, minutes, notes: '', draw: name, view: 'half' })) };
    else if (/whole [a-z]+ season/.test(sys)) out = { name: 'U12 fall season', arc: 'Skating and puck control first, then passing and breakouts, then rushes and game play.',
      practices: Array.from({ length: 12 }, (_, i) => ({ title: ['Edges and puck control', 'Passing basics', 'Breakouts', 'Rushes', 'Small games', 'Defending'][i % 6], focus: 'Week ' + (Math.floor(i / 2) + 1),
        drills: [DRILLS[2], DRILLS[1], DRILLS[0], DRILLS[3]].map((d, k) => ({ name: d.name + (i ? ' ' + (i + 1) + (k ? '' : '') : ''), minutes: d.minutes, what: d.notes })) })) };
    else {
      const want = (msg.match(/Drill name: ([^.\\"]+)/) || [])[1];
      let d = (opts.queue && opts.queue.length && !want ? opts.queue.shift() : null) || DRILLS.find(x => want && want.startsWith(x.name)) || DRILLS[n++ % DRILLS.length];
      if (want) d = { ...d, name: want };
      out = d;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(reply(out)) });
  });
}
export { DRILLS };
