// 📲 Add to Home Screen: a button that puts the app on the Home Screen, or shows exactly how.
//
// Apple doesn't let a web page add itself to the Home Screen on iPhone or iPad, so there the
// button opens a short picture guide for the coach's own iOS version and browser, with an arrow
// pointing at the browser button to tap. Safari moved Share behind ⋯ in iOS 26, so the steps
// read the Safari version from the user agent (Safari freezes the OS number at 18_6 from
// iOS 26 on, but its Version/26 token is real; Chrome and Firefox on iOS report the real OS).
// Chrome and Edge on Android (and on a Mac or PC) fire beforeinstallprompt; then the button
// calls prompt() and the app installs in one tap, with no guide.
//
// Used by every practice planner (shared/planner/install.js) and by the homepage (index.html).
// No imports, no globals but these exports, and every top-level name starts with `ah` so the
// planner build can join it with the other modules. Styles are added on first use.

let ahDeferred=null; // Chrome/Edge's saved install prompt
let ahDone=false; // installed during this visit
const ahListeners=[];
addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); ahDeferred=e; ahListeners.forEach(f=>f()); });
addEventListener('appinstalled',()=>{ ahDeferred=null; ahDone=true; ahListeners.forEach(f=>f()); ahClose(); });
// Call f when the install state changes (a prompt became available, or the app was installed).
export function ahOnChange(f){ ahListeners.push(f); }

// Already running from the Home Screen (or as an installed app on a computer)?
export function ahInstalled(){
  try{ if(navigator.standalone===true||matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches) return true; }catch(e){}
  return ahDone;
}
export const ahCanPrompt=()=>!!ahDeferred;

// Which device and browser, and so which steps. ua is a parameter so tests can try any device.
export function ahPlatform(ua=navigator.userAgent, touch=navigator.maxTouchPoints||0){
  const touchMac=/Macintosh/.test(ua)&&touch>1; // iPad Safari asks for desktop sites and says "Macintosh"
  const ios=/iPhone|iPad|iPod/.test(ua)||touchMac;
  const ipad=/iPad/.test(ua)||touchMac;
  const android=/Android/.test(ua);
  let browser='other';
  if(ios){
    browser=/CriOS/.test(ua)?'chrome':/FxiOS/.test(ua)?'firefox':/EdgiOS/.test(ua)?'edge':
      /FBAN|FBAV|FB_IAB|Instagram|GSA\/|Snapchat|Line\/|LinkedInApp|Twitter|TikTok|musical_ly|; wv\)/.test(ua)||!/Safari\//.test(ua)?'inapp':'safari';
  } else if(android){
    browser=/SamsungBrowser/.test(ua)?'samsung':/Firefox/.test(ua)?'firefox':/EdgA/.test(ua)?'edge':/; wv\)|FBAN|FBAV|Instagram/.test(ua)?'inapp':/Chrome/.test(ua)?'chrome':'other';
  } else {
    browser=/Edg\//.test(ua)?'edge':/Firefox/.test(ua)?'firefox':/Chrome|Chromium/.test(ua)?'chrome':/Safari\//.test(ua)?'safari':'other';
  }
  // iOS version: Safari's Version/NN matches iOS from 26 on (and before, too); other iOS browsers report OS NN_x.
  let ver=0;
  if(ios){ const v=browser==='safari'?ua.match(/Version\/(\d+)/):null, o=ua.match(/OS (\d+)[_.]/); ver=+(v&&v[1]||o&&o[1]||0); }
  const mobile=ios||android;
  return { ios, ipad, android, mobile, phone:mobile&&!ipad&&!(android&&!/Mobile/.test(ua)), mac:/Macintosh/.test(ua)&&!touchMac, browser, ver, ios26:ios&&ver>=26 };
}

