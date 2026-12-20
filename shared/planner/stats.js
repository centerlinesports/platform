// 📊 Usage counts with GoatCounter (goatcounter.com): which features coaches actually use.
// Privacy first: no cookies, nothing stored about the person, no third-party script, and no
// plan, drill, roster or typed text ever leaves the device. Each count is one image request
// to GoatCounter with a path such as /hockey/use/run-practice. GoatCounter itself keeps no
// IP addresses or personal data.
//
// What is counted: one page view per app open, the level in use (🟢🔵🟣) once per session,
// and the first use in a session of each feature in STATS_TRACK below (so a coach pressing Play
// ten times is one count). Not counted: test browsers, Do Not Track, http/file pages,
// localhost, and any device where the coach unticked Settings → Data & sync → Usage counts.
//
// GOATCOUNTER_CODE is the site code (the "MYCODE" in MYCODE.goatcounter.com); '' turns counting off.
// localStorage centerlineStats = 'off' (the switch on the site's Privacy page) turns it off for every app on the device.
// A pack opts in by importing this module last, just before boot.js.
import { G } from './g.js';
import { saveSettings } from './data.js';
import { ACT } from './actions.js';
import { SPORT } from 'sport/sport.js';
import { $ } from './util.js';

export const GOATCOUNTER_CODE='centerlinesports'; // centerlinesports.goatcounter.com

// Feature buttons (ACT names) and the name each is counted under.
const STATS_TRACK={runStart:'run-practice',revSave:'practice-review',revNext:'next-practice',bench:'bench-mode',tour:'tour-start',tourKeep:'tour-finished',tourDrop:'tour-finished',
  library:'library',libSave:'library-save',newPlanMenu:'new-plan',newFromTpl:'template',history:'version-history',
  aiOpen:'ai-describe',aiChange:'ai-change',aiPlanOpen:'ai-plan',aiSeasonOpen:'ai-season',aiPhoto:'ai-photo',aiQuick:'ai-easier-harder',
  sharePlan:'share-plan',shareDrill:'share-drill',parentLink:'parent-link',openLink:'open-link',claudeLinks:'claude-links',
  planPdf:'practice-pdf',pdf:'drill-pdf',img:'drill-png',video:'video',print:'print',
  exportAll:'backup',exportPlan:'export-plan',importPlans:'import',
  team:'team',attend:'attendance',useLines:'use-lines',mkGroups:'groups',
  exOpen:'exchange',exAdd:'exchange-copy',exSend:'exchange-share',pbTab:'playbook',pbNew:'new-play',fbRoute:'route-tree',fbBlock:'blocking',
  settings:'settings',ask:'help-chat',help:'how-to',levelPick:'level-picker',showAll:'show-everything',syncOn:'sync-on',loop:'loop'};

const STATS_KEY=SPORT.id+'Planner.counted'; // sessionStorage: what this session already counted
export function statsOn(){
  if(!GOATCOUNTER_CODE) return false;
  if(location.protocol!=='https:'||!/(^|\.)centerlinesports\.app$/.test(location.hostname)) return false; // the live site only: not previews, test servers or files
  if(navigator.webdriver) return false; // automated test browsers
  if(navigator.doNotTrack==='1'||window.doNotTrack==='1') return false;
  try{ if(localStorage.getItem('centerlineStats')==='off') return false; }catch(e){}
  return !(G.settings&&G.settings.stats===false);
}
// count('use/bench-mode', 'Bench mode', true): one hit. Page views use event=false.
export function count(path,title='',event=false){
  if(!statsOn()) return false;
  const q=new URLSearchParams({p:`/${SPORT.id}/${path}`.replace(/\/+$/,'')||'/',t:title,rnd:Math.random().toString(36).slice(2,8)});
  if(event) q.set('e','true'); else { if(document.referrer) q.set('r',document.referrer); q.set('s',`${screen.width},${screen.height},${devicePixelRatio||1}`); }
  try{ new Image().src=`https://${GOATCOUNTER_CODE}.goatcounter.com/count?${q}`; }catch(e){ return false; }
  return true;
}
// Once per session for each name.
export function countOnce(name,title){ let seen=[]; try{ seen=JSON.parse(sessionStorage.getItem(STATS_KEY)||'[]'); }catch(e){}
  if(seen.includes(name)) return false; if(!count('use/'+name,title||name,true)) return false;
  seen.push(name); try{ sessionStorage.setItem(STATS_KEY,JSON.stringify(seen)); }catch(e){} return true; }

// Wrap each tracked button. 3D is the camera button with data-v="3d".
for(const [act,name] of Object.entries(STATS_TRACK)){ const f=ACT[act]; if(typeof f!=='function') continue;
  const w=function(...a){ try{ countOnce(name); }catch(e){} return f.apply(this,a); }; w.toString=()=>f.toString(); ACT[act]=w; } // toString: tests read a wrapped action's source
if(typeof ACT.cam==='function'){ const cam=ACT.cam; ACT.cam=function(b,...a){ try{ if(b&&b.dataset&&b.dataset.v==='3d') countOnce('3d-view'); }catch(e){} return cam.call(this,b,...a); }; ACT.cam.toString=()=>cam.toString(); }

// Settings → Data & sync: the switch, shown only once counting is set up.
G.hooks.settings.push(()=>{ if(!GOATCOUNTER_CODE) return; const sb=$('#syncBox'); if(!sb||$('#statsSec')) return;
  sb.insertAdjacentHTML('afterend',`<div id="statsSec"><h4>📊 Usage counts</h4><label class="chk"><input type="checkbox" id="sStats"${G.settings.stats===false?'':' checked'}> Count which features are used</label>
  <p class="note" style="margin-top:2px">Helps us see which features coaches use, with GoatCounter. Only a feature's name is counted (like “run practice”), never your plans, names or anything you type. No cookies, no tracking across sites, and Do Not Track is respected. To turn counts off for every app on this device, use the <a href="/privacy/#counts" target="_blank" rel="noopener">Privacy page</a>.</p></div>`);
  $('#sStats').addEventListener('change',e=>{ G.settings.stats=e.target.checked; saveSettings(); }); });

// The page view and the level, once the app has its settings and plans.
function statsStart(tries=0){ if(!G.db){ if(tries<40) setTimeout(()=>statsStart(tries+1),500); return; }
  count('',document.title); // the app opened: /hockey, /soccer, /football
  const lv=window.LEVEL&&window.LEVEL.level&&window.LEVEL.level(); if(lv) countOnce('level-'+lv,'Level '+lv); }
setTimeout(()=>statsStart(),1500);
window.STATS={count,countOnce,statsOn,STATS_TRACK,code:GOATCOUNTER_CODE};
