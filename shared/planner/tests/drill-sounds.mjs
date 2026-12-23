// 🔊 Drill sounds (shared/planner/sound.js) in every sport but hockey, which has its own longer test.
// Called from each sport's smoke test with an open app page. Plays a real drill, makes every sound once,
// and checks the sounds picked for small made-up drills. Hears nothing: it counts what would play.
const CASES = {
  basketball: { start: 'refTweet', end: 'buzzer', drills: [
    { o: [['player', 150, 50], ['player', 170, 30]], l: [['pass', [[150, 50], [170, 30]], 1], ['shot', [[170, 30], [188.8, 53.2]], 2]], want: [/^chestPass handsCatch$/, /^shotRelease swishB$/] },
    { o: [['player', 150, 50], ['player', 170, 30]], cap: { 1: 'Bounce pass to the wing' }, l: [['pass', [[150, 50], [170, 30]], 1], ['shot', [[170, 30], [180, 58]], 2]], want: [/^chestPass dribble handsCatch$/, /^shotRelease rim$/] },
    { o: [['player', 120, 20]], l: [['carry', [[120, 20], [150, 20], [150, 60]], 1], ['shot', [[150, 60], [191.6, 53.2]], 2]], want: [/dribble/, /^shotRelease bankB$/] },
    { o: [['player', 120, 20]], l: [['skate', [[120, 20], [120, 60]], 1, { stop: true }]], want: [/^squeakStop$/] }] },
  lacrosse: { start: 'refTweet', end: 'twoTweets', drills: [
    { o: [['player', 120, 54, 'M', 'A'], ['player', 135, 56, 'D', 'B'], ['player', 170, 54.5, 'G', 'B']], l: [['dodge', [[120, 54], [150, 54]], 1], ['shot', [[150, 54], [172.7, 54.5]], 2]], want: [/cradle.*check/, /^shotL save(Stick|Body)L$/] },
    { o: [['player', 150, 54, 'A', 'A']], l: [['ground', [[140, 40], [150, 54]], 1], ['shot', [[150, 54], [172.7, 54.5]], 2], ['shot', [[150, 54], [172.7, 56.4]], 3]], want: [/^scoop$/, /^shotL netL$/, /^shotL postL$/] }] },
  baseball: { start: 'playBall', end: 'twoTweets', drills: [
    { o: [['player', 100, 154, 'P', 'A'], ['player', 100, 183, 'C', 'A'], ['player', 97, 180, 'B', 'B'], ['player', 85, 130, 'SS', 'A'], ['player', 126, 152, '1B', 'A']],
      l: [['pitch', [[100, 154], [100, 180]], 1], ['grounder', [[100, 180], [85, 130]], 2], ['pass', [[85, 130], [126, 152]], 3], ['skate', [[97, 180], [127, 153]], 3]], want: [/^throwB$/, /^batMetal grounder mitt$/, /throwB.*out/] },
    { o: [['player', 100, 142, 'R', 'B']], l: [['slide', [[90, 142], [73, 153]], 1]], want: [/^slide safe$/] }] },
  volleyball: { start: 'refTweet', end: 'twoTweets', drills: [
    { o: [['player', 180, 54, 'S', 'A'], ['player', 40, 54, 'L', 'B']], l: [['serve', [[180, 54], [40, 54]], 1], ['pass', [[40, 54], [94, 50]], 2], ['set', [[94, 50], [94, 20]], 3], ['shot', [[94, 20], [150, 30]], 4]], want: [/^serveV$/, /^bump$/, /^setV$/, /^spike floorV$/] },
    { o: [['player', 92, 50, 'OH', 'B'], ['player', 104, 50, 'MB', 'A']], l: [['shot', [[92, 50], [150, 50]], 1], ['serve', [[180, 54], [100.5, 54]], 2]], want: [/^spike blockV floorV$/, /^serveV netV$/] }] },
  soccer: { start: 'peaTrill', end: 'twoTweets', drills: [
    { o: [['player', 150, 60, 'M', 'A'], ['player', 170, 60, 'F', 'A']], l: [['pass', [[150, 60], [170, 60]], 1], ['shot', [[170, 60], [200, 64]], 2], ['shot', [[140, 60], [200, 71.7]], 3]], want: [/^sideFoot trap$/, /^kick goalS$/, /^driven postS$/] }] },
  football: { start: 'hut', end: 'longBlast', drills: [
    { o: [['player', 100, 44, 'RB', 'A'], ['player', 130, 44, 'LB', 'B']], l: [['carry', [[100, 44], [127, 44]], 1], ['shot', [[140, 44], [200, 50.9]], 2]], want: [/stepTurf.*tackle/, /^boot doink$/] }] },
};
export async function drillSounds(p, ok, sport) {
  const C = CASES[sport];
  const r = await p.evaluate(async ([C]) => {
    const log = [], bad = [], orig = {}; for (const k of Object.keys(SOUNDS)) { const f = orig[k] = SOUNDS[k]; SOUNDS[k] = t => { log.push(k); return f(t); }; }
    const off = !settings.sound && !!document.querySelector('#btnSound'); animReset(); openDrill(plan.drills[0].id);
    document.querySelector('#btnSound').click(); const on = settings.sound; await new Promise(r => setTimeout(r, 150)); log.length = 0;
    settings.lines = settings.lines === 'beach' ? 'indoor' : settings.lines;
    for (const k of Object.keys(orig)) { try { orig[k]((audioCtx ? audioCtx.currentTime : 0) + 0.01); } catch (e) { bad.push(k + ': ' + e.message); } }
    const keep = drill, picks = [];
    const make = (c, i) => ({ id: uid(), name: 'Sounds ' + i, minutes: 5, notes: '', objects: c.o.map(([type, x, y, role = '', team = 'A']) => ({ id: uid(), type, x, y, role, team })),
      lines: c.l.map(([kind, pts, step, ex = {}]) => ({ id: uid(), kind, color: '#111827', step, stop: false, actor: null, points: pts.map(([x, y]) => ({ x, y })), ...ex })), captions: c.cap || {} });
    for (const [i, c] of C.drills.entries()) { drill = normDrill(make(c, i)); A = null; animInit(); picks.push(A.steps.map((st, j) => stepEvents(A.steps, j).map(e => e.name).join(' '))); A = null; }
    drill = keep; log.length = 0; speedMul = 4; animPlay(); const t0 = performance.now();
    await new Promise(r => { const c = () => (A && A.done) || performance.now() - t0 > 20000 ? r() : setTimeout(c, 50); c(); });
    const run = log.slice(); animReset(); speedMul = 1; openSettings('play'); const board = [...document.querySelectorAll('.sndboard li')].length, cats = document.querySelectorAll('.sndcats label').length;
    const blank = [...document.querySelectorAll('.sndcats label')].some(x => /undefined/.test(x.textContent)); document.querySelector('#btnSound') && closeModal();
    settings.sound = false; saveSettings(); Object.assign(SOUNDS, orig); return { off, on, bad, picks, run, board, cats, blank };
  }, [{ drills: C.drills.map(({ o, l, cap }) => ({ o, l, cap })) }]);
  ok(r.off && r.on, 'sounds start off and 🔊 turns them on'); ok(!r.bad.length, 'every sound can be made: ' + r.bad.join('; '));
  C.drills.forEach((c, i) => c.want.forEach((w, j) => ok(w.test(r.picks[i][j]), `drill ${i + 1} step ${j + 1}: ${r.picks[i][j]} should match ${w}`)));
  if (!['hut', 'playBall'].includes(C.start)) ok(r.run[0] === C.start, 'starts with ' + C.start + ': ' + r.run.join(' '));
  ok(r.run.at(-1) === C.end, 'ends with ' + C.end + ': ' + r.run.join(' ')); ok(r.board > 7 && r.cats > 2 && !r.blank, 'sound board and groups in Settings');
}
