// ＋ New plan as sections: titles that fold, a card with a color bar for each group, and one row per plan inside.
//
// Nothing here knows a sport. The page says what there is:
//   openPlanPick({key, sections, note, blank, top, foot, at})
//     key       names this window in settings.planFold, where the folded sections are remembered
//     sections  [{id, name, shut, groups:[{name, tone, items:[{act, v, n, name, small, del}]}]}]; shut: folded until somebody opens
//               it. tone: a key of PP_TONES (gray if left out). n: a number for the badge. A group without a name has no
//               title on its card. An empty group or section is left out.
//               del: the action of a 🗑 button beside the row, for things that belong to the coach.
//     top       buttons above the sections, [{act, name}];  foot  a line under them
//     note      a line under the title;  blank  the action of the Blank plan button;  at  a section id to open and scroll to
// A row does ACT[act] with its v in dataset.v. Used by the coach planners (history.js) and Hockey Officiating (hockey/src/offpick.js).
import { G } from './g.js';
import { ACT } from './actions.js';
import { saveSettings } from './data.js';
import { openModal } from './menu.js';
import { $, esc } from './util.js';

const ppFolds=key=>((G.settings.planFold||{})[key])||{};
const ppSet=(key,id,shut)=>{ G.settings.planFold={...G.settings.planFold,[key]:{...ppFolds(key),[id]:shut}}; saveSettings(); };
// Dark enough to read as text on the card (4.5 to 1 or better).
export const PP_TONES={gray:'#475569',green:'#166534',blue:'#1d4ed8',amber:'#b45309',red:'#b91c1c',teal:'#0f766e',violet:'#6d28d9',pink:'#be185d'};
const ppRow=i=>`${i.del?'<div class="ppd">':''}<button data-act="${esc(i.act)}" data-v="${esc(i.v)}">${i.n?`<i>${esc(String(i.n))}</i>`:''}<b>${esc(i.name)}</b>${i.small?`<small>${esc(i.small)}</small>`:''}</button>${i.del?`<button data-act="${esc(i.del)}" data-v="${esc(i.v)}" aria-label="Delete ${esc(i.name)}">🗑</button></div>`:''}`;
function ppSec(s,key){ const gs=s.groups.filter(g=>g.items.length), n=gs.reduce((a,g)=>a+g.items.length,0), f=ppFolds(key), shut=s.id in f?f[s.id]:!!s.shut; if(!n) return '';
  return `<section id="pp-${esc(s.id)}"><h4><button data-act="planFold" data-v="${esc(s.id)}" aria-expanded="${!shut}"><span>${esc(s.name)}</span><small aria-label="${n} ${n===1?'plan':'plans'}">${n}</small><i aria-hidden="true">▾</i></button></h4><div${shut?' hidden':''}>${gs.map(g=>`<div class="ppc" style="--t:${PP_TONES[g.tone]||PP_TONES.gray}">${g.name?`<h5>${esc(g.name)}</h5>`:''}${g.items.map(ppRow).join('')}</div>`).join('')}</div></section>`; }
export function openPlanPick({key,sections,note,blank,top=[],foot,at}){ if(at) ppSet(key,at,false);
  openModal(`<div class="shead" style="margin-bottom:4px"><h3 style="font-size:17px">＋ New plan</h3><div class="pph">${blank?`<button class="btn" data-act="${esc(blank)}">Blank plan</button>`:''}<button class="btn" data-act="closeModal" aria-label="Close">✕</button></div></div>${note?`<p class="note" style="margin:0 0 4px">${esc(note)}</p>`:''}${top.length?`<div class="ppt">${top.map(t=>`<button class="btn" data-act="${esc(t.act)}">${esc(t.name)}</button>`).join('')}</div>`:''}<div class="pp" data-key="${esc(key)}">${sections.map(s=>ppSec(s,key)).join('')}</div>${foot?`<p class="note">${esc(foot)}</p>`:''}`);
  const e=at&&$('#pp-'+at); if(e) e.scrollIntoView({block:'start'}); }
ACT.planFold=b=>{ const shut=b.getAttribute('aria-expanded')==='true'; b.setAttribute('aria-expanded',!shut); b.closest('section').lastElementChild.hidden=shut; ppSet(b.closest('.pp').dataset.key,b.dataset.v,shut); };

const ppCss=document.createElement('style'); ppCss.textContent=`.pph{display:flex;gap:6px}.ppt{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.ppt .btn{flex:1 1 auto;padding-inline:8px;font-size:13px}.ppd{display:flex}.ppd button:last-child{width:40px;justify-content:center}.pp h4{margin:0}.pp h4 button{display:flex;align-items:center;gap:7px;width:100%;min-height:40px;padding:6px 0;border:0;background:none;color:#0f172a;font:700 14px/1.25 inherit;font-family:inherit;text-align:left;cursor:pointer}.pp h4 span{flex:1}.pp h4 small{color:#475569;font-size:12px;font-weight:500}.pp h4 i{font-style:normal;color:#475569;transition:transform .15s}.pp h4 [aria-expanded=false] i{transform:rotate(-90deg)}
.ppc{margin:0 0 8px;padding:5px 6px 5px 8px;border-left:4px solid var(--t);border-radius:8px;background:#f1f5f9}.ppc h5{margin:3px 4px 2px;color:var(--t);font-size:12px;font-weight:700}.ppc button{display:flex;align-items:center;gap:8px;width:100%;min-height:34px;padding:5px 4px;border:0;border-radius:6px;background:none;color:#0f172a;font-family:inherit;text-align:left;cursor:pointer}.ppc i{flex:none;display:grid;place-items:center;width:20px;height:20px;border:1.5px solid var(--t);border-radius:50%;background:#fff;color:var(--t);font-size:11px;font-style:normal;font-weight:700}.ppc b{flex:1;min-width:0;font-size:14px;font-weight:500;line-height:1.25;overflow-wrap:anywhere}.ppc small{flex:none;color:#475569;font-size:12px;font-variant-numeric:tabular-nums}
@media(hover:hover){.ppc button:hover{background:#e2e8f0}}@media(pointer:coarse){.ppc button{min-height:40px}.pp h4 button{min-height:44px}}`; document.head.append(ppCss);
