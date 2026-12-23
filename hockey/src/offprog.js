// 📈 Hockey Officiating: My progress. Every answer in the quizzes and the make-the-call plays lands here, by subject.
//
// Anything that asks a question calls G.ofScore({mode, id, ok, subject}) once, on the first answer:
//   mode 'play' or 'mixed'  id = the library id of the play ('oc-of3', '#1' at the end for a drill's second question)
//   mode 'quiz'             id = the question's text        mode 'signal'  id = the signal's id
//   mode 'tough', 'clock'   id = its own id, and subject = the subject's name or id (these have no list here)
// For each question we keep how often it was asked, how often it was right, the first answer and the latest one. A
// subject's score is the latest answer to each of its questions, so practicing the ones you missed moves it.
//
// Kept in its own place in localStorage, not in the settings: the coach's planner may be open in another tab, and each
// tab saves its whole settings. It goes into backups and Sync (ofKeep below), never into share links.
import { G } from '../../shared/planner/g.js';
import { SSTORE } from '../../shared/planner/constants.js';
import { ACT } from '../../shared/planner/actions.js';
import { closeDrawer } from '../../shared/planner/files.js';
import { gsHash } from '../../shared/gist-sync.js';
import { openModal } from '../../shared/planner/menu.js';
import { modal } from '../../shared/planner/state.js';
import { syncAdd } from '../../shared/planner/sync.js';
import { esc, toast } from '../../shared/planner/util.js';
import { CALL_DRILLS, OFFICIAL_DRILLS } from './offdrills.js';
import { OF_QUIZ } from './quizdata.js';
import { SIGNALS } from './signals.js';

/* ---------------- keeping a list on this device, in backups and in Sync ---------------- */
// kind: one letter for Sync. name: the key in backup files. time(x): when it last changed. word(n): for the import message.
export function ofKeep({kind,name,norm,time,word}){ const key=SSTORE+'.'+name;
  const clean=a=>{ const seen=new Set(); return (Array.isArray(a)?a:[]).map(norm).filter(x=>x&&!seen.has(x.id)&&seen.add(x.id)); };
  const all=()=>{ try{ return clean(JSON.parse(localStorage.getItem(key))); }catch(e){ return []; } };
  const save=a=>{ try{ localStorage.setItem(key,JSON.stringify(a)); return true; }catch(e){ toast('Could not save, the storage on this device may be full'); return false; } };
  const put=x=>{ const a=all(), i=a.findIndex(y=>y.id===x.id); if(i<0) a.push(x); else a[i]=x; return save(a); };
  const del=id=>save(all().filter(x=>x.id!==id));
  syncAdd({kind,name,norm,time},all,save);
  (G.hooks.backup=G.hooks.backup||[]).push(d=>{ const a=all(); if(a.length) d[name]=a; });
  (G.hooks.restore=G.hooks.restore||[]).push(d=>{ const a=all(), at=new Map(a.map((x,i)=>[x.id,i])); let n=0;
    for(const x of clean(d&&d[name])){ const i=at.get(x.id); if(i==null) a.push(x); else if(time(x)>time(a[i])) a[i]=x; else continue; n++; }
    return n&&save(a)?word(n):''; });
  return {all,save,put,del}; }

/* ---------------- the subjects ---------------- */
// [id, name, heading]
export const OF_SUBJ=[
  ['offside','Offside','Lines'],['tagup','Delayed offside','Lines'],['icing','Icing','Lines'],
  ['spots','Face-off spots','Face-offs and stoppages'],['lineup','Face-off line-up','Face-offs and stoppages'],['goals','Goal or no goal','Face-offs and stoppages'],['handpass','Hand pass','Face-offs and stoppages'],
  ['highstick','High stick on the puck','Face-offs and stoppages'],['outplay','Puck out of play','Face-offs and stoppages'],['frozen','Frozen puck and delay','Face-offs and stoppages'],['changes','Line changes and time','Face-offs and stoppages'],
  ['delayed','Delayed penalties','Penalties'],['stickf','Stick fouls','Penalties'],['bodyf','Body fouls and fighting','Penalties'],['interf','Interference and the crease','Penalties'],['broken','Broken and thrown sticks','Penalties'],
  ['pshot','Penalty shots','Penalties'],['pentime','How penalties work','Penalties'],['clock','Penalty clock','Penalties'],['conduct','Conduct','Penalties'],
  ['signals','Signals','The job'],['teamwork','Positioning and teamwork','The job'],['manage','Managing the game','The job'],['duties','Officials’ duties','The job'],['teams','Teams, players and injuries','The job'],['equip','Equipment','The job'],['judge','Judgment','The job'],['credit','Goals, assists and off-ice officials','The job']];