/* ---- little pictures of the buttons to tap ---- */
const AH_IC={
  share:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 9H6.5A1.5 1.5 0 0 0 5 10.5v9A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 17.5 9H16"/><path d="M12 14V3"/><path d="m8.5 6.5 3.5-3.5 3.5 3.5"/></svg>',
  more:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="7.5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="16.5" cy="12" r="1.6" fill="currentColor"/></svg>',
  add:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
  dots:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/></svg>',
  burger:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  toggle:'<svg viewBox="0 0 34 22" width="30" height="20" aria-hidden="true"><rect x="1" y="1" width="32" height="20" rx="10" fill="#34c759"/><circle cx="23" cy="11" r="8" fill="#fff"/></svg>',
  ok:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  install:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 7.5v6M9 11l3 3 3-3M8 21h8"/></svg>',
  safari:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="m15.5 8.5-2 5-5 2 2-5z" fill="currentColor"/></svg>',
};
const ahEsc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// The steps for this device: {title, arrow:'bottom-right'|'bottom'|'top-right'|'', steps:[[icon, html]], tip}.
// name: the app's Home Screen name (escaped here).
export function ahSteps(p=ahPlatform(), name='the app'){
  const n=`<b>${ahEsc(name)}</b>`;
  const addStep=[AH_IC.add,'Tap <b>Add to Home Screen</b>. Not there? Scroll down, or tap <b>View More</b>.'];
  if(p.ios){
    if(p.browser==='inapp') return { title:'Open this page in Safari first', arrow:'', steps:[
      [AH_IC.safari,'This page is open inside another app, which can\'t add it to your Home Screen.'],
      [AH_IC.more,'Tap that app\'s <b>⋯</b> or <b>Share</b> button and choose <b>Open in Safari</b>. Or tap <b>Copy link</b> below and paste it into Safari.'],
      [AH_IC.share,'Then tap 📲 <b>Add to Home Screen</b> again in Safari.']], copy:true };
    if(p.browser==='chrome') return { title:`Add ${n} in Chrome`, arrow:'top-right', steps:[
      [AH_IC.share,'Tap <b>Share</b> at the right end of the address bar, at the top.'],
      addStep, [AH_IC.ok,`Tap <b>Add</b>. ${n} is now on your Home Screen.`]],
      tip:'Safari works too, and is the most reliable on iPhone and iPad.' };
    if(p.browser==='firefox'||p.browser==='edge') return { title:`Add ${n} to your Home Screen`, arrow:'bottom-right', steps:[
      [AH_IC.burger,`Tap the <b>${p.browser==='edge'?'⋯':'☰'}</b> menu at the bottom right, then <b>Share</b>.`],
      addStep, [AH_IC.ok,`Tap <b>Add</b>. ${n} is now on your Home Screen.`]],
      tip:'Can\'t find it? Open this page in Safari, where it always works.' };
    if(p.ipad) return { title:`Add ${n} to your Home Screen`, arrow:'top-right', steps:[
      [AH_IC.share, p.ios26?'Tap <b>Share</b> at the top right of Safari. Don\'t see it? Tap <b>⋯</b> first, then <b>Share</b>.':'Tap <b>Share</b> at the top right of Safari, beside the address.'],
      addStep, ...(p.ios26?[[AH_IC.toggle,'Leave <b>Open as Web App</b> switched on.']]:[]),
      [AH_IC.ok,`Tap <b>Add</b>. Open ${n} from its new icon.`]] };
    if(p.ios26) return { title:`Add ${n} to your Home Screen`, arrow:'bottom-right', steps:[
      [AH_IC.more,'Tap <b>⋯</b> at the bottom right of Safari, beside the address.'],
      [AH_IC.share,'Tap <b>Share</b>.'], addStep,
      [AH_IC.toggle,'Leave <b>Open as Web App</b> switched on.'],
      [AH_IC.ok,`Tap <b>Add</b>. Open ${n} from its new icon.`]],
      tip:'Tabs set to Top or Bottom? Then Share is right in the toolbar: start at step 2.' };
    return { title:`Add ${n} to your Home Screen`, arrow:'bottom', steps:[
      [AH_IC.share,'Tap <b>Share</b> in the middle of Safari\'s bottom toolbar. Don\'t see the toolbar? Tap the bottom of the screen.'],
      addStep, [AH_IC.ok,`Tap <b>Add</b>. Open ${n} from its new icon.`]] };
  }
  if(p.android){
    if(p.browser==='samsung') return { title:`Add ${n} to your Home screen`, arrow:'bottom-right', steps:[
      [AH_IC.burger,'Tap <b>☰</b> at the bottom right.'],
      [AH_IC.add,'Tap <b>Add page to</b> → <b>Home screen</b>.'],
      [AH_IC.ok,`Tap <b>Add</b>. ${n} opens full screen from its icon.`]] };
    if(p.browser==='inapp') return { title:'Open this page in Chrome first', arrow:'top-right', steps:[
      [AH_IC.dots,'This page is open inside another app. Tap its <b>⋮</b> menu and choose <b>Open in Chrome</b> (or <b>Open in browser</b>).'],
      [AH_IC.add,'Then tap 📲 <b>Add to Home Screen</b> again.']], copy:true };
    return { title:`Add ${n} to your Home screen`, arrow:'top-right', steps:[
      [AH_IC.dots,`Tap <b>⋮</b> at the top right of ${p.browser==='firefox'?'Firefox':p.browser==='edge'?'Edge (or ⋯ at the bottom)':'Chrome'}.`],
      [AH_IC.add,p.browser==='chrome'?'Tap <b>Install and create shortcut</b>. Older Chrome calls it <b>Add to Home screen</b> or <b>Install app</b>.':'Tap <b>Add to Home screen</b> or <b>Install app</b>.'],
      [AH_IC.ok,`Tap <b>Install</b> (or <b>Add</b>). ${n} appears on your Home screen and in your app list.`]] };
  }
  // A computer.
  if(p.browser==='safari') return { title:`Add ${n} to your Dock`, arrow:'', steps:[
    [AH_IC.share,'In Safari\'s menu bar, choose <b>File → Add to Dock…</b> (or click <b>Share</b> → <b>Add to Dock</b>).'],
    [AH_IC.ok,`Click <b>Add</b>. ${n} opens in its own window from the Dock.`]],
    tip:'Needs macOS Sonoma (14) or later. On an older Mac, bookmark the page.' };
  if(p.browser==='chrome'||p.browser==='edge') return { title:`Install ${n} on this computer`, arrow:'top-right', steps:[
    [AH_IC.install,'Click the <b>Install</b> icon at the right end of the address bar.'],
    [AH_IC.dots,`No icon? Open the <b>${p.browser==='edge'?'⋯':'⋮'}</b> menu → <b>Cast, save and share</b> → <b>Install page as app</b> (Edge: <b>Apps</b> → <b>Install this site as an app</b>).`],
    [AH_IC.ok,`Click <b>Install</b>. ${n} gets its own window and Dock or taskbar icon.`]] };
  return { title:`Keep ${n} handy`, arrow:'', steps:[[AH_IC.add,'Bookmark this page. To install it as an app, open it in Safari on a Mac, or in Chrome or Edge.']] };
}

