// Rendering the board, toolbar, drill list and side panels.
import { G } from './g.js';
import { surfFit } from './data.js';
import { DBNAME, LINE_KINDS, TITLE, isLeftView, isLineTool, isSkate } from './constants.js';
import { SVGI, lineIcon, stnChartH, stnCoach, stnFocus, stnGroupsAt } from './draw.js';
import { pushUndo } from './edit.js';
import { TH, getView, ghostMarkup, lineMarkup, objIcon, objMarkup, rinkMarkup, stationMarkup } from 'sport/markup.js';
import { renderRunBar } from './run.js';
import { hlLayers, hlStyle } from './highlight.js';
import { aiRenderDraft } from './ai.js';
import { renderTeamBox } from './people.js';
import { COLORS, KIND, OBJ_NAMES, ORDER, PLACE_TOOLS, ROLES, SPORT, TERM, TOOL_GROUPS, isMover } from 'sport/sport.js';
import { board, canEdit, ctxEl, fitTilt, getSel, inMulti, linesLayer, maxStep, objLayer, objName, rinkLayer, stage, teamColor, toolsEl, uiLayer, world } from './state.js';
import { save, touch } from './storage.js';
import { objCtxEndH, objCtxTopH, toolCtxH } from 'sport/ui.js';
import { $, R1, clockAt, drillClock, esc, fmtDate, sumMin } from './util.js';