const ofSubjN=new Map(OF_SUBJ.map(s=>[s[0],s[1]]));
export const ofSubjName=id=>ofSubjN.get(id)||'';
const ofSubjId=v=>ofSubjN.has(v)?v:(OF_SUBJ.find(s=>s[1]===v)||[''])[0];
// Plays by their id, on-ice drills one by one.
const OP_PLAY={ic:'icing',of:'offside',fo:'spots',fa:'lineup',dp:'delayed',go:'goals',hp:'handpass',hs:'highstick',cv:'frozen',fz:'frozen',op:'outplay',pn:'stickf',pb:'bodyf',ps:'pshot',in:'interf',lc:'changes',st:'broken',hu:'teams',pe:'pentime',ga:'credit'};
const OP_ICE={'of-offside':'offside','of-icing':'icing','of-noicing':'icing','of-penalty':'pentime','of-2tagup':'tagup','of-tagup':'tagup','of-2intent':'offside','of-count':'changes','of-linechange':'changes','of-eject':'lineup','of-injured':'teams','of-fights':'bodyf','of-bothup':'delayed'};
// 🦓 Official's eyes plays (eyeplays.js), by number.
const OP_EYE={offside:[1,2,8,9],tagup:[10,11],icing:[3,4,12,13,14],goals:[5,6,15,16],interf:[17,18,19,26,27],frozen:[20,21],stickf:[7,22,23,24,25],bodyf:[28,29]}, opEye=id=>(Object.entries(OP_EYE).find(([,n])=>n.includes(+id.slice(3)))||[])[0]||'teamwork';
const opPlay=(id,c)=>{ if(/^oe-/.test(id)) return opEye(id); const m=/^oc-([a-z]+)/.exec(id), s=m?OP_PLAY[m[1]]:OP_ICE[id]; return s==='offside'&&/\barm\b/i.test(c.opts.join(' ')+' '+c.q)||/Whistle: offside/.test(c.opts.join())?'tagup':s||'teamwork'; };
// Quiz questions by their part, except where the rule number says better.
const OP_PART={'Teams and players':'teams','Changes and time':'changes','The officials':'duties','How penalties work':'pentime','Penalty shots':'pshot','Stick and body fouls':'bodyf','Conduct and delay':'conduct','Equipment':'equip','Face-offs and before the game':'lineup','Players and coaches':'manage','Judgment':'judge','Off-ice officials, goals and assists':'credit'};
const opQuiz=(part,rule)=>{ const r=/^\d{3}/.exec(rule), n=r&&r[0];
  if(part==='Stick and body fouls') return /^(606|623|634|635)$/.test(n)||rule==='639'?'stickf':rule==='607(d)'?'interf':'bodyf';
  if(part==='Conduct and delay') return /^(610|632)$/.test(n)?'frozen':'conduct';
  if(part==='Face-offs and before the game') return n?'lineup':'duties';
  return OP_PART[part]; };

// A new set of plays or a new part of the quiz that isn't placed above gets a subject of its own, by its name, under More.
const opNew=(id,name)=>{ const s=ofSubjId(name)||id; if(!ofSubjN.has(s)){ OF_SUBJ.push([s,name,'More']); ofSubjN.set(s,name); } return s; };
for(const e of CALL_DRILLS){ const m=/^oc-([a-z]+)/.exec(e.id); if(m&&!OP_PLAY[m[1]]) OP_PLAY[m[1]]=opNew('x-'+m[1],e.drill.name.replace(/:? *\d+$/,'')); }
for(const [part] of OF_QUIZ) if(!OP_PART[part]) OP_PART[part]=opNew('q-'+gsHash(part),part);

