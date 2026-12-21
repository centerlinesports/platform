// 🟢 Rookie, 🔵 Coach, 🟣 Pro: how much of the app shows.
// A display setting only. Nothing is paid for or locked, a hidden feature keeps its data
// (a drill with stations still has them, a lane still draws), and ⋯ → Show everything or
// Settings brings it all back. G.settings.level is per device, like the rest of Settings.
//
// How it hides things: <body data-level="rookie|coach|pro"> plus one generated style sheet
// (FEATURES below, each with the CSS selectors of the buttons and sections that open it),
// and G.toolOff(t) for toolbar tools (render.js). Selectors for a feature a sport doesn't
// have simply match nothing, so every pack can share one map.
//
// A pack opts in by importing this module after actions.js (and after view3d.js / playbook.js).
import { G } from './g.js';
import { SSTORE } from './constants.js';
import { saveSettings } from './data.js';
import { closeMenu, closeModal, openModal } from './menu.js';
import { ACT } from './actions.js';
import { renderAll } from './render.js';
import { canEdit, modal } from './state.js';
import { KIND, OBJ_NAMES, SPORT, TERM } from 'sport/sport.js';
import { store } from './storage.js';
import { $, esc, toast } from './util.js';

export const LEVELS=[
  {id:'rookie',dot:'🟢',name:'Rookie',who:'Parent volunteers and first-time coaches'},
  {id:'coach',dot:'🔵',name:'Coach',who:'Most team coaches'},
  {id:'pro',dot:'🟣',name:'Pro',who:'Club directors and power users'}];
const RANK={rookie:0,coach:1,pro:2};
const lvOf=id=>LEVELS.find(l=>l.id===id)||LEVELS[1];

// Each feature: the lowest level that shows it, its line in the picker (only listed when the
// app has it: has() or one of its selectors is on the page), and what to hide below that level.
const has3D=()=>!!document.querySelector('#camSeg [data-v="3d"]');
const PRO_TOOLS=SPORT.proTools||[]; // sport.js: line types and people only Pro shows (hockey: Lane, One-timer…)
export const FEATURES=[
  {id:'ai',min:'coach',say:'✨ AI tools: describe a drill, change it, plan a practice or a 📅 season, 📷 photo to drill',
   sel:['[data-act=menuSub][data-v=ai]','[data-act^=ai]','[data-act=pbAI]','.stabs [data-v=ai]']},
  {id:'playbook',min:'coach',say:'Playbook tab',has:()=>G.pbOptional&&!!document.querySelector('.pbtabs'),sel:['body.pbopt .pbtabs']},
  {id:'routes',min:'coach',say:'↗ Route tree and 🧱 blocking calls for the whole line',has:()=>!!ACT.fbRoute,sel:['[data-act=fbRoute]','[data-act=fbBlock]']},
  {id:'stations',min:'coach',say:'Stations and rotations',has:()=>true,sel:['#stnBox']},
  {id:'roster',min:'coach',say:'👥 Team roster, names on players, attendance and groups',has:()=>true,
   sel:['[data-feat~=roster]','[data-act=assignRoster]','[data-act=team]','[data-act=attend]','[data-act=useLines]','#teamBox','[data-act=teamTab]']},
  {id:'bench',min:'coach',say:'🏟 Bench mode: big buttons and a huge timer for the bench or sideline',has:()=>!!ACT.bench,sel:['[data-act=bench]']},
  {id:'parents',min:'coach',say:'👪 Parent & player link',has:()=>!!ACT.parentLink,sel:['[data-act=parentLink]','[data-act=openLastTeam]']},
  {id:'exchange',min:'coach',say:'🌐 Drill exchange',has:()=>!!ACT.exOpen,sel:['[data-act=exOpen]','[data-act=exSend]','[data-act=exLib]','[data-act=exTab]']},
  {id:'sync',min:'coach',say:'🔄 Sync between your devices',has:()=>true,sel:['#syncSec','#syncBox']},
  {id:'hl',min:'coach',say:`Game-style highlights for the player with the ${TERM.ball}`,has:()=>true,sel:['[data-feat~=hl]']},
  {id:'sound',min:'coach',say:'🔊 Drill sounds: whistle, passes, shots, saves',has:()=>!!document.querySelector('#btnSound'),sel:['#btnSound','[data-feat~=sound]']},
  {id:'voice',min:'coach',say:'🗣 Read aloud: the drill notes and step captions while it plays',has:()=>!!document.querySelector('#btnVoice'),sel:['#btnVoice','[data-feat~=voice]']},
  {id:'soundline',min:'pro',say:'🔊 Pick a line’s sound by hand',has:()=>!!document.querySelector('#btnSound'),sel:['[data-feat~=soundline]']},
  {id:'lock',min:'coach',say:'🔒 Lock editing with a password',has:()=>true,sel:['.stabs [data-v=lock]']},
  {id:'3d',min:'pro',say:'🧊 3D view and 👁 player\'s eye',has:has3D,sel:['#camSeg [data-v="3d"]','[data-feat~=v3]']},
  {id:'aiapp',min:'pro',say:'🟣 AI with your Claude app: copy and paste, no key needed',has:()=>true,sel:['[data-feat~=aiapp]']},
  {id:'video',min:'pro',say:'🎬 Animation video',has:()=>true,sel:['[data-act=video]']},
  {id:'tools',min:'pro',say:'Extra tools: '+PRO_TOOLS.map(t=>(KIND[t]&&KIND[t].label)||OBJ_NAMES[t]||t).join(', '),has:()=>PRO_TOOLS.length>0,
   sel:PRO_TOOLS.map(t=>`[data-act=kind][data-v="${t}"]:not(.on)`)},
  {id:'looks',min:'pro',say:`Every ${TERM.surface} look and the print style`,has:()=>true,
   sel:['#rinkTiles>.rtile:nth-child(n+4):not(.on)','[data-feat~=looks]']}];