// The other kinds of device, for a coach showing someone else: a Mac can show the phone steps, and the
// other way round. This device's own entry keeps its real browser and version (or 'computer' on a PC).
const AH_KINDS={
  iphone:{ label:'iPhone', p:{ ios:true, ipad:false, android:false, mobile:true, phone:true, mac:false, browser:'safari', ver:26, ios26:true } },
  android:{ label:'Android', p:{ ios:false, ipad:false, android:true, mobile:true, phone:true, mac:false, browser:'chrome', ver:0, ios26:false } },
  mac:{ label:'Mac', p:{ ios:false, ipad:false, android:false, mobile:false, phone:false, mac:true, browser:'safari', ver:0, ios26:false } },
};
export const ahKind=p=>p.ios?'iphone':p.android?'android':'mac';
// The video that shows these steps: only for the browser it was made in (Safari, or Chrome on Android).
const ahVideoFor=(p,videos)=>{ const k=ahKind(p); return videos&&videos[k]&&(k==='mac'?p.mac&&p.browser==='safari':p.browser===AH_KINDS[k].p.browser)?videos[k]:null; };

const AH_CSS=`
#ahOverlay{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));font:16px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,system-ui,sans-serif;-webkit-text-size-adjust:100%}
#ahOverlay.top{align-items:flex-start}#ahOverlay.bottom{align-items:flex-end}
#ahOverlay .ahcard{position:relative;width:min(420px,100%);max-height:calc(100% - 70px);overflow:auto;background:#fff;color:#0f172a;border-radius:20px;padding:18px 18px 14px;box-shadow:0 20px 50px rgba(0,0,0,.35);animation:ahIn .22s ease-out}
@keyframes ahIn{from{transform:translateY(12px);opacity:0}}
#ahOverlay h3{margin:0 34px 4px 0;font-size:19px;line-height:1.25}
#ahOverlay .ahsub{margin:0 0 12px;color:#475569;font-size:14px}
#ahOverlay .ahx{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;border:0;background:#f1f5f9;color:#334155;font-size:18px;cursor:pointer}
#ahOverlay ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
#ahOverlay li{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:14px;background:#f8fafc;border:1px solid #e2e8f0;font-size:15px}
#ahOverlay li .ahn{flex:0 0 22px;height:22px;border-radius:50%;background:#0f172a;color:#fff;font-size:12px;font-weight:800;display:grid;place-items:center}
#ahOverlay li .ahi{flex:0 0 40px;height:40px;border-radius:11px;background:#fff;border:1px solid #cbd5e1;color:#007aff;display:grid;place-items:center}
#ahOverlay .ahtip{margin:10px 2px 0;color:#475569;font-size:13px}
#ahOverlay .ahnote{margin:10px 0 0;padding:9px 11px;border-radius:12px;background:#fef3c7;color:#78350f;font-size:13px}
#ahOverlay .ahrow{display:flex;gap:8px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap}
#ahOverlay .ahbtn{font:inherit;font-weight:700;min-height:44px;padding:0 16px;border-radius:12px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;cursor:pointer}
#ahOverlay .ahbtn.pri{background:#0f172a;border-color:#0f172a;color:#fff}
#ahOverlay .ahapps{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#ahOverlay .ahapps a{display:flex;align-items:center;gap:8px;min-height:48px;padding:6px 10px;border-radius:12px;border:1px solid #e2e8f0;background:#f8fafc;color:#0f172a;text-decoration:none;font-weight:700;font-size:15px}
#ahOverlay .ahapps a:active,#ahOverlay .ahapps a:hover{border-color:#4fa8d8;background:#fff}
#ahOverlay .ahapps img{width:30px;height:30px;border-radius:8px}
#ahOverlay .ahtabs{display:flex;gap:4px;padding:4px;margin:0 0 10px;border-radius:13px;background:#e2e8f0}
#ahOverlay .ahtabs button{flex:1;min-height:40px;border:0;border-radius:10px;background:none;color:#334155;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
#ahOverlay .ahtabs button[aria-pressed="true"]{background:#fff;color:#0f172a;box-shadow:0 1px 4px rgba(15,23,42,.25)}
#ahOverlay .ahwatch{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:46px;margin:0 0 10px;border:0;border-radius:13px;background:#c8102e;color:#fff;font:inherit;font-weight:700;cursor:pointer}
#ahOverlay .ahwatch small{font-weight:500;opacity:.9}
#ahOverlay .ahvid{display:block;margin:0 auto 4px;max-width:100%;max-height:min(66vh,calc(100dvh - 230px));border-radius:12px;background:#0b1f3a}
#ahOverlay .ahvid[hidden]{display:none}#ahOverlay .ahcard.wide{width:min(860px,100%)}
#ahOverlay :focus-visible{outline:3px solid #4fa8d8;outline-offset:2px}
#ahArrow{position:fixed;z-index:2147483001;pointer-events:none;width:58px;height:58px;color:#fbbf24;filter:drop-shadow(0 2px 6px rgba(0,0,0,.45))}
#ahArrow.bottom-right{right:max(14px,env(safe-area-inset-right));bottom:max(6px,env(safe-area-inset-bottom));animation:ahDown 1s ease-in-out infinite}
#ahArrow.bottom{left:calc(50% - 29px);bottom:max(6px,env(safe-area-inset-bottom));animation:ahDown 1s ease-in-out infinite}
#ahArrow.top-right{right:max(14px,env(safe-area-inset-right));top:max(6px,env(safe-area-inset-top));transform:rotate(180deg);animation:ahUp 1s ease-in-out infinite}
@keyframes ahDown{50%{translate:0 10px}}@keyframes ahUp{50%{translate:0 -10px}}
@media (max-height:700px){#ahOverlay .ahsub{display:none}}
@media (max-width:420px),(max-height:700px){#ahOverlay .ahcard{padding:14px 12px 10px;border-radius:18px}#ahOverlay h3{font-size:17px}#ahOverlay .ahsub{font-size:13px;margin-bottom:8px}#ahOverlay ol{gap:5px}#ahOverlay li{padding:6px 8px;gap:8px;font-size:14px;line-height:1.3}#ahOverlay li .ahi{flex-basis:32px;height:32px;border-radius:9px}#ahOverlay li .ahi svg{width:19px;height:19px}#ahOverlay li .ahn{flex-basis:19px;height:19px;font-size:11px}#ahOverlay .ahtip,#ahOverlay .ahnote{font-size:12px;margin-top:7px}#ahOverlay .ahrow{margin-top:8px}#ahOverlay .ahbtn{min-height:40px}#ahOverlay .ahapps a{min-height:44px;font-size:14px}#ahOverlay .ahapps img{width:26px;height:26px}}
@media (prefers-reduced-motion:reduce){#ahArrow,#ahOverlay .ahcard{animation:none}}
@media print{#ahOverlay,#ahArrow{display:none!important}}`;
function ahCss(){ if(document.getElementById('ahCss')) return; const st=document.createElement('style'); st.id='ahCss'; st.textContent=AH_CSS; document.head.append(st); }

