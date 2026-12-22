// MOCKUP ONLY (not for main): a bar to compare the officials' looks, and a drill that has them on the ice.
import { G } from '../../shared/planner/g.js';
import { ACT } from '../../shared/planner/actions.js';
import { saveSettings } from '../../shared/planner/data.js';
import { resetEditor } from '../../shared/planner/files.js';
import { tplToPlan } from '../../shared/planner/history.js';
import { renderAll } from '../../shared/planner/render.js';
import { uid } from '../../shared/planner/util.js';
import { offLook } from './markup.js';
import { ofOn } from './officials.js';

const NAME='Try the officials';
function demo(){ const p=tplToPlan({name:NAME,drills:[['Center ice face-off',10,'']]}), d=p.drills[0], O=(type,x,y,o={})=>{ const q={id:uid(),type,x,y,rot:0,...o}; d.objects.push(q); return q; };
  const pl=(team,role,num,x,y)=>O('player',x,y,{team,role,num}), ln=(actor,kind,step,points)=>d.lines.push({id:uid(),kind,color:'#334155',step,actor:actor.id,delay:0,speed:1,points:points.map(([x,y])=>({x,y}))});
  pl('A','F',1,95,42.5); pl('A','F',2,93,24); const w=pl('A','F',3,93,61); pl('A','D',1,72,30); pl('A','D',2,72,55);
  pl('B','F',1,105,42.5); pl('B','F',2,107,24); pl('B','F',3,107,61); pl('B','D',1,128,30); pl('B','D',2,128,55);
  const r=O('ref',100,33.5), l1=O('linesman',74,8), l2=O('linesman',126,77); O('puck',100,42.5);
  ln(r,'back',1,[[100,33.5],[112,18],[118,9]]); ln(l1,'skate',1,[[74,8],[60,8]]); ln(l2,'skate',1,[[126,77],[140,77]]); ln(w,'skate',1,[[93,61],[120,66],[140,58]]);
  if(ofOn()) p.officials=true; G.db.plans.push(p); return p; }
let bar=null;
G.hooks.pre.push(()=>{ if(!G.db||!G.plan||navigator.webdriver&&!window.__offDemo) return;
  if(!bar){ bar=document.createElement('div'); bar.id='offMock'; bar.setAttribute('role','group'); bar.setAttribute('aria-label','Mockup: how officials look'); document.body.appendChild(bar);
    const st=document.createElement('style'); st.textContent='#offMock{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 74px);z-index:40;display:flex;gap:4px;align-items:center;background:#0f172a;color:#fff;border-radius:14px;padding:4px;box-shadow:0 6px 20px rgba(15,23,42,.35);font:600 13px -apple-system,Helvetica,Arial,sans-serif;white-space:nowrap}#offMock span{padding:0 6px 0 8px;opacity:.75}#offMock button{min-height:40px;border:0;border-radius:10px;padding:0 11px;background:transparent;color:#fff;font:inherit;cursor:pointer}#offMock button.on{background:#f97316;color:#111}@media print{#offMock{display:none}}@media(max-width:480px){#offMock{bottom:calc(env(safe-area-inset-bottom) + 122px)}#offMock span{display:none}}';
    document.head.appendChild(st);
    if(!G.db.plans.some(p=>p.name===NAME)){ const p=demo(); G.plan=p; G.drill=p.drills[0]; resetEditor(); } }
  bar.innerHTML='<span>Officials</span>'+[['stripes','Today'],['bust','A Head'],['full','B Figure']].map(([v,l])=>`<button class="${offLook()===v?'on':''}" data-act="offLook" data-v="${v}" aria-pressed="${offLook()===v}">${l}</button>`).join(''); });
ACT.offLook=b=>{ G.settings.offLook=b.dataset.v; saveSettings(); renderAll(); };
