// 🦓 Hockey Officiating: the top of the Plans panel. Four color cards, a Continue line and two small buttons.
//
//   Continue        opens again what was used last on this device (settings.ofCont)
//   🙋 Make the call  Mixed game, Official's eyes, then every subject; the Make the call / Show me the call switch
//   📖 Learn          signals, rulebook quiz, tough moments, penalty clock
//   🏒 Game day       pre-game checklist, game log
//   📈 My progress    its line says what to work on; opens the window in offprog.js
//
// A new feature is one more row in OH_CARDS (or, for a new set of plays, nothing: subjects come from OFFICIAL_PLANS), and a line
// in OH_CONT if Continue should offer it. The rows look like ＋ New plan's and use its styles (planpick.js).
// The switch also stands above the drills of any plan that has calls (#ofModeBox), because that is where it matters.
import { G } from '../../shared/planner/g.js';
import { ACT } from '../../shared/planner/actions.js';
import { SSTORE } from '../../shared/planner/constants.js';
import { saveSettings } from '../../shared/planner/data.js';
import { closeModal, openModal } from '../../shared/planner/menu.js';
import { PP_TONES } from '../../shared/planner/planpick.js';
import { modal } from '../../shared/planner/state.js';
import { $, esc } from '../../shared/planner/util.js';
import { glAll } from './gamelog.js';
import { MX_SIZES } from './mixgame.js';
import { OFFICIAL_PLANS } from './offdrills.js';
import { callsOf, ofOn, ofSetMode } from './officials.js';
import { opkCalls } from './offpick.js';
import { ofSubjName, ofSums, ofWeak } from './offprog.js';
import { PEN_CLOCK, PEN_GROUPS } from './penclock.js';
import { OF_POSTGAME, OF_PREGAME } from './pregame.js';
import { OF_QUIZ } from './quizdata.js';
import { ofModeH, ofShowOn } from './showcall.js';
import { oeIcon } from './eyeicon.js';
import { SIGNALS } from './signals.js';
import { TOUGH, TOUGH_GROUPS } from './tough.js';

/* ---------------- the cards ---------------- */
const ohTicks=(list,key)=>{ const all=list.flatMap(g=>g[2]), on=G.settings[key]||{}, n=all.filter(i=>on[i[0]]).length; return n?`${n} of ${all.length} done`:''; };
const ohCount=a=>a.reduce((n,i)=>n+i.steps.length,0);
// Rows: {act, v, icon, name, sub}. sub may be a function, for what changes.
const OH_CARDS=[
  {id:'call',icon:'🙋',tone:'blue',name:'Make the call',sub:'Icing, offside, mixed game'},
  {id:'learn',icon:'📖',tone:'teal',name:'Learn',sub:'Signals, quiz, tough moments',rows:[
    {act:'ofSignals',icon:'✋',name:'Signals',sub:`All ${SIGNALS.length}, and a quiz`},
    {act:'rqOpen',icon:'📖',name:'Rulebook quiz',sub:`${OF_QUIZ.reduce((n,p)=>n+p[2].length,0)} questions, practice or test`},
    {act:'toughOpen',icon:'🗣',name:'Tough moments',sub:`${TOUGH.length} situations with coaches and players`},
    {act:'clockOpen',icon:'⏱',name:'Penalty clock',sub:`${ohCount(PEN_CLOCK)} questions: who sits, who comes out`}]},
  {id:'game',icon:'🏒',tone:'amber',name:'Game day',sub:'Checklists and game log',rows:[
    {act:'pgOpen',v:'',icon:'☑',name:'Pre-game checklist',sub:()=>ohTicks(OF_PREGAME,'ofPregame')||'From your bag to the anthem'},
    {act:'pgOpen',v:'post',icon:'☑',name:'After the game',sub:()=>ohTicks(OF_POSTGAME,'ofPostgame')||'From the handshakes to your room'},
    {act:'glOpen',icon:'📓',name:'Game log',sub:()=>{ const n=glAll().length; return n?`${n} game${n===1?'':'s'}`:'How it went, in two minutes'; }}]},
  {id:'prog',icon:'📈',tone:'violet',name:'My progress',sub:()=>ohProg(),act:'opOpen'}];