// What every level has, for the picker.
const BASICS=()=>[`Draw players and lines on the ${TERM.surface}, then ▶︎ play them`,'Plans, 📚 drill library, templates and ready-made practices','▶︎ Run practice timer, 🖨 print and PDF, 🔗 share links, 💾 backup'];

/* ---------------- the current level ---------------- */
// A device that used the app before levels existed keeps everything (Pro) if its owner closes the
// first-run picker without choosing; a new device gets Coach. Automated test browsers start in Pro
// and never see the picker, so the smoke tests reach every feature.
let hadSettings=false; try{ hadSettings=!!localStorage.getItem(SSTORE); }catch(e){}
const robot=()=>!!navigator.webdriver&&!window.__levelPicker;
export const level=()=>RANK[G.settings.level]!=null?G.settings.level:(hadSettings||robot()?'pro':'coach');
export const showingAll=()=>!!G.settings.showAll&&level()!=='pro';
export const effLevel=()=>showingAll()?'pro':level();
export const shows=id=>{ const f=FEATURES.find(x=>x.id===id); return !f||RANK[effLevel()]>=RANK[f.min]; };

const lvCss=document.createElement('style'); lvCss.id='levelCss';
lvCss.textContent=['rookie','coach'].map(lv=>{ const sel=FEATURES.filter(f=>RANK[f.min]>RANK[lv]).flatMap(f=>f.sel);
  return sel.length?`body[data-level=${lv}] :is(${sel.join(',')}){display:none!important}`:''; }).join('\n')+`
.lvseg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:2px 0 6px}
.lvseg button{border:1.5px solid var(--line,#e2e8f0);background:#fff;border-radius:10px;padding:7px 4px;font:inherit;font-size:14px;font-weight:700;color:inherit;display:flex;align-items:center;justify-content:center;gap:5px;min-height:40px}
.lvseg button.on{border-color:#2563eb;background:#eff6ff;color:#1e3a8a}
.lvrow{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:0 0 8px;font-size:13px;color:#475569}
.lvrow .chk{margin:0}.lvrow a{color:#2563eb;font-weight:600}
.lvpick .lvcards{display:grid;gap:8px;margin:10px 0 6px}
.lvcard{display:block;width:100%;text-align:left;border:2px solid var(--line,#e2e8f0);background:#fff;border-radius:12px;padding:10px 12px;font:inherit;color:inherit;cursor:pointer}
.lvcard:hover{border-color:#93c5fd}.lvcard.on{border-color:#2563eb;background:#eff6ff}
.lvcard .lvh{display:flex;align-items:center;gap:8px;font-size:17px;font-weight:800}
.lvcard .lvh small{font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;background:#dbeafe;color:#1e40af;border-radius:6px;padding:2px 6px}
.lvcard .lvwho{font-size:13px;color:#64748b;margin:1px 0 4px}
.lvcard ul{margin:0;padding-left:18px;font-size:13.5px;line-height:1.4}
.lvcard li.plus{list-style:'＋ ';}
.lvpick .note{font-size:12.5px}
@media (max-width:400px){.lvcard{padding:8px 10px}.lvcard ul{font-size:13px}}`;
document.head.append(lvCss);