// Every question the app can ask: record id → {id, subj, kind, ref, name, q, a}. Built the first time it is needed.
let opCat=null, opByName=null;
export function opAll(){ if(opCat) return opCat; opCat=new Map(); opByName=new Map();
  const add=x=>opCat.set(x.id,x);
  for(const e of [...CALL_DRILLS,...OFFICIAL_DRILLS]) (e.drill.calls||[]).forEach((c,i)=>{ if(!i) opByName.set(e.drill.name,e.id); add({id:'p:'+e.id+(i?'#'+i:''),subj:opPlay(e.id,c),kind:'play',ref:e.id,name:e.drill.name,q:c.q,a:c.opts[c.ans],why:c.why}); });
  for(const [part,,qs] of OF_QUIZ) for(const q of qs) add({id:'q:'+gsHash(q[0]),subj:opQuiz(part,q[4]),kind:'quiz',ref:q,name:'',q:q[0],a:q[1]});
  for(const s of SIGNALS) add({id:'s:'+s.id,subj:'signals',kind:'signal',ref:s,name:s.name,q:s.name,a:s.how});
  return opCat; }
// The library id of a play that was copied into a plan (its drill has a new id there), or '' for one a person wrote.
let opByWhy=null;
export function ofPlayId(c){ if(!opByWhy){ opByWhy=new Map(); for(const x of opAll().values()) if(x.kind==='play') opByWhy.set(x.q+'|'+x.why,x.id.slice(2)); } return opByWhy.get(c.q+'|'+c.why)||''; }

/* ---------------- recording ---------------- */
// {id, s: subject, only for questions that have no list here, n: asked, r: right, f: first answer, k: latest answer, t: when}
const opNorm=x=>{ if(!x||typeof x!=='object'||!/^[a-z]:.{1,80}$/.test(x.id)) return null; const n=Math.max(1,Math.min(9999,+x.n|0)); return {id:String(x.id),...(ofSubjN.has(x.s)?{s:x.s}:{}),n,r:Math.max(0,Math.min(n,+x.r|0)),f:x.f?1:0,k:x.k?1:0,t:+x.t||0}; };
export const OPS=ofKeep({kind:'a',name:'ofAnswers',norm:opNorm,time:x=>x.t,word:n=>'officiating progress added'});
const opKey=(mode,id)=>{ id=String(id==null?'':id); if(mode==='quiz') return 'q:'+gsHash(id); if(mode==='signal') return 's:'+id;
  if(mode==='play'||mode==='mixed'){ opAll(); id=id.replace(/\.(\d+)$/,(_,n)=>n>1?'#'+(n-1):''); // Mixed game writes a second question as .2
    return 'p:'+(opByName.get(id)||id); } return mode==='tough'?'t:'+id:mode==='clock'?'c:'+id:''; };
export function opScore({mode,id,ok,subject}={}){ const key=opKey(mode,id); if(!key||key.length<3) return false; const known=opAll().has(key), s=known?'':ofSubjId(subject); if(!known&&!s) return false; // not one of ours, such as a question someone wrote
  const was=OPS.all().find(x=>x.id===key); return OPS.put(opNorm({id:key,...(s?{s}:{}),n:(was?was.n:0)+1,r:(was?was.r:0)+(ok?1:0),f:was?was.f:ok,k:ok,t:Date.now()})); }
G.ofScore=opScore; // a G key must not match a top-level name (boot.js)

/* ---------------- adding it up ---------------- */
export const OFP={flags:()=>({})}; // gamelog.js: {subject id: in how many of the last games it was picked}
export function ofSums(){ const cat=opAll(), rec=new Map(OPS.all().map(x=>[x.id,x])), by=new Map(OF_SUBJ.map(([id,name,head])=>[id,{id,name,head,total:0,tried:0,right:0,first:0,miss:[],fresh:[],known:[]}]));
  for(const x of cat.values()){ const s=by.get(x.subj), r=rec.get(x.id); s.total++; if(!r){ s.fresh.push(x); continue; } s.tried++; s.first+=r.f; if(r.k){ s.right++; s.known.push([r.t,x]); } else s.miss.push([r.t,x]); }
  for(const r of rec.values()) if(!cat.has(r.id)&&r.s){ const s=by.get(r.s); s.tried++; s.first+=r.f; if(r.k) s.right++; else s.other=(s.other||0)+1; }
  for(const s of by.values()){ s.miss=s.miss.sort((a,b)=>b[0]-a[0]).map(x=>x[1]); s.known=s.known.sort((a,b)=>a[0]-b[0]).map(x=>x[1]); s.wrong=s.tried-s.right; s.pct=s.tried?Math.round(s.right/s.tried*100):null; }
  return [...by.values()]; }
