// ＋ New plan as sections: small buttons, two across (three on a wide screen), under titles that fold.
//
// Nothing here knows a sport. The page says what there is:
//   openPlanPick({key, sections, note, blank, at})
//     key       names this window in settings.planFold, where the folded sections are remembered
//     sections  [{id, name, shut, groups:[{name, items:[{act, v, name, small}]}]}]; shut: folded until somebody opens it. A group
//               without a name has no small title. An empty group or section is left out.
//     note      a line under the title;  blank  the action of the Blank plan button;  at  a section id to open and scroll to
// A button does ACT[act] with its v in dataset.v. First used by Hockey Officiating (hockey/src/offpick.js).
import { G } from './g.js';
import { ACT } from './actions.js';
import { saveSettings } from './data.js';
import { openModal } from './menu.js';
import { $, esc } from './util.js';

const ppFolds=key=>((G.settings.planFold||{})[key])||{};
const ppSet=(key,id,shut)=>{ G.settings.planFold={...G.settings.planFold,[key]:{...ppFolds(key),[id]:shut}}; saveSettings(); };
const ppBtn=i=>`<button class="btn" data-act="${esc(i.act)}" data-v="${esc(i.v)}"><b>${esc(i.name)}</b>${i.small?`<small>${esc(i.small)}</small>`:''}</button>`;
function ppSec(s,key){ const gs=s.groups.filter(g=>g.items.length), n=gs.reduce((a,g)=>a+g.items.length,0), f=ppFolds(key), shut=s.id in f?f[s.id]:!!s.shut; if(!n) return '';
  return `<section id="pp-${esc(s.id)}"><h4><button data-act="planFold" data-v="${esc(s.id)}" aria-expanded="${!shut}"><span>${esc(s.name)}</span><small>${n} ${n===1?'plan':'plans'}</small><i aria-hidden="true">▾</i></button></h4><div${shut?' hidden':''}>${gs.map(g=>`${g.name?`<h5>${esc(g.name)}</h5>`:''}<div class="ppg">${g.items.map(ppBtn).join('')}</div>`).join('')}</div></section>`; }
export function openPlanPick({key,sections,note,blank,at}){ if(at) ppSet(key,at,false);
  openModal(`<div class="shead" style="margin-bottom:4px"><h3>＋ New plan</h3><div class="pph">${blank?`<button class="btn" data-act="${esc(blank)}">Blank plan</button>`:''}<button class="btn" data-act="closeModal" aria-label="Close">✕</button></div></div>${note?`<p class="note" style="margin:0 0 4px">${esc(note)}</p>`:''}<div class="pp" data-key="${esc(key)}">${sections.map(s=>ppSec(s,key)).join('')}</div>`);
  const e=at&&$('#pp-'+at); if(e) e.scrollIntoView({block:'start'}); }
ACT.planFold=b=>{ const shut=b.getAttribute('aria-expanded')==='true'; b.setAttribute('aria-expanded',!shut); b.closest('section').lastElementChild.hidden=shut; ppSet(b.closest('.pp').dataset.key,b.dataset.v,shut); };

const ppCss=document.createElement('style'); ppCss.textContent=`.pph{display:flex;gap:6px}.pp section{border-top:1px solid #e2e8f0}.pp section:first-child{border-top:0}.pp h4{margin:0}.pp h4 button{display:flex;align-items:center;gap:7px;width:100%;min-height:46px;padding:8px 0;border:0;background:none;color:#0f172a;font-family:inherit;font-size:15px;line-height:1.25;font-weight:800;text-align:left;cursor:pointer}.pp h4 span{flex:1}.pp h4 small{white-space:nowrap;color:#475569;font-size:13px;font-weight:500}.pp h4 i{font-style:normal;color:#475569;transition:transform .15s}.pp h4 [aria-expanded=false] i{transform:rotate(-90deg)}
.pp h5{margin:8px 0 5px;color:#475569;font-size:13px;font-weight:700}.pp h5:first-child{margin-top:0}.ppg{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:12px}.ppg .btn{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;height:auto;min-width:0;min-height:54px;padding:7px 10px;text-align:left;white-space:normal}.ppg b{font-size:14px;line-height:1.2;overflow-wrap:anywhere}.ppg small{color:#475569;font-size:13px;font-weight:500}@media(min-width:700px){.ppg{grid-template-columns:1fr 1fr 1fr}}`; document.head.append(ppCss);