let ahWas=null; // focus to give back on close
export function ahClose(){ const o=document.getElementById('ahOverlay'), a=document.getElementById('ahArrow'); if(o) o.remove(); if(a) a.remove();
  removeEventListener('keydown',ahKey,true); if(ahWas&&ahWas.focus) try{ ahWas.focus({preventScroll:true}); }catch(e){} ahWas=null; }
export const ahIsOpen=()=>!!document.getElementById('ahOverlay');
function ahKey(e){ if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); ahClose(); } }

// Show a card. pos: where the card sits ('top', 'bottom' or '' for the middle); arrow: as in ahSteps.
function ahShow(inner, pos, arrow){
  ahClose(); ahCss(); ahWas=document.activeElement;
  const o=document.createElement('div'); o.id='ahOverlay'; o.className=pos||'';
  o.innerHTML=`<div class="ahcard" role="dialog" aria-modal="true" aria-labelledby="ahT">${inner}<button class="ahx" data-ah="close" aria-label="Close">✕</button></div>`;
  o.addEventListener('click',e=>{ if(e.target===o||e.target.closest('[data-ah="close"]')) ahClose(); });
  document.body.append(o);
  if(arrow){ const a=document.createElement('div'); a.id='ahArrow'; a.className=arrow; a.setAttribute('aria-hidden','true');
    a.innerHTML='<svg viewBox="0 0 48 48" width="58" height="58"><path d="M24 44 8 26h10V4h12v22h10z" fill="currentColor" stroke="#0f172a" stroke-width="2.5" stroke-linejoin="round"/></svg>'; document.body.append(a); }
  addEventListener('keydown',ahKey,true);
  setTimeout(()=>{ const b=o.querySelector('.ahbtn.pri')||o.querySelector('.ahx'); if(b) b.focus({preventScroll:true}); },60);
  return o;
}

