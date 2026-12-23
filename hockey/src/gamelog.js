// 📓 Hockey Officiating: the game log. One entry for each game worked, with a short look back at how it went.
//
// Stored like the answers in offprog.js (ofKeep): this device, backup files and Sync, never share links. A subject picked
// under "Practice in the app" counts in 📈 My progress for the next few games.
import { G } from '../../shared/planner/g.js';
import { SSTORE } from '../../shared/planner/constants.js';
import { ACT } from '../../shared/planner/actions.js';
import { closeDrawer } from '../../shared/planner/files.js';
import { openModal } from '../../shared/planner/menu.js';
import { modal } from '../../shared/planner/state.js';
import { scheduleSync } from '../../shared/planner/sync.js';
import { esc, fmtDate, toast, today, uid } from '../../shared/planner/util.js';
import { OF_SUBJ, OFP, ofKeep, ofSubjName } from './offprog.js';

const GL_LEVELS=[['Youth',['8U','10U','12U','14U','15-Only','16U','18U']],['Girls',['Girls 8U','Girls 10U','Girls 12U','Girls 14U','Girls 16U','Girls 19U']],['More',['High school','Junior','Adult','Women','Disabled hockey','Other']]];
const GL_ROLES=['Referee','Linesman'], GL_CREW=['2','3','4'];
// [id, name]. Ids are saved.
const GL_ASK=[['pos','Skating and positioning'],['judge','Judgment'],['signals','Signals and whistle'],['crew','Working with your partners'],['people','Coaches and players']];
const GL_MARK=[['good','👍','Good'],['ok','👌','OK'],['work','🎯','Work on it']];
const glT=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').slice(0,n);
const glNorm=g=>{ if(!g||typeof g!=='object'||!g.id) return null; const m={}; for(const [k] of GL_ASK) if(g.marks&&GL_MARK.some(x=>x[0]===g.marks[k])) m[k]=g.marks[k];
  return {id:glT(g.id,24),date:/^\d{4}-\d\d-\d\d$/.test(g.date)?g.date:today(),level:glT(g.level,40),role:GL_ROLES.includes(g.role)?g.role:'',crew:GL_CREW.includes(String(g.crew))?String(g.crew):'',partners:glT(g.partners,120),game:glT(g.game,120),marks:m,well:glT(g.well,1000),work:glT(g.work,1000),focus:(Array.isArray(g.focus)?g.focus:[]).filter(x=>ofSubjName(x)).slice(0,3),updated:+g.updated||0}; };
export const GLS=ofKeep({kind:'g',name:'ofGames',norm:glNorm,time:x=>x.updated,word:n=>n+(n===1?' game added':' games added')});
export const glAll=()=>GLS.all().sort((a,b)=>b.date.localeCompare(a.date)||b.updated-a.updated);
// Subjects picked in the last five games.
OFP.flags=()=>{ const o={}; for(const g of glAll().slice(0,5)) for(const f of g.focus) o[f]=(o[f]||0)+1; return o; };
// New games make the backup reminder due, as changed plans do.
(G.hooks.edited=G.hooks.edited||[]).push(()=>GLS.all().reduce((t,g)=>Math.max(t,g.updated),0));

/* ---------------- the list ---------------- */
// A hockey season, from August to July.
const glSeason=d=>{ const [y,m]=d.split('-').map(Number); return m>=8?y:y-1; };
const glN=(n,w)=>n+' '+w+(n===1?'':'s');
const glHead=(t,back)=>`<div class="shead" style="margin-bottom:8px">${back?'<button class="btn" data-act="glOpen">‹ Back</button>':''}<h3 style="flex:1">${t}</h3><button class="btn" data-act="closeModal">Close</button></div>`;
const glShow=h=>{ closeDrawer(); openModal(h); modal.querySelector('.mcard').classList.add('opcard'); };
ACT.glOpen=()=>{ const all=glAll(), now=glSeason(today()), mine=all.filter(g=>glSeason(g.date)===now), role=r=>mine.filter(g=>g.role===r).length;
  const last=all.slice(0,10), work=GL_ASK.map(([k,n])=>[n,last.filter(g=>g.marks[k]==='work').length]).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1])[0]; let season=null;
  glShow(glHead('📓 Game log')+`<button class="btn pri glnew" data-act="glEdit">＋ Log a game${glDraft()?' (carry on)':''}</button>`
   +(all.length?`<p style="margin:10px 0 0"><b>${glN(mine.length,'game')} this season</b>${GL_ROLES.map(r=>role(r)?` · ${role(r)} as ${r.toLowerCase()}`:'').join('')}</p>${work?`<p class="note" style="margin:2px 0 0">🎯 “${esc(work[0])}” needed work in ${work[1]} of your last ${last.length} games.</p>`:''}`
     +`<div class="gll">${all.map(g=>{ const y=glSeason(g.date), h=y!==season?`<h4>${y}-${String((y+1)%100).padStart(2,'0')} season</h4>`:''; season=y; return h+`<div class="glg"><button data-act="glEdit" data-id="${esc(g.id)}"><b>${esc(fmtDate(g.date))}${g.level?' · '+esc(g.level):''}</b><span>${esc([g.role,g.crew&&g.crew+' officials',g.partners&&'with '+g.partners,g.game].filter(Boolean).join(' · ')||'Tap to add details')}</span>${g.well?`<span>👍 ${esc(g.well)}</span>`:''}${g.work?`<span>🎯 ${esc(g.work)}</span>`:''}</button>${g.focus.length?`<div class="opb">${g.focus.map(f=>`<button class="btn" data-act="opSubj" data-v="${f}">Practice: ${esc(ofSubjName(f))}</button>`).join('')}</div>`:''}</div>`; }).join('')}</div>`
     :'<p style="margin:12px 0 4px">Two minutes after a game: who you worked with, what went well, and one thing to work on. Over a season you see what keeps coming back.</p>')
   +'<p class="note">Only you see this. It stays on this device, in your backups, and on your other devices if Sync is on.</p>'); };