/* ================= rendering ================= */
export function computeRot(){
  const b=getView(G.drill.view);
  if(G.cam==='long'||G.cam==='3d') return 0; if(G.cam==='short') return 90;
  if(G.settings.orient==='h') return 0; if(G.settings.orient==='v') return isLeftView(G.drill.view)?90:-90;
  const r=stage.getBoundingClientRect(); if(!r.width||!r.height) return 0;
  const a=Math.min(r.width/b.w,r.height/b.h), v=Math.min(r.width/b.h,r.height/b.w);
  return v>a*1.12?(isLeftView(G.drill.view)?90:-90):0;
}
export function baseVB(b){ return G.rot===-90?[b.y,-(b.x+b.w),b.h,b.w]:G.rot===90?[-(b.y+b.h),b.x,b.h,b.w]:[b.x,b.y,b.w,b.h]; }
export function applyView(){
  G.rot=computeRot(); const b=getView(G.drill.view); let vb=baseVB(b);
  if(G.zoom&&(G.zoom.rot!==G.rot||G.zoom.view!==G.drill.view||G.cam!=='flat')) G.zoom=null;
  if(G.zoom){ const w=vb[2]/G.zoom.s, h=vb[3]/G.zoom.s; G.zoom.x=Math.min(vb[0]+vb[2]-w,Math.max(vb[0],G.zoom.x)); G.zoom.y=Math.min(vb[1]+vb[3]-h,Math.max(vb[1],G.zoom.y)); vb=[G.zoom.x,G.zoom.y,w,h]; }
  board.setAttribute('viewBox',vb.map(R1).join(' ')); const zb=$('#zoomBtn'); if(zb){ zb.hidden=!G.zoom; if(G.zoom) zb.textContent=`⤢ Fit · ${G.zoom.s.toFixed(1)}×`; }
  if(G.rot) world.setAttribute('transform',`rotate(${G.rot})`); else world.removeAttribute('transform');
  fitTilt();
  document.querySelectorAll('#camSeg button').forEach(b=>b.classList.toggle('on',b.dataset.v===G.cam));
  for(const r of [$('#viewClipR'),$('#viewFitR')]){ r.setAttribute('x',b.x); r.setAttribute('y',b.y); r.setAttribute('width',b.w); r.setAttribute('height',b.h); }
}
// In Run practice the stations also show which group is at each one right now (G.stnRot, set by run.js).
export const runStnGroups=()=>{ const st=G.drill.stations; return G.run&&st&&st.n?stnGroupsAt(G.drill,Math.min(G.stnRot||0,st.n-1),G.plan.groups&&G.plan.groups.length):null; };
export function renderRink(){ stage.style.background=TH().bg; rinkLayer.innerHTML=rinkMarkup('m',G.drill.nets!==false,G.rot)+stationMarkup(G.drill,G.rot,runStnGroups()); if(G.cam!=='flat') fitTilt(); }
export function renderLines(){
  const show=G.settings.showSteps&&maxStep()>1, cur=G.A?G.A.si+1:0; let s='';
  const mode=G.A?(G.settings.animLines||'all'):'all';
  if(mode!=='hide') for(const l of G.drill.lines){ if(mode==='current'&&l.step!==cur) continue; s+=lineMarkup(l,{hit:true,rot:G.rot,showSteps:show,sel:(G.selection&&G.selection.kind==='line'&&G.selection.id===l.id)||inMulti('lines',l.id),op:G.A?(l.step===cur?1:.22):1}); }
  linesLayer.innerHTML=s;
}
export function renderObjects(){
  const pos=G.frame&&G.frame.pos; let s='';
  const HL=G.frame?hlLayers(G.frame,G.A,G.rot):null; // ring, pressure, spotlight (highlight.js)
  linesLayer.style.opacity=HL&&HL.dim?'.35':'';
  for(const o of [...G.drill.objects].sort((a,b)=>ORDER[a.type]-ORDER[b.type])){ const p=(pos&&pos[o.id])||o; const m=objMarkup(o,p.x,p.y,{rot:G.rot,heading:p.rot,anim:!!G.frame,hl:!HL&&hlStyle()==='glow'&&!!(G.frame&&G.frame.hl&&G.frame.hl.has(o.id)),sel:(G.selection&&G.selection.kind==='obj'&&G.selection.id===o.id)||inMulti('objs',o.id)}); s+=HL&&HL.dim&&HL.dim.has(o.id)?`<g opacity=".3">${m}</g>`:m; }
  if(HL) s=HL.under+s+HL.over;
  if(G.frame) for(const g of G.frame.ghosts) s+=ghostMarkup(g);
  if(G.frame&&G.frame.trails.length) s=G.frame.trails.map(a=>`<path d="M${a.map(q=>R1(q.x)+' '+R1(q.y)).join('L')}" fill="none" stroke="#bae6fd" stroke-opacity=".6" stroke-width="7.8" stroke-linejoin="round"/>`).join('')+s;
  objLayer.innerHTML=s;
}
export function renderUI(){
  let s=''; const k=G.settings.size;
  if(G.drawing){ const pts=G.drawing.points.slice(); if(G.drawing.cursor&&!(G.drag&&G.drag.moved)) pts.push(G.drawing.cursor);
    if(pts.length>=2) s+=lineMarkup({...G.drawing,points:pts},{op:.85});
    const marks=G.drawing.points.length>12?[G.drawing.points[0]]:G.drawing.points;
    for(const q of marks) s+=`<circle cx="${R1(q.x)}" cy="${R1(q.y)}" r="${R1(.8*k)}" fill="#fff" stroke="${G.drawing.color}" stroke-width=".3"/>`; }
  const sel=getSel();
  if(sel&&sel.kind==='line'&&!G.A){ const L=sel.l, P=L.points, K=KIND[L.kind]||{}, last=P.length-1;
    P.forEach((q,i)=>{ if(K.still&&i>0&&i<last) return; s+=`<circle data-handle="${L.id}:${i}" cx="${R1(q.x)}" cy="${R1(q.y)}" r="${R1(1.5*k)}" fill="#fff" stroke="#f59e0b" stroke-width=".45"/>`; });
    // A lane's width handle: on the edge of the wide end. Drag it out or in.
    if(K.wide){ const w=wideEdge(L,k); s+=`<g data-handle="${L.id}:w"><circle cx="${R1(w.x)}" cy="${R1(w.y)}" r="${R1(1.5*k)}" fill="#f59e0b" stroke="#fff" stroke-width=".45"/><path d="M${R1(w.x-w.px*.8*k)} ${R1(w.y-w.py*.8*k)}L${R1(w.x+w.px*.8*k)} ${R1(w.y+w.py*.8*k)}" stroke="#fff" stroke-width="${R1(.35*k)}" stroke-linecap="round"/></g>`; } }
  if(G.drag&&G.drag.type==='marq'&&G.drag.cur){ const a=G.drag.start,b=G.drag.cur; s+=`<rect x="${R1(Math.min(a.x,b.x))}" y="${R1(Math.min(a.y,b.y))}" width="${R1(Math.abs(a.x-b.x))}" height="${R1(Math.abs(a.y-b.y))}" fill="#3b82f6" fill-opacity=".08" stroke="#2563eb" stroke-width=".35" stroke-dasharray="1.4 .9"/>`; }
  for(const f of G.hooks.ui) s+=f(sel);
  uiLayer.innerHTML=s;
}
// The far edge of a wide line (a lane): half-width 3 × size × width, as lineMarkup draws it.
export function wideEdge(l,k=G.settings.size){ const a=l.points[0], e=l.points[l.points.length-1], d=Math.hypot(e.x-a.x,e.y-a.y)||1, px=-(e.y-a.y)/d, py=(e.x-a.x)/d, h=3*k*(l.width||1); return {x:e.x+px*h,y:e.y+py*h,px,py}; }
export const LANE_OPS=[[.25,'Light'],[.45,'Medium'],[.65,'Strong']];
export const laneH=x=>`<span class="clab">Shade</span>`+segH([['fade','Fade'],['solid','Solid']],x.solid?'solid':'fade','laneFade')+segH(LANE_OPS.map(([v,t])=>[String(v),t]),String(x.op||.45),'laneOp');
// The toolbar: Select, then the sport's tool groups (TOOL_GROUPS in sport.js: People, Gear,
// Skating, Pass & shoot, Labels…), then Color and Transform. A group is one button that shows
// the last tool used in it; tapping it picks that tool and opens a small flyout menu with the
// rest of the group. A place tool or line kind that no group lists still gets its own button.
const TLABEL=Object.fromEntries([...PLACE_TOOLS.map(t=>[t.id,t.label]),...LINE_KINDS.map(k=>[k,KIND[k].label]),['select','Select'],['paint','Color'],['xform','Transform']]);
const ALL_GROUPS=TOOL_GROUPS.map(g=>({...g,tools:g.tools.filter(t=>TLABEL[t]&&t!=='select')})).filter(g=>g.tools.length);
const GROUPED=new Set(ALL_GROUPS.flatMap(g=>g.tools));
const ALL_LOOSE=[...PLACE_TOOLS.map(t=>t.id),...LINE_KINDS].filter(t=>!GROUPED.has(t));
// G.toolOff(t) (set by level.js for Rookie and Coach) leaves a tool out of the toolbar.
const toolOn=t=>!(G.toolOff&&G.toolOff(t));
const groups=()=>G.toolOff?ALL_GROUPS.map(g=>({...g,tools:g.tools.filter(toolOn)})).filter(g=>g.tools.length):ALL_GROUPS;
export const toolGroup=id=>groups().find(g=>g.id===id);
export const groupOf=t=>groups().find(g=>g.tools.includes(t));
// The last tool used in each group is remembered on this device.
const LAST_KEY=DBNAME+'.toolLast';
G.toolLast={}; try{ G.toolLast=JSON.parse(localStorage.getItem(LAST_KEY))||{}; }catch(e){}
G.fly=null; // id of the group whose flyout is open
export const lastIn=g=>g.tools.includes(G.toolLast[g.id])?G.toolLast[g.id]:g.tools[0];
export function setTool(t){
  G.tool=t; G.drawing=null; if(t!=='select'&&t!=='xform') G.selection=null;
  const g=groupOf(t); if(g&&G.toolLast[g.id]!==t){ G.toolLast[g.id]=t; try{ localStorage.setItem(LAST_KEY,JSON.stringify(G.toolLast)); }catch(e){} }
}
const toolIcon=t=>t==='select'?SVGI.select:SVGI[t]&&t!=='undo'&&t!=='redo'&&t!=='trash'?SVGI[t]:isLineTool(t)?lineIcon(t,'#334155'):objIcon(t);
const toolBtn=t=>`<button class="tool ${G.tool===t?'on':''}" data-act="tool" data-v="${t}">${toolIcon(t)}<span>${esc(TLABEL[t])}</span></button>`;
function groupBtn(g){
  if(g.tools.length===1) return toolBtn(g.tools[0]);
  const on=g.tools.includes(G.tool), t=on?G.tool:lastIn(g);
  return `<button class="tool grp ${on?'on':''}" data-act="toolGroup" data-v="${g.id}" data-tool="${t}" aria-haspopup="true" aria-expanded="${G.fly===g.id}" title="${esc(g.label+': '+TLABEL[t])}">${toolIcon(t)}<span>${esc(g.label)}</span></button>`;
}
export function renderTools(){
  let h=`<button class="tool" data-act="undo" ${G.undoStack.length?'':'disabled'}>${SVGI.undo}<span>Undo</span></button><button class="tool" data-act="redo" ${G.redoStack.length?'':'disabled'}>${SVGI.redo}<span>Redo</span></button><span class="sep"></span>`;
  h+=toolBtn('select')+'<span class="sep"></span>'+groups().map(groupBtn).join('')+ALL_LOOSE.filter(toolOn).map(toolBtn).join('')+'<span class="sep"></span>'+toolBtn('paint')+toolBtn('xform');
  h+=`<span class="sep"></span><button class="tool" data-act="copy" ${getSel()?'':'disabled'}>${SVGI.copy}<span>Copy</span></button><button class="tool ${G.tool==='paste'?'on':''}" data-act="paste" ${G.clip?'':'disabled'}>${SVGI.paste}<span>Paste</span></button><button class="tool" data-act="del" ${getSel()?'':'disabled'}>${SVGI.trash}<span>Delete</span></button>`;
  toolsEl.innerHTML=h; renderFly();
}
// The flyout lives on <body>, not in the toolbar, because the toolbar scrolls sideways and
// would clip it. It sits under its group button, kept inside the window.
export function renderFly(){
  let f=$('#toolFly'); const g=G.fly&&canEdit()&&!G.run?toolGroup(G.fly):null;
  const b=g&&toolsEl.querySelector(`[data-act="toolGroup"][data-v="${g.id}"]`);
  if(!b){ G.fly=null; if(f) f.remove(); return; }
  if(!f){ f=document.createElement('div'); f.id='toolFly'; f.className='fly'; f.setAttribute('role','menu'); document.body.appendChild(f); }
  f.setAttribute('aria-label',g.label);
  f.innerHTML=`<div class="fh">${esc(g.label)}</div><div class="fr">${g.tools.map(t=>toolBtn(t).replace('<button ','<button role="menuitemradio" aria-checked="'+(G.tool===t)+'" ')).join('')}</div>`;
  const r=b.getBoundingClientRect(), vw=document.documentElement.clientWidth, vh=document.documentElement.clientHeight;
  // Phone landscape (landscape.js) stands the toolbar up as a rail on the left: open beside it.
  const side=getComputedStyle(toolsEl).display==='grid'; f.classList.toggle('side',side);
  if(side){ f.style.maxWidth=(vw-r.right-16)+'px'; const h=f.offsetHeight, y=Math.round(Math.min(Math.max(8,r.top+r.height/2-h/2),vh-8-h));
    f.style.left=Math.round(r.right+8)+'px'; f.style.top=y+'px'; f.style.setProperty('--ay',Math.round(r.top+r.height/2-y-6)+'px'); return; }
  f.style.maxWidth=(vw-16)+'px'; const w=f.offsetWidth, x=Math.round(Math.min(Math.max(8,r.left+r.width/2-w/2),vw-8-w));
  f.style.left=x+'px'; f.style.top=Math.round(r.bottom+8)+'px'; f.style.setProperty('--ax',Math.round(r.left+r.width/2-x-6)+'px');
}
// Closing touches only the flyout and aria-expanded, never the toolbar's buttons: it runs on
// pointerdown, and replacing the button under the finger would swallow that tap's click.
export function closeFly(){ if(!G.fly) return false; G.fly=null; const f=$('#toolFly'); if(f) f.remove();
  toolsEl.querySelectorAll('[aria-expanded="true"]').forEach(b=>b.setAttribute('aria-expanded','false')); return true; }
