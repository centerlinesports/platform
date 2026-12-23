import { skipSplash, openDrawer } from './_common.mjs';
import { showMap, light, hideMap } from './_panelmap.mjs';
// Each sport's own words. plans: the practice names, in the order of WHEN below (the first is today's);
// star: the plan that gets a star on screen; find: the search, a drill in a few of the plans; map: the picture;
// drills: starter drills (by number) for the first two plans, the ones the video opens, so they fit the plan's name.
const SPORT = {
  hockey: { plans: ['Battle day', 'D-zone coverage', 'Passing under pressure', 'Power play', 'Goalie focus', 'Rushes both ways', 'Edges and stops', 'Shooting', 'Backup plan: half ice', 'Short bench', 'Small games'],
    find: 'cone weave', map: { plans: ['Battle day', 'Power play'], drills: ['Warm-up', 'Breakout', 'Small game'] } },
  soccer: { plans: ['Finishing day', 'Defending', 'Passing under pressure', 'Set pieces', 'Goalkeeper focus', 'Counterattacks', 'First touch', 'Crossing', 'Backup plan: half field', 'Short bench', 'Small games'],
    drills: [[9, 14, 17, 24], [5, 18, 21, 22]], find: 'corner kicks', map: { plans: ['Finishing day', 'Set pieces'], drills: ['Warm-up', 'Rondo', 'Small game'] } },
  football: { plans: ['Install day', 'Run defense', 'Passing under pressure', 'Red zone', 'Special teams', 'Blocking', 'Footwork', 'Tackling', 'Backup plan: half field', 'Short roster', 'Walk-through'],
    drills: [[1, 5, 9, 15], [20, 19, 26, 27]], find: 'route tree', map: { plans: ['Install day', 'Red zone'], drills: ['Warm-up', 'Route tree', 'Team period'] } },
  basketball: { plans: ['Shooting day', 'Team defense', 'Passing under pressure', 'Press break', 'Rebounding', 'Fast breaks', 'Footwork', 'Ball handling', 'Backup plan: half court', 'Short bench', 'Small games'],
    drills: [[6, 7, 9, 8], [11, 12, 14, 19]], find: 'partner passing', map: { plans: ['Shooting day', 'Press break'], drills: ['Warm-up', 'Layups', 'Small game'] } },
  lacrosse: { plans: ['Ground ball day', 'Team defense', 'Passing under pressure', 'Clearing', 'Goalie focus', 'Fast breaks', 'Footwork', 'Shooting', 'Backup plan: half field', 'Short bench', 'Small games'],
    drills: [[3, 4, 5, 12], [15, 16, 21, 14]], find: 'box passing', map: { plans: ['Ground ball day', 'Clearing'], drills: ['Warm-up', 'Ground balls', 'Small game'] } },
  baseball: { plans: ['Hitting day', 'Infield defense', 'Throwing under pressure', 'Base running', 'Pitchers and catchers', 'Outfield', 'Footwork', 'Bunting', 'Backup plan: in the gym', 'Short bench', 'Game situations'],
    drills: [[14, 15, 16, 17], [2, 3, 4, 5]], find: 'double play', map: { plans: ['Hitting day', 'Base running'], drills: ['Warm-up', 'Ground balls', 'Batting practice'] } },
  volleyball: { plans: ['Serving day', 'Team defense', 'Passing under pressure', 'Rotations', 'Setter focus', 'Free balls', 'Footwork', 'Hitting', 'Backup plan: half court', 'Short bench', 'Small games'],
    drills: [[10, 11, 6, 20], [15, 16, 17, 18]], find: 'pepper', map: { plans: ['Serving day', 'Rotations'], drills: ['Warm-up', 'Serve receive', 'Small game'] } },
};
// days from today, start time, starred, first starter drill
const WHEN = [[0, '17:30', 0, 4], [2, '19:00', 0, 9], [5, '18:15', 0, 14], [7, '17:30', 0, 19], [-4, '17:30', 1, 24], [-7, '17:30', 0, 29], [-11, '17:30', 0, 2], [-14, '18:15', 0, 7], [null, '', 1, 12], [null, '', 0, 17], [9, '17:30', 0, 22]];
export default {
  id: 'plans-panel', order: 8.5, group: 'Planning practice',
  title: 'Find your way around plans',
  blurb: 'All plans, your practice, one drill: one screen at a time.',
  sports: Object.keys(SPORT),
  async run(t) {
    const S = SPORT[t.sport], PLANS = WHEN.map((w, i) => [S.plans[i], ...w]);
    await skipSplash(t);
    await t.js(([PLANS, picks]) => {
      const day = k => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
      const all = typeof STARTER_DRILLS !== 'undefined' ? STARTER_DRILLS : STARTER_PACK;
      const pack = all.filter(x => !/^(Flag|Fun):/.test(x.drill.name));   // football: tackle drills only
      const ps = PLANS.map(([name, k, time, star, from], n) => { const p = newPlan(name); p.date = k === null ? '' : day(k); p.startTime = time; if (star) p.star = true;
        p.drills = [0, 1, 2, 3].map(i => { const d = JSON.parse(JSON.stringify((picks[n] ? all[picks[n][i]] : pack[(from + i * 5) % pack.length]).drill)); d.id = uid(); return d; }); return p; });
      G.db.plans = [...G.db.plans.filter(p => p.book), ...ps]; ACT.openPlan({ dataset: { id: ps[0].id } });
    }, [PLANS, S.drills || []]);
    await showMap(t, S.map);
    await t.say('The Plans panel shows one screen at a time. All plans. Your practice. And one drill.');
    await t.hold(2.6); await light(t, 'plans'); await t.hold(1.2); await light(t, 'plan'); await t.hold(1.2); await light(t, 'drill'); await t.hold(1);
    await t.say('Tap to go in. Tap back, at the top, to come out.');
    await light(t, 'plans', 'a', 'plan', 'b', 'drill'); await t.hold(2.5);
    await t.say(t.phone ? 'Open the menu, and you start on your practice: its drills, in order, and the total time.' : 'You start on your practice: its drills, in order, and the total time.');
    await hideMap(t); await openDrawer(t);
    await t.hold(1);
    await t.say('Tap All plans to see every practice. Star one you use again, and it stays near the top.');
    await t.tap('#sideNav .bk', { after: 0.8 });
    await t.tap(`#planList .plrow:has-text("${S.plans[2]}") [data-act=plStar] >> nth=0`, { after: 1 });
    await t.say('Looking for one? Search by its name, its date, or a drill inside it.');
    await t.type('#planQ', S.find);
    await t.hold(1.2);
    await t.tap('#planFind [data-act=plClear]', { after: 0.4 });
    await t.say('Or tap Calendar. Shaded days have a practice. Tap a day, then tap the plan.');
    await t.tap('#planSeg [data-v=cal]', { after: 0.8 });
    await t.tap('#planCal .calg .up:not(.now) >> nth=0', { after: 0.7 });
    await t.tap('#planCal .pitem >> nth=0', { after: 0.6 });
    await t.say('Now you are in that practice. The pencil changes its name, date and start time.');
    await t.tap('#btnPlanEdit', { after: 1.4 });
    await t.tap('#btnPlanEdit', { after: 0.4 });
    await t.say('Add a drill opens the library, AI, or a new drawing.');
    await t.tap('#addDrillBox summary', { after: 0.7 });
    await t.tap('#addDrillBox [data-act=library]', { after: 0.8 });
    await t.tap('#modal [data-act=libAdd] >> nth=2', { after: 0.7 });
    if (await t.js(() => document.querySelector('#modal.show, .modal.show'))) await t.js(() => closeModal());
    await openDrawer(t);
    await t.say('Drag the dots on the left to put the drills in order.');
    { const g = await t.js(() => [...document.querySelectorAll('#drillList .ditem .grip')].map(e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })); await t.drag([g[g.length - 1], { x: g[1].x, y: g[1].y - 6 }], 1); }
    await t.say('Tap the arrow on a drill to open it. Here are its minutes, notes and settings.');
    await t.tap('#drillList .goin >> nth=1', { after: 1 });
    await t.say('The arrows at the top go to the drill before, or the next one.');
    await t.tap('#sideNav .st >> nth=1', { after: 0.9 });
    await t.tap('#sideNav .st >> nth=1', { after: 0.6 });
    await t.say('The Playbook works the same way. Tap back twice, then Playbook, and open a play.');
    await t.tap('#sideNav .bk', { after: 0.5 });
    await t.tap('#sideNav .bk', { after: 0.5 });
    await t.tap('.pbtabs [data-v=book]', { after: 0.8 });
    await t.tap('#pbList .goin >> nth=1', { after: 1 });
    await t.say('Back in your practice, Run practice is always at the bottom.');
    await t.tap('#sideNav .bk', { after: 0.4 });
    await t.tap('.pbtabs [data-v=prac]', { after: 0.4 });
    if (await t.page.locator('#planSeg [data-v=list]:visible').count()) await t.tap('#planSeg [data-v=list]', { after: 0.4 });
    await t.tap('#planList .pitem >> nth=0', { after: 0.7 });
    await t.tap('#sideFoot [data-act=runStart]', { after: 1.5 });
    await t.hold(1);
    await t.say('That is all there is to it. All plans, your practice, one drill. Tap to go in, and back to come out.');
    await showMap(t, S.map);
    await t.hold(1.4); await light(t, 'plans'); await t.hold(0.8); await light(t, 'plan'); await t.hold(0.9); await light(t, 'drill'); await t.hold(1.2); await light(t, 'plans', 'a', 'plan', 'b', 'drill'); await t.hold(1.6);
  },
};
