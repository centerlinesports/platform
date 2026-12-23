import { skipSplash } from './_common.mjs';
import { appShot, stage, show, hide, slideUp, slideDown, grow, fade, cam, openFrom, noFinger, ic, tiles, file64 } from './_stage.mjs';
// Add the app to the Home Screen (or Dock): each tap up close, on iPhone, Android and Mac. The 📲 dialog's
// ▶ Watch how plays these (shared/planner/install.js). The planner is really photographed; the browser's own
// menus are drawn (_stage.mjs), because a web page can't open or film them.
// Menu names checked 2026-12-22: iOS 26 Safari, Chrome for Android, macOS Safari.
const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
};
const NAME = 'Hockey Plans', SITE = 'centerlinesports.app', icon = () => file64('hockey/apple-touch-icon.png');

// the planner once it is installed: no 📲 bar any more
const installed = async (t, w, h) => { await t.js(() => ACT.addHomeLater()); return appShot(t, w, h); };

async function iphone(t) {
  const web = await appShot(t, 320, 591), full = await installed(t, 320, 649);
  const row = (id, i, s) => `<div class="row" id="${id}">${i}<span>${s}</span></div>`;
  const bar = tint => `<div class="sb" style="color:${tint}"><b>9:41</b><span><i class="sig"></i><i class="bat"></i></span></div>`;
  await stage(t, `
  <div id="safari" style="inset:0;background:#0f172a">${bar('#fff')}<img class="shot" src="${web.src}" width="320" style="margin-top:44px">
    <div class="tb"><div class="c">${ic.back(20)}</div><div class="pill">${ic.lock(12)}${SITE}<em>${ic.reload(15)}</em></div><div class="c" id="more">${ic.dots(20)}</div></div></div>
  <div id="menu" class="off">${row('mShare', ic.share(), 'Share')}<div class="ln"></div>${row('m2', ic.mark(), 'Add to Bookmarks')}${row('m3', ic.plus(), 'New Tab')}${row('m4', ic.tabs(), 'All Tabs')}</div>
  <div id="dim" class="off" style="inset:0;background:rgba(0,0,0,.35)"></div>
  <div id="share" class="off sheet"><div class="hd"><img src="${icon()}" width="40"><div><b>Hockey Practice Planner</b><small>${SITE}</small></div></div>
    <div class="ppl">${['#93c5fd', '#fca5a5', '#86efac', '#fcd34d'].map(c => `<i style="background:${c}"></i>`).join('')}</div>
    <div class="acts"><div>${ic.copy()}<small>Copy</small></div><div>${ic.mark()}<small>Bookmark</small></div><div>${ic.book()}<small>Reading List</small></div><div id="vm">${ic.down()}<small>View More</small></div></div>
    <div id="list" style="height:0;overflow:hidden"><div class="card">${row('l1', ic.find(), 'Find on Page')}<div class="ln"></div>${row('a2hs', ic.add(), 'Add to Home Screen')}<div class="ln"></div>${row('l3', ic.print(), 'Print')}</div></div></div>
  <div id="addS" class="off sheet" style="height:600px"><div class="nav"><span class="x">✕</span><b>Add to Home Screen</b><span id="addB">Add</span></div>
    <div class="card" style="display:flex;gap:12px;padding:12px;align-items:center"><img src="${icon()}" width="54" style="border-radius:12px"><div style="flex:1;font-size:15px">${NAME}<div class="ln" style="margin:7px 0"></div><small>${SITE}/hockey</small></div></div>
    <div class="card row" style="margin-top:14px"><span style="flex:1">Open as Web App</span><i class="tog" id="tog"></i></div></div>
  <div id="home" class="off wall" style="inset:0">${bar('#fff')}<div class="grid">${tiles(11, 'app')}<div class="app" id="new"><img src="${icon()}"><span>${NAME}</span></div></div></div>
  <div id="app" class="off" style="inset:0;background:#0f172a">${bar('#fff')}<img class="shot" src="${full.src}" width="320" style="margin-top:44px"></div>`, `
  .sb{position:absolute;left:0;right:0;top:0;height:44px;display:flex;justify-content:space-between;align-items:center;padding:4px 24px 0 30px;font-size:14px}.sb span{display:flex;gap:6px;align-items:center}
  .sig{width:16px;height:10px;background:linear-gradient(90deg,currentColor 3px,transparent 3px 4px,currentColor 4px 7px,transparent 7px 8px,currentColor 8px 11px,transparent 11px 12px,currentColor 12px 15px,transparent 15px);clip-path:polygon(0 65%,100% 0,100% 100%,0 100%)}.bat{width:22px;height:11px;border-radius:3.5px;background:currentColor}
  .tb{position:absolute;left:14px;right:14px;bottom:14px;display:flex;gap:8px;height:44px}.tb .c{width:44px;border-radius:50%;display:grid;place-items:center}.tb .c,.pill{background:rgba(250,250,252,.96);box-shadow:0 3px 14px rgba(0,0,0,.35)}
  .pill{flex:1;border-radius:22px;display:flex;align-items:center;justify-content:center;gap:4px;font-size:13px;position:relative;padding-right:18px}.pill em{position:absolute;right:11px}
  #menu{right:14px;bottom:14px;width:214px;border-radius:26px;background:rgba(250,250,252,.98);box-shadow:0 10px 36px rgba(0,0,0,.45);padding:8px 0;transform-origin:100% 100%}
  .row{display:flex;align-items:center;gap:14px;padding:0 18px;height:46px;font-size:16px}.row svg{flex:none}
  .sheet{left:0;right:0;bottom:0;border-radius:30px 30px 0 0;background:#f2f2f7;padding:16px 14px 26px}.hd{display:flex;gap:10px;align-items:center;font-size:14px}.hd img{border-radius:9px}.hd small,.sheet .card small{display:block;color:#6b7280;font-size:12px;margin-top:2px}
  .ppl{display:flex;gap:20px;padding:16px 6px;border-bottom:1px solid #dcdce2}.ppl i{width:52px;height:52px;border-radius:50%;opacity:.75}
  .acts{display:flex;justify-content:space-between;padding:16px 0 4px}.acts div{width:70px;display:flex;flex-direction:column;align-items:center;gap:6px}.acts svg{width:50px;height:50px;padding:14px;border-radius:50%;background:#fff}.acts small{font-size:11px;color:#374151}
  .card{background:#fff;border-radius:22px}#list .card{margin-top:12px}.nav{display:flex;justify-content:space-between;align-items:center;font-size:15px;margin-bottom:16px}.nav .x{width:38px;height:38px;border-radius:50%;background:#fff;display:grid;place-items:center}
  #addB{background:#007aff;color:#fff;font-weight:700;border-radius:20px;padding:9px 16px}.tog{width:58px;height:27px;border-radius:14px;background:radial-gradient(circle at 41px 50%,#fff 11.5px,transparent 12px),#34c759}
  .wall{background:linear-gradient(160deg,#1e3a8a,#0ea5e9 55%,#a5f3fc)}.grid{position:absolute;left:20px;right:20px;top:66px;display:grid;grid-template-columns:repeat(4,1fr);gap:22px 16px}.app{display:flex;flex-direction:column;align-items:center;gap:6px}.app i,.app img{width:54px;height:54px;border-radius:13px}.app i{opacity:.85}.app u{width:34px;height:5px;border-radius:3px;background:rgba(255,255,255,.55)}.app span{color:#fff;font-size:10.5px;font-weight:600;white-space:nowrap}`);
  await t.say('Put the planner on your iPhone’s Home Screen. Start in Safari, with the planner open.');
  await t.say('Tap the three dots at the bottom right, beside the address.');
  await cam(t, '#more', 2); await t.tap('#more', { after: .1 }); await grow(t, '#menu'); await cam(t, '#menu', 1.35, .4);
  await t.say('Tap Share.'); await t.tap('#mShare', { after: .1 }); await hide(t, '#menu'); await show(t, '#dim'); await cam(t, null, 1, .3); await slideUp(t, '#share');
  await t.say('Tap View More if you see it, then Add to Home Screen.');
  await cam(t, '#vm', 1.35); await t.tap('#vm', { after: .1 });
  await t.js(() => { document.querySelector('#list').style.height = '152px'; }); await cam(t, '#a2hs', 1.25, .5); await t.tap('#a2hs', { after: .1 });
  await cam(t, null, 1, .3); await slideDown(t, '#share', .2); await slideUp(t, '#addS');
  await t.say('Leave Open as Web App switched on.');
  { const p = await t.at('#tog'); await t.glide(p.x + 4, p.y + 34); }
  await t.say('Then tap Add.');
  await cam(t, '#addB', 1.9); await t.tap('#addB', { after: .2 }); await cam(t, null, 1, .3); await hide(t, '#safari', '#dim'); await show(t, '#home'); await slideDown(t, '#addS');
  await t.say('That’s it. Open the planner from its new icon.');
  await cam(t, '#new', 2); await t.hold(.5); await t.tap('#new', { after: .2 }); await cam(t, null, 1, .3); await noFinger(t); await openFrom(t, '#new img', '#app');
  await t.say('On an iPad, Share is at the top right. Before iOS 26, it’s in the bar at the bottom.');
}