/* ---------------- one game ---------------- */
// What is typed is kept as a draft until Save or Delete, so a tap outside the window loses nothing.
const GL_DRAFT=SSTORE+'.ofGameDraft';
const glDraft=()=>{ try{ return glNorm(JSON.parse(localStorage.getItem(GL_DRAFT))); }catch(e){ return null; } };
const glDrop=()=>localStorage.removeItem(GL_DRAFT);
let glG=null, glOld=false;
const glHold=()=>{ if(!glG) return; try{ localStorage.setItem(GL_DRAFT,JSON.stringify(glG)); }catch(e){} };
const glPick=(k,v,on,t)=>`<button class="glp" data-act="glPick" data-k="${k}" data-v="${v}" aria-pressed="${on}">${t}</button>`;
ACT.glEdit=b=>{ const id=b&&b.dataset.id, was=id&&GLS.all().find(g=>g.id===id), d=glDraft(), last=glAll()[0];
  // A new game starts with the level and role of the one before it. A draft of this same game wins over the saved one.
  glG=d&&d.id===id?d:was?glNorm(was):d&&!GLS.all().some(g=>g.id===d.id)?d:glNorm({id:uid(),date:today(),level:last&&last.level,role:last&&last.role,crew:last&&last.crew}); glOld=!!was; const g=glG;
  const names=[...new Set(glAll().map(x=>x.partners).filter(Boolean))].slice(0,12), known=GL_LEVELS.flatMap(x=>x[1]).includes(g.level);
  glShow(glHead(glOld?'📓 Game':'📓 Log a game',1)+`<div class="glf"><label class="fld">Date<input type="date" data-gl="date" value="${esc(g.date)}"></label><label class="fld">Level<select class="pbsel" data-gl="level"><option value="">Pick one</option>${g.level&&!known?`<option selected>${esc(g.level)}</option>`:''}${GL_LEVELS.map(([h,l])=>`<optgroup label="${h}">${l.map(x=>`<option${x===g.level?' selected':''}>${x}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
   <div class="fld">You were</div><div class="glr" role="group" aria-label="You were">${GL_ROLES.map(r=>glPick('role',r,g.role===r,r)).join('')}</div>
   <div class="fld">Officials on the ice</div><div class="glr" role="group" aria-label="Officials on the ice">${GL_CREW.map(r=>glPick('crew',r,g.crew===r,r)).join('')}</div>
   <label class="fld">Partners<input data-gl="partners" maxlength="120" list="glNames" autocomplete="off" value="${esc(g.partners)}"></label><datalist id="glNames">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
   <label class="fld">Teams or rink<input data-gl="game" maxlength="120" autocomplete="off" value="${esc(g.game)}"></label>
   <h4>How did it go?</h4>${GL_ASK.map(([k,n])=>`<div class="glq"><b id="glq-${k}">${n}</b><div class="glr" role="group" aria-labelledby="glq-${k}">${GL_MARK.map(([v,i,t])=>glPick('m-'+k,v,g.marks[k]===v,`${i} ${t}`)).join('')}</div></div>`).join('')}
   <label class="fld">What went well<textarea data-gl="well" rows="3" maxlength="1000">${esc(g.well)}</textarea></label>
   <label class="fld">What to work on<textarea data-gl="work" rows="3" maxlength="1000">${esc(g.work)}</textarea></label>
   <label class="fld">Practice in the app<select class="pbsel" id="glAdd"></select></label><div id="glFocus" class="opb"></div>
   <div class="row">${glOld?'<button class="btn danger" data-act="glDel" style="margin-right:auto">Delete</button>':''}<button class="btn" data-act="glCancel">Cancel</button><button class="btn pri" data-act="glSave">Save</button></div>`); glFocusH(); };
function glFocusH(){ const f=glG.focus, a=document.getElementById('glAdd'); a.innerHTML=`<option value="">${f.length<3?'Pick a subject':'Three is enough'}</option>`+(f.length<3?OF_SUBJ.filter(s=>!f.includes(s[0])).map(s=>`<option value="${s[0]}">${esc(s[1])}</option>`).join(''):''); a.disabled=f.length>=3;
  document.getElementById('glFocus').innerHTML=f.map(x=>`<button class="btn" data-act="glOff" data-v="${x}" aria-label="Remove ${esc(ofSubjName(x))}">${esc(ofSubjName(x))} ✕</button>`).join(''); }
modal.addEventListener('input',e=>{ const k=e.target.dataset&&e.target.dataset.gl; if(k&&glG){ glG[k]=e.target.value; glHold(); } });
modal.addEventListener('change',e=>{ if(e.target.id!=='glAdd'||!glG||!e.target.value) return; glG.focus=[...glG.focus,e.target.value].slice(0,3); glHold(); glFocusH(); });
ACT.glPick=b=>{ if(!glG) return; const {k,v}=b.dataset, m=k.startsWith('m-')&&k.slice(2), off=(m?glG.marks[m]:glG[k])===v; if(m){ if(off) delete glG.marks[m]; else glG.marks[m]=v; } else glG[k]=off?'':v;
  b.parentNode.querySelectorAll('.glp').forEach(x=>x.setAttribute('aria-pressed',String(x===b&&!off))); glHold(); };
ACT.glOff=b=>{ glG.focus=glG.focus.filter(x=>x!==b.dataset.v); glHold(); glFocusH(); };
ACT.glSave=()=>{ if(!glG) return; const g=glNorm({...glG,updated:Date.now()}); if(!GLS.put(g)) return; glDrop(); glG=null; scheduleSync(); toast('Saved'); ACT.glOpen(); };
ACT.glCancel=()=>{ glDrop(); glG=null; ACT.glOpen(); };
ACT.glDel=()=>{ if(!glG) return; glShow(`<h3>Delete this game?</h3><p style="margin:4px 0">${esc(fmtDate(glG.date))}${glG.level?' · '+esc(glG.level):''}. You can’t get it back.</p><div class="row"><button class="btn" data-act="glEdit" data-id="${esc(glG.id)}">Cancel</button><button class="btn danger" data-act="glGone" data-id="${esc(glG.id)}">Delete</button></div>`); };
ACT.glGone=b=>{ GLS.del(b.dataset.id); glDrop(); glG=null; scheduleSync(); ACT.glOpen(); };

const glCss=document.createElement('style'); glCss.textContent=`.glnew{width:100%;height:46px;font-size:15px}.gll h4{margin:14px 0 4px}.glg{border-bottom:1px solid #e2e8f0;padding:4px 0 9px}.glg>button{display:block;width:100%;padding:6px 2px;border:0;background:none;color:#0f172a;font:inherit;text-align:left;cursor:pointer}.glg>button b{display:block;font-size:15px}.glg>button span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;color:#475569;font-size:13.5px;line-height:1.4;overflow-wrap:anywhere}.glg .opb{margin-top:3px}.glg .opb .btn{flex:0 1 auto;min-height:38px;font-size:13px}
.glf{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}.glf .fld{min-width:0}.glf input,.glf select{box-sizing:border-box;min-width:0;height:44px}.opcard .fld{font-size:13px}.opcard .fld input,.opcard .fld textarea,.opcard .pbsel{font-size:16px;font-family:inherit;color:#0f172a}.opcard .fld input{min-height:44px;box-sizing:border-box}.opcard .fld input[type=date]{-webkit-appearance:none;appearance:none}.opcard .fld textarea{min-height:78px;box-sizing:border-box}.opcard .pbsel{width:100%;height:44px;margin-top:4px}
.glr{display:flex;gap:6px}.glp{flex:1;min-height:42px;border:1px solid #cbd5e1;border-radius:9px;background:#fff;color:#0f172a;font:600 13.5px/1.15 inherit;font-family:inherit;padding:4px 6px;cursor:pointer}.glp[aria-pressed=true]{background:#0f172a;border-color:#0f172a;color:#fff}.glq{margin:0 0 10px}.glq b{display:block;font-size:14.5px;margin-bottom:4px}@media (max-width:360px){.glf{grid-template-columns:1fr}}`; document.head.append(glCss);
