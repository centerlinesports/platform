// 🦓 Hockey Officiating: what the ⏱ Penalty clock (penclock.js) and 🗣 Tough moments (tough.js) share. A list of groups to pick
// from, runs of about ten questions in the quizzes' own window (quizui.js), the best score of each group, and the missed ones again.
//
// Every answer also goes to G.ofScore, once: My progress keeps count there. Ids are saved, so keep them when the words change.
import { G } from '../../shared/planner/g.js';
import { esc } from '../../shared/planner/util.js';
import { ACT } from '../../shared/planner/actions.js';
import { saveSettings } from '../../shared/planner/data.js';
import { closeDrawer } from '../../shared/planner/files.js';
import { openModal } from '../../shared/planner/menu.js';
import { QZ, qzMix, qzStart } from './quizui.js';

const otBest=()=>G.settings.ofBest||{};
// T: {act, subject, icon, title, intro, foot, groups:[[id, icon, name]], items:[{id, g, steps:[…]}],
//     ask(step, item) -> a question for qzStart (its pic holds the picture and the words), told(step, item, ok, the choice)}
export function otTrainer(T){ let miss=[], t0=0; const n=v=>T.items.filter(i=>v==='all'||i.g===v), count=is=>is.reduce((k,i)=>k+i.steps.length,0);
  const btn=(v,icon,name)=>{ const b=otBest()[T.act+':'+v]; return `<button class="btn" data-act="${T.act}Go" data-v="${v}"><b>${icon} ${esc(name)}</b><span>${count(n(v))} questions${b?` · best ${b[0]} of ${b[1]}`:''}</span></button>`; };
  ACT[T.act+'Open']=()=>{ closeDrawer(); openModal(`<div class="shead" style="margin-bottom:6px"><h3>${T.icon} ${esc(T.title)}</h3><button class="btn" data-act="closeModal">Close</button></div><p class="note" style="margin:0 0 8px">${esc(T.intro)}</p><div class="plist">${btn('all','🎲','A mix of all')}${T.groups.map(g=>btn(...g)).join('')}</div><p class="note">${esc(T.foot)}</p>`); };
  // steps of one situation stay together and in order
  const run=(v,list)=>{ t0=performance.now(); qzStart({icon:T.icon,qs:list.map(([it,k])=>({...T.ask(it.steps[k],it,k),item:[it,k]})),
    answered:([it,k],ok)=>{ const q=QZ.s.qs[QZ.s.i], now=performance.now(); T.told(it.steps[k],it,ok,q.opts[QZ.s.picks[QZ.s.i]],q); G.ofScore?.({mode:T.act,id:it.id+(k?'.'+(k+1):''),ok,ms:Math.round(now-t0),subject:T.subject}); t0=now; },
    over:(right,bad)=>{ miss=bad; const key=T.act+':'+v, b=otBest()[key], all=list.length; if(v!=='miss'&&!(b&&b[0]/b[1]>=right/all)){ G.settings.ofBest={...otBest(),[key]:[right,all]}; saveSettings(); }
      return `<button class="btn" data-act="${T.act}Open">All groups</button>${bad.length?`<button class="btn" data-act="${T.act}Miss">Only the ones I missed</button>`:''}${v!=='miss'?`<button class="btn pri" data-act="${T.act}Go" data-v="${v}">Go again</button>`:''}`; }}); };
  ACT[T.act+'Go']=b=>{ const v=b.dataset.v, out=[]; for(const it of qzMix(n(v))) if(out.length<10) it.steps.forEach((_,k)=>out.push([it,k])); if(out.length) run(v,out); };
  ACT[T.act+'Miss']=()=>{ if(miss.length) run('miss',[...miss]); }; }
