import { skipSplash } from './_common.mjs';
// The guide is different on each device, so this one reads the app's own steps aloud.
const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
};
export default {
  id: 'home-screen', order: 3, group: 'Getting started',
  title: 'Add the app to your Home Screen',
  blurb: 'Its own icon, full screen like an app, and it works with no signal.',
  sports: ['hockey'], shared: true, // app-wide: recorded in hockey, listed in every sport (publish.mjs)
  context: d => ({ userAgent: UA[d] }),
  async run(t) {
    await skipSplash(t);
    await t.say(t.phone ? 'Put the planner on your Home Screen, and it opens like an app, even at a rink with no signal.' : 'On a Mac, you can keep the planner in your Dock, so it opens in its own window, even offline.');
    await t.say('Open the menu, tap Help, then Add to Home Screen.');
    await t.menu('help', 'addHome');
    const steps = await t.js(() => [...document.querySelectorAll('.ahcard ol > li')].map((li, i) => ({ i, text: li.querySelector('span:last-child').textContent.trim() })));
    for (const st of steps) {
      await t.say(`${st.i + 1}. ${st.text}`);
      const p = await t.at(`.ahcard ol > li:nth-child(${st.i + 1}) .ahn`); await t.glide(p.x, p.y);
    }
    await t.say("Then open it from its new icon. Your plans are kept on this device, so make a backup now and then.");
  },
};
