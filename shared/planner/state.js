// App state, DOM handles, undo/redo.
import { G } from './g.js';
import { loadSettings } from './data.js';
import { GEAR, OBJ_NAMES, ROLES, TEAM, TERM } from 'sport/sport.js';
import { $, R1 } from './util.js';

/* ================= state ================= */
G.settings=loadSettings();
G.db=null, G.plan=null, G.drill=null;
G.editMode=!G.settings.pwHash, G.run=null;
export const canEdit=()=>G.editMode&&!G.run;
G.numDigit=1, G.netDir='auto', G.netMini=false, G.clip=null, G.puckKind='puck', G.paintColor='#dc2626', G.xMode='rotate', G.tool='select', G.gearKind=GEAR[0][0], G.playerRole=ROLES[0], G.team='A', G.lineColor='#111827', G.lineWidth=1, G.lineShape='free', G.curStep=1, G.stopEnd='arrow', G.laneLook={solid:false,op:.45};
G.selection=null, G.drawing=null, G.drag=null, G.lastCenterTap=null;
G.undoStack=[], G.redoStack=[];
G.rot=0, G.cam='flat', G.zoom=null;
export const CAM={long:40,short:50,shortTall:32};
export function fitTilt(){
  stage.classList.toggle('tilted',G.cam!=='flat'); board.style.transformOrigin='50% 50%';
  if(G.cam==='flat'||G.cam==='3d'){ board.style.transform=''; return; } // 3D draws its own (view3d.js)
  const sr=stage.getBoundingClientRect(); if(!sr.width) return;
  const P=Math.round(Math.max(sr.width,sr.height)*1.5), tall=sr.height>sr.width*1.05,
    // On a tall screen (iPhone, iPad upright) the wide Short side view runs out of width long before
    // height, so tilt it less: the rink stands taller and fills more of the screen.
    base=`perspective(${P}px) rotateX(${G.cam==='long'?CAM.long:(tall?CAM.shortTall:CAM.short)}deg)`;
  board.style.transform=base;
  // Fit the part of the rink that is on show (Half and Zone hide the rest), not the whole rink
  // drawing: measuring the hidden half left the tilted views small with empty space beside them.
  const fr=$('#viewFitR'), r=(fr&&fr.getAttribute('width')?fr:rinkLayer).getBoundingClientRect(); if(!r.width) return;
  const sc=Math.min(sr.width*.96/r.width, sr.height*.92/r.height);
  const ox=sr.left+sr.width/2, oy=sr.top+sr.height/2, cx=r.left+r.width/2, cy=r.top+r.height/2;
  board.style.transform=`translate(${R1(-sc*(cx-ox))}px,${R1(-sc*(cy-oy))}px) scale(${R1(sc*1000)/1000}) ${base}`;
}
G.A=null, G.frame=null, G.raf=0, G.lastTs=0, G.speedMul=1, G.loop=false;

export const board=$('#board'), world=$('#world'), rinkLayer=$('#rinkLayer'), linesLayer=$('#linesLayer'), objLayer=$('#objLayer'), uiLayer=$('#uiLayer');
export const stage=$('#stage'), toolsEl=$('#tools'), ctxEl=$('#ctx'), menu=$('#menu'), modal=$('#modal');

export const objById=id=>G.drill.objects.find(o=>o.id===id);
export const lineById=id=>G.drill.lines.find(l=>l.id===id);
export const teamColor=t=>(G.settings.teams[t]||G.settings.teams.A).color;
export const playerLabel=o=>o.type==='coach'?('CO'+((o.num||1)>1?o.num:'')):(o.role||'F')+(o.num?o.num:'');
export function rosterOf(o){ if(!o||o.type!=='player') return null; const r=o.rid&&((G.settings.roster||{})[o.team]||[]).find(x=>x.id===o.rid); if(r) return r; return o.pname||o.jersey?{name:o.pname||'',num:o.jersey||''}:null; }
export const firstName=n=>{ const w=String(n||'').trim().split(/\s+/)[0]||''; return w.length>10?w.slice(0,9)+'…':w; };
// Number + position tag ("12F", "4D"): the tag comes from the roster position, else the drill
// role on the icon, squeezed by the pack's TEAM.posTag map (hockey: C/LW/RW → F, LD/RD → D).
// A pack without a map shows the position as typed, cut to 2 letters (soccer "10CM" would be too wide).
export function posTag(o,r){ const raw=String((r&&r.pos)||o.role||'').toUpperCase().trim(), map=TEAM&&TEAM.posTag; return map?(map[raw]??raw.slice(0,1)):raw.slice(0,2); }
export const LABEL_NUM=['jersey','jerseyName','jerseyPos','jerseyPosName'], LABEL_NAME=['name','jerseyName','jerseyPosName'];
export function innerLabel(o){ const r=rosterOf(o), m=G.settings.labelMode; if(!r||!r.num||!LABEL_NUM.includes(m)) return playerLabel(o); if(m!=='jerseyPos'&&m!=='jerseyPosName') return String(r.num); const t=posTag(o,r); return String(r.num)+(/^\d/.test(t)?'-':'')+t; } // 12-2B, not 122B
export const showName=()=>LABEL_NAME.includes(G.settings.labelMode);
export const maxStep=()=>Math.max(1,...G.drill.lines.map(l=>l.step||1));
export const inMulti=(k,id)=>G.selection&&G.selection.kind==='multi'&&G.selection[k].includes(id);
export function getSel(){ if(!G.selection) return null;
  if(G.selection.kind==='multi'){ const objs=G.selection.objs.map(objById).filter(Boolean), lines=G.selection.lines.map(lineById).filter(Boolean); return objs.length+lines.length?{kind:'multi',objs,lines}:null; }
  if(G.selection.kind==='obj'){ const o=objById(G.selection.id); return o?{kind:'obj',o}:null; } const l=lineById(G.selection.id); return l?{kind:'line',l}:null; }
export function objName(o){ if(o.type==='player'){ const r=rosterOf(o); return playerLabel(o)+(r&&r.name?' '+r.name:'')+' · '+(G.settings.teams[o.team]||G.settings.teams.A).name; } if(o.type==='coach') return 'Coach '+playerLabel(o); if(o.type==='puck'){ const i=G.drill.objects.filter(x=>x.type==='puck').indexOf(o); return TERM.Ball+' '+(i+1); } if(o.type==='text') return 'Text: '+(o.text||''); if(o.type==='number') return 'Number '+(o.n??''); return OBJ_NAMES[o.type]; }