export const segH=(items,cur,act)=>`<div class="cseg">${items.map(([v,lab,title])=>`<button class="${v===cur?'on':''}" data-act="${act}" data-v="${v}"${title?` title="${esc(title)}" aria-label="${esc(title)}"`:''} aria-pressed="${v===cur}">${lab}</button>`).join('')}</div>`;
export const colorsH=cur=>`<div class="swatches">${COLORS.map(c=>`<button class="sw ${c===cur?'on':''}" data-act="color" data-v="${c}" style="background:${c}" aria-label="${cname(c)}"></button>`).join('')}</div>`;
export const stepH=n=>`<div class="stepper"><button data-act="stepDec" aria-label="Earlier step">−</button><span>Step ${n}</span><button data-act="stepInc" aria-label="Later step">+</button></div>`;
export const SPEEDS=[[0.6,'Slow'],[1,'Normal'],[1.5,'Fast']];
export const timingH=l=>`<div class="stepper" title="Wait this long after the step starts"><button data-act="delayDec" aria-label="Start sooner">−</button><span>Start +${(+l.delay||0).toFixed(1).replace(/\.0$/,'')}s</span><button data-act="delayInc" aria-label="Start later">+</button></div>`+segH(SPEEDS.map(([v,t])=>[String(v),t,t+' speed']),String((SPEEDS.find(x=>Math.abs(x[0]-(l.speed||1))<.01)||[1])[0]),'lspeed');
export const ENDS=[['arrow','➤','Arrow'],['stop','⊥','Stop'],['pivot','↻','Pivot / tight turn'],['screen','▮','Screen / hold position']];
export const endOf=l=>l.end||(l.stop?'stop':'arrow');
export const stopH=mode=>`<span class="clab">End</span>`+segH(ENDS.map(([v,ic,t])=>[v,ic,t]),mode,'endMode');
export const teamH=cur=>segH(['A','B'].map(t=>[t,`<i class="dot" style="background:${teamColor(t)}"></i>${esc(G.settings.teams[t].name)}`]),cur,'pteam');
export function actorH(l){ const sk=isSkate(l.kind); const list=G.drill.objects.filter(o=>sk?isMover(o):o.type==='puck');
  return `<select class="csel" data-act="actor" title="Who moves along this line"><option value="">Moves: auto (nearest)</option>${list.map(o=>`<option value="${o.id}"${l.actor===o.id?' selected':''}>Moves: ${esc(objName(o))}</option>`).join('')}</select>`; }