// Put the level on <body>; step off anything that just went out of sight.
export function applyLevel(){
  const lv=effLevel(); document.body.dataset.level=lv; document.body.classList.toggle('pbopt',!!G.pbOptional);
  G.toolOff=RANK[lv]<2&&PRO_TOOLS.length?(t=>PRO_TOOLS.includes(t)):null;
  if(G.toolOff&&G.toolOff(G.tool)) G.tool='select';
  if(!shows('3d')&&G.cam==='3d'&&ACT.cam) ACT.cam({dataset:{v:'flat'}});
  if(!shows('playbook')&&G.pbOptional&&G.plan&&G.plan.book&&ACT.pbTab) setTimeout(()=>ACT.pbTab({dataset:{v:'prac'}}),0);
}
export function setLevel(id,{quiet}={}){
  if(!RANK.hasOwnProperty(id)) return; G.settings.level=id; G.settings.showAll=false; saveSettings();
  applyLevel(); renderAll(); syncSettingsRow();
  if(!quiet){ const l=lvOf(id); toast(`${l.dot} ${l.name}: ${id==='pro'?'everything shows':'change it anytime in ⚙︎ Settings'}`); }
}
export function setShowAll(on){ G.settings.showAll=!!on; saveSettings(); applyLevel(); renderAll(); syncSettingsRow();
  toast(on?'👁 Showing everything':`${lvOf(level()).dot} Back to ${lvOf(level()).name}`); }

/* ---------------- the picker (first open, and "What's in each level") ---------------- */
function cardH(l,cur){
  const mine=FEATURES.filter(f=>f.min===l.id&&(f.has?f.has():f.sel.some(s=>{ try{ return document.querySelector(s.replace(/:not\(\.on\)$/,'')); }catch(e){ return false; } })));
  const items=l.id==='rookie'?BASICS().map(t=>`<li>${esc(t)}</li>`).join(''):`<li>Everything in ${l.id==='coach'?'🟢 Rookie':'🔵 Coach'}, plus:</li>`+mine.map(f=>`<li class="plus">${esc(f.say)}</li>`).join('');
  return `<button class="lvcard${cur===l.id?' on':''}" data-act="levelSet" data-v="${l.id}" aria-pressed="${cur===l.id}"><span class="lvh"><span aria-hidden="true">${l.dot}</span>${l.name}${l.id==='coach'?'<small>Most coaches</small>':''}</span><div class="lvwho">${esc(l.who)}</div><ul>${items}</ul></button>`;
}
export function openLevelPicker(first){
  closeMenu(); const cur=first?'':level();
  openModal(`<div class="lvpick"><h3 style="margin-bottom:2px">${first?'How much do you want to see?':'Rookie, Coach or Pro'}</h3>
  <p class="note" style="margin:0">Pick the level that fits you. Everything stays free; this only makes the menus shorter.</p>
  <div class="lvcards">${LEVELS.map(l=>cardH(l,cur)).join('')}</div>
  <p class="note">Change it anytime in ⚙︎ Settings, or tap ⋯ → 👁 Show everything for a moment. Hidden features keep your work: nothing is deleted.</p>
  ${first?'':'<div class="row"><button class="btn pri" data-act="closeModal">Done</button></div>'}</div>`);
}
ACT.levelSet=b=>{ closeModal(); setLevel(b.dataset.v); };
ACT.levelPick=()=>openLevelPicker(false);
ACT.showAll=()=>{ closeMenu(); setShowAll(!showingAll()); };

