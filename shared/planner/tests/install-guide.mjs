// 📲 Add to Home Screen's card (shared/install-guide.js): device buttons and ▶ Watch how, checked the same way in
// every sport's smoke test:
//   import { installGuide } from '../../shared/planner/tests/install-guide.mjs';
// The card is opened as each kind of device (its platform option), at whatever size the test is running.
const P = (o = {}) => ({ ios: false, ipad: false, android: false, mobile: false, phone: false, mac: false, browser: 'safari', ver: 0, ios26: false, ...o });
const IPHONE = P({ ios: true, mobile: true, phone: true, ver: 26, ios26: true }), IPAD = P({ ...IPHONE, ipad: true, phone: false });
export async function installGuide(page, ok) {
  // The videos live in hockey's folder, which the other sports' test servers don't have: answer them here (empty).
  const VIDEOS = '**/hockey/tutorials/home-screen-*'; await page.route(VIDEOS, r => r.fulfill({ status: 200, contentType: /\.vtt/.test(r.request().url()) ? 'text/vtt' : 'video/mp4', body: /\.vtt/.test(r.request().url()) ? 'WEBVTT\n' : '' }));
  const open = (platform, extra) => page.evaluate(([platform, extra]) => ahGuide({ name: 'My Plans', note: 'NOTE', videos: ADDHOME_VIDEOS, platform, ...extra }), [platform, extra]);
  const card = () => page.evaluate(() => { const o = document.querySelector('#ahOverlay'), r = o && o.querySelector('.ahcard').getBoundingClientRect();
    return o && { title: o.querySelector('h3').textContent, tabs: [...o.querySelectorAll('.ahtabs button')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' '), watch: !!o.querySelector('.ahwatch'),
      steps: o.querySelector('ol')?.textContent || '', note: !!o.querySelector('.ahnote'), arrow: !!document.querySelector('#ahArrow'), video: o.querySelector('video')?.getAttribute('src') || '',
      fits: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, wide: o.querySelector('.ahcard').scrollWidth <= o.querySelector('.ahcard').clientWidth }; });
  await open(IPHONE); let c = await card();
  ok(c.tabs === 'iPhone* Android Mac' && c.watch && c.arrow && c.note && /Share/.test(c.steps) && c.fits && c.wide, 'iPhone: ' + JSON.stringify(c));
  await page.click('.ahwatch'); c = await card();
  ok(/hockey\/tutorials\/home-screen-iphone\.mp4$/.test(c.video) && !c.arrow && c.fits && c.wide, '▶ Watch how plays the iPhone video: ' + JSON.stringify(c));
  await page.click('[data-ah="steps"]'); ok(!(c = await card()).video && c.arrow, '‹ Steps goes back');
  await page.click('[data-ahkind="android"]'); c = await card();
  ok(c.tabs === 'iPhone Android* Mac' && /Install and create shortcut/.test(c.steps) && !c.arrow && !c.note && c.watch && c.fits, 'Android steps on an iPhone, with no arrow: ' + JSON.stringify(c));
  await page.click('.ahwatch'); ok(/home-screen-android\.mp4$/.test((await card()).video), 'the Android video');
  await page.click('[data-ah="steps"]'); ok(/Android\*/.test((await card()).tabs), '‹ Steps keeps the device');
  await page.click('[data-ahkind="mac"]'); c = await card(); ok(/Dock/.test(c.title) && c.watch, 'Mac steps');
  await page.keyboard.press('Escape'); ok(!(await card()), 'Escape closes it');
  await open(IPAD); c = await card(); ok(/^iPad\* /.test(c.tabs) && c.watch, 'iPad: ' + c.tabs);
  await open(P({ browser: 'edge' })); c = await card(); ok(/Computer\*$/.test(c.tabs) && !c.watch && /Install/.test(c.title), 'a PC gets its own steps and no Mac video: ' + JSON.stringify(c));
  await open(P({ mac: true }), { videos: undefined }); c = await card(); ok(!c.tabs && !c.watch, 'without videos (golf) the card is as before'); await page.evaluate(() => ahClose());
  // Chrome on a computer: the card comes first, and its Install button asks the browser
  if (await page.evaluate(() => !ahPlatform().mobile)) {
    await page.evaluate(() => { window.__asked = 0; const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__asked++; }; e.userChoice = Promise.resolve({ outcome: 'dismissed' }); dispatchEvent(e); addHome(); });
    c = await card(); ok(c && c.tabs && !(await page.evaluate(() => window.__asked)), 'the card opens before the install prompt');
    await page.click('[data-ah="install"]'); ok(await page.evaluate(() => window.__asked === 1 && !document.querySelector('#ahOverlay')), 'Install asks the browser once');
  }
  await page.unroute(VIDEOS);
}
