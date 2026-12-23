// 📲 Add to Home Screen in the planners. The guide itself is shared/install-guide.js (the
// homepage uses it too); this module puts it in the app:
//  - a blue notice bar under the top bar on iPhone, iPad and Android while the app is open in
//    the browser (not yet from the Home Screen): 📲 Add to Home Screen, or Not now (30 days);
//  - ⋯ → 💬 Help → 📲 Add to Home Screen, any time it isn't installed (computers too);
//  - the guide has ▶ Watch how and iPhone / Android / Mac buttons, to show someone else's device;
//  - an app opened from the homepage's chooser (…#add-home) opens the guide straight away.
// On Android Chrome the button installs at once (the browser's own prompt). Hidden once installed.
// A pack opts in by importing this module after actions.js.
import { G } from './g.js';
import { DBNAME } from './constants.js';
import { closeMenu, MENU_SUBS, renderNotice } from './menu.js';
import { ACT } from './actions.js';
import { ahAdd, ahCanPrompt, ahFromLink, ahInstalled, ahOnChange, ahPlatform } from '../install-guide.js';

const ADDHOME_KEY=DBNAME+'.addHomeLater'; // time of the last Not now
const addHomeName=()=>(document.querySelector('meta[name="apple-mobile-web-app-title"]')||{}).content||document.title;
// iPhone and iPad keep a Home Screen app's plans apart from Safari's (WebKit bug 181849).
const ADDHOME_NOTE='Plans already in Safari? The new icon keeps its own copy. Export them here first (⋯ → 💾 Backup &amp; import → Export all plans), then Import plans in the app.';
// ▶ Watch how: one set of videos for every sport, kept in hockey's folder (tools/tutorials/scripts/03-home-screen.mjs).
export const ADDHOME_VIDEOS=Object.fromEntries(['iphone','android','mac'].map(d=>[d,(/\/src\/app\.html$/.test(location.pathname)?'../':'')+`../hockey/tutorials/home-screen-${d}.mp4`]));
const addHomeRobot=()=>!!navigator.webdriver&&!window.__addHome; // test browsers: no notice unless a test asks
export function addHomeOffer(){
  if(ahInstalled()||G.run) return false;
  const p=ahPlatform(); if(!p.mobile&&!ahCanPrompt()) return false;
  if(addHomeRobot()) return false;
  let later=0; try{ later=+localStorage.getItem(ADDHOME_KEY)||0; }catch(e){}
  return Date.now()-later>30*864e5;
}
// The notice bar's text (menu.js renderNotice shows it when nothing more urgent is there).
G.addHomeNoticeH=()=>addHomeOffer()?`<span class="msg">📲 <b>Put ${addHomeName()} on your Home Screen.</b> One tap opens it full screen, like an app, even with no signal.</span><button class="btn pri" data-act="addHome">${ahCanPrompt()?'Install':'📲 Add to Home Screen'}</button><button class="btn" data-act="addHomeLater">Not now</button>`:'';
export function addHome(){ closeMenu(); return ahAdd({ name:addHomeName(), note:ADDHOME_NOTE, videos:ADDHOME_VIDEOS }).then(r=>{ renderNotice(); return r; }); }
ACT.addHome=()=>addHome();
ACT.addHomeLater=()=>{ try{ localStorage.setItem(ADDHOME_KEY,String(Date.now())); }catch(e){} renderNotice(); };
{ const help=MENU_SUBS.help[2]; MENU_SUBS.help[2]=()=>[...help(),...(ahInstalled()?[]:[['addHome','📲','Add to Home Screen','Open it like an app, even offline']])]; }
ahOnChange(()=>{ if(G.db) renderNotice(); });
// Opened from the homepage's 📲 chooser: show the guide once the intro screen has gone.
if(ahFromLink()) setTimeout(()=>{ if(!ahInstalled()) addHome(); },2500);
(()=>{ const st=document.createElement('style'); st.id='addHomeCss'; st.textContent='#notice.addHome{background:#e0f2fe;border-bottom-color:#7dd3fc;color:#0c4a6e}'; document.head.append(st); })();