// The first time the app opens with levels, once nothing else is on screen (no splash, no
// shared link, not running a practice, not locked). Closing it without a choice keeps the default.
function maybeAsk(tries=0){
  if(RANK.hasOwnProperty(G.settings.level)||robot()) return;
  const busy=!G.db||store.down||G.run||!canEdit()||modal.classList.contains('show')||$('#splash')||/^#./.test(location.hash);
  if(busy){ if(tries<40) setTimeout(()=>maybeAsk(tries+1),1500); return; }
  openLevelPicker(true);
  // Closing it any other way (Esc, tapping outside) settles on the default so it doesn't ask again.
  const mo=new MutationObserver(()=>{ if(modal.classList.contains('show')) return; mo.disconnect();
    if(!RANK.hasOwnProperty(G.settings.level)){ G.settings.level=level(); saveSettings(); applyLevel(); renderAll(); } });
  mo.observe(modal,{attributes:true,attributeFilter:['class']});
}

/* ---------------- ⋯ menu rows and the Settings row ---------------- */
G.levelMenuH=()=>{ if(!G.editMode) return ''; const l=lvOf(level()), all=showingAll();
  const it=(a,ic,t,s)=>`<button role="menuitem" data-act="${a}"><span class="mic">${ic}</span><span class="msl">${t}${s?`<small>${s}</small>`:''}</span></button>`;
  return it('levelPick',l.dot,`Level: ${l.name}`,all?'Showing everything for now':'Rookie, Coach or Pro')
    +(l.id==='pro'?'':all?it('showAll',l.dot,`Back to ${l.name}`,'Hide the extras again'):it('showAll','👁','Show everything','Every feature, until you switch back'))+'<hr>'; };
function settingsRowH(){ const cur=level();
  return `<div class="lvset"><div class="lvseg" role="group" aria-label="Level">${LEVELS.map(l=>`<button data-act="levelSeg" data-v="${l.id}" class="${cur===l.id?'on':''}" aria-pressed="${cur===l.id}"><span aria-hidden="true">${l.dot}</span>${l.name}</button>`).join('')}</div>
  <div class="lvrow">${cur==='pro'?'<span>🟣 Pro shows everything.</span>':`<label class="chk"><input type="checkbox" id="lvAll"${showingAll()?' checked':''}> 👁 Show everything for now</label>`}<a href="#" data-act="levelPick">What's in each?</a></div></div>`; }
function syncSettingsRow(){ const box=document.querySelector('#modal .lvset'); if(box) box.outerHTML=settingsRowH(); wireRow(); }
function wireRow(){ const c=$('#lvAll'); if(c) c.addEventListener('change',()=>setShowAll(c.checked)); }
ACT.levelSeg=b=>setLevel(b.dataset.v);
G.hooks.settings.push(()=>{ const t=document.querySelector('#modal .stabs'); if(!t||document.querySelector('#modal .lvset')) return; t.insertAdjacentHTML('beforebegin',settingsRowH()); wireRow(); });
// Settings tabs that the level hides: open the first one that shows instead.
G.hooks.settings.push(()=>{ const on=document.querySelector('#modal .stabs button.on'); if(on&&getComputedStyle(on).display==='none') document.querySelector('#modal .stabs button')?.click(); });

/* ---------------- start ---------------- */
G.hooks.pre.unshift(applyLevel);
applyLevel();
setTimeout(()=>maybeAsk(),2600); // after the splash (2.2 s)
// Test and console hooks.
window.LEVEL={level,effLevel,shows,setLevel,setShowAll,openLevelPicker,FEATURES,maybeAsk};
