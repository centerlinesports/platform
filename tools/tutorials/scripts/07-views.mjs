import { skipSplash, openSettings, closeModal, playToEnd, openSample } from './_common.mjs';
export default {
  id: 'views', order: 7, group: 'Drawing drills',
  title: 'Rink views, rink size and 3D',
  blurb: 'Full, half or zone, the rink look and size, and the camera views.',
  sports: ['hockey'],
  async run(t) {
    await skipSplash(t);
    await openSample(t, 1);
    await t.say('At the top, Full shows the whole rink, Half shows one end, and Zone is a closer look.');
    await t.tap('[data-act=view][data-v=full]', { after: 0.8 });
    await t.tap('[data-act=view][data-v=zone]', { after: 0.8 });
    await t.tap('[data-act=view][data-v=half]', { after: 0.6 });
    await t.say('Each drill keeps its own view. To change how the rink looks, open Settings, then Look.');
    await openSettings(t, 'rink');
    await t.say('Pick a style, like Arena ice. Rink size switches between an NHL rink and an International one.');
    await t.tap('#modal [data-act=rinkStyle][data-v=arena]', { after: 0.6 });
    await t.tap('#modal [data-act=hkRink][data-v=intl]', { after: 0.8 });
    await t.tap('#modal [data-act=hkRink][data-v=nhl]', { after: 0.5 });
    await closeModal(t);
    await t.say('Under the rink, the camera buttons turn the view. Long side and Short side look from the boards.');
    await t.tap('[data-act=cam][data-v=long]', { after: 1 });
    await t.tap('[data-act=cam][data-v=short]', { after: 1 });
    await t.say('3D shows the drill in a real rink. Press Play to watch it from the stands.');
    await t.tap('[data-act=cam][data-v="3d"]', { after: 1.2 });
    await playToEnd(t, 12);
    await t.say('Tap Flat to go back to drawing.');
    await t.tap('[data-act=cam][data-v=flat]', { after: 0.8 });
  },
};
