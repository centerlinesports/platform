// Roster, attendance and groups.
import { G } from './g.js';
import { saveSettings } from './data.js';
import { commit, pushUndo } from './edit.js';
import { openModal } from './menu.js';
import { refresh } from './render.js';
import { ROLES, TEAM } from 'sport/sport.js';
import { canEdit, modal } from './state.js';
import { save, touch } from './storage.js';
import { $, esc, toast, today, uid } from './util.js';

/* ================= roster ================= */
export function setRoster(o,rid){ const r=rid&&((G.settings.roster||{})[o.team]||[]).find(x=>x.id===rid); if(r){ o.rid=r.id; o.pname=r.name; o.jersey=r.num; } else { delete o.rid; delete o.pname; delete o.jersey; } }
export function rosterText(t){ return ((G.settings.roster||{})[t]||[]).map(r=>(r.num?r.num+' ':'')+r.name+(r.pos?' '+r.pos:'')).join('\n'); }
export function parseRoster(t,text){ const old=(G.settings.roster||{})[t]||[], used=new Set(), out=[];
  for(const line of String(text||'').split('\n')){ const m=/^\s*#?(\d{1,3})?\s*[-–.:]?\s*(.*?)\s*$/.exec(line); if(!m) continue; const num=m[1]||''; let name=(m[2]||''), pos='';
    // A position at the end ("17 Jake Smith C" or "… (C)") if it is one of the sport's positions.
    const pm=/^(.+?)\s+\(?([A-Za-z]{1,3})\)?$/.exec(name), hit=pm&&(TEAM.positions||ROLES).find(x=>x.toLowerCase()===pm[2].toLowerCase());
    if(hit&&(/\(/.test(name)||/\s/.test(pm[1].trim())||pm[2]===pm[2].toUpperCase())){ name=pm[1].trim(); pos=hit; }
    name=name.slice(0,40); if(!name&&!num) continue;
    let r=old.find(x=>!used.has(x.id)&&name&&x.name.toLowerCase()===name.toLowerCase())||old.find(x=>!used.has(x.id)&&num&&x.num===num&&!name);
    r=r?{...r,num,name,pos:pos||r.pos||''}:{id:uid(),num,name,pos}; used.add(r.id); out.push(r); }
  return out; }
export function syncRosterNames(){ // keep the copy of each name on players in sync with the roster
  for(const p of G.db.plans){ let ch=false; for(const d of p.drills) for(const o of d.objects){ if(o.type!=='player'||!o.rid) continue; const r=((G.settings.roster||{})[o.team]||[]).find(x=>x.id===o.rid);
    if(r){ if(o.pname!==r.name||o.jersey!==r.num){ o.pname=r.name; o.jersey=r.num; ch=true; } } else { delete o.rid; ch=true; } } if(ch) save(); } }
export function assignRoster(){ let n=0; pushUndo();
  for(const t of ['A','B']){ const ros=(G.settings.roster||{})[t]||[]; const taken=new Set(G.drill.objects.filter(o=>o.type==='player'&&o.team===t&&o.rid).map(o=>o.rid));
    const free=ros.filter(r=>!taken.has(r.id)&&isPresent(r.id));
    for(const o of G.drill.objects){ if(o.type!=='player'||o.team!==t||o.rid||!free.length) continue; setRoster(o,free.shift().id); n++; } }
  if(!n){ G.undoStack.pop(); toast(((G.settings.roster||{}).A||[]).length||((G.settings.roster||{}).B||[]).length?'Every player already has a name':'Add your roster in Settings → Teams first'); return; }
  commit(); toast(`Named ${n} player${n>1?'s':''} from the roster`); }

/* ================= attendance & groups ================= */
export const rosterAll=()=>['A','B'].flatMap(t=>((G.settings.roster||{})[t]||[]).map(r=>({...r,team:t})));
export const rosterName=id=>{ const r=rosterAll().find(x=>x.id===id); return r?(r.num?'#'+r.num+' ':'')+r.name:''; };
export const isPresent=id=>!G.plan.absent.includes(id);
export function groupsText(p){ return (p.groups||[]).map((g,i)=>`Group ${i+1}: `+g.map(rosterName).filter(Boolean).join(', ')).join('\n'); }
export function openAttend(){ const all=rosterAll();
  if(!all.length){ openModal(`<h3>👥 Attendance &amp; groups</h3><p>Add your roster first in <b>Settings → 👥 Teams</b>.</p><div class="row"><button class="btn pri" data-act="closeModal">OK</button></div>`); return; }
  const here=all.filter(r=>isPresent(r.id)).length;
  openModal(`<div class="shead" style="margin-bottom:6px"><h3>👥 Attendance &amp; groups</h3><button class="btn" data-act="closeModal">Done</button></div>
   <p class="note" style="margin-top:0">Tap a name to mark them absent. <b>${here}</b> of ${all.length} here. Assign roster names and groups use only the players here.</p>
   ${['A','B'].map(t=>{ const rs=all.filter(r=>r.team===t); return rs.length?`<div class="mlab">${esc(G.settings.teams[t].name)}</div><div class="tagrow">${rs.map(r=>`<button class="tag ${isPresent(r.id)?'on':''}" data-act="attToggle" data-id="${r.id}">${r.num?'#'+esc(r.num)+' ':''}${esc(r.name)}</button>`).join('')}</div>`:''; }).join('')}
   <div class="row" style="justify-content:flex-start"><button class="btn" data-act="attAll">Everyone here</button></div>
   <h4>Groups</h4><div class="row" style="justify-content:flex-start;align-items:center;margin-top:0"><span>Split players who are here into</span>${[2,3,4].map(n=>`<button class="btn" data-act="mkGroups" data-v="${n}">${n}</button>`).join('')}<button class="btn" data-act="mkGroups" data-v="${Math.max(2,G.plan.groups.length||2)}" data-shuffle="1">🔀 Shuffle</button>${G.plan.groups.length?'<button class="btn danger" data-act="clrGroups">Clear</button>':''}</div>
   ${G.plan.groups.length?`<ol class="glist">${G.plan.groups.map(g=>`<li>${g.map(id=>esc(rosterName(id))).filter(Boolean).join(', ')||'—'}</li>`).join('')}</ol><p class="note">Groups show in Run practice (📝 Notes) and on the bench card.</p>`:''}`); }
export function makeGroups(n,shuffle){ const here=rosterAll().filter(r=>r.team==='A'&&isPresent(r.id)).map(r=>r.id); const list=here.length?here:rosterAll().filter(r=>isPresent(r.id)).map(r=>r.id);
  if(shuffle) for(let i=list.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [list[i],list[j]]=[list[j],list[i]]; }
  const g=[...Array(n)].map(()=>[]); list.forEach((id,i)=>g[i%n].push(id)); G.plan.groups=g; touch(); save(); openAttend(); }

/* ================= 👥 Team: players, positions, lines, attendance record ================= */
/* The roster lives in settings (per device, like before) as {A:[{id,num,name,pos}],B:[…]}.
   Lines are the sport pack's TEAM.lineSets (hockey: forward lines, D pairs, goalies), saved as
   settings.lines = {f:[[rid,rid,rid],…], d:[…], g:[…]} for Team A. A drill that uses lines keeps
   d.useLines = {f:1, d:2, g:1} (1-based, 0 = none) and its players get names by position, again
   whenever the lines or roster change. Names never go into drill links (share.js strips them). */
export const LINE_SETS=TEAM.lineSets||[];
export const POSITIONS=TEAM.positions||ROLES;
G.teamTab='players'; G.teamSide='A'; G.teamPaste=false;
const rosOf=t=>((G.settings.roster||{})[t]||[]);
export const rosterById=id=>rosterAll().find(r=>r.id===id)||null;
export const shortName=r=>r?(r.num?'#'+r.num+' ':'')+r.name:'';
export function teamSaved(){ saveSettings(); syncRosterNames(); applyLinesAll(); refresh(); renderTeamBox(); }
/* Lines */
export function linesData(){ const L=G.settings.lines=G.settings.lines&&typeof G.settings.lines==='object'?G.settings.lines:{};
  for(const s of LINE_SETS){ const a=Array.isArray(L[s.id])?L[s.id]:(L[s.id]=[]); for(let i=0;i<s.count;i++){ const g=Array.isArray(a[i])?a[i]:(a[i]=[]); for(let j=0;j<s.slots.length;j++) if(typeof g[j]!=='string') g[j]=''; g.length=s.slots.length; } a.length=s.count; }
  return L; }
export const lineName=(s,i)=>s.count>1?`${s.one} ${i+1}`:s.one;
export function lineText(s,i,names){ const g=linesData()[s.id][i]; return s.slots.map((sl,j)=>{ const r=rosterById(g[j]); return r?(names===false?sl[0]:`${sl[0]} ${shortName(r)}`):''; }).filter(Boolean).join(', '); }
// Fill empty spots from Team A's roster: players here today first by exact position, then by
// any position the set takes, then (forward lines and D pairs) players with no position.
export function fillLines(){ const L=linesData(), used=new Set(LINE_SETS.flatMap(s=>L[s.id].flat()).filter(Boolean));
  const pool=rosOf('A').filter(r=>!used.has(r.id)&&(!G.plan||isPresent(r.id))); let n=0;
  const take=(s,test)=>{ for(let i=0;i<s.count;i++) for(let j=0;j<s.slots.length;j++){ if(L[s.id][i][j]) continue; const k=pool.findIndex(r=>test(r,s.slots[j])); if(k<0) continue; L[s.id][i][j]=pool.splice(k,1)[0].id; n++; } };
  for(const s of LINE_SETS) take(s,(r,sl)=>r.pos===sl[0]);
  for(const s of LINE_SETS) take(s,r=>(s.fill||[]).includes(r.pos));
  for(const s of LINE_SETS) if(s.open) take(s,r=>!r.pos);
  return n; }
// Put the chosen lines' names on a drill's Team A players, matched by the role on each player.
export function applyLines(d){ const u=d&&d.useLines; if(!u||!LINE_SETS.length) return false; const L=linesData(); let ch=false; const taken=new Set();
  const ps=d.objects.filter(o=>o.type==='player'&&o.team==='A');
  for(const s of LINE_SETS){ const n=+u[s.id]||0; if(!n||!L[s.id][n-1]) continue; const g=L[s.id][n-1], got=[];
    for(const pass of [0,1]) s.slots.forEach((sl,j)=>{ if(got[j]) return; const o=ps.find(p=>!taken.has(p.id)&&(pass?sl[1].includes(p.role||'F'):(p.role||'F')===sl[0])); if(o){ taken.add(o.id); got[j]=o; } });
    got.forEach((o,j)=>{ if(!o) return; const before=o.rid||''; setRoster(o,g[j]||''); if((o.rid||'')!==before) ch=true; }); }
  return ch; }
export function applyLinesAll(){ if(!LINE_SETS.length||!G.db) return; let ch=false; for(const p of G.db.plans) for(const d of p.drills) if(d.useLines&&applyLines(d)) ch=true; if(ch){ touch(); save(); } }
export function useLinesText(d){ const u=d&&d.useLines; if(!u) return ''; return LINE_SETS.filter(s=>+u[s.id]).map(s=>lineName(s,+u[s.id]-1)).join(' · '); }
/* Attendance record: practices dated today or earlier where attendance was taken (p.att). */
export function attRecord(){ const out={}, now=today(); for(const p of (G.db?G.db.plans:[])){ if(!p.att||(p.date||'')>now) continue;
  for(const r of rosterAll()){ const a=out[r.id]||(out[r.id]=[0,0]); a[1]++; if(!p.absent.includes(r.id)) a[0]++; } } return out; }
/* The 👥 Team window */
export function openTeam(tab){ if(typeof tab==='string') G.teamTab=tab; if(G.teamTab==='lines'&&!LINE_SETS.length) G.teamTab='players';
  const t=G.settings.teams, side=G.teamSide, rs=rosOf(side), rec=attRecord();
  const tabs=[['players','Players'],...(LINE_SETS.length?[['lines','Lines']]:[])];
  let h=`<div class="shead" style="margin-bottom:6px"><h3>👥 Team</h3><button class="btn" data-act="closeModal">Done</button></div>
   ${tabs.length>1?`<div class="tmseg" role="tablist">${tabs.map(([id,l])=>`<button role="tab" aria-selected="${G.teamTab===id}" class="${G.teamTab===id?'on':''}" data-act="teamTab" data-v="${id}">${l}</button>`).join('')}</div>`:''}<div class="teamc">`;
  if(G.teamTab==='players'){
    h+=`<div class="tmseg sm">${['A','B'].map(k=>`<button class="${side===k?'on':''}" data-act="teamSide" data-v="${k}"><i style="background:${esc(t[k].color)}"></i>${esc(t[k].name)} <small>${rosOf(k).length}</small></button>`).join('')}</div>
    <p class="note" style="margin-top:4px">Names stay on this device. Drill links never include them, and parent links only if you turn names on.</p>
    ${rs.length?`<div class="rhead"><span>#</span><span>Name</span><span>Pos</span><span title="Practices here, of practices where you took attendance">Here</span><span></span></div>`:''}
    <div class="rlist">${rs.map(r=>{ const a=rec[r.id]; return `<div class="rrow" data-id="${r.id}"><input class="rnum" data-f="num" value="${esc(r.num)}" inputmode="numeric" maxlength="3" aria-label="Jersey number"><input class="rname" data-f="name" value="${esc(r.name)}" maxlength="40" aria-label="Name"><select data-f="pos" aria-label="Position"><option value="">–</option>${POSITIONS.map(p=>`<option${r.pos===p?' selected':''}>${p}</option>`).join('')}</select><span class="ratt">${a?a[0]+'/'+a[1]:'–'}</span><button class="rx" data-act="rosDel" data-id="${r.id}" aria-label="Remove ${esc(r.name)}">✕</button></div>`; }).join('')||`<p class="note">No players yet. Add them one at a time, or paste a list.</p>`}</div>
    <div class="row" style="justify-content:flex-start"><button class="btn" data-act="rosAdd">＋ Add player</button><button class="btn" data-act="rosPaste" aria-pressed="${G.teamPaste}">📋 Paste a list</button></div>
    ${G.teamPaste?`<label class="fld">One player per line: number, name, then position if you like.<textarea id="rosPasteTa" rows="7" placeholder="17 Jake Smith C&#10;4 Ava Lee D&#10;30 Sam Cole G">${esc(rosterText(side))}</textarea></label><div class="row"><button class="btn pri" data-act="rosPasteGo">Use this list</button></div>`:''}
    ${G.plan?`<p class="note">Who's here today is in <a href="#" data-act="attend">👥 Attendance &amp; groups</a> for “${esc(G.plan.name)}”. The Here column counts practices where you took attendance.</p>`:''}`;
  } else {
    const L=linesData(), opts=(cur,s,sl)=>{ const list=rosOf('A').slice().sort((a,b)=>((b.pos===sl[0])*2+(s.fill||[]).includes(b.pos))-((a.pos===sl[0])*2+(s.fill||[]).includes(a.pos)));
      return `<option value="">–</option>`+list.map(r=>`<option value="${r.id}"${r.id===cur?' selected':''}>${esc(shortName(r))}${r.pos&&r.pos!==sl[0]?' ('+esc(r.pos)+')':''}${G.plan&&!isPresent(r.id)?' · away':''}</option>`).join(''); };
    const away=G.plan?LINE_SETS.flatMap(s=>L[s.id].flatMap((g,i)=>g.filter(id=>id&&!isPresent(id)).map(id=>`${esc(shortName(rosterById(id)))} (${lineName(s,i)})`))):[];
    h+=rosOf('A').length?'':`<p class="note">Add ${esc(t.A.name)}'s players on the Players tab first.</p>`;
    h+=away.length?`<p class="tmwarn">⚠︎ Away for “${esc(G.plan.name)}”: ${away.join(', ')}</p>`:'';
    h+=LINE_SETS.map(s=>`<h4>${s.label}</h4>`+L[s.id].map((g,i)=>`<div class="lnrow"><b>${lineName(s,i)}</b><div class="lnslots">${s.slots.map((sl,j)=>`<label class="lns"><span>${sl[0]}</span><select data-ln="${s.id}.${i}.${j}" aria-label="${lineName(s,i)} ${sl[0]}">${opts(g[j],s,sl)}</select></label>`).join('')}</div></div>`).join('')).join('');
    h+=`<div class="row" style="justify-content:flex-start"><button class="btn pri" data-act="linesFill">✨ Fill empty spots</button><button class="btn" data-act="linesClear">Clear all</button></div>
    <p class="note">Fill uses players here today, by position. Then in a drill, <b>🏒 Use lines</b> puts these names on its players: LW, C and RW from the forward line, LD and RD (or D) from the D pair, G from the goalie. Players marked F or W take any forward spot.</p>`;
  }
  openModal(h+'</div>');
  modal.querySelector('.mcard').classList.add('teamcard');
  modal.querySelector('.teamc').addEventListener('change',teamChange); }
function teamChange(e){ const el=e.target;
  if(el.dataset.ln){ const [s,i,j]=el.dataset.ln.split('.'); const L=linesData(), v=el.value;
    if(v) for(const st of LINE_SETS) for(const g of L[st.id]) for(let k=0;k<g.length;k++) if(g[k]===v) g[k]=''; // a player sits in one spot
    L[s][+i][+j]=v; teamSaved(); openTeam(); return; }
  const f=el.dataset.f, row=el.closest('.rrow'); if(!f||!row) return; const r=rosOf(G.teamSide).find(x=>x.id===row.dataset.id); if(!r) return;
  r[f]=f==='num'?el.value.replace(/\D/g,'').slice(0,3):f==='name'?el.value.trim().slice(0,40):el.value; if(f==='num') el.value=r.num;
  teamSaved(); }
export function rosAdd(){ G.settings.roster=G.settings.roster||{A:[],B:[]}; const list=G.settings.roster[G.teamSide]=rosOf(G.teamSide); const r={id:uid(),num:'',name:'',pos:''}; list.push(r); saveSettings(); openTeam();
  const inp=modal.querySelector(`.rrow[data-id="${r.id}"] .rname`); if(inp){ inp.focus(); inp.scrollIntoView({block:'nearest'}); } }
export function rosDel(id){ const r=rosOf(G.teamSide).find(x=>x.id===id); if(!r) return; if(r.name&&!confirm(`Remove ${r.name} from the roster? Drills that show this name go back to a plain label.`)) return;
  G.settings.roster[G.teamSide]=rosOf(G.teamSide).filter(x=>x!==r); const L=linesData(); for(const s of LINE_SETS) for(const g of L[s.id]) for(let k=0;k<g.length;k++) if(g[k]===id) g[k]='';
  teamSaved(); openTeam(); }
export function rosPasteGo(){ const ta=$('#rosPasteTa'); if(!ta) return; G.settings.roster=G.settings.roster||{A:[],B:[]}; G.settings.roster[G.teamSide]=parseRoster(G.teamSide,ta.value); G.teamPaste=false; teamSaved(); openTeam(); toast(`${rosOf(G.teamSide).length} players`); }
/* 🏒 Use lines on this drill */
export function openUseLines(){ if(!LINE_SETS.length) return; const L=linesData(), u=G.drill.useLines||{};
  const any=LINE_SETS.some(s=>L[s.id].some(g=>g.some(Boolean)));
  if(!any){ openModal(`<h3>🏒 Use lines</h3><p>Set up your lines first: players, then forward lines, D pairs and goalies.</p><div class="row"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-act="team" data-v="lines">Set up lines</button></div>`); return; }
  openModal(`<h3>🏒 Use lines on “${esc(G.drill.name)}”</h3><p class="note" style="margin-top:0">Players in this drill get names by position (${esc(G.settings.teams.A.name)} only). When you change your lines, this drill follows.</p>
   ${LINE_SETS.map(s=>`<label class="fld">${s.label}<select class="ulsel" data-ul="${s.id}"><option value="0">None</option>${L[s.id].map((g,i)=>g.some(Boolean)?`<option value="${i+1}"${+u[s.id]===i+1?' selected':''}>${lineName(s,i)}: ${esc(lineText(s,i))}</option>`:'').join('')}</select></label>`).join('')}
   <div class="row"><button class="btn" data-act="team" data-v="lines">Edit lines</button><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-act="useLinesGo">Use</button></div>`); }
export function useLinesGo(){ const u={}; modal.querySelectorAll('[data-ul]').forEach(s=>{ if(+s.value) u[s.dataset.ul]=+s.value; });
  pushUndo(); if(Object.keys(u).length){ G.drill.useLines=u; applyLines(G.drill); } else delete G.drill.useLines; commit(); closeModal(); renderTeamBox();
  toast(Object.keys(u).length?'Lines on this drill: '+useLinesText(G.drill):'This drill no longer follows your lines'); }
/* This drill: lines row (hockey) and a video link, under Notes */
export function renderTeamBox(){ const notes=$('#dNotes'); if(!notes||!G.drill) return; let box=$('#teamBox');
  if(!box){ notes.closest('label').insertAdjacentHTML('afterend','<div id="teamBox"></div>'); box=$('#teamBox');
    box.addEventListener('change',e=>{ if(e.target.id!=='dVideo') return; const v=e.target.value.trim(); if(v&&!/^https:\/\/\S+$/i.test(v)){ toast('Use a link that starts with https://'); e.target.value=G.drill.video||''; return; } if(v) G.drill.video=v.slice(0,400); else delete G.drill.video; touch(); save(); renderTeamBox(); }); }
  if(box.contains(document.activeElement)&&box.dataset.k===G.drill.id) return; box.dataset.k=G.drill.id; const ed=canEdit(), ut=useLinesText(G.drill);
  box.innerHTML=(LINE_SETS.length?`<div class="tlrow"><span>🏒 Lines</span><b>${ut?esc(ut):'<span class="note">not used</span>'}</b>${ed?`<button class="sm" data-act="useLines">${ut?'Change':'Use lines'}</button>`:''}</div>`:'')
   +`<label class="fld">Video link <span class="note">(YouTube or any https link: shows in Run practice and parent links)</span><input id="dVideo" type="url" inputmode="url" maxlength="400" placeholder="https://youtu.be/…" value="${esc(G.drill.video||'')}"${ed?'':' disabled'}></label>`
   +(G.drill.video&&/^https:\/\//i.test(G.drill.video)?`<a class="tvid" href="${esc(G.drill.video)}" target="_blank" rel="noopener">▶︎ Watch the video</a>`:''); }
// Lines on this drill, with names, for Run practice notes.
export function linesNotes(d){ const u=d&&d.useLines; if(!u) return ''; return LINE_SETS.filter(s=>+u[s.id]).map(s=>`${lineName(s,+u[s.id]-1)}: ${lineText(s,+u[s.id]-1)||'—'}`).join('\n'); }
(()=>{ const st=document.createElement('style'); st.id='teamCss'; st.textContent=`
.tmseg{display:flex;gap:4px;background:#f1f5f9;border-radius:10px;padding:3px;margin:0 0 8px}
.tmseg button{flex:1;border:0;background:none;border-radius:8px;min-height:36px;font-weight:600;color:#334155;font-size:14px;display:flex;align-items:center;justify-content:center;gap:6px}
.tmseg button.on{background:#fff;color:#0f172a;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.tmseg.sm button{min-height:32px;font-size:13px}.tmseg i{width:10px;height:10px;border-radius:50%;display:inline-block}.tmseg small{color:#64748b;font-weight:500}
.rhead,.rrow{display:grid;grid-template-columns:46px minmax(0,1fr) 58px 38px 30px;gap:5px;align-items:center}
.rhead{font-size:11.5px;font-weight:600;color:#64748b;margin:6px 0 2px;text-transform:uppercase;letter-spacing:.03em}
.rrow{margin:4px 0}.rrow input,.rrow select{min-width:0;width:100%;font-size:16px;height:36px;border:1px solid #cbd5e1;border-radius:8px;padding:0 6px;background:#fff}
.rrow .rnum{text-align:center}.rrow select{padding:0 2px}.ratt{font-size:12.5px;color:#475569;text-align:center}
.rx{border:0;background:none;color:#94a3b8;font-size:16px;height:36px;border-radius:8px}.rx:hover{background:#fee2e2;color:#b91c1c}
.lnrow{display:flex;gap:8px;align-items:flex-start;margin:6px 0}.lnrow>b{width:62px;flex:none;font-size:13.5px;padding-top:9px}
.lnslots{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:5px;flex:1;min-width:0}
.lns{display:flex;align-items:center;gap:5px;min-width:0}.lns span{min-width:24px;flex:none;font-size:12px;font-weight:700;color:#64748b;text-align:right}
.lns select{flex:1;min-width:0;width:100%;font-size:16px;height:36px;border:1px solid #cbd5e1;border-radius:8px;background:#fff}
.tmwarn{background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;padding:6px 9px;font-size:13.5px;margin:4px 0 6px}
.tlrow{display:flex;align-items:center;gap:8px;margin:8px 0 2px;font-size:14px}.tlrow>span{font-weight:600;color:#334155}.tlrow>b{flex:1;font-weight:600}
.tvid{display:inline-block;margin:4px 0 2px;font-weight:600}
.mcard.teamcard{max-width:560px}
.ulsel{display:block;width:100%;font-size:16px;height:40px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;margin-top:3px}
@media (max-width:380px){.rhead,.rrow{grid-template-columns:38px minmax(0,1fr) 50px 30px 22px;gap:4px}.rrow input,.rrow select{padding:0 4px}.lnrow{flex-direction:column;gap:3px}.lnrow>b{width:auto;padding-top:0}.lnslots{width:100%}}
`; document.head.appendChild(st); })();