const ohSub=x=>typeof x.sub==='function'?x.sub():x.sub||'';
const OH_EYES=oeIcon(26);
const ohRow=(x,big)=>`<button class="ohr${big?' ohc':''}" style="--t:${PP_TONES[x.tone]||'inherit'}" data-act="${big&&!x.act?'ohCard':x.act}" data-v="${esc(big&&!x.act?x.id:x.v||'')}">${x.icon?`<span class="ohi" aria-hidden="true">${x.icon}</span>`:''}<span class="oht"><b>${esc(x.name)}</b><small>${esc(ohSub(x))}</small></span><span class="ohg" aria-hidden="true">›</span></button>`;

// What the My progress card says. The panel is drawn often, so it is only added up again when an answer or a game was saved.
let ohWas=null, ohTxt='';
function ohProg(){ const now=['.ofAnswers','.ofGames'].map(k=>localStorage.getItem(SSTORE+k)).join('|'); if(now===ohWas) return ohTxt; ohWas=now;
  const sums=ofSums(), weak=ofWeak(sums).slice(0,2).map((s,i)=>i?s.name.charAt(0).toLowerCase()+s.name.slice(1):s.name);
  return ohTxt=weak.length?'Work on: '+weak.join(', '):sums.some(s=>s.tried)?'Nothing missed right now':'Your score in each subject'; }

/* ---------------- a card's window ---------------- */
const ohGroup=(tone,rows,name)=>`<div class="ppc" style="--t:${PP_TONES[tone]||PP_TONES.gray}">${name?`<h5>${esc(name)}</h5>`:''}${rows.map(r=>typeof r==='string'?r:ohRow(r)).join('')}</div>`;
const ohSmall=(act,v,name,small)=>`<button data-act="${act}" data-v="${esc(v)}"><b>${esc(name)}</b><small>${esc(small)}</small></button>`;
function ohCallH(){ const eyes=OFFICIAL_PLANS.filter(t=>/^ofEyes./.test(t.id)), all=OFFICIAL_PLANS.find(t=>t.id==='ofEyes'), show=ofShowOn();
  return ohGroup('blue',[{act:'mixOpen',icon:'🎲',name:'Mixed game',sub:'Every kind of call, against a period clock'},
      {act:'crOpen',icon:'👥',name:'Class on phones',sub:'The play runs here, everyone makes the call on a phone'},
      ...(all?[{act:'ofTrain',v:'ofEyes',icon:OH_EYES,name:'Official’s eyes',sub:`${all.drills.length} plays in 3D from where you stand`}]:[]),
      ...(eyes.length?[`<div class="ohs">${eyes.map(t=>`<button class="btn" data-act="ofTrain" data-v="${t.id}">Only ${esc(t.name.replace(/^.*: /,''))}</button>`).join('')}</div>`]:[])],'Like a real game')
   +`<h4 class="ohh">By subject</h4><div class="ofmode ohm" role="group" aria-label="How calls work">${[['ask','🙋 Make the call'],['show','👁 Show me the call']].map(([v,n])=>`<button data-act="ohMode" data-v="${v}" aria-pressed="${(v==='show')===show}">${n}</button>`).join('')}</div><p class="note" id="ohHow" style="margin:0 0 6px">${show?'The officials make the call and you watch how.':'The play stops and you make the call.'}</p>`
   +opkCalls().map(g=>ohGroup(g.tone,g.items.map(i=>ohSmall('ofTrain',i.v,i.name,i.small)),g.name)).join(''); }