// The 📲 button's action. opts: {name: Home Screen name, note: extra html under the steps (optional),
// videos: {iphone, android, mac} addresses for ▶ Watch how and the device buttons (optional), platform: for tests}. Uses the browser's own install prompt when there is one; otherwise shows the steps.
// Resolves to 'prompted' (Chrome's prompt shown), 'guide' (steps shown) or 'installed'.
export async function ahAdd(opts={}){
  if(ahInstalled()&&!opts.platform) return 'installed';
  // On a computer with videos, show the card first (its Install button calls this again with now:true),
  // so a coach can also reach the phone steps there. Android phones still install straight away.
  if(ahDeferred&&!opts.platform&&!opts.now&&opts.videos&&!ahPlatform().mobile){ ahGuide(opts); return 'guide'; }
  if(ahDeferred&&!opts.platform){ const e=ahDeferred; ahDeferred=null; try{ e.prompt(); const r=await e.userChoice; if(r&&r.outcome==='accepted') ahDone=true; }catch(err){} ahListeners.forEach(f=>f()); return 'prompted'; }
  ahGuide(opts); return 'guide';
}

// The picture guide on its own. With opts.videos it also gets iPhone / Android / Mac buttons and ▶ Watch how.
// opts.kind: which device's steps to show (default: this one).
export function ahGuide(opts={}){
  const here=opts.platform||ahPlatform(), own=ahKind(here), kind=opts.videos&&AH_KINDS[opts.kind]?opts.kind:own, mine=kind===own;
  const p=mine?here:AH_KINDS[kind].p, name=opts.name||document.title, s=ahSteps(p,name);
  const install=mine&&!p.mobile&&ahCanPrompt()&&!opts.platform; // Chrome or Edge on a computer can install from here
  const vid=ahVideoFor(p,opts.videos);
  // On a phone, keep the card clear of the arrow: arrow at the bottom → card at the top, and the other way round.
  // Another device's steps have no arrow (that button isn't on this screen), but the card stays where it was.
  const ownArrow=ahSteps(here,name).arrow, pos=here.phone?(/bottom/.test(ownArrow)?'top':'bottom'):'';
  const tabs=opts.videos?`<div class="ahtabs" role="group" aria-label="Show the steps for">${Object.entries(AH_KINDS).map(([k,v])=>`<button data-ahkind="${k}" aria-pressed="${k===kind}">${k===own?(here.ipad?'iPad':k==='mac'&&!here.mac?'Computer':v.label):v.label}</button>`).join('')}</div>`:'';
  const steps=s.steps.map(([ic,h],i)=>`<li><span class="ahn">${i+1}</span><span class="ahi">${ic}</span><span>${h}</span></li>`).join('');
  const link=!mine?`<p class="ahtip">Open <b>${ahEsc(location.host+location.pathname)}</b> on that ${p.mobile?'phone':'computer'} first.</p>`:'';
  const o=ahShow(`<h3 id="ahT">📲 ${s.title}</h3>
    <p class="ahsub">${p.mobile?'Its own icon, full screen like an app, works offline.':'It gets its own window and icon, and works offline.'}</p>${tabs}
    ${vid?`<button class="ahwatch" data-ah="watch"><span aria-hidden="true">▶</span> Watch how</button>`:''}
    <ol>${steps}</ol>${s.tip?`<p class="ahtip">${s.tip}</p>`:''}${link}${mine&&opts.note&&p.ios&&p.browser!=='inapp'?`<p class="ahnote">${opts.note}</p>`:''}
    <div class="ahrow">${s.copy||!mine?'<button class="ahbtn" data-ah="copy">Copy link</button>':''}${install?'<button class="ahbtn" data-ah="close">Not now</button><button class="ahbtn pri" data-ah="install">Install</button>':'<button class="ahbtn pri" data-ah="close">Got it</button>'}</div>`, pos, mine?s.arrow:'');
  o.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
    if(b.dataset.ahkind) ahAgain(()=>ahGuide({...opts,kind:b.dataset.ahkind}),`[data-ahkind="${b.dataset.ahkind}"]`);
    else if(b.dataset.ah==='watch') ahAgain(()=>ahWatch({...opts,kind},vid));
    else if(b.dataset.ah==='install'){ ahClose(); ahAdd({...opts,now:true}); } });
  const c=o.querySelector('[data-ah="copy"]');
  if(c) c.addEventListener('click',async()=>{ try{ await navigator.clipboard.writeText(location.href); c.textContent='✓ Copied'; }catch(e){ c.textContent='Copy failed'; } });
}
// Swap one card for another: closing the last one still gives focus back to where the coach started.
function ahAgain(open,focus){ const was=ahWas; open(); ahWas=was; const f=focus&&document.querySelector('#ahOverlay '+focus); if(f) setTimeout(()=>f.focus({preventScroll:true}),70); }