// What to work on: subjects with misses, worst first (one miss out of one counts for less than four out of six), and
// anything picked in the game log lately, unless it is all right by now.
export function ofWeak(sums=ofSums()){ const fl=OFP.flags(); return sums.map(s=>({...s,games:fl[s.id]||0})).filter(s=>s.wrong||s.games&&(s.total?s.right<s.total:!s.tried)).map(s=>({s,w:(s.wrong?(s.wrong+.5)/(s.tried+2):0)+Math.min(3,s.games)*.15})).sort((a,b)=>b.w-a.w).slice(0,3).map(x=>x.s); }
// Up to n to practice: the ones missed, then new ones, then the ones answered right longest ago.
const opPick=(s,kind,n)=>[...s.miss,...s.fresh,...s.known].filter(x=>x.kind===kind).slice(0,n);
const opSets=s=>{ const p=opPick(s,'play',5), q=opPick(s,'quiz',5), g=opPick(s,'signal',10); const n=(a,one,many)=>{ const m=a.filter(x=>s.miss.includes(x)).length, w=a.length===1?one:many; return m===a.length?`Practice ${a.length===1?'this '+one:`these ${a.length} ${w}`}`:m?`Practice ${a.length} ${w}, ${m} you missed`:`Try ${a.length} ${w}`; };
  return [p.length&&['play',`🙋 ${n(p,'play','plays')}`],q.length&&['quiz',`📖 ${n(q,'question','questions')}`],g.length&&['signal',`✋ ${n(g,'signal','signals')}`],s.id==='manage'&&ACT.toughOpen&&['tough','🗣 Tough moments'],s.id==='clock'&&ACT.clockOpen&&['clock','⏱ Penalty clock']].filter(Boolean); };

/* ---------------- 📈 the window ---------------- */
const opBtns=(s,pri)=>opSets(s).map(([k,t],i)=>`<button class="btn${pri&&!i?' pri':''}" data-act="opGo" data-v="${s.id}" data-k="${k}">${t}</button>`).join('');
const opBar=s=>`<span class="opbar" aria-hidden="true"><i style="width:${s.pct||0}%"></i></span>`;
const opOf=s=>s.tried?`${s.right} of ${s.tried} right`:'Not tried yet';
const opTop=(t,back)=>`<div class="shead" style="margin-bottom:8px">${back?`<button class="btn" data-act="opOpen">‹ Back</button>`:''}<h3 style="flex:1">${t}</h3><button class="btn" data-act="closeModal">Close</button></div>`;
const opShow=h=>{ closeDrawer(); openModal(h); modal.querySelector('.mcard').classList.add('opcard'); };
ACT.opOpen=()=>{ const sums=ofSums(), tried=sums.reduce((n,s)=>n+s.tried,0), right=sums.reduce((n,s)=>n+s.right,0), first=sums.reduce((n,s)=>n+s.first,0), weak=ofWeak(sums), pc=(a,b)=>Math.round(a/b*100);
  const heads=[...new Set(OF_SUBJ.map(s=>s[2]))], rows=sums.filter(s=>s.total||s.tried);
  opShow(opTop('📈 My progress')+(tried?`<div class="optop"><div><b>${pc(right,tried)}%</b><span>right now</span></div><div><b>${pc(first,tried)}%</b><span>on the first try</span></div><div><b>${tried}</b><span>${tried===1?'question':'questions'} answered</span></div></div>`
    :`<p style="margin:4px 0 10px">Answer some questions and your score in each subject shows here, with what to practice next.</p><div class="opb"><button class="btn pri" data-act="rqOpen">📖 Rulebook quiz</button><button class="btn" data-act="ofTrain" data-v="ofIcing">🙋 Icing calls</button><button class="btn" data-act="sgQuiz">✋ Signals quiz</button></div>`)
   +(weak.length?`<h4>Work on these</h4>${weak.map((s,i)=>`<div class="opw"><div class="opn"><b>${esc(s.name)}</b><span>${opOf(s)}</span></div>${s.games?`<small>🎯 You picked it in your game log${s.games>1?` after ${s.games} games`:''}.</small>`:''}<div class="opb">${opBtns(s,!i)}</div></div>`).join('')}`:tried?'<p style="margin:10px 0"><b>Nothing missed right now.</b> Try a subject you haven’t done yet.</p>':'')
   +heads.map(h=>{ const r=rows.filter(s=>s.head===h); return r.length?`<h4>${esc(h)}</h4><div class="opl">${r.map(s=>`<button class="opr" data-act="opSubj" data-v="${s.id}"><b>${esc(s.name)}</b><span>${s.tried?opOf(s):s.total+(s.total===1?' question':' questions')+' to try'}</span>${opBar(s)}</button>`).join('')}</div>`:''; }).join('')
   +`<p class="note">Your latest answer to each question counts, so practicing the ones you missed raises your score. Kept on this device, in your backups, and on your other devices if Sync is on.</p>${tried?'<div class="row" style="justify-content:flex-start"><button class="btn" data-act="opClear">↺ Start over</button></div>':''}`); };
