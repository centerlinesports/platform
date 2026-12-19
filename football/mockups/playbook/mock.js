// MOCKUP ONLY: a clickable picture of the proposed Playbook for the football planner.
// It sits on top of the real built app (football.html) and keeps its plays in memory:
// nothing here is saved, synced or wired into the shared core yet.
(function(){
const R=v=>Math.round(v*100)/100, C=R(CY), W=FW;
let n=0; const id=()=>'pb'+(++n);
const P=(role,num,x,y,team='A')=>({id:id(),type:'player',role,num,team,x:R(x),y:R(y)});
const ball=()=>({id:id(),type:'puck',x:133.5,y:C});
const L=(kind,pts,step,color='#111827',extra={})=>({id:id(),kind,color,step,stop:false,end:'',actor:null,width:1,delay:0,speed:1,points:pts.map(([x,y])=>({x:R(x),y:R(y)})),...extra});
const line=()=>[P('C',1,131.5,C),P('OL',1,131.5,C-5),P('OL',2,131.5,C+5),P('OL',3,131.5,C-10),P('OL',4,131.5,C+10)];
const snap=(qx)=>L('pass',[[133.5,C],[qx+1.5,C]],1);
// Formations: offense attacks right, so the offense's right side is the bottom of the field.
const FORM={
 trips:{name:'Shotgun Trips',objs:()=>[...line(),P('QB',1,124,C),P('RB',1,124,C-5),P('WR',1,132,12),P('WR',2,130,W-27),P('WR',3,130,W-18),P('WR',4,132,W-8),ball()]},
 gun:{name:'Shotgun 2x2',objs:()=>[...line(),P('QB',1,124,C),P('RB',1,124,C+5),P('WR',1,132,12),P('WR',2,130,24),P('WR',3,130,W-24),P('WR',4,132,W-12),ball()]},
 iform:{name:'I-Form',objs:()=>[...line(),P('QB',1,128,C),P('FB',1,123,C),P('RB',1,118,C),P('TE',1,131.5,C+15),P('WR',1,132,12),P('WR',2,132,W-12),ball()]},
 ace:{name:'Singleback (Ace)',objs:()=>[...line(),P('QB',1,128,C),P('RB',1,121,C),P('TE',1,131.5,C-15),P('TE',2,131.5,C+15),P('WR',1,132,12),P('WR',2,132,W-12),ball()]},
 empty:{name:'Empty',objs:()=>[...line(),P('QB',1,124,C),P('WR',1,132,10),P('WR',2,130,20),P('RB',1,130,28),P('WR',3,130,W-22),P('WR',4,132,W-10),ball()]},
 pistol:{name:'Pistol',objs:()=>[...line(),P('QB',1,125,C),P('RB',1,120,C),P('TE',1,131.5,C+15),P('WR',1,132,12),P('WR',2,130,22),P('WR',3,132,W-12),ball()]},
 d43:{name:'4-3 Over',def:true,objs:()=>[...line(),P('QB',1,124,C),P('RB',1,124,C+5),P('WR',1,132,12),P('WR',2,132,W-12),P('TE',1,131.5,C+15),ball(),
   P('DL',1,136,C-12,'B'),P('DL',2,136,C-3,'B'),P('DL',3,136,C+7,'B'),P('DL',4,136,C+17,'B'),P('LB',1,142,C-12,'B'),P('LB',2,142,C,'B'),P('LB',3,142,C+14,'B'),P('CB',1,141,12,'B'),P('CB',2,141,W-12,'B'),P('S',1,152,C-14,'B'),P('S',2,152,C+14,'B')]},
 punt:{name:'Punt Spread',objs:()=>[...line(),P('P',1,111,C),P('RB',1,126,C-4),P('RB',2,126,C+4),P('WR',1,132,6),P('WR',2,132,W-6),P('FB',1,121,C),ball()]},
};
function play(name,form,tags,call,routes,notes){ const f=FORM[form]; const d=newDrill(name); d.view='half'; d.objects=f.objs(); d.lines=routes?routes(d):[]; d.kind='play'; d.formation=f.name; d.tags=tags; d.call=call; d.notes=notes||''; d.minutes=0; return d; }
const S=(d,role,num)=>d.objects.find(o=>o.role===role&&o.num===num);
const PLAYS=[
 play('Trips Right 92 Slant','trips',['Pass','3rd down','Quick'],'92',d=>[snap(124),
   L('skate',[[132,W-8],[137,W-8],[150,W-24]],2,'#dc2626'),
   L('skate',[[130,W-18],[136,W-18],[162,W-19]],2,'#2563eb'),
   L('skate',[[130,W-27],[134,W-23],[138,W-4]],2,'#9333ea'),
   L('skate',[[132,12],[165,12]],2),
   L('block',[[124,C-5],[128,C-9]],2,'#9333ea'),
   L('carry',[[124,C],[121,C]],2),
   L('pass',[[121,C],[150,W-24]],3,'#111827'),
   L('carry',[[150,W-24],[172,W-30]],4)],'Z: 3-step slant, take the inside leverage.\nH: flat, gets width fast. Y: seam, hold the safety.\nQB: read the flat defender. He widens, throw the slant.'),
 play('Trips Right Bubble','trips',['Pass','RPO'],'B-Rt',d=>[snap(124),L('skate',[[130,W-27],[126,W-25],[128,W-14]],2,'#dc2626'),L('block',[[130,W-18],[136,W-16]],2,'#9333ea'),L('block',[[132,W-8],[138,W-6]],2,'#9333ea'),L('pass',[[124,C],[128,W-14]],3),L('carry',[[128,W-14],[150,W-6]],4)]),
 play('Trips Right Smash','trips',['Pass','Red zone'],'Smash',d=>[snap(124),L('skate',[[132,W-8],[138,W-8]],2,'#dc2626',{end:'pivot'}),L('skate',[[130,W-18],[142,W-18],[154,W-4]],2,'#2563eb'),L('skate',[[130,W-27],[148,W-27],[160,C]],2)]),
 play('Gun Mesh','gun',['Pass','3rd down'],'Mesh',d=>[snap(124),L('skate',[[130,24],[137,24],[138,W-20]],2,'#dc2626'),L('skate',[[130,W-24],[136,W-24],[137,22]],2,'#2563eb'),L('skate',[[132,12],[162,12]],2),L('skate',[[132,W-12],[162,W-12]],2)]),
 play('Gun Inside Zone Read','gun',['Run','RPO'],'IZ',d=>[snap(124),L('carry',[[124,C+5],[128,C-2],[140,C-8]],2,'#dc2626'),L('block',[[131.5,C-10],[134,C-13]],2,'#9333ea'),L('block',[[131.5,C+10],[134,C+13]],2,'#9333ea')]),
 play('I Right 26 Power','iform',['Run','Short yardage'],'26',d=>[L('pass',[[133.5,C],[129.5,C]],1),L('pass',[[128,C],[124,C+3]],2),L('block',[[123,C],[131,C+12]],2,'#9333ea'),L('block',[[131.5,C-5],[129,C+2],[133,C+9]],2,'#9333ea'),L('carry',[[118,C],[124,C+3],[134,C+11],[150,C+16]],3,'#dc2626')]),
 play('I Right 34 Dive','iform',['Run','Goal line'],'34',d=>[L('pass',[[133.5,C],[129.5,C]],1),L('carry',[[118,C],[125,C+2],[142,C+3]],2,'#dc2626'),L('block',[[123,C],[133,C+3]],2,'#9333ea')]),
 play('I Right PA Boot','iform',['Pass','Play action'],'PA-B',d=>[L('pass',[[133.5,C],[129.5,C]],1),L('carry',[[128,C],[124,C+4],[124,C-14]],2),L('skate',[[131.5,C+15],[138,C+10],[146,C-20]],2,'#dc2626'),L('skate',[[132,12],[160,12]],2)]),
 play('Ace Stick','ace',['Pass','Quick'],'Stick',d=>[L('pass',[[133.5,C],[129.5,C]],1),L('skate',[[131.5,C+15],[140,C+15]],2,'#dc2626',{end:'pivot'}),L('skate',[[132,W-12],[160,W-12]],2),L('skate',[[121,C],[128,C+22]],2,'#2563eb')]),
 play('Empty Stick','empty',['Pass','Red zone'],'E-Stick',d=>[snap(124),L('skate',[[130,W-22],[139,W-22]],2,'#dc2626',{end:'pivot'}),L('skate',[[132,W-10],[160,W-10]],2),L('skate',[[130,20],[138,20],[150,8]],2,'#2563eb')]),
 play('Pistol Power Read','pistol',['Run','RPO'],'PR',d=>[snap(125),L('carry',[[120,C],[126,C+10],[140,C+18]],2,'#dc2626')]),
 play('4-3 Over Cover 3','d43',['Defense','Base'],'Over 3',d=>[L('back',[[141,12],[150,10],[170,10]],2,'#dc2626'),L('back',[[141,W-12],[150,W-10],[170,W-10]],2,'#dc2626'),L('back',[[152,C-14],[168,C]],2,'#2563eb'),L('skate',[[152,C+14],[146,C+24]],2,'#9333ea')]),
 play('Punt Spread','punt',['Special teams'],'Punt',d=>[L('pass',[[133.5,C],[112.5,C]],1),L('shot',[[111,C],[175,C]],2)]),
];
// Flipped copy for the Flip screen.
function flipped(d){ const f=clone(d); f.id=id(); f.name=d.name.replace(/Right/g,'@').replace(/Left/g,'Right').replace(/@/g,'Left'); f.objects.forEach(o=>o.y=R(W-o.y)); f.lines.forEach(l=>l.points.forEach(p=>p.y=R(W-p.y))); f.call=d.call; return f; }
const FLIP=flipped(PLAYS[0]);

/* ---------- styles ---------- */
const css=document.createElement('style'); css.textContent=`
.pbTabs{display:flex;gap:4px;background:#f1f5f9;border-radius:10px;padding:3px;margin:8px 0 4px}
.pbTabs button{flex:1;border:0;background:none;padding:8px 4px;border-radius:8px;font-weight:700;font-size:14px;color:#475569}
.pbTabs button.on{background:#fff;color:#1e3a8a;box-shadow:0 1px 3px rgba(0,0,0,.15)}
#pbPanel{display:none}
body.pb #drawerBody>.sec{display:none} body.pb #pbPanel{display:block}
.pbSearch{display:flex;gap:6px;margin:8px 0}
.pbSearch input{flex:1;min-width:0;border:1px solid #cbd5e1;border-radius:9px;padding:8px 10px;font-size:15px}
.pbChips{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px}
.pbChips span{flex:0 0 auto;border:1px solid #cbd5e1;border-radius:999px;padding:4px 10px;font-size:12.5px;font-weight:600;color:#334155;background:#fff}
.pbChips span.on{background:var(--accent);border-color:var(--accent);color:#fff}
.pbGroup{margin-top:10px}
.pbGroup h4{display:flex;justify-content:space-between;align-items:center;margin:4px 0;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#475569}
.pbGroup h4 small{font-weight:500;text-transform:none;letter-spacing:0;color:var(--muted)}
.pbItem{display:flex;gap:9px;align-items:center;padding:6px 7px;border-radius:10px;border:1px solid transparent;margin:3px 0}
.pbItem.on{background:var(--accentBg);border-color:#bfdbfe}
.pbItem svg{flex:0 0 auto;border-radius:6px;border:1px solid #cbd5e1}
.pbItem .t{flex:1;min-width:0}
.pbItem b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pbItem small{color:var(--muted);font-size:11.5px}
.pbItem .call{flex:0 0 auto;font:700 11px ui-monospace,Menlo,monospace;background:#0f172a;color:#fff;border-radius:6px;padding:3px 6px}
.pbThis{margin-top:12px;border-top:1px solid var(--line);padding-top:8px}
.pbThis label{display:block;font-size:13px;color:#475569;margin:8px 0 3px}
.pbThis input,.pbThis select{width:100%;border:1px solid #cbd5e1;border-radius:9px;padding:8px 10px;font-size:15px;background:#fff}
.pbRow{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.pbRow .btn{flex:1 1 auto}
.pbTags{display:flex;gap:5px;flex-wrap:wrap}
.pbTags span{border-radius:999px;padding:3px 9px;font-size:12.5px;font-weight:600;background:#e0e7ff;color:#3730a3}
.pbTags span.add{background:#fff;border:1px dashed #94a3b8;color:#475569}
#pbCall{position:absolute;left:10px;top:10px;z-index:6;background:rgba(15,23,42,.88);color:#fff;border-radius:10px;padding:6px 10px;font-size:13px;line-height:1.25;pointer-events:none;max-width:70%}
#pbCall b{font-size:15px;display:block}
#pbCall code{font:700 12px ui-monospace,Menlo,monospace;background:#facc15;color:#111;border-radius:4px;padding:1px 5px;margin-right:4px}
.mockTag{position:fixed;right:8px;bottom:8px;z-index:90;background:#f59e0b;color:#111;font:700 11px system-ui;border-radius:6px;padding:3px 7px;opacity:.9;pointer-events:none}
.fgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(122px,1fr));gap:8px;margin:8px 0}
.fcard{border:1px solid #cbd5e1;border-radius:10px;padding:6px;text-align:center;font-size:12.5px;font-weight:600;background:#fff}
.fcard.on{border-color:var(--accent);box-shadow:0 0 0 2px var(--accentBg)}
.fcard svg{width:100%;height:auto;border-radius:6px;display:block;margin-bottom:4px}
.pbSub{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#475569;font-weight:700;margin:12px 0 4px}
.ditem .pbadge{font:700 10px system-ui;background:#0f172a;color:#fff;border-radius:5px;padding:2px 5px;margin-right:2px}
.wb{display:grid;grid-template-columns:repeat(4,1fr);border:2px solid #0f172a;border-radius:8px;overflow:hidden;background:#fff}
.wb div{border-right:1px solid #cbd5e1;border-bottom:1px solid #cbd5e1;padding:3px 4px;font-size:10.5px;line-height:1.15;min-height:34px}
.wb div b{font:700 12px ui-monospace,Menlo,monospace;color:#dc2626;margin-right:3px}
.wb2{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.wb2 figure{margin:0;border:1px solid #cbd5e1;border-radius:6px;padding:3px;font-size:10.5px;text-align:center}
.wb2 figure svg{width:100%;height:auto;display:block}
.pbcs{columns:2;column-gap:14px;font-size:12px}
@media (max-width:480px){.pbcs{columns:1}}
.pbcs section{break-inside:avoid;margin-bottom:8px;border:1px solid #cbd5e1;border-radius:6px;overflow:hidden}
.pbcs h5{margin:0;background:#0f172a;color:#fff;padding:3px 7px;font-size:11.5px;text-transform:uppercase;letter-spacing:.04em}
.pbcs p{margin:0;padding:3px 7px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;gap:6px}
.pbcs p i{font-style:normal;font:700 11px ui-monospace,Menlo,monospace;color:#dc2626}
.seg2{display:flex;gap:4px;background:#f1f5f9;border-radius:9px;padding:3px;margin:6px 0 10px}
.seg2 span{flex:1;text-align:center;padding:6px;border-radius:7px;font-weight:700;font-size:13px;color:#475569}
.seg2 span.on{background:#fff;color:#1e3a8a;box-shadow:0 1px 3px rgba(0,0,0,.15)}
`; document.head.appendChild(css);
const tag=document.createElement('div'); tag.className='mockTag'; tag.textContent='MOCKUP'; document.body.appendChild(tag);

/* ---------- mini diagram ---------- */
function mini(d,w=72,h=48){
  const vx=110,vw=60; // yards around the line of scrimmage; drawn turned so the offense goes up
  const T=p=>`${R(p.y)},${R(vx+vw-p.x)}`;
  const lines=d.lines.map(l=>{ const pts=l.points.map(T).join(' ');
    const dash=l.kind==='pass'?'4 3':l.kind==='back'?'1.5 2.5':'';
    return `<polyline points="${pts}" fill="none" stroke="${l.color==='#111827'?'#fff':l.color}" stroke-width="${l.kind==='carry'?3:2.2}" ${dash?`stroke-dasharray="${dash}"`:''} stroke-linecap="round" stroke-linejoin="round"/>`; }).join('');
  const objs=d.objects.filter(o=>o.type==='player').map(o=>{ const [x,y]=T(o).split(','); return o.team==='B'?`<text x="${x}" y="${+y+2}" font-size="6" font-weight="700" text-anchor="middle" fill="#fff">X</text>`:`<circle cx="${x}" cy="${y}" r="2.6" fill="#fff" stroke="#1d4ed8" stroke-width="1"/>`; }).join('');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${R(W)} ${vw}" preserveAspectRatio="xMidYMid meet" style="background:#3f8a42"><line x1="0" y1="${vx+vw-133.5}" x2="${R(W)}" y2="${vx+vw-133.5}" stroke="#fde047" stroke-width="1" opacity=".8"/>${lines}${objs}</svg>`;
}

/* ---------- drawer panel ---------- */
const body=$('#drawerBody');
const tabs=document.createElement('div'); tabs.className='pbTabs';
tabs.innerHTML=`<button data-pb="book" class="on">🏈 Playbook</button><button data-pb="plans">📋 Plans</button>`;
body.prepend(tabs);
const panel=document.createElement('div'); panel.id='pbPanel'; tabs.after(panel);
tabs.addEventListener('click',e=>{ const b=e.target.closest('[data-pb]'); if(!b) return; b.dataset.pb==='book'?PBM.book():PBM.plans(); });
let cur=PLAYS[0], filter='All';
function groups(){ const m=new Map(); for(const p of PLAYS){ if(filter!=='All'&&!p.tags.includes(filter)) continue; if(!m.has(p.formation)) m.set(p.formation,[]); m.get(p.formation).push(p); } return m; }
function renderPanel(){
  const g=groups();
  panel.innerHTML=`<div class="pbSearch"><input placeholder="Search plays, calls, tags" aria-label="Search plays"><button class="sm" data-x="new">＋ Play</button></div>
  <div class="pbChips">${['All','Run','Pass','RPO','3rd down','Red zone','Goal line','Defense','Special teams'].map(t=>`<span class="${t===filter?'on':''}">${t}</span>`).join('')}</div>
  ${[...g].map(([f,ps])=>`<div class="pbGroup"><h4><span>${f}</span><small>${ps.length} play${ps.length>1?'s':''}</small></h4>
    ${ps.map(p=>`<div data-i="${PLAYS.indexOf(p)}" class="pbItem ${p===cur||(cur===FLIP&&p===PLAYS[0])?'on':''}">${mini(p===PLAYS[0]&&cur===FLIP?FLIP:p)}<div class="t"><b>${(p===PLAYS[0]&&cur===FLIP?FLIP:p).name}</b><small>${p.tags.join(' · ')}</small></div><span class="call">${p.call}</span></div>`).join('')}</div>`).join('')}
  <div class="pbThis"><div class="sech" style="margin:4px 0"><span>This play</span></div>
   <label>Name</label><input value="${cur.name}">
   <div style="display:flex;gap:8px"><div style="flex:1"><label>Call (wristband)</label><input value="${cur.call}"></div><div style="flex:1.4"><label>Formation</label><select><option>${cur.formation}</option></select></div></div>
   <label>Tags</label><div class="pbTags">${cur.tags.map(t=>`<span>${t}</span>`).join('')}<span class="add">＋ tag</span></div>
   <div class="pbRow"><button class="btn" data-x="flip">⇄ Flip</button><button class="btn">⧉ Duplicate</button><button class="btn pri" data-x="add">＋ Add to practice</button></div>
   <div class="pbRow"><button class="btn" data-x="print">🖨 Wristband &amp; call sheet</button></div>
   <label>Notes</label><textarea rows="4" style="width:100%;border:1px solid #cbd5e1;border-radius:9px;padding:8px 10px;font:inherit;font-size:14px">${cur.notes}</textarea>
  </div>`;
}
function callChip(on){ let c=$('#pbCall'); if(!on){ if(c) c.remove(); return; } if(!c){ c=document.createElement('div'); c.id='pbCall'; $('#stage').appendChild(c); }
  c.innerHTML=`<b>${cur.name}</b><code>${cur.call}</code>${cur.formation} · ${cur.tags[0]}`; }
function show(d){ const tt=$('#toast'); if(tt) tt.classList.remove('show'); $('#drawerBody').scrollTop=0; cur=d; G.drill=d; resetEditor(); renderAll(); patchHeader(); renderPanel(); callChip(true); }
function patchHeader(){ const t=$('#title'); if(t) t.textContent='🏈 Playbook'; const s=$('#drillSel'); if(s){ s.innerHTML=PLAYS.map(p=>`<option ${p===cur?'selected':''}>${p===PLAYS[0]&&cur===FLIP?FLIP.name:p.name}</option>`).join(''); } }

panel.addEventListener('click',e=>{ const x=e.target.closest('[data-x]'); if(x){ ({new:PBM.newPlay,flip:()=>cur===FLIP?PBM.book(0):PBM.flip(),add:PBM.addToPractice,print:()=>PBM.print('band')})[x.dataset.x](); return; }
  const it=e.target.closest('.pbItem[data-i]'); if(it){ show(PLAYS[+it.dataset.i]); if(innerWidth<1100) PBM.drawer(false); } });
// Mockup modals: the tab rows switch, the buttons close the sheet (Add shows the practice).
document.addEventListener('click',e=>{ const mc=e.target.closest('#modal .mcard'); if(!mc||!document.body.classList.contains('pbm')) return;
  const sp=e.target.closest('.seg2 span'); if(sp){ const t=sp.textContent; if(/Wristband with/.test(t)) PBM.print('pics'); else if(/Wristband/.test(t)) PBM.print('band'); else if(/Call sheet/.test(t)) PBM.print('sheet'); else { sp.parentNode.querySelectorAll('span').forEach(z=>z.classList.toggle('on',z===sp)); } return; }
  const b=e.target.closest('.btn'); if(b){ closeModal(); if(/Add 2 plays/.test(b.textContent)) PBM.inPractice(); } },true);
document.body.classList.add('pbm');
/* ---------- screens ---------- */
const svgF=k=>{ const f=FORM[k]; const d={objects:f.objs(),lines:[]}; return mini(d,120,78); };
window.PBM={
  plays:PLAYS,
  plans(){ document.body.classList.remove('pb'); tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.pb==='plans')); callChip(false); },
  book(i=0){ document.body.classList.add('pb'); tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.pb==='book')); show(PLAYS[i]); },
  flip(){ document.body.classList.add('pb'); show(FLIP); clearTimeout(toast.t); toast('Flipped: Trips Left 92 Slant (saved as its own play)'); },
  drawer(open){ const d=$('#drawer'); if(open){ d.classList.add('open'); $('#scrim')&&$('#scrim').classList.add('show'); } else { d.classList.remove('open'); $('#scrim')&&$('#scrim').classList.remove('show'); } },
  newPlay(){ openModal(`<h3>New play</h3>
    <div class="seg2"><span class="on">Offense</span><span>Defense</span><span>Special teams</span></div>
    <div class="pbSub">Start from a formation</div>
    <div class="fgrid">${['trips','gun','iform','ace','pistol','empty'].map((k,i)=>`<div class="fcard ${i===0?'on':''}">${svgF(k)}${FORM[k].name}</div>`).join('')}<div class="fcard" style="display:flex;flex-direction:column;justify-content:center;min-height:90px;color:#1e3a8a">＋<br>Save this drawing as a formation</div></div>
    <label style="display:flex;gap:8px;align-items:center;font-size:14px;margin:6px 0"><input type="checkbox"> Line up a defense too <select style="margin-left:auto;border:1px solid #cbd5e1;border-radius:8px;padding:4px"><option>4-3 Over</option></select></label>
    <div class="pbSub">Or let AI draw it</div>
    <div class="row" style="margin-top:4px"><button class="btn">✨ Describe a play</button><button class="btn">📷 Photo of a play</button></div>
    <div class="row" style="justify-content:flex-end"><button class="btn">Cancel</button><button class="btn pri">Line them up</button></div>`); },
  addToPractice(){ openModal(`<h3>Add “${cur.name}” to a practice</h3>
    <label style="font-size:13px;color:#475569">Practice plan</label>
    <select style="width:100%;border:1px solid #cbd5e1;border-radius:9px;padding:8px;font-size:15px;margin:3px 0 10px"><option>Sample practice (Dec 19)</option><option>＋ New plan</option></select>
    <label style="font-size:13px;color:#475569">How you'll run it</label>
    <div class="seg2"><span>vs air</span><span class="on">vs scout D</span><span>Live</span></div>
    <div style="display:flex;gap:8px 18px;flex-wrap:wrap;font-size:14px"><span style="display:flex;gap:8px;align-items:center">Minutes <button class="sm">−</button><b>10</b><button class="sm">＋</button></span><span style="display:flex;gap:8px;align-items:center">Reps <button class="sm">−</button><b>6</b><button class="sm">＋</button></span></div>
    <div class="pbSub">Add more plays to the same period</div>
    ${PLAYS.slice(1,4).map((p,i)=>`<label class="pbItem" style="border-color:var(--line)"><input type="checkbox" ${i===0?'checked':''}>${mini(p,48,32)}<span class="t"><b>${p.name}</b></span><span class="call">${p.call}</span></label>`).join('')}
    <p style="font-size:12.5px;color:#64748b;margin:8px 0 0">The practice gets a <b>link</b> to the play, not a copy: change the play in the Playbook and every practice that runs it shows the new version.</p>
    <div class="row" style="justify-content:flex-end"><button class="btn">Cancel</button><button class="btn pri">Add 2 plays</button></div>`); },
  inPractice(){ PBM.plans(); const pl=G.db.plans[0]; G.plan=pl; const d=clone(PLAYS[0]); d.name='Team: Trips Right 92 Slant + Bubble'; d.minutes=10; d.notes='vs scout D, 6 reps each.\n'+PLAYS[0].notes; G.drill=d; if(!pl.drills.some(x=>x.mock)){ d.mock=true; pl.drills.splice(2,0,d); } else G.drill=pl.drills.find(x=>x.mock); resetEditor(); renderAll(); const tt=$('#toast'); if(tt) tt.classList.remove('show');
    document.querySelectorAll('#drillList .ditem .dt').forEach(e=>{ if(/^Team:/.test(e.textContent)) e.innerHTML='<span class="pbadge">PLAY</span>'+e.textContent+' <span style="color:#64748b">· 2 plays</span>'; });
    cur=PLAYS[0]; callChip(true); const dl=$('#drillList'); if(dl){ $('#drawerBody').scrollTop=0; $('#drawerBody').scrollTop=dl.offsetTop-160; } $('#pbCall').innerHTML='<b>Team period: 2 plays</b><code>92</code>Trips Right 92 Slant ▸ <code>B-Rt</code>Bubble'; },
  print(kind='band'){ const off=PLAYS.filter(p=>!p.tags.includes('Defense')&&!p.tags.includes('Special teams'));
    const band=`<div class="wb">${Array.from({length:16},(_,i)=>{ const p=off[i%off.length]; const nn=[11,12,13,14,21,22,23,24,31,32,33,34,41,42,43,44][i]; return `<div><b>${nn}</b>${i<off.length?p.name:''}</div>`; }).join('')}</div>`;
    const pics=`<div class="wb2">${off.slice(0,6).map((p,i)=>`<figure>${mini(p,90,60)}<b style="color:#dc2626">${[11,12,13,14,21,22][i]}</b> ${p.call}</figure>`).join('')}</div>`;
    const sheet=`<div class="pbcs">${[['1st & 10',[0,4,5]],['3rd & short',[6,5,8]],['3rd & long',[0,3,2]],['Red zone',[2,9,6]],['Goal line',[6,7]],['2-minute',[3,8,0]]].map(([h,ix])=>`<section><h5>${h}</h5>${ix.map(i=>`<p><span>${off[i].name}</span><i>${off[i].call}</i></p>`).join('')}</section>`).join('')}</div>`;
    openModal(`<h3>Print plays</h3>
      <div class="seg2"><span class="${kind==='band'?'on':''}">Wristband</span><span class="${kind==='pics'?'on':''}">Wristband with pictures</span><span class="${kind==='sheet'?'on':''}">Call sheet</span></div>
      <div style="font-size:13px;color:#475569;margin:0 0 8px">${kind==='sheet'?'One page for the sideline, grouped by situation. Drag plays between boxes.':'Sized for a 3-window wristband coach (4.5 × 2.5 in). Numbers are the wristband calls; players get the matching card.'}</div>
      ${kind==='band'?band:kind==='pics'?pics:sheet}
      <div class="row" style="justify-content:flex-end"><button class="btn">Player copies (no names)</button><button class="btn">Cancel</button><button class="btn pri">🖨 Print / PDF</button></div>`); },
};
// Football opens on the Playbook (Kurt: the Playbook matters more than Plans).
(function wait(){ if(G.db&&G.plan&&G.drill&&G.db.plans.length) setTimeout(()=>PBM.book(),50); else setTimeout(wait,50); })();
})();