export const COLOR_NAMES={'#111827':'Black','#dc2626':'Red','#2563eb':'Blue','#16a34a':'Green','#ea580c':'Orange','#9333ea':'Purple','#ca8a04':'Yellow','#0ea5e9':'Sky blue','#7c3aed':'Violet','#db2777':'Pink','#ffffff':'White'};
export const cname=c=>COLOR_NAMES[c]||c;
export const PAINT=['#111827','#dc2626','#ea580c','#ca8a04','#16a34a','#0ea5e9','#2563eb','#7c3aed','#db2777','#ffffff'];
export const XMODES=[['move','✥ Move'],['rotate','⟳ Rotate'],['scale','⤢ Scale'],['width','━ Line width']];
export function xSlider(sel){
  if(!sel) return `<span class="hint">Tap an item, then drag on the ${TERM.surface}${G.xMode==='width'?' (lines only)':''}</span>`;
  const it=sel.o||sel.l;
  if(G.xMode==='rotate'){ const v=sel.o?Math.round(((sel.o.rot||0)+540)%360-180):0; return sel.o?`<input type="range" class="xr" data-x="rot" min="-180" max="180" step="5" value="${v}"><span class="hint">${v}°</span><button class="btn" data-act="xReset">Reset</button>`:`<span class="hint">Drag to turn the line around its middle</span>`; }
  if(G.xMode==='scale'){ return sel.o?`<input type="range" class="xr" data-x="scale" min="30" max="300" step="5" value="${Math.round((sel.o.scale||1)*100)}"><span class="hint">${Math.round((sel.o.scale||1)*100)}%</span><button class="btn" data-act="xReset">Reset</button>`:`<span class="hint">Drag away from or toward the middle to resize the line</span>`; }
  if(G.xMode==='width'){ return sel.l?`<input type="range" class="xr" data-x="width" min="30" max="400" step="10" value="${Math.round((sel.l.width||1)*100)}"><span class="hint">${Math.round((sel.l.width||1)*100)}%</span><button class="btn" data-act="xReset">Reset</button>`:`<span class="hint">Line width works on lines</span>`; }
  return `<span class="hint">Drag to move</span>`;
}
export function renderCtx(){
  let h='', x; const sel=getSel(); if(G.ctxPop&&(G.drawing||G.tool==='paint'||G.tool==='xform'||!(sel&&(sel.kind==='line'||sel.kind==='obj')||(isLineTool(G.tool)||G.tool==='player')&&!sel))) closePop();
  if(G.tool==='paint'&&!G.drawing){ ctxEl.innerHTML=`<span class="clab">Color</span><div class="swatches">${PAINT.map(c=>`<button class="sw ${c===G.paintColor?'on':''}" data-act="paintColor" data-v="${c}" style="background:${c}" aria-label="${cname(c)}"></button>`).join('')}<label class="sw csw ${PAINT.includes(G.paintColor)||G.paintColor==='reset'?'':'on'}" style="width:28px;height:28px"><input type="color" id="paintPick" value="${G.paintColor==='reset'?'#dc2626':G.paintColor}"></label><button class="chip ${G.paintColor==='reset'?'on':''}" data-act="paintColor" data-v="reset" title="Back to the normal color">↺ Normal</button></div><span class="hint">Tap any line, player, or object to paint it</span>`; const pp=$('#paintPick'); pp.addEventListener('input',()=>{ G.paintColor=pp.value; }); pp.addEventListener('change',()=>renderCtx()); return; }
  if(G.tool==='xform'&&!G.drawing){ ctxEl.innerHTML=`<span class="clab">Transform</span>`+segH(XMODES,G.xMode,'xMode')+xSlider(sel); bindXSlider(); return; }
  if(sel&&sel.kind==='multi'){ const n=sel.objs.length+sel.lines.length; ctxEl.innerHTML=`<span class="clab">${n} selected</span><span class="hint">Drag any of them to move the group</span><button class="btn danger" data-act="del">🗑 Delete ${n}</button><button class="btn" data-act="clearSel">Clear selection</button>`; return; }
  if(G.drawing) h=`<span class="clab">${KIND[G.drawing.kind].label}</span><span class="hint">Tap to add points</span><button class="btn pri" data-act="finish" ${G.drawing.points.length<2?'disabled':''}>✓ Finish line</button><button class="btn" data-act="cancelDraw">✕ Cancel</button>`;
  else if(sel&&sel.kind==='obj'){ const o=sel.o, pl=o.type==='player'; // compact like the line menu: Position ▾ Team ▾ # Color ▾ ⋯ More
    h=`<span class="clab${pl||o.type==='text'?' cxn':''}">${OBJ_NAMES[o.type]}</span>`;
    if(pl) h+=pickH('role',`<b class="crole">${esc(o.role)}</b>`,'Position: '+o.role,true)+teamPickH(o.team)+`<div class="stepper"><button data-act="numDec" aria-label="Lower number">−</button><span>#${o.num||'–'}</span><button data-act="numInc" aria-label="Higher number">+</button></div>`;
    const top=objCtxTopH(o), end=objCtxEndH(o); // the sport pack's extras (ui.js): in the bar on wider screens, in ⋯ More on a phone
    if(top) h+=`<span class="cxn cxw">${top}</span>`;
    if(o.type==='number') h+=pickH('digit',`<b>${o.n??0}</b>`,'Number: '+(o.n??0));
    if(o.type==='text') h+=`<input class="csel" id="ctxText" maxlength="60" value="${esc(o.text||'')}" placeholder="Type text"><div class="stepper"><button data-act="tSize" data-v="-0.5" aria-label="Smaller">−</button><span>Size</span><button data-act="tSize" data-v="0.5" aria-label="Bigger">+</button></div>`;
    if(o.type!=='ref'&&o.type!=='linesman'){ const c=o.type==='text'?o.color||'#111827':o.color||(pl?teamColor(o.team):''); h+=pickH('color',o.color||o.type==='text'?`<i class="cdot" style="background:${c}"></i>`:`<span class="cpal" aria-hidden="true">🎨</span>`,'Color'+(o.color?': '+cname(o.color):': normal')); }
    if(end) h+=`<span class="cxn cxw">${end}</span>`;
    h+=pickH('more',`⋯<span class="cxn"> More</span>`,'More for this '+OBJ_NAMES[o.type].toLowerCase(),false,true)+`<button class="btn danger cxn" data-act="del">🗑 Delete</button>`; }
  else if(sel&&sel.kind==='line'){ const l=sel.l, k=KIND[l.kind]; // compact: Type ▾ Color ▾ Step End ▾ ⋯ More (cpopH below)
    h=`<span class="clab cxn">Line</span>`+pickH('kind',lineIcon(l.kind,'#fff'),'Line type: '+k.label,true)+pickH('color',`<i class="cdot" style="background:${l.color}"></i>`,'Color: '+cname(l.color))+(k.wide?'':widthH(l.width||1))+stepH(l.step)+(k.still?'':pickH('end',`<span class="cxn">End </span>`+endIc(endOf(l)),'End: '+endName(endOf(l))))+pickH('more',`⋯<span class="cxn"> More</span>`,'More for this line',false,true)+`<button class="btn danger cxn" data-act="del">🗑 Delete</button>`; }
  else if(G.tool==='player') h=`<span class="clab">New player</span>`+pickH('role',`<b class="crole">${esc(G.playerRole)}</b>`,'Position: '+G.playerRole,true)+teamPickH(G.team)+`<span class="hint">Tap the ${TERM.surface} to place</span>`;
  else if(isLineTool(G.tool)){ const k=KIND[G.tool], e=G.stopEnd===true?'stop':G.stopEnd||'arrow'; h=`<span class="clab">${k.label}</span>`+(k.still||k.hold?'':shapeH())+pickH('color',`<i class="cdot" style="background:${G.lineColor}"></i>`,'Color: '+cname(G.lineColor))+(k.wide?'':widthH(G.lineWidth))+stepH(G.curStep)+(k.still?'':pickH('end',`<span class="cxn">End </span>`+endIc(e),'End: '+endName(e)))+(k.wide?pickH('more',`⋯<span class="cxn"> Shade</span>`,'Shade',false,true):'')+`<span class="hint">${k.still?'Drag from the player to the net or a teammate':isStraight()?'Drag from start to end, or tap both ends':'Drag to draw, or tap points then Finish'}</span>`; }
  else if((x=toolCtxH(sel))!=null) h=x; // the sport pack's own tools (ui.js)
  else if(G.tool==='number') h=`<span class="clab">Number</span>`+segH([...Array(10)].map((_,i)=>[String(i),String(i)]),String(G.numDigit),'numDigit')+`<span class="hint">Tap the ${TERM.surface} to place · goes up by 1 each time</span>`;
  else if(G.tool==='paste') h=`<span class="clab">Paste</span><span class="hint">Tap the ${TERM.surface} to paste ${G.clip?esc(G.clip.label):''} · tap again for more · Select when done</span>`;
  else if(G.tool==='text') h=`<span class="clab">Text</span><span class="hint">Tap the ${TERM.surface} to add text</span>`;
  else if(G.tool==='select') h=`<span class="hint">Tap an item to edit it · drag to move it · drag a line's dots to reshape it</span>`;
  else h=`<span class="clab">${OBJ_NAMES[G.tool]}</span><span class="hint">Tap the ${TERM.surface} to place · drag to move</span>`;
  ctxEl.innerHTML=h; renderPop();
  const op=$('#oPick'); if(op){ let pushed=false; op.addEventListener('input',()=>{ const s2=getSel(); if(s2&&s2.o){ if(!pushed){ pushUndo(); pushed=true; } s2.o.color=op.value; touch(); save(); renderObjects(); } }); }
  const ti=$('#ctxText'); if(ti){ let pushed=false; ti.addEventListener('focus',()=>{ if(!pushed){ pushUndo(); pushed=true; } }); ti.addEventListener('input',()=>{ const s2=getSel(); if(s2&&s2.o){ s2.o.text=ti.value; touch(); save(); renderObjects(); } }); }
}
// ---- The line menu's pickers (Type ▾, Color ▾, End ▾, ⋯ More) ----
// The line menu used to be one long row (every line type, every color, End, Moves, timing, Copy…)
// that ran off the screen on every device. Now the row holds one button per setting and each opens
// a small popover (#ctxPop, on <body> so the scrolling #ctx bar can't clip it). Picking a type,
// color or end closes it; ⋯ More stays open while you change Moves, timing, Shade and the like.
// The buttons inside are the same data-act buttons as before, so actions.js didn't change.
// G.ctxPop: which popover is open ('kind' | 'color' | 'end' | 'more'), or null.
export const endIc=v=>(ENDS.find(e=>e[0]===v)||ENDS[0])[1];
export const endName=v=>(ENDS.find(e=>e[0]===v)||ENDS[0])[2];
export const pickH=(v,inner,title,solid,noCaret)=>`<button class="mk${solid?' mki':''}${G.ctxPop===v?' open':''}" data-act="ctxPop" data-v="${v}" title="${esc(title)}" aria-label="${esc(title)}" aria-haspopup="true" aria-expanded="${G.ctxPop===v}">${inner}${noCaret?'':'<span class="cv" aria-hidden="true">▾</span>'}</button>`;
// ━ Line width: four sizes on the line bar. On a narrow window they sit behind one button (popover 'width'),
// and on phones (600px or less) in the Color popover, so the bar still fits.
// The Transform slider sets anything in between (l.width, 1 = normal). Lanes have their own width handle.
export const LINE_WIDTHS=[[1,'Normal'],[1.5,'Medium'],[2,'Thick'],[2.5,'Extra thick']];
const wIc=v=>`<i class="wbar" style="height:${Math.round(v*4-1.5)}px"></i>`;
const lwBtns=cur=>LINE_WIDTHS.map(([v,t])=>`<button class="${v===cur?'on':''}" data-act="lineW" data-v="${v}" title="${t} line" aria-label="${t} line" aria-pressed="${v===cur}">${wIc(v)}</button>`).join('');
const widthH=cur=>`<div class="cseg lws" role="group" aria-label="Line width">${lwBtns(cur)}</div>`+pickH('width',wIc(Math.min(2.5,cur)),'Line width').replace('class="mk','class="mk lwp');
// Line (straight from start to end) or Free (follows the finger): how the next line is drawn. Remembered on this device.
try{ if(localStorage.getItem(DBNAME+'.lineShape')==='line') G.lineShape='line'; }catch(e){}
export const isStraight=()=>G.lineShape==='line';
const SHI=d=>`<svg viewBox="0 0 20 14" width="20" height="14" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;
const shapeH=()=>segH([['line',SHI('M2 12L18 2')+'<span class="cxn"> Line</span>','Line: straight from start to end'],['free',SHI('M2 11C6-2 11 16 18 3')+'<span class="cxn"> Free</span>','Free: follows your finger']],G.lineShape,'lineShape').replace('class="cseg"','class="cseg lsh"');
export const teamPickH=t=>pickH('team',`<i class="cdot" style="background:${teamColor(t)}"></i><span class="ctn">${esc(G.settings.teams[t].name)}</span><b class="cta">${t}</b>`,'Team: '+G.settings.teams[t].name);
export const ctxPopEl=document.createElement('div'); ctxPopEl.id='ctxPop'; ctxPopEl.setAttribute('role','group'); ctxPopEl.hidden=true; document.body.append(ctxPopEl);
export function closePop(){ G.ctxPop=null; ctxPopEl.hidden=true; ctxPopEl.innerHTML=''; ctxEl.querySelectorAll('[data-act=ctxPop]').forEach(b=>{ b.classList.remove('open'); b.setAttribute('aria-expanded','false'); }); }
// Double-click / double-tap on a player (input.js). Browsers still send a click after the finger lifts, and the
// window can open right under it, so it ignores taps for a moment (else that click could land on Delete).
export function openMore(id){ G.tool='select'; G.selection={kind:'obj',id}; G.ctxPop='more'; refresh();
  ctxPopEl.style.pointerEvents='none'; setTimeout(()=>{ ctxPopEl.style.pointerEvents=''; },300); }
const row=(lab,html)=>`<div class="cpr"><b>${lab}</b><div class="cpv">${html}</div></div>`;
function popH(v,sel){ const o=sel&&sel.kind==='obj'?sel.o:null; if(o||v==='role'||v==='team'||v==='digit') return objPopH(v,o);
  const l=sel&&sel.kind==='line'?sel.l:null; // null while a line tool is picked (then it sets the next line)
  if(v==='kind') return `<div class="cph">Line type</div><div class="cpgrid">${LINE_KINDS.map(k=>`<button class="${k===l.kind?'on':''}" data-act="kind" data-v="${k}" aria-pressed="${k===l.kind}">${lineIcon(k,k===l.kind?'#fff':'#334155')}<span>${esc(KIND[k].label)}</span></button>`).join('')}</div>`;
  if(v==='width') return `<div class="cph">Line width</div><div class="cseg lwbig">${lwBtns(l?l.width||1:G.lineWidth)}</div>`;
  if(v==='color') return `<div class="cph">Color</div>`+colorsH(l?l.color:G.lineColor)+(KIND[l?l.kind:G.tool].wide?'':`<div class="cpnarrow cplw"><div class="cph">Line width</div><div class="cseg lwbig">${lwBtns(l?l.width||1:G.lineWidth)}</div></div>`);
  if(v==='end'){ const cur=l?endOf(l):G.stopEnd===true?'stop':G.stopEnd||'arrow'; return `<div class="cph">End of the line</div><div class="cplist">${ENDS.map(([e,ic,t])=>`<button class="${e===cur?'on':''}" data-act="endMode" data-v="${e}" aria-pressed="${e===cur}"><i>${ic}</i><span>${esc(t)}</span></button>`).join('')}</div>`; }
  if(v==='more'){ if(!l) return `<div class="cph">Shade</div>`+laneSegH(G.laneLook);
    const k=KIND[l.kind]; let h=`<div class="cph">More for this line</div>`;
    if(!k.still) h+=row('Moves',actorH(l).replace(/>Moves: /g,'>'))+row('Start',timingH(l).replace(/<div class="cseg">[\s\S]*$/,'').replace('Start +','+'))+row('Speed',timingH(l).replace(/^[\s\S]*?(<div class="cseg">)/,'$1'));
    if(k.wide) h+=row('Shade',laneSegH(l));
    const ext=(G.hooks.lineCtx||[]).map(f=>f(l)).join(''); if(ext) h+=`<div class="cpr cpext">${ext}</div>`;
    return h+`<div class="cpacts"><button class="btn" data-act="copy">Copy</button><button class="btn" data-act="dup">Duplicate</button><button class="btn danger" data-act="del">🗑 Delete</button></div>`; }
  return '';
}
// Selected player or object (o), or the Player tool before placing (o null: sets the next player).
function objPopH(v,o){ const pl=!o||o.type==='player';
  if(v==='role'){ const cur=o?o.role:G.playerRole; return `<div class="cph">Position</div><div class="cproles">${ROLES.map(r=>`<button class="${r===cur?'on':''}" data-act="role" data-v="${esc(r)}" aria-pressed="${r===cur}">${esc(r)}</button>`).join('')}</div>`; }
  if(v==='team') return `<div class="cph">Team</div><div class="cplist">${['A','B'].map(t=>{ const on=(o?o.team:G.team)===t; return `<button class="${on?'on':''}" data-act="pteam" data-v="${t}" aria-pressed="${on}"><i class="cdot" style="background:${teamColor(t)}"></i><span>${esc(G.settings.teams[t].name)}</span></button>`; }).join('')}</div>`;
  if(v==='digit'){ const cur=o?o.n??0:G.numDigit; return `<div class="cph">Number</div><div class="cproles">${[...Array(10)].map((_,i)=>`<button class="${i===cur?'on':''}" data-act="numDigit" data-v="${i}">${i}</button>`).join('')}</div>`; }
  if(!o) return '';
  if(v==='color') return `<div class="cph">Color</div>`+(o.type==='text'?`<div class="swatches">${PAINT.map(c=>`<button class="sw ${c===(o.color||'#111827')?'on':''}" data-act="tColor" data-v="${c}" style="background:${c}" aria-label="${cname(c)}"></button>`).join('')}</div>`:objColorsH(o));
  if(v==='more'){ let h=`<div class="cph">More for this ${esc(OBJ_NAMES[o.type].toLowerCase())}</div>`;
    if(pl){ const ros=(G.settings.roster||{})[o.team]||[]; h+=`<div class="cpr" data-feat="roster"><b>Name</b><div class="cpv"><select class="csel" data-act="rid" title="Name from the roster"><option value="">${ros.length?'None':'Add a roster in ⚙︎ Settings → Teams'}</option>${ros.map(r=>`<option value="${r.id}"${o.rid===r.id?' selected':''}>${r.num?'#'+esc(r.num)+' ':''}${esc(r.name)}</option>`).join('')}</select></div></div>`+row('Number',`<div class="stepper"><button data-act="numDec" aria-label="Lower number">−</button><input class="cpnum" inputmode="numeric" maxlength="2" value="${o.num||''}" placeholder="–" aria-label="Player number"><button data-act="numInc" aria-label="Higher number">+</button></div>`); }
    const ext=objCtxTopH(o)+objCtxEndH(o); if(ext) h+=`<div class="cpr cpnarrow"><div class="cpv">${ext}</div></div>`; // phone only: the bar has them on wider screens
    return h+`<div class="cpacts"><button class="btn" data-act="copy">Copy</button><button class="btn" data-act="dup">Duplicate</button><button class="btn danger" data-act="del">🗑 Delete</button></div>`; }
  return '';
}
const laneSegH=x=>segH([['fade','Fade'],['solid','Solid']],x.solid?'solid':'fade','laneFade')+segH(LANE_OPS.map(([v,t])=>[String(v),t]),String(x.op||.45),'laneOp');
export function renderPop(){ const v=G.ctxPop, a=v&&ctxEl.querySelector(`[data-act=ctxPop][data-v="${v}"]`); if(!a){ if(v||!ctxPopEl.hidden) closePop(); return; }
  const sel=getSel(); ctxPopEl.innerHTML=popH(v,sel); ctxPopEl.dataset.v=v; ctxPopEl.setAttribute('aria-label',a.title); ctxPopEl.hidden=false; placePop(); }
export function placePop(){ if(ctxPopEl.hidden) return; const a=ctxEl.querySelector('[data-act=ctxPop].open'); if(!a){ closePop(); return; }
  const r=a.getBoundingClientRect(), W=innerWidth, H=innerHeight, w=Math.min(ctxPopEl.offsetWidth,W-16);
  ctxPopEl.style.left=Math.max(8,Math.min(r.left,W-w-8))+'px';
  const below=r.bottom+6, h=ctxPopEl.offsetHeight; ctxPopEl.style.top=(below+h>H-8&&r.top-6-h>8?r.top-6-h:below)+'px'; }
addEventListener('resize',placePop); ctxEl.addEventListener('scroll',placePop,{passive:true});
// Outside tap closes it. Inside, a pick (type, color, end) or Copy/Duplicate/Delete closes it after it acts.
document.addEventListener('pointerdown',e=>{ if(!G.ctxPop||ctxPopEl.contains(e.target)||e.target.closest('[data-act=ctxPop]')) return; closePop(); },true);
ctxPopEl.addEventListener('click',e=>{ const b=e.target.closest('[data-act]'); if(!b||b.tagName==='SELECT') return; if(G.ctxPop!=='more'||/^(copy|dup|del)$/.test(b.dataset.act)) setTimeout(closePop,0); });
// Typing a player's number in ⋯ More: shows on the drawing as you type, one Undo step per visit to the box.
ctxPopEl.addEventListener('input',e=>{ const t=e.target, o=t.classList.contains('cpnum')&&(getSel()||{}).o; if(!o) return;
  t.value=t.value.replace(/\D/g,''); if(!t.dataset.pushed){ pushUndo(); t.dataset.pushed='1'; }
  o.num=+t.value; touch(); save(); renderObjects(); const s=ctxEl.querySelector('.stepper span'); if(s) s.textContent='#'+(o.num||'–'); });
ctxPopEl.addEventListener('focusin',e=>{ if(e.target.classList.contains('cpnum')){ delete e.target.dataset.pushed; e.target.select(); } });
ctxPopEl.addEventListener('mouseup',e=>{ if(e.target.classList.contains('cpnum')) e.preventDefault(); }); // Safari would drop the selection made on focus when the button or finger lifts
ctxPopEl.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.classList.contains('cpnum')) closePop(); });
const cpCss=document.createElement('style'); cpCss.textContent=`
#ctx .mk{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:34px;min-width:40px;padding:0 9px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;font:inherit;font-size:13.5px;font-weight:600;color:#0f172a;white-space:nowrap;flex:0 0 auto;cursor:pointer}
#ctx .mk svg{width:34px;height:14px}#ctx .mk .cv{font-size:10px;color:#64748b;margin-left:1px}
#ctx .mk.mki{background:var(--accent,#2563eb);border-color:var(--accent,#2563eb);color:#fff}#ctx .mk.mki .cv{color:#dbeafe}
#ctx .wbar,#ctxPop .wbar{display:block;width:16px;border-radius:2px;background:currentColor}#ctx .lws{flex:0 0 auto}#ctx .lsh{flex:0 0 auto}#ctx .lsh button{gap:4px;white-space:nowrap}#ctx .lsh svg{flex:0 0 auto}#ctx .lws button{min-width:36px}#ctx .lwp{display:none}#ctxPop .lwbig button{min-width:52px;min-height:44px}#ctx .lws button,#ctxPop .lwbig button{display:inline-flex;align-items:center;justify-content:center}
@media (max-width:760px){#ctx .lws{display:none}#ctx .lwp{display:inline-flex}}
#ctx .mk.open{box-shadow:0 0 0 2px #93c5fd}
#ctx .cdot{width:18px;height:18px;border-radius:50%;display:inline-block;box-shadow:inset 0 0 0 2px #fff,0 0 0 1px #94a3b8}
#ctxPop{position:fixed;z-index:60;width:max-content;max-width:min(360px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow:auto;background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:14px;box-shadow:0 12px 32px rgba(15,23,42,.25);padding:10px 12px 12px;font-size:14px}
#ctxPop[hidden]{display:none}
#ctxPop .cph{font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:#475569;margin:0 0 8px}
#ctxPop .cpgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#ctxPop .cpgrid button,#ctxPop .cplist button{display:flex;align-items:center;gap:8px;min-height:40px;padding:4px 10px;border:1px solid #e2e8f0;border-radius:9px;background:#fff;font:inherit;font-size:13.5px;font-weight:600;color:inherit;text-align:left;cursor:pointer}
#ctxPop .cpgrid svg{width:34px;height:14px;flex:0 0 auto}
#ctxPop .cpgrid button.on,#ctxPop .cplist button.on{background:var(--accent,#2563eb);border-color:var(--accent,#2563eb);color:#fff}
#ctxPop .cplist{display:grid;gap:6px}#ctxPop .cplist i{font-style:normal;width:22px;text-align:center;font-size:16px}
#ctxPop .swatches{flex-wrap:wrap}#ctxPop .sw{width:36px;height:36px}
#ctxPop .cpr{display:flex;align-items:center;gap:10px;margin:0 0 10px}#ctxPop .cpr>b{width:52px;flex:0 0 auto;font-size:13px;color:#475569}
#ctxPop .cpv{display:flex;gap:6px;flex-wrap:wrap;min-width:0}#ctxPop .csel{max-width:220px;font-size:16px}
#ctxPop .stepper{height:40px}#ctxPop .stepper button{width:40px;height:38px}#ctxPop .cpnum{width:44px;height:38px;border:0;background:none;color:inherit;text-align:center;font:inherit;font-size:16px;font-weight:700;padding:0}
#ctxPop .cpext{flex-wrap:wrap}#ctxPop .cpext>*{display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:100%}#ctxPop .cpext select{max-width:100%;min-width:0;font-size:16px}
#ctxPop .cpacts{display:flex;gap:6px;flex-wrap:wrap;border-top:1px solid #e2e8f0;padding-top:10px}
#ctx .cta{display:none;font-weight:800}#ctx .cpal{font-size:17px;line-height:1}#ctx .crole{font-weight:800;min-width:14px;text-align:center}#ctx .ctn{max-width:110px;overflow:hidden;text-overflow:ellipsis}#ctx .cxw{display:contents}#ctx #ctxText{max-width:200px;font-size:16px}
#ctxPop .cproles{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:6px;min-width:min(260px,calc(100vw - 40px))}#ctxPop .cproles button{min-height:40px;border:1px solid #e2e8f0;border-radius:9px;background:#fff;font:inherit;font-weight:700;font-size:14px;color:inherit;cursor:pointer}#ctxPop .cproles button.on{background:var(--accent,#2563eb);border-color:var(--accent,#2563eb);color:#fff}#ctxPop .cpnarrow{display:none}#ctxPop .cdot{width:18px;height:18px;border-radius:50%;display:inline-block;box-shadow:inset 0 0 0 2px #fff,0 0 0 1px #94a3b8}
@media (max-width:600px){#ctx .lwp{display:none}#ctxPop .cplw{display:block;margin-top:12px}#ctx .cxn:not(.cxw){display:none}}
@media (max-width:400px){#ctxPop .cpnarrow:not(.cplw){display:flex}#ctx .ctn{display:none}#ctx .cta{display:inline}#ctx #ctxText{max-width:110px}#ctx .cxn{display:none}#ctx{gap:4px!important}#ctx .mk{padding:0 6px;min-width:36px}#ctx .mk svg{width:30px}}`;
document.head.append(cpCss);
export function objColorsH(o){ return `<div class="swatches">${PAINT.map(c=>`<button class="sw ${o.color===c?'on':''}" data-act="oColor" data-v="${c}" style="background:${c}" aria-label="${cname(c)}"></button>`).join('')}<label class="sw csw" title="Any color" style="width:28px;height:28px"><input type="color" id="oPick" value="${o.color||'#1d4ed8'}"></label><button class="chip" data-act="oColor" data-v="" title="Back to the normal color">↺</button></div>`; }
export function bindXSlider(){ ctxEl.querySelectorAll('.xr').forEach(r=>{ let pushed=false;
  r.addEventListener('input',()=>{ const sel=getSel(); if(!sel) return; if(!pushed){ pushUndo(); pushed=true; } const v=+r.value;
    if(r.dataset.x==='rot'&&sel.o) sel.o.rot=v; if(r.dataset.x==='scale'&&sel.o) sel.o.scale=v/100; if(r.dataset.x==='width'&&sel.l) sel.l.width=v/100;
    r.nextElementSibling.textContent=r.dataset.x==='rot'?v+'°':v+'%'; touch(); save(); renderLines(); renderObjects(); renderUI(); }); }); }
export function renderHeader(){
  $('#drillSel').innerHTML=G.plan.drills.map((d,i)=>`<option value="${d.id}"${d===G.drill?' selected':''}>${i+1}. ${esc(d.name||'Drill')}</option>`).join('');
  $('#title').textContent=SPORT.emoji+' '+(G.plan.name||TITLE);
  const base=G.drill.view.replace(/L$/,''); document.querySelectorAll('#viewSeg button[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===base));
  const be=$('#btnEnd'); be.hidden=base==='full'; be.textContent=isLeftView(G.drill.view)?'◀︎ L':'R ▶︎'; be.setAttribute('aria-label','Showing the '+(isLeftView(G.drill.view)?'left':'right')+' end. Switch ends.');
}
export function renderPlanList(){
  if(!(G.longPlans&&G.longPlans())) plainPlanList(); // more than a few plans: planlist.js draws them, with search
  renderSums(); if(G.planCal){ G.planCal(); G.planHead(); } // sidebar.js: List / Calendar, and the heading
}
function plainPlanList(){
  const item=(p,cls='')=>`<div class="pitem${cls} ${p===G.plan?'on':''}" role="button" tabindex="0" aria-current="${p===G.plan}" data-act="openPlan" data-id="${p.id}"><b>${esc(p.name||'Untitled')}</b><small>${esc(fmtDate(p.date))} · ${p.drills.length} drill${p.drills.length===1?'':'s'} · ${sumMin(p)} min${p.ranAt?' · ✓ run':''}</small></div>`;
  // A season's practices (p.season, season.js) sit together under one heading that opens and
  // closes, placed where its most recently changed practice would be. It is open when it holds
  // the plan on screen or was opened last.
  const rows=[], seasons=new Map();
  for(const p of G.db.plans) if(!p.book){ const s=p.season&&p.season.id; if(!s){ rows.push({t:p.updated||0,p}); continue; }
    let g=seasons.get(s); if(!g){ g={t:0,ps:[]}; seasons.set(s,g); rows.push(g); } g.ps.push(p); g.t=Math.max(g.t,p.updated||0); }
  $('#planList').innerHTML=rows.sort((a,b)=>b.t-a.t).map(r=>{ if(r.p) return item(r.p);
    const ps=r.ps.sort((a,b)=>a.season.i-b.season.i), ss=ps[0].season, open=!(G.seasonShut&&G.seasonShut.has(ss.id))&&(G.seasonOpen===ss.id||ps.includes(G.plan)), done=ps.filter(p=>p.ranAt).length;
    return `<button class="pseason" data-act="seasonFold" data-id="${esc(ss.id)}" aria-expanded="${open}"><span class="chev" aria-hidden="true">›</span><b>📅 ${esc(ss.name||'Season')}</b><small>${done?done+' of ':''}${ps.length} practices</small></button>`+(open?ps.map(p=>item(p,' inseason')).join(''):''); }).join('');
}
export const GO_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
export function renderDrillList(){
  $('#drillList').innerHTML=G.plan.drills.map((d,i)=>`<div class="ditem ${d===G.drill?'on':''}" role="button" tabindex="0" aria-current="${d===G.drill}" data-act="openDrill" data-id="${d.id}"><span class="grip edit-only" title="Drag to reorder (or Alt+↑ / Alt+↓)" aria-hidden="true">⋮⋮</span><span class="dn">${i+1}.</span>${G.plan.startTime?`<span class="dc">${drillClock(G.plan,i)}</span>`:''}<span class="dt">${Array.isArray(d.plays)&&d.plays.length?'<span class="pbadge">PLAY</span>':''}${esc(d.name||'Drill')}</span><span class="dm">${+d.minutes||0} min</span><button class="goin" data-act="drillInfo" data-id="${d.id}" aria-label="Details of ${esc(d.name||'Drill')}" title="Notes, minutes and more">${GO_ICON}</button></div>`).join('');
  const n=G.plan.drills.length; $('#drillCount').textContent=n+(n===1?' drill':' drills'); $('#totalMin').textContent=sumMin(G.plan)+' min'; if(G.planHead) G.planHead();
}
function renderSums(){ const n=G.db.plans.filter(p=>!p.book&&(!G.planShow||G.planShow(p))).length; $('#sumPlans').textContent=n>1?n:''; }
export function renderCaptions(){ const box=$('#capBox'); if(!box) return; const n=G.drill.lines.length?maxStep():0;
  if(!n){ box.dataset.k=''; box.innerHTML='<p class="note">Draw some lines first. Each step can then have a caption.</p>'; return; } const caps=G.drill.captions||{};
  if(box.dataset.k===G.drill.id+':'+n+':'+canEdit()&&box.contains(document.activeElement)) return; box.dataset.k=G.drill.id+':'+n+':'+canEdit();
  box.innerHTML=`<p class="note" style="margin:0 0 6px">Shown while the drill plays, and on snapshots and video.</p>`+[...Array(n)].map((_,i)=>`<label class="capr"><span>${i+1}</span><input data-cap="${i+1}" maxlength="140" placeholder="Step ${i+1}: what to watch for" value="${esc(caps[i+1]||'')}"${canEdit()?'':' disabled'}></label>`).join(''); }
export function renderStations(){ const box=$('#stnBox'); if(!box) return; const st=G.drill.stations, dis=canEdit()?'':' disabled';
  const k=G.drill.id+':'+st.n+':'+canEdit(); if(box.dataset.k===k&&box.contains(document.activeElement)) return; box.dataset.k=k;
  box.innerHTML=`<div class="fld" style="margin-bottom:4px">Stations <span class="note">(split the ${TERM.area} and rotate groups)</span></div><div class="cseg" style="display:inline-flex">${[[0,'None'],[2,'2'],[3,'3'],[4,'4']].map(([v,l])=>`<button class="${st.n===v?'on':''}" data-act="stnN" data-v="${v}"${dis}>${l}</button>`).join('')}</div>`+
   (st.n?`<div class="stnev"><label>Rotate every <input id="stnEvery" type="number" min="1" max="60" inputmode="numeric" value="${st.every}"${dis}> min</label><span id="stnTot" class="note"></span></div>`+
    [...Array(st.n)].map((_,i)=>`<div class="stnr"><span class="stnn">${i+1}</span><div class="stnf"><input data-stn="${i}" maxlength="30" placeholder="Station ${i+1} name" value="${esc(st.names[i]||'')}"${dis} aria-label="Station ${i+1} name"><div class="stn2"><input data-stc="${i}" maxlength="30" placeholder="Coach" value="${esc(stnCoach(G.drill,i))}"${dis} aria-label="Station ${i+1} coach"><input data-stf="${i}" maxlength="80" placeholder="Focus / key point" value="${esc(stnFocus(G.drill,i))}"${dis} aria-label="Station ${i+1} focus"></div></div></div>`).join('')+
    `<div id="stnChart"></div>`:''); renderStnChart(); }
export function renderStnChart(){ const el=$('#stnChart'), st=G.drill.stations; if(!el||!st.n) return; const tot=$('#stnTot'), m=+G.drill.minutes||0, used=st.every*st.n;
  if(tot) tot.textContent=`${st.n} rotations × ${st.every} min = ${used} min${m&&m!==used?` (drill is ${m} min)`:''}`;
  const ng=G.plan.groups&&G.plan.groups.length;
  el.innerHTML=`<div class="fld" style="margin:8px 0 2px">Rotation chart</div>`+stnChartH(G.plan,G.drill,'stnc',true)+`<p class="note" style="margin:4px 0 0">Each group moves to the next station when the timer goes off. ${ng?`Uses this plan's ${ng} groups from 👥 Groups.`:`Make groups in 👥 Groups to rotate real players.`}</p>`; }
export function renderDrawer(){ renderCaptions(); renderStations(); renderTeamBox();
  renderPlanList(); renderDrillList();
  const setV=(id,v)=>{ const el=$(id); if(document.activeElement!==el) el.value=v; el.disabled=!canEdit(); };
  setV('#pName',G.plan.name); setV('#pDate',G.plan.date||''); setV('#dName',G.drill.name); setV('#dMin',G.drill.minutes); setV('#dNotes',G.drill.notes);
  $('#dNets').checked=G.drill.nets!==false; $('#dNets').disabled=!canEdit(); $('#pStart').value=G.plan.startTime||''; $('#pStart').disabled=!canEdit();
  for(const f of G.hooks.drawer) f();
}
export function renderCapView(){ const el=$('#capView'); if(!el) return; const c=G.A&&G.drill.captions&&G.drill.captions[G.A.si+1]; el.hidden=!c; if(c) el.textContent=(G.A.steps.length>1?`Step ${G.A.si+1}: `:'')+c; }
export const setText=(el,t)=>{ if(el&&el.textContent!==t) el.textContent=t; };
export function renderAnimBar(){ renderCapView();
  const be=$('#btnErase'); if(be) be.style.display=(G.drill.lines.length||G.drill.objects.length)?'':'none';
  const n=G.A?G.A.steps.length:maxStep();
  // Only touch the DOM when the text changes: this runs every animation frame, and rewriting
  // the Play button under a finger can make iPhone/iPad Safari drop the tap.
  setText($('#stepLbl'),G.A?`Step ${G.A.si+1} of ${n}`:(G.drill.lines.length?`${n} step${n>1?'s':''}`:'No lines yet'));
  const bp=$('#btnPlay'), playing=!!(G.A&&G.A.playing); setText(bp,playing?'⏸ Pause':'▶︎ Play'); bp.setAttribute('aria-pressed',String(playing));
  $('#btnLoop').classList.toggle('on',G.loop);
  const bl=$('#btnLines'); if(bl){ const on=G.settings.animLines!=='hide'; if(bl.classList.contains('on')!==on){ bl.classList.toggle('on',on); bl.setAttribute('aria-pressed',String(on)); } }
}
export function boardLabel(){ const pl=G.drill.objects.filter(o=>o.type==='player').length; board.setAttribute('aria-label',`${TERM.Surface}: ${G.drill.name||'drill'}, ${pl} player${pl===1?'':'s'}, ${G.drill.lines.length} line${G.drill.lines.length===1?'':'s'}, ${maxStep()} step${maxStep()>1?'s':''}`); }
// A field style marked live (football's Coach depth grid) depends on where things are, so redraw it.
export function refresh(){ if(TH().live&&G.drill) renderRink(); boardLabel(); renderCaptions(); renderLines(); renderObjects(); renderUI(); renderTools(); renderCtx(); renderAnimBar(); }
// Extras a sport opts into (the playbook, playbook.js) add to these: pre runs first in renderAll,
// drawer after the Plans panel is drawn, settings after Settings opens.
// frame runs after each animation frame is drawn (sound.js listens); lead() gives seconds of
// lead-in before a drill starts moving (the whistle), and videoAudio() an audio track for 🎬 Video.
// ui: functions that add marks to the edit layer for the selection (vary.js: sample looks).
// vary/newRun: vary.js's per-run paths, used by anim.js.
// lineCtx: functions that add rows to a selected line's ⋯ More popover (sound.js: the line's sound, 🟣 Pro).
G.hooks={pre:[],drawer:[],settings:[],frame:[],lead:null,videoAudio:null,lineCtx:[],ui:[],vary:null,newRun:null};
export function renderAll(){ for(const f of G.hooks.pre) f(); surfFit(G.drill); document.body.classList.toggle('locked',!canEdit()); document.body.classList.toggle('running',!!G.run); renderRunBar(); applyView(); renderRink(); renderHeader(); renderDrawer(); refresh(); aiRenderDraft(); }
