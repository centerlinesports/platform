// MOCKUP ONLY: a clickable picture of the proposed Drill exchange for the hockey planner.
// It sits on top of the real built app (hockey.html). The exchange drills live in memory,
// nothing is sent, published or saved: Send, Approve and Publish only show the next screen.
(function(){
'use strict';
saveNow=()=>Promise.resolve(); // keep the mockup from writing to this browser's saved plans

const o=(type,x,y,extra={})=>({id:uid(),type,x,y,...extra});
const P=(role,num,team,x,y)=>o('player',x,y,{role,num,team});
const L=(kind,pts,color,step,extra={})=>({id:uid(),kind,color,step,stop:false,actor:null,end:'',width:1,delay:0,speed:1,points:pts.map(([x,y])=>({x,y})),...extra});
function drill(name,view,min,notes,objs,lines){ const d=newDrill(name); d.view=view; d.minutes=min; d.notes=notes; d.objects=objs; d.lines=lines; return normDrill(d); }
const K='#111827',B='#2563eb',R='#dc2626',GR='#16a34a';

const D={
 fig8:drill('Figure-8 edge work','full',8,'Skate a figure 8 around the two cones.\nInside edge going in, outside edge coming out. Knees bent, stick on the ice.\nGo in waves of 3, then switch direction.',
  [P('F',1,'A',62,42.5),P('F',2,'A',55,30),P('F',3,'A',55,55),o('cone',85,42.5),o('cone',115,42.5)],
  [L('skate',[[62,42.5],[85,27],[100,42.5],[115,58],[132,42.5],[115,27],[100,42.5],[85,58],[64,44]],B,1)]),
 weave:drill('3-lane passing weave','full',10,'Three lanes. Middle carries, passes wide and goes behind.\nEvery player touches the puck twice before the blue line.\nFinish with a shot on the far net.',
  [P('F',1,'A',30,15),P('F',2,'A',30,42.5),P('F',3,'A',30,70),o('puck',33,42.5),P('G',1,'B',185.5,42.5)],
  [L('carry',[[30,42.5],[55,42.5]],K,1),L('skate',[[30,15],[70,18],[100,40],[130,62]],B,1),L('skate',[[30,70],[70,67],[100,45],[132,24]],GR,1),
   L('pass',[[55,42.5],[70,18]],K,2),L('pass',[[100,40],[132,24]],K,3),L('carry',[[132,24],[160,34]],K,4),L('shot',[[160,34],[188.5,42]],K,5)]),
 tips:drill('Net-front tips and screens','zone',8,'D shoots low from the point, wide of the goalie.\nF stands on the edge of the crease, stick on the ice, and tips it.\n5 shots, then switch.',
  [P('D',1,'A',132,22),o('pucks',129,27),P('F',1,'A',170,52),P('G',1,'B',185.5,42.5),P('D',2,'A',132,64),o('coach',140,80,{num:1})],
  [L('skate',[[170,52],[178,44]],B,1),L('shot',[[134,23],[177,41]],K,2),L('shot',[[177,41],[188.5,44.5]],R,3)]),
 breakout:drill('D-to-D breakout','zone',12,'Coach rims the puck. D1 gets it behind the net, D2 calls "over".\nD-to-D, then up the wall to the wing. Center swings low for support.\nRun both sides.',
  [o('coach',128,42.5,{num:1}),o('pucks',126,36),P('D',1,'A',172,30),P('D',2,'A',172,56),P('LW',1,'A',158,8),P('C',1,'A',158,42.5),P('RW',1,'A',158,77),P('G',1,'A',185.5,42.5)],
  [L('bank',[[130,42.5],[150,6],[192,26]],K,1),L('skate',[[172,30],[194,34]],R,1),L('carry',[[194,34],[195,50]],K,2),L('skate',[[172,56],[180,64]],B,2),
   L('pass',[[195,50],[180,64]],K,3),L('skate',[[158,77],[158,80]],GR,3),L('pass',[[180,64],[158,80]],K,4),L('carry',[[158,80],[126,78]],K,5),L('skate',[[158,42.5],[146,58],[126,62]],B,4)]),
 battle:drill('Corner 1-on-1 battle','zone',10,'Coach dumps the puck into the corner. Both race for it.\nWin it, protect it, and take it to the net. 20-second shifts.',
  [o('coach',140,42.5,{num:1}),o('pucks',138,36),P('F',1,'A',150,70),P('D',1,'B',150,55),P('G',1,'B',185.5,42.5)],
  [L('shot',[[142,44],[192,78]],K,1),L('skate',[[150,70],[189,77]],B,2),L('skate',[[150,55],[184,70]],R,2),L('carry',[[189,77],[178,60],[176,47]],K,3),L('shot',[[176,47],[188.5,42.5]],K,4)]),
 ssg:drill('Cross-ice 3-on-3','half',12,'Cross-ice game in one zone, small nets on the boards.\nUse the boards and the back of the net. 45-second shifts.\nCoach adds a new puck when one leaves.',
  [P('F',1,'A',130,25),P('F',2,'A',148,40),P('F',3,'A',140,62),P('F',1,'B',160,18),P('F',2,'B',172,55),P('F',3,'B',150,52),o('puck',151,42),o('coach',104,80,{num:1})],
  [L('carry',[[148,40],[160,46]],K,1),L('pass',[[160,46],[140,62]],K,2),L('skate',[[150,52],[143,59]],R,2),L('skate',[[130,25],[146,30]],B,1)]),
 umbrella:drill('Power play umbrella','zone',15,'5-on-4 in the zone. Point walks the line, half walls stay wide.\nLook for the one-timer from the weak side. Net-front screens.\n2 minutes, then switch units.',
  [P('D',1,'A',128,42.5),P('F',1,'A',152,10),P('F',2,'A',152,75),P('F',3,'A',178,42.5),P('F',4,'A',160,42.5),P('F',1,'B',150,30),P('F',2,'B',150,55),P('D',1,'B',170,32),P('D',2,'B',170,53),P('G',1,'B',185.5,42.5),o('puck',153,12)],
  [L('pass',[[153,12],[128,42.5]],K,1),L('pass',[[128,42.5],[152,73]],K,2),L('shot',[[152,73],[188.5,44]],R,3,{kind:'shot'})]),
 sharks:drill('Sharks and minnows','full',6,'Minnows skate from one end to the other. Sharks try to tag them.\nTagged minnows become sharks. Last minnow wins.\nAdd pucks for older groups.',
  [P('F',1,'A',18,12),P('F',2,'A',18,30),P('F',3,'A',18,48),P('F',4,'A',18,66),P('F',1,'B',100,30),P('F',2,'B',100,56)],
  [L('skate',[[18,12],[80,16],[182,14]],B,1),L('skate',[[18,30],[90,24],[182,32]],B,1),L('skate',[[18,48],[85,58],[182,50]],B,1),L('skate',[[18,66],[95,72],[182,68]],B,1),L('skate',[[100,30],[115,22]],R,1),L('skate',[[100,56],[110,66]],R,1)]),
 rush:samplePlan().drills[1]};

let EX=[
 {id:'x9',d:D.breakout,tags:['Breakouts','D-zone'],ages:['U12','U14','U16+'],by:'Coach Ray M.',team:'River City 14U AA',added:'2026-12-18',pick:true},
 {id:'x8',d:D.fig8,tags:['Skating','Warm-up'],ages:['U8','U10','U12'],by:'Coach Jen K.',team:'Northside Mites',added:'2026-12-17',pick:true},
 {id:'x7',d:D.tips,tags:['Shooting','Goalies'],ages:['U12','U14','U16+'],by:'Coach Sam T.',team:'',added:'2026-12-16'},
 {id:'x6',d:D.ssg,tags:['Small-area games','Battles'],ages:['U10','U12','U14'],by:'Coach Pat O.',team:'Lakeside Squirts',added:'2026-12-15',pick:true},
 {id:'x5',d:D.weave,tags:['Passing','Rushes'],ages:['U10','U12','U14'],by:'',team:'',added:'2026-12-14'},
 {id:'x4',d:D.battle,tags:['Battles','Puck control'],ages:['U12','U14','U16+'],by:'Coach Ray M.',team:'River City 14U AA',added:'2026-12-12'},
 {id:'x3',d:D.umbrella,tags:['Power play'],ages:['U14','U16+'],by:'Coach Lee W.',team:'Valley HS',added:'2026-12-10'},
 {id:'x2',d:D.sharks,tags:['Fun','Skating'],ages:['U8','U10'],by:'Coach Jen K.',team:'Northside Mites',added:'2026-12-08'},
 {id:'x1',d:D.rush,tags:['Rushes','Shooting'],ages:['U10','U12','U14'],by:'Center Line Sports',team:'',added:'2026-12-01',pick:true}];
const AGES=['U8','U10','U12','U14','U16+'];
const SKILLS=['Skating','Passing','Shooting','Puck control','Breakouts','Rushes','Battles','Small-area games','Power play','Goalies','Fun'];
const AREA={full:'Full ice',half:'Half ice',zone:'Zone',halfL:'Half ice',zoneL:'Zone'};
let f={q:'',age:'',tag:'',sort:'new'}, cur=null;
const byline=x=>x.by?`${esc(x.by)}${x.team?' · '+esc(x.team):''}`:'A coach';

/* ---------- styles ---------- */
const css=document.createElement('style'); css.textContent=`
.exTabs{display:flex;gap:4px;background:#f1f5f9;border-radius:10px;padding:3px;margin:0 0 10px}
.exTabs button{flex:1;border:0;background:none;padding:8px 4px;border-radius:8px;font-weight:700;font-size:14px;color:#475569}
.exTabs button.on{background:#fff;color:#1e3a8a;box-shadow:0 1px 3px rgba(0,0,0,.15)}
.exIntro{font-size:13px;color:var(--muted);margin:-2px 0 8px}
.exFil{display:flex;gap:6px;margin:0 0 6px;flex-wrap:wrap}
.exFil select{border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;background:#fff;font-size:13px;font-weight:600;color:#334155;flex:1 1 90px;min-width:0}
.exGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
.exCard{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#fff;text-align:left;padding:0;display:flex;flex-direction:column;cursor:pointer;font:inherit;color:inherit}
.exCard svg{width:100%;height:auto;display:block;background:#fff;border-bottom:1px solid var(--line)}
.exCard .ci{padding:8px 10px 10px}
.exCard b{display:block;font-size:15px;line-height:1.25}
.exCard small{display:block;color:var(--muted);font-size:12px;margin-top:2px}
.exCard .tagrow{margin:6px 0 0}
.exPick{display:inline-block;background:#fef3c7;color:#92400e;border-radius:10px;padding:1px 7px;font-size:11px;font-weight:700;margin-left:4px;vertical-align:1px}
@media (max-width:520px){.exGrid{grid-template-columns:1fr 1fr;gap:8px}.exCard b{font-size:13.5px}.exCard .tagrow{display:none}.exCard .ci{padding:6px 8px 8px}}
.exBig{border:1px solid var(--line);border-radius:10px;overflow:hidden;margin:0 0 8px;background:#fff}
.exBig svg{width:100%;height:auto;display:block}
.exMeta{font-size:13px;color:var(--muted);margin:2px 0 6px}
.exNotes{white-space:pre-wrap;margin:6px 0 10px;font-size:14px}
.exActs{display:flex;flex-wrap:wrap;gap:6px}
.exActs .btn{flex:1 1 auto}
.exLink{background:none;border:0;color:var(--muted);font-size:12.5px;text-decoration:underline;padding:6px 0;margin-top:4px}
.exHead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.exHead h3{margin:0}
.exForm .fld textarea{min-height:70px}
.exPrev{display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:8px;margin:4px 0 8px}
.exPrev svg{width:110px;height:auto;flex:0 0 auto}
.exCheck{display:flex;gap:8px;align-items:flex-start;font-size:13px;margin:10px 0;color:#334155}
.exCheck input{margin-top:2px;width:18px;height:18px;flex:0 0 auto}
.exBox{background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:8px 10px;font-size:13px;color:#0c4a6e;margin:8px 0}
.exBox.ok{background:#f0fdf4;border-color:#bbf7d0;color:#14532d}
.exBox.warn{background:#fffbeb;border-color:#fde68a;color:#78350f}
.exSteps{margin:6px 0 4px;padding-left:20px;font-size:13.5px}.exSteps li{margin:4px 0}
.exMail{border:1px solid #cbd5e1;border-radius:10px;overflow:hidden;font-size:14px}
.exMail .mh{background:#f8fafc;padding:8px 10px;border-bottom:1px solid var(--line);font-size:12.5px;color:#475569;line-height:1.6}
.exMail .mh b{color:#0f172a}
.exMail .mb{padding:10px;line-height:1.5}
.exMail .mb a{display:inline-block;background:var(--accent);color:#fff;border-radius:8px;padding:8px 12px;font-weight:700;text-decoration:none;margin:6px 0}
.exAdm{border:1px solid var(--line);border-radius:10px;margin:6px 0;display:flex;gap:8px;align-items:center;padding:6px 8px}
.exAdm svg{width:84px;height:auto;flex:0 0 auto}
.exAdm .li{flex:1;min-width:0}.exAdm .li b{display:block;font-size:14px}.exAdm .li small{color:var(--muted);font-size:12px}
.exAdm .la{display:flex;flex-direction:column;gap:4px;flex:0 0 auto}.exAdm .la .btn{height:30px;padding:0 8px;font-size:12.5px}
.exSec{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#64748b;margin:12px 0 2px}
.exBadge{display:inline-block;border-radius:8px;padding:0 6px;font-size:10.5px;font-weight:800;margin-left:4px;vertical-align:1px}
.exBadge.new{background:#dcfce7;color:#166534}.exBadge.rep{background:#fee2e2;color:#991b1b}.exBadge.pick{background:#fef3c7;color:#92400e}
.exAdm .li b .exBadge{display:inline-block}
@media (max-width:520px){.exAdm svg{width:58px}.exAdm{gap:6px;padding:6px}.exAdm .la .btn{padding:0 7px}}
.exPub{position:sticky;bottom:-14px;background:#fff;padding:8px 0 4px;border-top:1px solid var(--line);margin-top:8px}
`; document.head.appendChild(css);

/* ---------- screens ---------- */
const tabs=on=>`<div class="exTabs" role="tablist"><button class="${on==='mine'?'on':''}" data-ex="mine">📚 My drills</button><button class="${on==='ex'?'on':''}" data-ex="browse">🌐 Exchange</button></div>`;
function list(){
  const q=f.q.trim().toLowerCase();
  let xs=EX.filter(x=>(!f.age||x.ages.includes(f.age))&&(!f.tag||x.tags.includes(f.tag))&&(!q||(x.d.name+' '+x.d.notes+' '+x.tags.join(' ')+' '+x.by+' '+x.team).toLowerCase().includes(q)));
  if(f.sort==='pick') xs=xs.filter(x=>x.pick); if(f.sort==='az') xs=[...xs].sort((a,b)=>a.d.name.localeCompare(b.d.name));
  return xs.length?`<div class="exGrid">${xs.map(x=>`<button class="exCard" data-exv="${x.id}">${drillSVG(x.d,'ex'+x.id,0)}<span class="ci"><b>${esc(x.d.name)}${x.pick?'<span class="exPick">⭐ Pick</span>':''}</b><small>${x.d.minutes} min · ${AREA[x.d.view]} · ${x.ages[0]}–${x.ages[x.ages.length-1]}</small><small>${byline(x)}</small><span class="tagrow">${x.tags.map(t=>`<span class="tag s">${esc(t)}</span>`).join('')}</span></span></button>`).join('')}</div>`:`<p class="note">No drills match. Try another age or skill.</p>`;
}
const EXM=window.EXM={
  browse(){ cur=null;
    openModal(`<div class="exHead"><h3>Drill library</h3><button class="btn" data-act="closeModal">Close</button></div>${tabs('ex')}
     <p class="exIntro">Drills shared by coaches. Copy any of them into your plans for free. Every drill is checked before it's listed.</p>
     <div class="libtop"><input id="exQ" type="search" placeholder="Search drills, skills, coaches" value="${esc(f.q)}"></div>
     <div class="exFil"><select id="exAge" aria-label="Age group"><option value="">All ages</option>${AGES.map(a=>`<option ${f.age===a?'selected':''}>${a}</option>`).join('')}</select>
      <select id="exTag" aria-label="Skill"><option value="">All skills</option>${SKILLS.map(a=>`<option ${f.tag===a?'selected':''}>${a}</option>`).join('')}</select>
      <select id="exSort" aria-label="Sort"><option value="new">Newest</option><option value="pick" ${f.sort==='pick'?'selected':''}>⭐ Coach picks</option><option value="az" ${f.sort==='az'?'selected':''}>A–Z</option></select></div>
     <p class="note" style="margin:2px 0 8px">${EX.length} drills · updated Dec 18 · <button class="exLink" style="padding:0;margin:0" data-ex="send">＋ Share one of yours</button></p>
     <div id="exList">${list()}</div>`);
    modal.querySelector('.mcard').classList.add('wide');
    const re=()=>{ $('#exList').innerHTML=list(); };
    $('#exQ').addEventListener('input',e=>{ f.q=e.target.value; re(); });
    $('#exAge').addEventListener('change',e=>{ f.age=e.target.value; re(); });
    $('#exTag').addEventListener('change',e=>{ f.tag=e.target.value; re(); });
    $('#exSort').addEventListener('change',e=>{ f.sort=e.target.value; re(); }); },
  mine(){ openLibrary(); const h=modal.querySelector('.shead'); if(h){ h.querySelector('h3').textContent='Drill library'; h.insertAdjacentHTML('afterend',tabs('mine')); } },
  view(id){ const x=EX.find(e=>e.id===(id||'x9')); cur=x;
    openModal(`<div class="exHead"><button class="btn" data-ex="browse">‹ Exchange</button><button class="btn" data-act="closeModal">Close</button></div>
     <div class="exBig">${drillSVG(x.d,'exbig',0)}</div>
     <b style="font-size:17px">${esc(x.d.name)}</b>${x.pick?'<span class="exPick">⭐ Coach pick</span>':''}
     <div class="exMeta">${x.d.minutes} min · ${AREA[x.d.view]} · ${x.ages.join(', ')}<br>Shared by ${byline(x)} · ${fmtDate(x.added)}</div>
     <div class="tagrow" style="margin:0">${x.tags.map(t=>`<span class="tag s">${esc(t)}</span>`).join('')}</div>
     <p class="exNotes">${esc(x.d.notes)}</p>
     <div class="exActs"><button class="btn pri" data-ex="add">＋ Add to “${esc(G.plan.name)}”</button><button class="btn" data-ex="lib">📚 Add to my library</button><button class="btn" data-ex="newplan">New plan</button></div>
     <button class="exLink" data-ex="report">⚑ Report a problem with this drill</button>`);
    modal.querySelector('.mcard').classList.add('wide'); },
  added(){ toast(`Added “${cur.d.name}” to ${G.plan.name}`); },
  report(){ const x=cur||EX[0];
    openModal(`<h3>⚑ Report this drill</h3><p class="note" style="margin-top:0">“${esc(x.d.name)}”. Tell us what's wrong and we'll take a look. It's hidden from the exchange if it shouldn't be there.</p>
     <div class="tagrow" id="exWhy">${['Doesn\'t work as drawn','Wrong age group','Copied from someone else','Not appropriate','Something else'].map((t,i)=>`<button class="tag ${i===0?'on':''}">${t}</button>`).join('')}</div>
     <label class="fld">More detail (optional)<textarea rows="3" style="min-height:60px"></textarea></label>
     <div class="row"><button class="btn" data-ex="view">Cancel</button><button class="btn pri" data-ex="reported">Send report</button></div>`); },
  send(){ const d=G.drill;
    openModal(`<div class="exForm"><h3>🌐 Share to the drill exchange</h3>
     <p class="note" style="margin-top:0">Other coaches will be able to copy this drill for free. Your plans and roster are not shared.</p>
     <div class="exPrev">${drillSVG(d,'exsend',0)}<div><b>${esc(d.name)}</b><br><small class="note">${+d.minutes||0} min · ${AREA[d.view]||''} · ${d.objects.length} pieces, ${d.lines.length} lines</small></div></div>
     <label class="fld">Drill name<input value="${esc(d.name)}" maxlength="60"></label>
     <label class="fld">What it teaches and how to run it<textarea rows="3">${esc(d.notes||'')}</textarea></label>
     <div class="mlab">Age groups</div><div class="tagrow">${AGES.map(a=>`<button class="tag ${['U10','U12','U14'].includes(a)?'on':''}">${a}</button>`).join('')}</div>
     <div class="mlab">Skills</div><div class="tagrow">${SKILLS.map(a=>`<button class="tag ${['Rushes','Shooting'].includes(a)?'on':''}">${a}</button>`).join('')}</div>
     <label class="fld">Your name, as coaches will see it <span class="note">(optional)</span><input placeholder="Coach Kim S." value="Coach Kim S."></label>
     <label class="fld">Team or club <span class="note">(optional)</span><input placeholder="Northside 12U" value="Northside 12U"></label>
     <label class="fld">Email <span class="note">(optional, never shown: only so we can ask a question)</span><input type="email" placeholder="you@example.com"></label>
     <label class="exCheck"><input type="checkbox" checked><span>This is my own drill (or a common drill I drew myself), and it's OK to list it for free with the name above.</span></label>
     <div class="exBox">Every drill is checked by Center Line Sports before it's listed, usually within a few days. Nothing is public until then.</div>
     <div class="row"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-ex="sent">Send for review</button></div></div>`); },
  sent(){ openModal(`<h3>✅ Sent for review</h3><p>Thanks! “${esc(G.drill.name)}” is on its way to Center Line Sports.</p>
     <ul class="exSteps"><li>We check it, usually within a few days.</li><li>Once it's approved it shows up in 🌐 Exchange for every coach, with your name.</li><li>Your own copy stays in your plan, as it is.</li></ul>
     <div class="row"><button class="btn pri" data-act="closeModal">Done</button></div>`); },
  email(){ openModal(`<h3>What Kurt gets</h3><p class="note" style="margin-top:0">Each drill sent for review arrives as an email, through the same form service as the site's contact page.</p>
     <div class="exMail"><div class="mh"><b>From:</b> Center Line Sports forms<br><b>Subject:</b> Hockey drill for the exchange: 2-on-1 rush<br><b>Reply-to:</b> the coach's email, if they gave one</div>
     <div class="mb">Drill: <b>2-on-1 rush</b> (12 min, half ice)<br>Ages: U10, U12, U14 · Skills: Rushes, Shooting<br>Shown as: Coach Kim S. · Northside 12U<br>Own drill: yes<br>
      <a href="#" data-ex="review">Review this drill ›</a><br><small style="color:#64748b">Opens the hockey app on your device, with the drill ready to approve.</small></div></div>
     <div class="row"><button class="btn pri" data-ex="review">Open the review link</button></div>`); },
  review(){ const d=D.rush;
    openModal(`<div class="exHead"><h3>Review a drill</h3><span class="exBadge new">ADMIN</span></div>
     <div class="exBig">${drillSVG(d,'exrev',0)}</div>
     <p class="note" style="margin:0 0 6px">▶︎ <b>Try it on the rink</b> plays it in the app, then come back here.</p>
     <label class="fld">Drill name<input value="2-on-1 rush"></label>
     <label class="fld">Notes<textarea rows="3">${esc(d.notes)}</textarea></label>
     <div class="mlab">Ages</div><div class="tagrow">${AGES.map(a=>`<button class="tag ${['U10','U12','U14'].includes(a)?'on':''}">${a}</button>`).join('')}</div>
     <div class="mlab">Skills</div><div class="tagrow">${SKILLS.map(a=>`<button class="tag ${['Rushes','Shooting'].includes(a)?'on':''}">${a}</button>`).join('')}</div>
     <label class="fld">Shown as<input value="Coach Kim S. · Northside 12U"></label>
     <div class="exBox ok">✓ Drawing checks passed: 9 pieces, 6 lines, nothing off the ice.<br>✓ Not already in the exchange.</div>
     <label class="exCheck"><input type="checkbox"><span>⭐ Mark as a coach pick</span></label>
     <div class="exActs"><button class="btn" data-ex="tryit">▶︎ Try it on the rink</button><button class="btn danger" data-ex="admin">Not this one</button><button class="btn pri" data-ex="approved">Approve</button></div>`); },
  admin(approved){ const pend=approved?[{d:D.rush,by:'Coach Kim S. · Northside 12U'}]:[];
    openModal(`<div class="exHead"><h3>🌐 Exchange admin</h3><button class="btn" data-act="closeModal">Close</button></div>
     ${approved?`<div class="exBox ok">Approved “2-on-1 rush”. It goes live when you publish.</div>`:''}
     <div class="exSec">Ready to publish (${pend.length})</div>
     ${pend.length?pend.map((x,i)=>`<div class="exAdm">${drillSVG(x.d,'exp'+i,0)}<div class="li"><b>${esc(x.d.name)}<span class="exBadge new">NEW</span></b><small>${esc(x.by)}</small></div><div class="la"><button class="btn">Edit</button><button class="btn danger">Remove</button></div></div>`).join(''):`<p class="note">Nothing waiting. Approve drills from the review links in your email.</p>`}
     <div class="exSec">Reported (1)</div>
     <div class="exAdm">${drillSVG(D.sharks,'exr',0)}<div class="li"><b>Sharks and minnows<span class="exBadge rep">1 REPORT</span></b><small>“Wrong age group”: Dec 19</small></div><div class="la"><button class="btn">Keep</button><button class="btn danger">Unlist</button></div></div>
     <div class="exSec">Listed (${EX.length})</div>
     ${EX.slice(0,4).map((x,i)=>`<div class="exAdm">${drillSVG(x.d,'exl'+i,0)}<div class="li"><b>${esc(x.d.name)}${x.pick?'<span class="exBadge pick">⭐ PICK</span>':''}</b><small>${byline(x)} · ${fmtDate(x.added)}</small></div><div class="la"><button class="btn">Edit</button><button class="btn danger">Unlist</button></div></div>`).join('')}
     <p class="note">…and ${EX.length-4} more</p>
     <div class="exPub"><button class="btn pri" style="width:100%;height:42px" data-ex="publish" ${pend.length?'':'disabled'}>Publish ${pend.length||''} change${pend.length===1?'':'s'}</button></div>`);
    modal.querySelector('.mcard').classList.add('wide'); },
  publish(){ openModal(`<h3>Publish the exchange?</h3><p>1 new drill: <b>2-on-1 rush</b>.</p>
     <ul class="exSteps"><li>The old list is saved to <b>hockey/exchange-backups/</b> first (the newest 20 are kept).</li><li>Every coach's app picks up the new list the next time it opens the exchange.</li></ul>
     <label class="fld">Note for the history <span class="note">(optional)</span><input placeholder="Added 2-on-1 rush"></label>
     <div class="row"><button class="btn" data-ex="admin2">Back</button><button class="btn pri" data-ex="published">Publish</button></div>`); },
  published(){ openModal(`<h3>✅ Published</h3><p>The exchange now has ${EX.length+1} drills. “2-on-1 rush” is live for every coach.</p><div class="row"><button class="btn pri" data-act="closeModal">Done</button></div>`); },
  menu(){ closeModal(); openMenu('share'); },
  panel(){ closeModal(); if(innerWidth<1100&&typeof openDrawer==='function') openDrawer(); const s=$('#drawer [data-act="exSend"]'); if(s) s.scrollIntoView({block:'center'}); }
};

/* ---------- wiring ---------- */
modal.addEventListener('click',e=>{
  const c=e.target.closest('[data-exv]'); if(c){ EXM.view(c.dataset.exv); return; }
  const t=e.target.closest('.exForm .tag, #modal .mcard .tagrow .tag'); if(t&&t.tagName==='BUTTON'&&!t.dataset.act){ if(t.closest('#exWhy')) t.parentNode.querySelectorAll('.tag').forEach(z=>z.classList.toggle('on',z===t)); else t.classList.toggle('on'); e.preventDefault(); return; }
  const b=e.target.closest('[data-ex]'); if(!b) return; e.preventDefault(); e.stopPropagation();
  const a=b.dataset.ex;
  ({browse:EXM.browse,mine:EXM.mine,send:EXM.send,sent:EXM.sent,report:EXM.report,view:()=>EXM.view(cur&&cur.id),review:EXM.review,admin:()=>EXM.admin(false),admin2:()=>EXM.admin(true),approved:()=>EXM.admin(true),publish:EXM.publish,published:EXM.published,
    reported:()=>{ closeModal(); toast('Thanks. We\'ll take a look.'); },
    add:()=>{ closeModal(); EXM.added(); }, lib:()=>{ closeModal(); toast('Added to your drill library'); }, newplan:()=>{ closeModal(); toast(`New plan “${cur.d.name}”`); },
    tryit:()=>{ closeModal(); toast('Plays here, then ‹ Back to review'); }})[a]();
},true);
// Library opens on the tabs; ⋯ → Share a drill lists the exchange.
ACT.library=()=>EXM.browse();
ACT.exOpen=()=>{ closeMenu&&closeMenu(); EXM.browse(); };
ACT.exSend=()=>{ typeof closeMenu==='function'&&closeMenu(); EXM.send(); };
const share0=MENU_SUBS.share[2]; MENU_SUBS.share[0]='🔗'; MENU_SUBS.share[1]='Share a drill';
MENU_SUBS.share[2]=()=>[['exOpen','🌐','Drill exchange','Copy drills other coaches shared'],['exSend','📤','Send to the exchange','Share this drill with every coach'],...share0()];
// Drill panel: a "Share to exchange" button next to Save to library.
(function addBtn(){ const lib=document.querySelector('#drawer [data-act="libSave"]'); if(!lib){ setTimeout(addBtn,100); return; }
  if(!document.querySelector('#drawer [data-act="exSend"]')) lib.insertAdjacentHTML('afterend',`<button class="sm" data-act="exSend">🌐 Share to exchange</button>`); })();
const rd=renderDrawer; renderDrawer=function(){ rd.apply(this,arguments); const lib=document.querySelector('#drawer [data-act="libSave"]'); if(lib&&!document.querySelector('#drawer [data-act="exSend"]')) lib.insertAdjacentHTML('afterend',`<button class="sm" data-act="exSend">🌐 Share to exchange</button>`); };
})();
