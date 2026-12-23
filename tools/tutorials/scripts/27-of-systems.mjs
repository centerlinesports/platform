import { skipSplash, closeDrawer } from './_common.mjs';
import { officials, openBar, play, showPlan } from './_officials.mjs';
export default {
  ...officials, id: 'of-systems', order: 7,
  title: 'Two, three and four officials',
  blurb: 'The same rush with each system, so you can see who covers what.',
  async run(t) {
    await skipSplash(t);
    const open = async name => { await openBar(t); await t.tap(`#drillList .ditem:has-text("${name}"), #drawer [data-act=openDrill]:has-text("${name}")`, { after: 0.5 }); if (t.phone && await t.js(() => document.querySelector('#drawer').classList.contains('open'))) await closeDrawer(t); };
    const plan = async id => { await openBar(t); await t.tap('#drawer [data-act=newPlanMenu]', { after: 0.6 }); await showPlan(t, id); await t.tap(`#modal [data-act=ofPlan][data-v=${id}]`, { after: 0.6 }); if (t.phone && await t.js(() => document.querySelector('#drawer').classList.contains('open'))) await closeDrawer(t); };
    await t.say('Where do you go when the play heads up the ice? Tap plus New plan, then Working with 2 officials.');
    await plan('ofSys2');
    await open('2 officials: following the rush');
    await t.say('With two officials, the front one makes the line call, then goes deep. The back one takes over the blue line.');
    await play(t);
    await plan('ofSys3');
    await open('3 officials: following the rush');
    await t.say('Three officials have the same ten drills. The referee follows the play to the goal line. The linesmen look after the lines.');
    await play(t);
    await plan('ofSys4');
    await open('4 officials: following the rush');
    await t.say('With four, one referee skates ahead of the play and goes deep. The other trails, and watches everyone behind it.');
    await play(t);
    await t.say('Here is the end-zone face-off. Orange lines are referees, and purple lines are linesmen.');
    await open('4 officials: end-zone face-off');
    await play(t);
  },
};
