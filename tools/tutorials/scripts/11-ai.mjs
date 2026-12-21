import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { skipSplash, playToEnd } from './_common.mjs';
import { mockAI, DRILLS } from './_ai.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const HARDER = { ...DRILLS[0], name: '2-on-1 rush, harder', notes: 'Add a backchecker who starts at the blue line.\nShoot in 3 seconds.',
  objects: [...DRILLS[0].objects, { id: 'bc', type: 'player', role: 'F', num: 3, team: 'B', x: 120, y: 40 }],
  lines: [...DRILLS[0].lines, { kind: 'skate', points: [[120, 40], [150, 36], [165, 38]], step: 1, by: 'bc' }] };
export default {
  id: 'ai', order: 11, group: 'Planning practice',
  title: 'AI: describe a drill, change it, plan a practice',
  blurb: 'Type what you want and AI draws it. Uses your own AI key.',
  sports: ['hockey'],
  before: page => mockAI(page, { queue: [DRILLS[0], HARDER, DRILLS[1]] }),
  async run(t) {
    await skipSplash(t);
    await t.say('With your own AI key, added once in Settings, AI can draw drills for you. Open the menu, then AI tools.');
    await t.menu('ai');
    await t.say('Describe a drill: type it, or tap Speak and say it.');
    await t.tap('#menu [data-act=aiOpen]:visible, #menuFly [data-act=aiOpen]:visible', { after: 0.5 });
    await t.type('#aiText', '2 on 1 rush, D backs in, shoot far side');
    await t.say('Tap Draw it. A few seconds later the drill is on the rink, with notes and captions.');
    await t.tap('#aiGo', { after: 0.4 });
    await t.until(() => document.querySelector('[data-act=aiKeep]'));
    await playToEnd(t, 10);
    await t.say('Keep it, or try again. Now, Change this drill makes it easier or harder, or anything you type.');
    await t.tap('[data-act=aiKeep]', { after: 0.5 });
    await t.menu('ai', 'aiChange');
    await t.tap('#modal [data-act=aiQuick][data-v=harder]', { after: 0.4 });
    await t.until(() => document.querySelector('[data-act=aiDiscard]') && /Put back/.test(document.querySelector('[data-act=aiDiscard]').textContent));
    await t.hold(0.6);
    await t.say('It added a backchecker. If you liked it better before, put it back.');
    await t.tap('[data-act=aiKeep]', { after: 0.5 });
    await t.say('Got a whiteboard? Take a photo, and AI turns it into a drill.');
    await t.menu('ai', 'aiOpen');
    const fc = t.page.waitForEvent('filechooser');
    await t.tap('#modal [data-act=aiPhoto]', { after: 0.2 });
    await (await fc).setFiles(path.join(here, '..', 'assets', 'whiteboard.jpg'));
    await t.hold(0.8);
    await t.tap('#aiGo', { after: 0.4 });
    await t.until(() => document.querySelector('[data-act=aiKeep]'));
    await t.hold(1.2);
    await t.tap('[data-act=aiKeep]', { after: 0.5 });
    await t.say('Plan a practice builds a whole plan. Pick the age group and length, say the focus, and tap Plan it.');
    await t.menu('ai', 'aiPlanOpen');
    await t.tap('#modal [data-act=aiPlanAge][data-v=U12]', { after: 0.2 });
    await t.tap('#modal [data-act=aiPlanLen][data-v="45"]', { after: 0.2 });
    await t.type('#aiText', 'breakouts and rushes');
    await t.tap('#aiGo', { after: 0.4 });
    await t.until(() => document.querySelector('[data-act=aiPlanKeep]'), 30);
    await t.say('Every drill is drawn and ready to play. Look it over, then tap Keep plan.');
    await t.hold(1);
    await t.tap('[data-act=aiPlanKeep]', { after: 0.6 });
    await t.say('Your AI key stays on this device, and you pay the AI company only for what you use, usually a few cents.');
  },
};