async function android(t) {
  // Chrome offers its install prompt: then the planner's blue bar says Install
  await t.js(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => {}; e.userChoice = new Promise(() => {}); dispatchEvent(e); });
  const web = await appShot(t, 360, 666, '#notice [data-act=addHome]'), full = await installed(t, 360, 752), b = web.box;
  if (!b) throw new Error('The blue Install bar is not showing');
  const row = (id, i, s) => `<div class="row" id="${id}">${i}<span>${s}</span></div>`;
  const bar = c => `<div class="sb" style="color:${c}"><b>9:41</b><i></i></div>`;
  const newIcon = id => `<div class="app" id="${id}"><img src="${icon()}"><span>${NAME}</span></div>`;
  await stage(t, `
  <div id="chrome" style="inset:0;background:#fff">${bar('#1f2937')}<div class="tb">${ic.home(22)}<div class="pill">${ic.lock(14)}${SITE}/hockey</div><div class="n">1</div><div id="more">${ic.vdots(22)}</div></div>
    <img class="shot" src="${web.src}" width="360" style="position:absolute;top:84px"><div class="hit" id="inst" style="left:${b.x}px;top:${84 + b.y}px;width:${b.width}px;height:${b.height}px"></div></div>
  <div id="menu" class="off">${row('m1', ic.plus(), 'New tab')}${row('m2', ic.clock(), 'History')}${row('m3', ic.dl(), 'Downloads')}${row('m4', ic.star(), 'Bookmarks')}<div class="ln"></div>${row('m5', ic.share(), 'Share…')}${row('m6', ic.find(), 'Find in page')}${row('mInst', ic.phone(), 'Install and create shortcut')}</div>
  <div id="dim" class="off" style="inset:0;background:rgba(0,0,0,.45)"></div>
  <div id="dlg" class="off sheet"><h4>Install app</h4><div class="who"><img src="${icon()}" width="48"><div>Hockey Practice Planner<small>${SITE}</small></div></div><div class="btns"><span>Cancel</span><b id="ok1">Install</b></div></div>
  <div id="pick" class="off sheet"><div class="who"><img src="${icon()}" width="48"><div>${NAME}<small>${SITE}</small></div></div><div class="row big" id="ok2">${ic.phone(26)}<span>Install<small>Opens full screen, like an app</small></span></div><div class="row big">${ic.mark(26)}<span>Create shortcut<small>Opens in Chrome</small></span></div></div>
  <div id="home" class="off wall" style="inset:0">${bar('#fff')}<div class="grid">${tiles(11, 'app')}${newIcon('new')}</div></div>
  <div id="app" class="off" style="inset:0;background:#0f172a">${bar('#fff')}<img class="shot" src="${full.src}" width="360" style="margin-top:28px"></div>`, `
  .sb{position:absolute;left:0;right:0;top:0;height:28px;display:flex;justify-content:space-between;align-items:center;padding:0 18px;font-size:13px}.sb i{width:9px;height:14px;border-radius:2px;background:currentColor}
  .tb{position:absolute;top:28px;left:0;right:0;height:56px;display:flex;align-items:center;gap:12px;padding:0 10px 0 14px;color:#374151}.pill{flex:1;height:40px;border-radius:20px;background:#eef1f6;display:flex;align-items:center;gap:7px;padding:0 12px;font-size:13.5px}.n{width:21px;height:21px;border:2px solid;border-radius:5px;font-size:11px;font-weight:700;display:grid;place-items:center}#more{width:30px;height:40px;display:grid;place-items:center}
  #menu{right:8px;top:34px;width:262px;background:#f7f8fc;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.4);padding:8px 0;transform-origin:100% 0}.row{display:flex;align-items:center;gap:16px;padding:0 18px;height:48px;font-size:15px}.row svg{flex:none;color:#4b5563}.row.big{height:66px;padding:0 6px;font-size:16px}
  .sheet{left:0;right:0;bottom:0;background:#f7f8fc;border-radius:26px 26px 0 0;padding:22px 22px 30px}small{display:block;color:#6b7280;font-size:12.5px;margin-top:3px}h4{font-size:20px;font-weight:500;margin-bottom:16px}.who{display:flex;gap:14px;align-items:center;font-size:15.5px;margin-bottom:12px}.who img{border-radius:11px}
  .btns{display:flex;justify-content:flex-end;gap:14px;align-items:center;font-size:15px;font-weight:600;color:#0b57d0}.btns *{padding:11px 20px;border-radius:22px}.btns b{background:#0b57d0;color:#fff}
  .wall{background:linear-gradient(165deg,#312e81,#7c3aed 55%,#fbcfe8)}.grid{position:absolute;left:22px;right:22px;top:80px;display:grid;grid-template-columns:repeat(4,1fr);gap:26px 16px}.app{display:flex;flex-direction:column;align-items:center;gap:7px}.app i,.app img{width:56px;height:56px;border-radius:50%}.app i{opacity:.85}.app u{width:36px;height:5px;border-radius:3px;background:rgba(255,255,255,.55)}.app span{color:#fff;font-size:11.5px;font-weight:600;white-space:nowrap}`);
  await t.say('On an Android phone, open the planner in Chrome.');
  await t.say('Tap Install in the blue bar.');
  await cam(t, '#inst', 1.7); await t.tap('#inst', { after: .1 }); await show(t, '#dim'); await cam(t, null, 1, .3); await slideUp(t, '#dlg');
  await t.say('Chrome asks if you’re sure. Tap Install again.');
  await cam(t, '#ok1', 1.7); await t.tap('#ok1', { after: .2 }); await cam(t, null, 1, .3); await slideDown(t, '#dlg'); await fade(t, '#home');
  await t.say('The planner is on your Home screen, and in your app list.');
  await cam(t, '#new', 2); await t.hold(.6); await cam(t, null, 1, .4);
  await t.say('No blue bar? Tap the three dots at the top right of Chrome.');
  await hide(t, '#home', '#dim'); await t.hold(.4); await cam(t, '#more', 1.9); await t.tap('#more', { after: .1 }); await grow(t, '#menu'); await cam(t, '#menu', 1.2, .4);
  await t.say('Tap Install and create shortcut. Older phones say Add to Home screen.');
  await t.tap('#mInst', { after: .1 }); await hide(t, '#menu'); await show(t, '#dim'); await cam(t, null, 1, .3); await slideUp(t, '#pick');
  await t.say('Then tap Install.');
  await cam(t, '#ok2', 1.2); await t.tap('#ok2', { after: .2 }); await cam(t, null, 1, .3); await slideDown(t, '#pick'); await fade(t, '#home');
  await t.say('Open it from its icon. It fills the screen, and works with no signal.');
  await t.tap('#new', { after: .2 }); await noFinger(t); await openFrom(t, '#new img', '#app'); await t.hold(.8);
}