ACT.opSubj=b=>{ const s=ofSums().find(x=>x.id===b.dataset.v); if(!s) return; const more=s.miss.length>8?s.miss.length-8:0;
  opShow(opTop(esc(s.name),1)+`<div class="opn"><b>${opOf(s)}${s.pct!=null?` · ${s.pct}%`:''}</b>${s.fresh.length?`<span>${s.fresh.length} to try</span>`:''}</div>${opBar(s)}${s.tried?`<p class="note" style="margin:6px 0 0">${s.first} of ${s.tried} right on the first try.</p>`:''}<div class="opb" style="margin-top:10px">${opBtns(s,1)}</div>`
   +(s.miss.length?`<h4>Missed last time</h4><div class="rqm opm">${s.miss.slice(0,8).map(x=>`<p><b>${esc(x.kind==='play'?x.name+': '+x.q:x.q)}</b><br>Answer: ${esc(x.a)}</p>`).join('')}${more?`<p>And ${more} more.</p>`:''}</div>`:'')); };
// Set by officials.js and quiz.js, which import this file: each starts a run with just these.
export const OFP_RUN={play:null,quiz:null,signal:null};
ACT.opGo=b=>{ const s=ofSums().find(x=>x.id===b.dataset.v), k=b.dataset.k; if(!s) return; if(k==='tough') return ACT.toughOpen(b); if(k==='clock') return ACT.clockOpen(b);
  OFP_RUN[k]&&OFP_RUN[k](opPick(s,k,k==='signal'?10:5).map(x=>x.ref),s.name); };
ACT.opClear=()=>opShow(`<h3>Start over?</h3><p style="margin:4px 0">This clears your answers in every subject${G.settings.ofQuiz&&Object.keys(G.settings.ofQuiz).length?'. Your best quiz scores stay':''}. Your game log is not touched.</p><div class="row"><button class="btn" data-act="opOpen">Cancel</button><button class="btn danger" data-act="opWipe">Clear my answers</button></div>`);
ACT.opWipe=()=>{ OPS.save([]); ACT.opOpen(); };

const opCss=document.createElement('style'); opCss.textContent=`.optop{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:2px 0 4px}.optop div{background:#f1f5f9;border-radius:10px;padding:9px 6px;text-align:center}.optop b{display:block;font-size:22px;line-height:1.1}.optop span{font-size:12.5px;color:#475569}
.opw{border:1px solid #cbd5e1;border-left:4px solid #ea580c;border-radius:10px;padding:9px 11px;margin:0 0 8px}.opw small{display:block;color:#475569;font-size:13px;margin-top:2px}.opn{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}.opn b{font-size:15.5px}.opn span{color:#475569;font-size:13.5px}
.opb{display:flex;flex-wrap:wrap;gap:7px;margin-top:8px}.opb .btn{flex:1 1 auto;height:auto;min-height:42px;font-size:14px;padding:6px 10px;white-space:normal}
.opl{display:grid;grid-template-columns:1fr 1fr;column-gap:16px}.opr{display:grid;grid-template-columns:1fr auto;gap:3px 8px;align-items:baseline;min-height:46px;padding:7px 2px 9px;border:0;border-bottom:1px solid #e2e8f0;background:none;text-align:left;color:#0f172a;font:inherit;cursor:pointer}.opr b{font-size:14.5px;font-weight:600}.opr span{font-size:13px;color:#475569;white-space:nowrap}
.opbar{grid-column:1/-1;display:block;height:6px;border-radius:3px;background:#e2e8f0;overflow:hidden}.opbar i{display:block;height:100%;border-radius:3px;background:#1d4ed8}.opm{max-height:none}.mcard.opcard{max-width:620px}@media (max-width:560px){.opl{grid-template-columns:1fr}}`; document.head.append(opCss);
