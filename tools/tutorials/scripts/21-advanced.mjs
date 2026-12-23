import { skipSplash, toDrill, openRow, closeDrawer, setStep, words } from './_common.mjs';
import { GEO, geoAt, kindName } from './_geo.mjs';
// An advanced drill from start to finish: several players, three steps, timing (start later,
// speed), captions, notes, read aloud, and (hockey) the 3D view. Every sport, from _geo.mjs.
const NAME = { hockey: '3-on-2 rush', soccer: '3 v 2 attack to goal', football: 'Option pitch and pass', basketball: '3-on-2 fast break',
  lacrosse: '3-on-2 fast break', baseball: 'Double play with a backup', volleyball: 'Pass, set and attack' };
const NODEF = { baseball: true, volleyball: true }; // no defenders chasing in these two
export default {
  id: 'advanced', order: 21, group: 'Drawing drills',
  title: 'Build an advanced drill',
  blurb: 'Several players, three steps, timing, captions, notes and read aloud, start to finish.',
  sports: Object.keys(GEO),
  async run(t) {
    await skipSplash(t);
    const sp = t.sport, g = GEO[sp], w = words(sp), def = !NODEF[sp];
    const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
    const a3 = [g.p1[0] - 0.07, (g.p1[1] + g.p2[1]) / 2], m = [(g.c[0] + g.s[0]) / 2 + 0.02, (g.c[1] + g.s[1]) / 2], m2 = g.goal ? [g.goal[0] - 0.08, g.goal[1] + 0.04] : add(m, [0.06, 0]);
    const d1 = add(g.c, [0.05, 0.06]), d2 = add(g.s, [0.03, -0.07]);
    await t.js(([name, g, a3, d1, d2, def]) => {
      const W = AI_PACK.w, H = AI_PACK.h, P = ([fx, fy]) => ({ x: Math.round(fx * W * 10) / 10, y: Math.round(fy * H * 10) / 10 });
      const d = blankDrill(name); d.minutes = 12; d.view = g.view;
      const pl = (p, num, team) => ({ id: uid(), type: 'player', ...P(p), role: '', num, team });
      d.objects = [pl(g.p1, 1, 'A'), pl(g.p2, 2, 'A'), pl(a3, 3, 'A'), ...(def ? [pl(d1, 1, 'B'), pl(d2, 2, 'B')] : []), { id: uid(), type: 'puck', x: P(g.p1).x + 2.5, y: P(g.p1).y + 1 }];
      G.plan.drills.push(d); openDrill(d.id); G.tool = 'select'; refresh();
    }, [NAME[sp], g, a3, d1, d2, def]);
    const A = p => geoAt(t, p), drag = async (pts, sec) => t.drag(await Promise.all(pts.map(A)), sec);
    const K = async k => kindName(t, k);
    await t.say(`Let's build a real drill from start to finish: ${NAME[sp]}. The ${w.many} are placed: three in blue${def ? ', two defenders in red' : ''}.`);

    await t.say(`Step 1: everyone moves at once. ${g.noCarry ? 'Two of them move' : `The first ${w.one} carries the ${w.ball}: pick ${await K('carry')}`}, and the others ${def ? 'run their lanes while the defenders back up' : 'move to their spots'}.`);
    await t.pickTool(g.noCarry ? 'skate' : 'carry');
    await drag([g.p1, add(g.p1, [0.06, -0.01]), g.c], 0.9);
    await t.pickTool('skate');
    await drag([g.p2, add(g.p2, [0.08, 0.01]), g.s], 0.8);
    await drag([a3, add(a3, [0.06, 0]), m], 0.8);
    if (def) { await t.pickTool('back'); await drag([d1, add(d1, [0.04, 0])], 0.5); await drag([d2, add(d2, [0.04, 0])], 0.5); }

    await t.say(`Step 2: tap plus so the next lines are Step 2. The ${w.ball} goes across with ${await K('pass')}, and the third ${w.one} keeps going.`);
    await t.pickTool('pass');
    await setStep(t, 2);
    await drag([g.c, g.s], 0.6);
    await t.pickTool('skate');
    await setStep(t, 2);
    await drag([m, m2], 0.6);

    await t.say(g.goal ? `Step 3: tap plus again, then ${await K('shot')} to finish.` : `Step 3: tap plus again, and pass to the ${w.one} who kept going.`);
    await t.pickTool(g.goal ? 'shot' : 'pass');
    await setStep(t, 3);
    await drag(g.goal ? [g.s, g.goal] : [g.s, m2], 0.6);

    await t.say(`Now timing. Select the third run, open More, and tap plus by Start, so it leaves a second later and arrives with the ${w.ball}.`);
    await t.pickTool('select');
    const run3 = await t.js(() => drill.lines.findIndex(l => l.step === 2 && l.kind === 'skate'));
    await t.tap(await t.onLine(run3, 0.5), { after: 0.4 });
    await t.tap('#ctx [data-act=ctxPop][data-v=more]', { after: 0.4 });
    await t.tap('#ctxPop [data-act=delayInc]', { after: 0.3 });
    await t.tap('#ctxPop [data-act=delayInc]', { after: 0.4 });
    await t.say('Speed makes a line slow, normal or fast. Make this run fast.');
    await t.tap('#ctxPop [data-act=lspeed][data-v="1.5"]', { after: 0.6 });
    await t.tap(await t.board(0.03, 0.97), { after: 0.3 });

    await t.say(t.phone ? 'Open the menu, and tap the arrow on the drill for captions and notes. A caption for each step says what to watch for.' : 'Tap the arrow on the drill for captions and notes. A caption for each step says what to watch for.');
    await toDrill(t); await openRow(t, 'cap');
    const caps = def ? ['Wide lanes, carry with speed', 'Pass as the defender commits', g.goal ? 'Finish fast, follow the shot' : 'Hit the runner in stride']
      : ['Move to your spot early', `${w.ball[0].toUpperCase() + w.ball.slice(1)} on time, to the target`, 'Finish strong'];
    for (let i = 1; i <= 3; i++) await t.type(`#capBox [data-cap="${i}"]`, caps[i - 1]);
    await t.say('Notes hold the setup and coaching points.');
    await t.type('#dNotes', 'Run it from both sides. Add pressure when it gets easy.');
    await closeDrawer(t);

    if (await t.page.locator('#btnVoice:visible').count()) {
      await t.say('Turn on Read on the play bar, and the device reads the notes and each caption out loud while the drill plays.');
      await t.tap('#btnVoice', { after: 0.8 });
    }
    await t.say('Press Play to watch all three steps.');
    await t.tap('#btnPlay', { after: 0.1 });
    for (let i = 0; i < 30 * 16 && !(await t.js(() => window.A && A.done)); i++) await t.frame();
    await t.hold(0.6);
    if (await t.page.locator('[data-act=cam][data-v="3d"]:visible').count()) {
      await t.say('And in 3D, from the stands.');
      await t.tap('[data-act=cam][data-v="3d"]', { after: 1.2 });
      await t.tap('#btnPlay', { after: 0.1 });
      for (let i = 0; i < 30 * 14 && !(await t.js(() => window.A && A.done)); i++) await t.frame();
    }
    await t.say('Done. Save it to your library to use it again, or share it with another coach.');
  },
};
