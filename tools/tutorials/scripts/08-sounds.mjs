import { skipSplash, openSettings, closeModal, playToEnd, openSample } from './_common.mjs';
// The app's sounds are made live by the browser, so they are not in this video: the voice says what plays.
export default {
  id: 'sounds', order: 8, group: 'Drawing drills',
  title: 'Drill sounds',
  blurb: 'Whistles, passes, shots and saves while a drill plays.',
  sports: ['hockey'],
  async run(t) {
    await skipSplash(t);
    await openSample(t, 1);
    await t.say('Drills can play sounds: a whistle to start, skates on the ice, the pass, the shot, and the save.');
    await t.say('Turn them on with the Sound button under the rink. On an iPhone, turn the ring switch off silent too.');
    await t.tap('[data-act=soundTog]', { after: 0.6 });
    await t.say('Each line makes the sound that fits it, with no setup.');
    await playToEnd(t, 12);
    await t.say('To choose which sounds play, and how loud, open Settings, then Playback.');
    await openSettings(t, 'play');
    await t.tap('#modal .sfold[data-fold=sound]>summary', { after: 0.4 });
    const p = await t.at('#modal #sSnd'); await t.glide(p.x, p.y);
    await t.say('Pick the whistle, turn groups of sounds off, and open Listen to each sound to hear one. Hear them all plays every sound.');
    const q = await t.at('#modal #sSndWh'); await t.glide(q.x, q.y);
    const r = await t.at('#modal [data-act=soundTest]'); await t.glide(r.x, r.y);
    await closeModal(t);
  },
};