async function mac(t) {
  const web = await appShot(t, 1200, 690), full = await installed(t, 1200, 712);
  const lights = '<i class="lt" style="background:#ff5f57"></i><i class="lt" style="background:#febc2e"></i><i class="lt" style="background:#28c840"></i>';
  const mi = (s, id = '', k = '') => `<div class="mi" ${id && `id="${id}"`}>${s}<span>${k}</span></div>`;
  await stage(t, `
  <div class="wall" style="inset:0"></div>
  <div id="mb"><b>Safari</b><span id="file">File</span><span>Edit</span><span>View</span><span>History</span><span>Bookmarks</span><span>Window</span><span>Help</span></div>
  <div id="win" class="win"><div class="tb">${lights}<span class="pill">${ic.lock(14)}${SITE}</span>${ic.share(20)}</div><img class="shot" src="${web.src}" width="1200"></div>
  <div id="menu" class="off">${mi('New Window', '', '⌘N')}${mi('New Private Window', '', '⇧⌘N')}${mi('New Tab', '', '⌘T')}<div class="ln"></div>${mi('Close Window', '', '⇧⌘W')}${mi('Save As…', '', '⌘S')}<div class="ln"></div>${mi('Share…')}${mi('Add to Dock…', 'dockI')}<div class="ln"></div>${mi('Export as PDF…')}${mi('Print…', '', '⌘P')}</div>
  <div id="dlg" class="off"><img src="${icon()}" width="84"><div style="flex:1"><b>Add to Dock</b><div class="f">${NAME}</div><small>https://${SITE}/hockey/hockey.html</small><div class="btns"><span>Cancel</span><b id="ok">Add</b></div></div></div>
  <div id="own" class="off win"><div class="tb" style="height:30px">${lights}<b style="flex:1;text-align:center;font-size:14px;margin-right:60px">${NAME}</b></div><img class="shot" src="${full.src}" width="1200"></div>
  <div id="dock">${tiles(7, 'dk')}<div class="dk off" id="new" style="display:none"><img src="${icon()}"></div></div>`, `
  .wall{background:linear-gradient(150deg,#1e3a8a,#0ea5e9 60%,#a5f3fc)}#mb{left:0;right:0;top:0;height:30px;background:rgba(255,255,255,.88);display:flex;align-items:center;gap:4px;padding:0 20px;font-size:15px}#mb>*{padding:4px 10px;border-radius:6px}#mb .on{background:rgba(0,0,0,.14)}
  .win{left:120px;top:46px;width:1200px;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.45);background:#fff}.win .tb{height:52px;background:#f3f4f6;display:flex;align-items:center;gap:8px;padding:0 16px;color:#374151}.lt{width:13px;height:13px;border-radius:50%}.pill{flex:1;max-width:520px;margin:0 auto;height:32px;border-radius:16px;background:#fff;display:flex;gap:6px;align-items:center;justify-content:center;font-size:14px}
  #menu{left:93px;top:32px;width:270px;background:rgba(250,250,252,.98);border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.4);padding:6px;transform-origin:0 0;font-size:15px}.mi{display:flex;justify-content:space-between;padding:6px 12px;border-radius:7px}.mi span{color:#6b7280}.mi.on{background:#0a7aff;color:#fff}.ln{margin:5px 10px}
  #dlg{left:490px;top:250px;width:460px;background:#f6f6f8;border-radius:20px;box-shadow:0 20px 70px rgba(0,0,0,.5);padding:24px;display:flex;gap:20px;font-size:16px}#dlg img{align-self:flex-start;border-radius:19px}.f{background:#fff;border:1px solid #cbd5e1;border-radius:7px;padding:7px 10px;margin:12px 0 6px}#dlg small{color:#6b7280;font-size:13px}.btns{display:flex;gap:10px;justify-content:flex-end;margin-top:20px;font-size:15px}.btns *{padding:8px 22px;border-radius:9px;background:#e2e4e9}.btns b{background:#0a7aff;color:#fff}
  #dock{left:50%;bottom:8px;transform:translateX(-50%);display:flex;gap:12px;padding:8px 12px;border-radius:24px;background:rgba(255,255,255,.4)}.dk i,.dk img{display:block;width:52px;height:52px;border-radius:13px}`);
  await t.say('On a Mac, you can keep the planner in your Dock. Open it in Safari.');
  await t.say('At the top of the screen, click File, then Add to Dock.');
  await cam(t, '#file', 1.8); await t.tap('#file', { after: 0 }); await t.js(() => document.querySelector('#file').classList.add('on')); await grow(t, '#menu', .15);
  { const p = await t.at('#dockI'); await t.glide(p.x, p.y); await t.js(() => document.querySelector('#dockI').classList.add('on')); await t.hold(.3); await t.tap('#dockI', { after: .1 }); }
  await hide(t, '#menu'); await t.js(() => document.querySelector('#file').classList.remove('on')); await cam(t, null, 1, .4); await grow(t, '#dlg');
  await t.say('Click Add.');
  await cam(t, '#dlg', 1.6); await t.tap('#ok', { after: .2 }); await hide(t, '#dlg'); await cam(t, null, 1, .3);
  await t.js(() => { const n = document.querySelector('#new'); n.style.display = ''; n.classList.remove('off'); });
  await t.say('The planner is in your Dock. It opens in its own window, even offline.');
  await cam(t, '#new', 2); await t.hold(.5); await t.tap('#new', { after: .2 }); await cam(t, null, 1, .4); await hide(t, '#win'); await noFinger(t); await openFrom(t, '#new img', '#own');
  await t.say('This needs macOS Sonoma or newer. In Chrome, click the Install button at the right end of the address bar.');
}

export default {
  id: 'home-screen', order: 3, group: 'Getting started',
  title: 'Add the app to your Home Screen',
  blurb: 'Its own icon, full screen like an app, and it works with no signal.',
  sports: ['hockey'], shared: true, // app-wide: recorded in hockey, listed in every sport (publish.mjs)
  devices: ['mac', 'iphone', 'android'],
  context: d => ({ userAgent: UA[d] }),
  before: page => page.addInitScript(() => { window.__addHome = true; }), // show the blue 📲 bar to this robot
  async run(t) { await skipSplash(t); await ({ iphone, android, mac })[t.devName](t); },
};