// ▶ Watch how: the video in the same card, with ‹ Steps to go back. It streams, so offline says so.
function ahWatch(opts,src){
  const o=ahShow(`<h3 id="ahT">📲 ${AH_KINDS[opts.kind].label}: watch how</h3>
    <video class="ahvid" src="${ahEsc(src)}" controls playsinline autoplay preload="auto"><track kind="captions" srclang="en" label="English" src="${ahEsc(src.replace(/\.mp4$/,'.vtt'))}"></video>
    <p class="ahtip">The words are on the video too, so it works with the sound off.</p>
    <div class="ahrow"><button class="ahbtn" data-ah="steps">‹ Steps</button><button class="ahbtn pri" data-ah="close">Done</button></div>`,'','');
  if(opts.kind==='mac') o.querySelector('.ahcard').classList.add('wide');
  o.querySelector('[data-ah="steps"]').addEventListener('click',()=>ahAgain(()=>ahGuide(opts)));
  const v=o.querySelector('video'), tip=o.querySelector('.ahtip');
  v.addEventListener('error',()=>{ if(!v.isConnected) return; v.hidden=true; tip.textContent='The video streams from the site, so it needs an internet connection. The steps work without one.'; });
}

// The homepage's chooser: which app to add. apps: [{name, href, icon}]. Each link opens that
// app with #add-home, and the app opens its own guide (or install prompt) at once, because
// each app keeps its own saved plans and gets its own icon.
export function ahChooser(apps, opts={}){
  const p=opts.platform||ahPlatform();
  ahShow(`<h3 id="ahT">📲 Add an app to your Home Screen</h3>
    <p class="ahsub">Pick your sport. It opens, then shows the ${p.ios?'two or three taps':'one tap'} that ${p.mobile?'put it on your Home Screen':'install it'}. Each app gets its own icon and keeps its own plans.</p>
    <nav class="ahapps" aria-label="Apps">${apps.map(a=>`<a href="${ahEsc(a.href)}#add-home">${a.icon?`<img src="${ahEsc(a.icon)}" alt="">`:''}${ahEsc(a.name)}</a>`).join('')}</nav>
    <div class="ahrow"><button class="ahbtn" data-ah="close">Close</button></div>`, '', '');
}

// An app opened from the homepage chooser (…#add-home): take the hash off the address (so the
// Home Screen icon opens the plain app) and report it, so the app can open the guide.
export function ahFromLink(){
  if(location.hash!=='#add-home') return false;
  try{ history.replaceState(history.state,'',location.pathname+location.search); }catch(e){}
  return true;
}