function ohOpen(id){ const c=OH_CARDS.find(x=>x.id===id); if(!c) return;
  openModal(`<div class="shead" style="margin-bottom:8px"><h3>${c.icon} ${esc(c.name)}</h3><button class="btn" data-act="closeModal">Close</button></div><div class="pp" data-card="${id}">${id==='call'?ohCallH():ohGroup(c.tone,c.rows)}</div>`); }
ACT.ohCard=b=>ohOpen(b.dataset.v);
ACT.ohMode=b=>{ if((b.dataset.v==='show')===ofShowOn()) return; const top=modal.firstElementChild.scrollTop; ofSetMode(b.dataset.v); ohOpen('call'); modal.firstElementChild.scrollTop=top; modal.querySelector(`[data-act=ohMode][data-v=${b.dataset.v}]`).focus({preventScroll:true}); };
// A window opened from a card gets a way back to it.
modal.addEventListener('click',e=>{ const b=e.target.closest('.pp[data-card] .ohr'), c=b&&OH_CARDS.find(x=>x.id===b.closest('.pp').dataset.card); if(!c) return;
  setTimeout(()=>{ const h=modal.querySelector('.shead'); if(h&&!modal.querySelector('.pp[data-card],[data-act=ohCard]')) h.insertAdjacentHTML('afterbegin',`<button class="btn" data-act="ohCard" data-v="${c.id}">‹ Back</button>`); },0); });

/* ---------------- Continue ---------------- */
// {action: v => what it is called, or '' when it is no longer there}. Only the action and its v (and k) are saved, so the words
// always match what opens. A round starts from the beginning, with the plays or questions in a new order.
const ohIn=(list,v,all)=>{ const g=list.find(x=>x[0]===v); return g?': '+g[2]:v==='all'?all||'':null; };
const ohSay=(name,rest)=>rest==null?'':name+rest;
const OH_CONT={
  ofTrain:v=>{ const t=v&&OFFICIAL_PLANS.find(x=>x.id===v&&x.train); return t?t.name.replace(/^Make the call: ./,s=>s.slice(-1).toUpperCase()):''; },
  mxGo:v=>MX_SIZES[v]?'Mixed game: '+MX_SIZES[v][0].toLowerCase():'',
  rqGo:v=>v==='all'?'Rulebook quiz':OF_QUIZ[+v]?'Rulebook quiz: '+OF_QUIZ[+v][0]:'',
  toughGo:v=>ohSay('Tough moments',ohIn(TOUGH_GROUPS,v)), clockGo:v=>ohSay('Penalty clock',ohIn(PEN_GROUPS,v)),
  ofSignals:()=>'Signals', sgQuiz:()=>'Signals quiz', pgOpen:v=>v==='post'?'After the game':'Pre-game checklist', glOpen:()=>'Game log',
  opGo:v=>ofSubjName(v)?'Practice: '+ofSubjName(v):''};
const ohCont=()=>{ const c=G.settings.ofCont, name=c&&Object.hasOwn(OH_CONT,c.act)&&OH_CONT[c.act](c.v); return name?{...c,name}:null; };
function ohKeep(act,b){ const d=b&&b.dataset||{}, c={act,v:d.v||'',...(d.k?{k:d.k}:{})}; if(!ofOn()||!OH_CONT[act](c.v)) return;
  if(JSON.stringify(c)!==JSON.stringify(G.settings.ofCont)){ G.settings.ofCont=c; saveSettings(); } ohBar(); }
for(const act of Object.keys(OH_CONT)){ const f=ACT[act]; ACT[act]=(b,e)=>{ const r=f(b,e); ohKeep(act,b); return r; }; }
// A ready-made Make the call plan from ＋ New plan counts as that subject.
{ const f=ACT.ofPlan; ACT.ofPlan=(b,e)=>{ const r=f(b,e); ohKeep('ofTrain',b); return r; }; }
ACT.ohGo=()=>{ const c=ohCont(); if(c) ACT[c.act]({dataset:{v:c.v,...(c.k?{k:c.k}:{})}}); };

/* ---------------- drawing ---------------- */
function ohBar(){ const bar=$('#ofBar'); if(!bar||!ofOn()) return; const c=ohCont();
  const h=`${c?`<button class="ohgo" data-act="ohGo"><span aria-hidden="true">▶</span><span><b>Continue:</b> ${esc(c.name)}</span></button>`:''}${OH_CARDS.map(x=>ohRow(x,1)).join('')}<div class="ohs"><button class="btn" data-act="ofManuals">📘 Practices by manual</button><button class="btn" data-act="tutorials">🎬 Videos</button></div>`;
  if(bar.dataset.h!==h){ const f=bar.contains(document.activeElement)&&document.activeElement.dataset; bar.dataset.h=h; bar.innerHTML=h; if(f){ const el=[...bar.querySelectorAll('button')].find(b=>b.dataset.act===f.act&&(b.dataset.v||'')===(f.v||'')); if(el) el.focus({preventScroll:true}); } } }
G.hooks.drawer.push(()=>{ if(!ofOn()) return; ohBar();
  let box=$('#ofModeBox'); if(!box){ box=document.createElement('div'); box.id='ofModeBox'; $('#drillList').before(box); }
  const h=G.plan&&!G.plan.mix&&G.plan.drills.some(d=>callsOf(d).length)?ofModeH():''; if(box.dataset.h!==h){ box.dataset.h=h; box.innerHTML=h; } });

const ohCss=document.createElement('style'); ohCss.textContent=`#ofBar{margin:8px 0 10px}#ofBar[hidden],#drawer:not([data-scr=plans]) #ofBar{display:none}
.ohr{display:flex;align-items:center;gap:8px;width:100%;border:0;color:#0f172a;font-family:inherit;text-align:left;cursor:pointer}.oht{flex:1;min-width:0}.oht b,.oht small{display:block}.ohg{flex:none;font-size:20px;line-height:1;color:var(--t,#475569)}
.ohc{min-height:54px;margin:0 0 6px;padding:6px 11px 6px 9px;border-left:4px solid var(--t);border-radius:10px;background:color-mix(in srgb,var(--t) 9%,#fff)}.ohc b{color:var(--t);font-size:15px;line-height:1.25}.ohc small{color:#334155;font-size:12.5px;line-height:1.3}
.ohi{flex:none;width:26px;text-align:center;font-size:19px;line-height:1.2}
.ohgo{display:flex;align-items:center;gap:8px;width:100%;min-height:42px;margin:0 0 8px;padding:5px 12px;border:0;border-radius:10px;background:#1d4ed8;color:#fff;font:500 14px/1.25 inherit;font-family:inherit;text-align:left;cursor:pointer}.ohgo span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ohs{display:flex;gap:6px}.ohs .btn{flex:1 1 auto;height:auto;min-height:38px;padding:4px 6px;font-size:12.5px;font-weight:600;white-space:nowrap}.ppc .ohs{margin:2px 0 4px}.ppc .ohs .btn{display:block;width:auto;border:1px solid #cbd5e1;background:#fff;text-align:center}
.ppc .ohr{min-height:50px;gap:9px}.ppc .ohr b{font-size:15px;font-weight:600}.ppc .ohr small{margin-top:1px;font-size:12.5px;line-height:1.3}
.ohh{margin:12px 0 6px!important;font-size:14px}.ohm{max-width:none;margin-bottom:5px}#ofModeBox:not(:empty){margin:4px 0 6px}#ofModeBox .ofmode{margin-bottom:6px}#ofModeBox .ofmode button,.ohm button{font-size:13px}
.ohr:focus-visible,.ohgo:focus-visible{outline:2px solid #2563eb;outline-offset:2px}@media (hover:hover){.ohc:hover{background:color-mix(in srgb,var(--t) 16%,#fff)}.ohgo:hover{background:#1e40af}}`; document.head.append(ohCss);
