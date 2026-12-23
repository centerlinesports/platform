// Hockey's play library for the Playbook (shared/planner/playbook.js): more formations, the ready-made
// play pack and the playbooks by age, plus the little drawing language they are written in.
// Everything here is original, drawn from standard hockey terms that nobody owns.
//
// Blue (team A) is always us: we attack the RIGHT net and defend the LEFT one. LW and LD play the
// top of the picture, RW and RD the bottom. Positions are feet on the NHL rink, 200 x 85: blue
// lines x=75 and 125, goal lines x=11 and 189, end-zone dots (31|169, 20.5|64.5), nets at y=42.5.
// (rink.js stretches them to the International rink like any other drill.)
//
// Pack plays are built once when the app starts and are never saved in the coach's data, so a new
// app version can improve them; adding one makes the coach's own copy (packId says which it was).
import { newDrill } from '../../shared/planner/data.js';
import { lineGeom } from '../../shared/planner/geometry.js';
import { uid } from '../../shared/planner/util.js';
import { KIND } from './sport.js';

/* ---------------- the drawing language ----------------
   Players: {key:[x,y]}. Key = role + number, 'x' in front for the other team: LW, C, RW, LD, RD,
     G, F1…, xF1, xD1, xC, xW1. 'puck' is the puck.
   Lines: [step, kind, who, ...targets, {options}]. A move (skate, back, carry) starts where that
     player is and goes through the target points. A pass, board pass, shot or one-timer starts at
     the passer, or at a point ([x,y]: a faceoff dot). Its targets are points on the way, and last a
     point, a player key (where that player is when the step ends), 'net' (theirs) or 'ourNet'.
     A one-timer is passer → shooter → net in one line.
   Timing is worked out here: a pass to a skater on the move waits so the puck and the skater
   arrive together, and nobody crosses the attacking blue line ahead of the puck (offside). */
const HY_MOVES=['skate','back','carry'], HY_BLUE='#2563eb', HY_RED='#dc2626', HY_INK='#111827', HY_NETS={net:189,ourNet:11};
const hyR=v=>Math.round(v*100)/100;
const hyObj=(k,[x,y])=>{ if(k==='puck') return {id:uid(),type:'puck',x,y};
  const [,o,role,n]=/^(x?)([A-Z]+)(\d*)$/.exec(k); return {id:uid(),type:'player',role,num:n?+n:0,team:o?'B':'A',x,y}; };
export const hyObjs=at=>Object.entries(at).map(([k,p])=>hyObj(k,p));
const hyLen=pts=>lineGeom(pts.map(([x,y])=>({x,y}))).len;
// Seconds into the line when it first gets past x=line in the attacking direction (dir 1 = right), or -1.
function hyCross(l,line,dir){ const S=lineGeom(l.points), i=S.pts.findIndex(p=>(p.x-line)*dir>0); return i<0||(S.pts[0].x-line)*dir>0?-1:l.delay+S.cum[i]/KIND[l.kind].speed; }
export function hyLines(at,spec,where){
  const pos={...at}, out=[]; delete pos.puck; let shots=0;
  for(const st of [...new Set(spec.map(s=>s[0]))].sort((a,b)=>a-b)){
    const items=spec.filter(s=>s[0]===st).map(s=>{ const z=s[s.length-1], o=z&&typeof z==='object'&&!Array.isArray(z)?z:{}; return {kind:s[1],who:s[2],to:s.slice(3).filter(t=>t!==o),o}; });
    const start={...pos}, busy={}, lines=[];
    const add=(it,pts,delay)=>{ const l={id:uid(),kind:it.kind,color:(Array.isArray(it.who)?String(it.to[it.to.length-1]):it.who)[0]==='x'?HY_RED:it.kind==='skate'||it.kind==='back'?HY_BLUE:HY_INK,step:st,stop:!!it.o.stop,actor:null,delay:hyR(it.o.delay??delay),points:pts.map(([x,y])=>({x:hyR(x),y:hyR(y)}))}; lines.push([it,l]); out.push(l); };
    for(const it of items) if(!Array.isArray(it.who)&&!pos[it.who]) throw new Error(`${where}: no player ${it.who}`);
    for(const it of items) if(HY_MOVES.includes(it.kind)){ const pts=[pos[it.who],...it.to]; add(it,pts,0); pos[it.who]=pts[pts.length-1]; busy[it.who]=hyLen(pts)/KIND[it.kind].speed; }
    for(const it of items) if(!HY_MOVES.includes(it.kind)){ const from=Array.isArray(it.who)?it.who:start[it.who]; let meet=null;
      const pts=[from,...it.to.map(t=>{ if(Array.isArray(t)) return t; if(HY_NETS[t]) return [HY_NETS[t]+(t==='net'?-.5:.5),42.5+[1.5,-1.7,.6,-.9][shots++%4]]; if(!pos[t]) throw new Error(`${where}: no player ${t}`); meet=t; return pos[t]; })];
      if(it.kind==='onetimer'&&pts.length===2) pts.push([188.5,42.5+[1.5,-1.7,.6,-.9][shots++%4]]);
      const lead=it.kind==='onetimer'?pts.slice(0,2):pts;
      add(it,pts,meet&&busy[meet]&&!busy[it.who]?Math.max(0,busy[meet]-hyLen(lead)/KIND[it.kind].speed):0); }
    // Backward skaters keep up with the rush (up to 1.7 x the usual backward pace).
    const rest=Math.max(.9,...lines.filter(([it])=>it.kind!=='back').map(([,l])=>l.delay+hyLen(l.points.map(q=>[q.x,q.y]))/KIND[l.kind].speed));
    for(const [it,l] of lines) if(it.kind==='back'){ const v=hyLen(l.points.map(q=>[q.x,q.y]))/KIND.back.speed/rest; if(v>1) l.speed=hyR(Math.min(1.7,v)); }
    // Onside: whoever would cross the blue line ahead of the puck starts a moment later.
    for(const [line,dir,them] of [[125,1,false],[75,-1,true]]){
      const puck=Math.max(-1,...lines.filter(([it])=>!HY_MOVES.includes(it.kind)||it.kind==='carry').map(([,l])=>hyCross(l,line,dir)));
      if(puck>=0) for(const [it,l] of lines){ if(it.kind!=='skate'||(it.who[0]==='x')!==them) continue; const t=hyCross(l,line,dir); if(t>=0&&t<puck+.15) l.delay=hyR(l.delay+puck+.15-t); } }
  }
  return out; }

/* ================= where everyone starts ================= */
const HY_G={G:[14.5,42.5]}, HY_XG={xG:[185.5,42.5]};
// Our end, puck in LD's corner, against a 1-2-2 forecheck.
const HY_BK={...HY_G,LD:[14,13],RD:[19,50],C:[34,42],LW:[36,6],RW:[42,68],puck:[16.3,14],xF1:[31,22],xF2:[52,12],xF3:[56,46],xD1:[79,22],xD2:[79,60]};
const HY_BKSET={...HY_G,LD:[5.5,42.5],RD:[15,64],C:[42,34],LW:[42,6],RW:[42,79],puck:[5.5,45],xF1:[34,42],xF2:[60,22],xF3:[60,64],xD1:[90,28],xD2:[90,57]};
// Neutral zone: turning back to regroup, coming in on the rush, and defending their breakout.
const HY_REG={LD:[60,28],RD:[56,56],C:[78,42],LW:[84,14],RW:[84,71],puck:[62,29.3],xF1:[86,36],xF2:[102,22],xF3:[102,62],xD1:[130,30],xD2:[130,56],...HY_XG};
const HY_RUSH={C:[88,42],LW:[86,14],RW:[86,70],LD:[64,28],RD:[64,57],puck:[90.4,42],xF1:[104,50],xF2:[98,24],xF3:[98,60],xD1:[130,31],xD2:[130,55],...HY_XG};
const HY_RUSHW={...HY_RUSH,puck:[88.4,70.6],xF1:[98,34],xF3:[92,56]};
const HY_THEIRS={xD1:[162,30],xD2:[162,57],xF1:[146,46],xF2:[136,8],xF3:[136,77],puck:[159.7,29.2],...HY_XG};
const HY_N122={C:[130,42],LW:[108,18],RW:[108,66],LD:[84,30],RD:[84,55],...HY_THEIRS};
const HY_N131={C:[130,42],LW:[106,12],LD:[104,42],RW:[106,73],RD:[74,42],...HY_THEIRS};
// Forechecks: their D has it in the corner. F1 is the first forechecker in, F2 the second, F3 the third.
const HY_CORNER={xD1:[183,14],xD2:[184,56],xF1:[166,46],xF2:[162,6],xF3:[158,77],puck:[185.2,15.2],...HY_XG};
const HY_FC122={F1:[160,24],F2:[146,14],F3:[148,64],LD:[128,24],RD:[128,60],...HY_CORNER};
const HY_FC212={F1:[160,24],F2:[158,58],F3:[146,40],LD:[128,24],RD:[128,60],...HY_CORNER};
const HY_FCLOCK={F1:[162,28],F2:[160,58],F3:[140,14],LD:[128,30],RD:[128,62],...HY_CORNER};
const HY_FC113={F1:[160,30],F2:[142,42],F3:[118,14],LD:[112,42],RD:[118,70],...HY_CORNER};
const HY_FCSET={F1:[172,42.5],F2:[152,14],F3:[152,68],LD:[128,24],RD:[128,60],xD1:[194.5,42.5],xD2:[182,66],xF1:[162,40],xF2:[162,6],xF3:[160,78],puck:[194.5,40],...HY_XG};
// Our own zone: they have it in the corner.
const HY_DZ={...HY_G,LD:[17,25],C:[26,24],RD:[18,48],LW:[48,18],RW:[40,48],xF1:[12,18],xF2:[28,34],xF3:[22,52],xD1:[68,18],xD2:[68,62],puck:[14.2,17]};
// Their zone: we have it in the corner.
const HY_OZ={LW:[178,10],C:[170,30],RW:[180.5,49],LD:[129,20],RD:[129,58],puck:[180.3,10.6],xD1:[182,18],xD2:[180,42],xF1:[168,37],xF2:[146,22],xF3:[148,50],...HY_XG};
// Power play, against a box.
const HY_KBOX={xF1:[150,30],xF2:[150,55],xD1:[174,32],xD2:[174,53],...HY_XG};
const HY_P131={LD:[135,42.5],LW:[158,10],C:[162,42.5],RW:[158,75],F1:[181,47],puck:[160.3,11],...HY_KBOX};
const HY_PUMB={LD:[133,42.5],LW:[147,14],RW:[147,71],C:[177,34],F1:[180,50],puck:[149.2,15],xF1:[150,32],xF2:[151,54],xD1:[170,33],xD2:[173,54],...HY_XG};
const HY_POVR={LD:[134,18],LW:[158,8],C:[185.5,13],F1:[168,37],RD:[136,60],puck:[160.3,9],xF1:[150,20],xF2:[152,46],xD1:[176,23],xD2:[178,46],...HY_XG};
const HY_PSPR={LD:[134,27],RD:[134,58],LW:[168,13],RW:[168,72],C:[176,42.5],puck:[166,14.5],...HY_KBOX,xD1:[173,30],xD2:[173,55]};
const HY_P53={LD:[142,28],RD:[142,57],LW:[177,19],RW:[177,66],C:[166,42.5],puck:[144.3,29],xF1:[153,42.5],xD1:[174,34],xD2:[174,51],...HY_XG};
const HY_PBK={...HY_G,LD:[20,42.5],C:[28,58],F1:[36,28],LW:[112,6],RW:[112,79],puck:[22.4,42.5],xF1:[84,34],xF2:[96,52],xD1:[132,29],xD2:[132,56],...HY_XG};
// Penalty kill: their 1-3-1 in our end.
const HY_X131={xD1:[65,42.5],xF1:[42,10],xF2:[38,43],xF3:[42,75],xF4:[19,48],puck:[39.8,11],...HY_G};
const HY_KB={F1:[45,22],F2:[48,46],LD:[28,24],RD:[22,45],...HY_X131};
const HY_KD={F1:[54,36],F2:[43,18],LD:[21,38],RD:[38,50],...HY_X131};
const HY_KW={F1:[46,23],F2:[41,36],LD:[27,28],RD:[23,44],...HY_X131};
const HY_K3={F1:[47,36],LD:[27,31],RD:[24,49],xD1:[58,28],xD2:[58,57],xF1:[24,18],xF2:[34,42.5],xF3:[24,67],puck:[55.7,28.8],...HY_G};
const HY_KCLR={F1:[44,14],F2:[42,40],LD:[17,14],RD:[18,44],xF1:[28,18],xF2:[34,34],xF3:[24,56],xD1:[66,20],xD2:[66,56],puck:[19.3,14.4],...HY_G};
const HY_KFC={F1:[148,46],F2:[116,40],LD:[92,24],RD:[92,58],xD1:[176,40],xF1:[166,60],xF2:[122,7],xF3:[122,78],xF4:[156,20],puck:[173.7,39.6],...HY_XG};
// Faceoffs. The puck is on the dot; the centers are 2½ ft either side of it.
const HY_FOO={C:[166.2,64.5],LW:[166,47],RW:[166,81],LD:[140,50],RD:[142,74],puck:[169,64.5],xC:[171.8,64.5],xW1:[172,47],xW2:[172,81],xD1:[182,53],xD2:[181,70],...HY_XG};
const HY_FOPP={C:[166.2,64.5],LW:[166,47],RW:[166,81],F1:[163,35],LD:[139,68],puck:[169,64.5],xC:[171.8,64.5],xW1:[172,47],xD1:[182,52],xD2:[174,80],...HY_XG};
const HY_FOD={...HY_G,C:[28.2,64.5],LW:[28,47],RW:[28,81],LD:[17,53],RD:[18,69],puck:[31,64.5],xC:[33.8,64.5],xW1:[34,47],xW2:[34,81],xD1:[60,50],xD2:[59,75]};
const HY_FODPK={...HY_G,C:[28.2,64.5],F2:[28,47],LD:[17,53],RD:[19,73],puck:[31,64.5],xC:[33.8,64.5],xW1:[34,47],xW2:[34,81],xF1:[38,34],xD1:[60,64]};
const HY_FON={C:[97.2,42.5],LW:[96,24],RW:[96,61],LD:[78,28],RD:[78,57],puck:[100,42.5],xC:[102.8,42.5],xW1:[104,24],xW2:[104,61],xD1:[124,30],xD2:[124,55],...HY_XG};
const HY_FOB={C:[117.2,64.5],LW:[117,47],RW:[117,81],LD:[98,48],RD:[98,72],puck:[120,64.5],xC:[122.8,64.5],xW1:[123,47],xW2:[123,81],xD1:[142,50],xD2:[143,72],...HY_XG};
const HY_X65={C:[166.2,64.5],LW:[166,47],RW:[166,81],F1:[163,37],LD:[139,46],RD:[141,72],puck:[169,64.5],xC:[171.8,64.5],xW1:[172,47],xW2:[172,81],xD1:[182,52],xD2:[181,70],...HY_XG};
const HY_X56={...HY_G,C:[32,26],LW:[46,20],RW:[42,50],LD:[23,24],RD:[19,48],xF1:[34,9],xF2:[22,12],xF3:[20,53],xF4:[37,38],xD1:[67,24],xD2:[67,58],puck:[31.8,9.8]};

// [formation name, starting places, group in ＋ Play, side, view]. The names head the lists in the Playbook.
const HY_FORMS={
  bk:['Breakout vs 1-2-2',HY_BK,'Breakouts','offense','full'], bkset:['Breakout, set behind the net',HY_BKSET,'Breakouts','offense','full'],
  reg:['Regroup vs 1-2-2',HY_REG,'Neutral zone','offense','full'], rush:['Rush, center carries',HY_RUSH,'Neutral zone','offense','full'], rushw:['Rush, winger carries',HY_RUSHW,'Neutral zone','offense','full'],
  n122:['Neutral zone 1-2-2',HY_N122,'Neutral zone','offense','full'], n131:['Neutral zone 1-3-1',HY_N131,'Neutral zone','offense','full'],
  fc122:['Forecheck 1-2-2, puck in the corner',HY_FC122,'Forechecks','offense','half'], fc212:['Forecheck 2-1-2',HY_FC212,'Forechecks','offense','half'], fclock:['Forecheck, left wing lock',HY_FCLOCK,'Forechecks','offense','half'],
  fc113:['Forecheck 1-1-3',HY_FC113,'Forechecks','offense','half'], fcset:['Forecheck vs set breakout',HY_FCSET,'Forechecks','offense','half'],
  dz:['Defensive zone coverage',HY_DZ,'Defensive zone','offense','halfL'], oz:['Offensive zone, puck in the corner',HY_OZ,'Offensive zone','offense','half'],
  foo:['Faceoff, offensive zone hash marks',HY_FOO,'Faceoffs','offense','half'], fod:['Faceoff, defensive zone hash marks',HY_FOD,'Faceoffs','offense','halfL'], fon:['Faceoff, center ice with goalie',HY_FON,'Faceoffs','offense','full'], fob:['Faceoff, outside their blue line',HY_FOB,'Faceoffs','offense','full'],
  p131:['PP 1-3-1 vs box',HY_P131,'5 on 4','special','half'], pumb:['PP umbrella vs box',HY_PUMB,'5 on 4','special','half'], povr:['PP overload vs box',HY_POVR,'5 on 4','special','half'], pspr:['PP spread 2-1-2',HY_PSPR,'5 on 4','special','half'],
  pbk:['PP breakout',HY_PBK,'5 on 4','special','full'], fopp:['PP faceoff',HY_FOPP,'5 on 4','special','half'], p53:['PP 5 on 3',HY_P53,'5 on 3 and 6 on 5','special','half'], x65:['6 on 5 faceoff',HY_X65,'5 on 3 and 6 on 5','special','half'],
  kb:['PK box, shifted',HY_KB,'4 on 5','defense','halfL'], kd:['PK diamond, shifted',HY_KD,'4 on 5','defense','halfL'], kw:['PK wedge plus one',HY_KW,'4 on 5','defense','halfL'], kclr:['PK clear',HY_KCLR,'4 on 5','defense','full'], kfc:['PK forecheck',HY_KFC,'4 on 5','defense','full'], fodpk:['PK faceoff',HY_FODPK,'4 on 5','defense','halfL'],
  k3:['PK 3 on 5 triangle',HY_K3,'3 on 5 and 5 on 6','defense','halfL'], x56:['5 on 6, their goalie pulled',HY_X56,'3 on 5 and 5 on 6','defense','halfL']};
export const HY_FORMATIONS=Object.entries(HY_FORMS).map(([id,[name,at,group,side,view]])=>({id:'hy-'+id,name,group,side,view,objs:()=>hyObjs(at)}));

function hyPlay(id,name,form,call,tags,moved,lines,notes,view){
  const [fname,at0,,,v]=HY_FORMS[form], at={...at0,...moved}, d=newDrill(name);
  d.view=view||v; d.minutes=0; d.objects=hyObjs(at); d.lines=hyLines(at,lines,id); d.notes=notes; d.formation=fname; d.call=call; d.tags=tags;
  return {id,tags,drill:d}; }

/* ================= the play pack ================= */
export const HY_PACK=[
  // ---- breakouts ----
  hyPlay('hy-up','Up: wing on the wall, center underneath','bk','Up',['Breakout'],{},[
    [1,'carry','LD',[20,13]],[1,'skate','xF1',[27,17]],[1,'skate','C',[25,38],[32,26]],
    [2,'pass','LD','LW'],[2,'skate','xF2',[43,4.5]],[2,'skate','C',[46,20]],[2,'skate','RW',[60,54]],[2,'back','xD1',[92,25]],[2,'back','xD2',[94,56]],
    [3,'pass','LW','C'],[3,'skate','C',[62,28]],[3,'skate','xF3',[74,44]],[3,'skate','RW',[82,58]],
    [4,'carry','C',[94,34]],[4,'skate','LW',[47,13],[84,8]],[4,'skate','RW',[104,62]],[4,'back','xD1',[106,28]],[4,'back','xD2',[112,54]]],
    'The first breakout to teach. LD turns up the strong side and hits LW on the wall.\nLW has skates and stick facing up ice before the pass comes, back to the boards.\nC swings low and stays under the puck, so LW always has a short pass inside.\nRW starts high on the far side, then cuts to the middle once LW has it.'),
  hyPlay('hy-over','Over: D to D behind the net','bk','Over',['Breakout'],{xF1:[27,17]},[
    [1,'skate','xF1',[20,18]],[1,'bank','LD',[6,27],[4,43],[7,58],'RD'],[1,'skate','RD',[15,65]],[1,'skate','C',[26,50],[30,60]],[1,'skate','RW',[38,79]],
    [2,'pass','RD','RW'],[2,'skate','C',[44,63]],[2,'skate','xF3',[46,80]],[2,'skate','LW',[54,20]],
    [3,'pass','RW','C'],[3,'skate','C',[62,58]],[3,'skate','LW',[78,28]],
    [4,'carry','C',[94,50]],[4,'skate','LW',[104,24]],[4,'skate','RW',[48,73],[84,77]],[4,'back','xD1',[108,30]],[4,'back','xD2',[108,56]]],
    'They have crowded LD’s side. RD sees it first and calls “Over!”\nLD moves it behind the net right away. Do not skate toward RD first: that brings the pressure along.\nRD goes to the far corner facing up ice, and it becomes a normal breakout on the other wall.\nC follows the puck across, low, and stays inside RW.'),
  hyPlay('hy-wheel','Wheel: D skates it around the net','bk','Wheel',['Breakout'],{},[
    [1,'carry','LD',[6,26],[4.5,43]],[1,'skate','xF1',[18,20],[9,28]],[1,'skate','C',[27,50]],
    [2,'carry','LD',[9,60],[20,69]],[2,'skate','xF1',[5,40]],[2,'skate','C',[34,60]],[2,'back','xD1',[92,30]],[1,'skate','RW',[41,79]],[1,'skate','LW',[56,22]],
    [3,'pass','LD','RW'],[3,'skate','RW',[54,79]],[3,'skate','C',[50,56]],[3,'skate','xF3',[56,66]],
    [4,'pass','RW','C'],[4,'skate','C',[70,50]],[4,'skate','LW',[82,24]],[4,'skate','xF3',[62,72]],
    [5,'carry','C',[98,46]],[5,'skate','LW',[106,22]],[5,'skate','RW',[86,76]],[5,'back','xD1',[112,30]],[5,'back','xD2',[112,58]]],
    'LD has a step on the forechecker. RD calls “Wheel!” and LD drives behind the net, using it as a shield.\nRD holds the net front. Hold your own ice only: stepping into the forechecker is interference.\nLD looks up coming out: RW on the wall first, C in the middle second, or keep skating.'),
  hyPlay('hy-reverse','Reverse: back against the flow','bk','Reverse',['Breakout'],{},[
    [1,'carry','LD',[7,26],[5,40]],[1,'skate','xF1',[18,18],[10,25]],[1,'skate','RD',[22,32]],[1,'skate','C',[25,50]],
    [2,'bank','LD',[2.5,31],[7,17],'RD'],[2,'skate','RD',[16,14]],[2,'skate','xF1',[8,37]],[2,'skate','C',[28,34]],
    [3,'pass','RD','LW'],[3,'skate','C',[42,22]],[3,'skate','xF2',[44,4.5]],[3,'skate','LD',[19,50]],[3,'skate','RW',[62,56]],
    [4,'pass','LW','C'],[4,'skate','C',[62,27]],[4,'skate','xF3',[74,42]],[4,'skate','RW',[84,56]],
    [5,'carry','C',[94,32]],[5,'skate','RW',[106,60]],[5,'skate','LW',[47,13],[84,8]],[5,'back','xD1',[108,28]],[5,'back','xD2',[108,54]]],
    'It starts like a wheel, but the forechecker is right on LD’s back. RD calls “Reverse!”\nLD banks it off the end boards, behind the forechecker, into the corner they just left. RD is going there.\nC has to change direction and come back low through the slot.\nOnly throw it when RD has called it. A reverse to nobody is a goal against.'),
  hyPlay('hy-rim','Rim: hard around to the far wall','bk','Rim',['Breakout'],{xF2:[40,14]},[
    [1,'bank','LD',[5,25],[2.5,42.5],[5,61],[15,76],'RW'],[1,'skate','RW',[37,80]],[1,'skate','xF1',[20,16]],[1,'skate','xF2',[29,17]],[1,'skate','C',[33,62]],[1,'skate','LW',[54,24]],[1,'skate','xD2',[62,73]],
    [2,'pass','RW','C'],[2,'skate','C',[50,64]],[2,'skate','xD2',[44,78]],[2,'skate','LW',[72,28]],[2,'back','xD1',[94,34]],
    [3,'carry','C',[82,54]],[3,'skate','LW',[98,28]],[3,'skate','RW',[48,71],[62,73]],[3,'back','xD1',[112,42]]],
    'Two forecheckers are coming hard and there is no clean pass. LD rims it around the boards.\nRW gets to the wall early, back to the glass, and stops the puck with skates and stick.\nC comes right underneath for the short pass before the pinching D gets there.\nCall “Rim!” so nobody mixes it up with “Over”.'),
  hyPlay('hy-middle','Middle: quick up to the center','bk','Middle',['Breakout'],{xF3:[54,56]},[
    [1,'carry','LD',[19,18]],[1,'skate','xF1',[28,14]],[1,'skate','xF2',[44,5]],[1,'skate','C',[27,50],[30,41]],[1,'skate','xF3',[52,64]],
    [2,'pass','LD','C'],[2,'skate','C',[43,34]],
    [3,'carry','C',[72,38]],[3,'skate','LW',[46,13],[74,12]],[3,'skate','RW',[72,68]],[3,'back','xD1',[96,30]],[3,'back','xD2',[96,54]],
    [4,'pass','C','LW'],[4,'skate','LW',[102,12]],[4,'skate','C',[92,42]],[4,'skate','RW',[98,68]]],
    'They have taken both walls away, so the middle is open. C curls low and shows a stick.\nLD passes only if C is clearly open. This pass goes across the front of our own net.\nC catches it moving, head up, then moves it to a winger with speed.'),
  hyPlay('hy-stretch','Stretch: long pass to the far wing','bk','Stretch',['Breakout'],{xF3:[52,60],RD:[21,46],RW:[48,72]},[
    [1,'carry','LD',[21,17]],[1,'skate','xF1',[27,12]],[1,'skate','RW',[72,76],[102,68]],[1,'back','xD2',[104,50]],[1,'skate','C',[42,32]],[1,'skate','LW',[46,4],[60,6]],
    [2,'pass','LD','RW'],[2,'skate','C',[66,38]],[2,'skate','LW',[78,14]],[2,'back','xD1',[104,30]],
    [3,'carry','RW',[128,73],[140,70]],[3,'back','xD2',[146,54]],[3,'skate','C',[104,42]],[3,'skate','LW',[110,18]],[3,'back','xD1',[142,34]]],
    'RW leaves early and gets in behind the forecheck, between the red line and their blue line.\nLD needs time and a clear lane. Firm and flat, on the tape.\nIf RW is covered, tip it deep and chase. RW must be past the red line, or it is icing.\nC and LW go right away so RW is not alone.'),
  hyPlay('hy-setbk','Set breakout: center swings with speed','bkset','Set',['Breakout'],{},[
    [1,'skate','C',[26,20],[15,17]],[1,'carry','LD',[5.5,36]],[1,'skate','xF1',[26,38]],
    [2,'skate','C',[18,9],[36,13]],[2,'pass','LD','C'],[2,'skate','LW',[70,9]],[2,'skate','xF2',[70,18]],[2,'skate','RW',[58,66]],
    [3,'carry','C',[58,32],[76,38]],[3,'skate','RW',[84,60]],[3,'skate','LW',[100,12]],[3,'back','xD1',[112,30]],[3,'back','xD2',[112,56]],[3,'skate','xF3',[72,58]],
    [4,'pass','C','RW'],[4,'skate','RW',[108,68]],[4,'skate','C',[104,42]]],
    'We have time. LD stops behind the net and everyone gets to their spot, then we go together.\nC swings through the corner and takes the pass already at full speed.\nLW pushes their winger back up the wall to open the ice underneath.\nRD in the far corner is the safety pass if C is covered.'),
  hyPlay('hy-chip','Chip past the pinch','bk','Chip',['Breakout'],{xF2:[52,32]},[
    [1,'pass','LD','LW'],[1,'skate','xD1',[56,10]],[1,'skate','C',[28,34],[38,24]],[1,'skate','xF1',[22,17]],
    [2,'bank','LW',[46,1.5],'C'],[2,'skate','C',[64,15]],[2,'skate','xD1',[42,8]],[2,'skate','RW',[70,58]],
    [3,'carry','C',[98,24]],[3,'skate','RW',[104,58]],[3,'skate','LW',[42,15],[68,13]],[3,'back','xD2',[116,42]]],
    'Their D pinches down on LW. There is no time to turn, so do not try.\nLW chips it off the boards into the space the D just left.\nC reads the pinch and skates onto it: that is a 2-on-1 with RW.\nLW’s job is simple: puck past the D, every time.'),

  // ---- neutral zone, with the puck ----
  hyPlay('hy-regroup','Regroup: D to D and up the wall','reg','Regroup',['Regroup','Neutral zone'],{},[
    [1,'pass','LD','RD'],[1,'skate','xF1',[74,44]],[1,'skate','C',[68,58]],[1,'skate','RW',[90,79]],
    [2,'pass','RD','RW'],[2,'skate','xF3',[102,72]],[2,'skate','C',[84,60]],[2,'skate','LW',[92,30]],
    [3,'pass','RW','C'],[3,'skate','C',[104,52]],[3,'skate','LW',[108,26]],
    [4,'carry','C',[144,46]],[4,'skate','RW',[128,76],[148,70]],[4,'skate','LW',[150,22]],[4,'back','xD1',[158,36]],[4,'back','xD2',[158,54]],[4,'skate','RD',[90,54]]],
    'No room at their blue line, so turn it back to the D and come again with speed.\nD to D changes the side before they can slide across.\nC swings low under the puck and is the middle pass when RW gets closed on.\nEveryone stays onside: skate across the line, not over it, until the puck goes in.'),
  hyPlay('hy-hinge','Hinge: D drops back, center up the middle','reg','Hinge',['Regroup','Neutral zone'],{},[
    [1,'back','RD',[46,46]],[1,'skate','xF1',[69,31]],[1,'skate','C',[66,58]],
    [2,'pass','LD','RD'],[2,'skate','C',[60,66]],[2,'skate','LW',[94,24]],[2,'skate','RW',[104,79]],[2,'skate','xF3',[106,72]],[2,'skate','xF2',[96,38]],
    [3,'pass','RD','C'],[3,'skate','C',[80,56]],[3,'skate','LD',[62,20]],
    [4,'carry','C',[118,50]],[4,'back','xD1',[146,34]],[4,'back','xD2',[146,54]],[4,'skate','LW',[112,20]],
    [5,'pass','C','LW'],[5,'skate','LW',[138,18]],[5,'skate','C',[146,42]]],
    'LD is pressured. RD slides back and behind as the safety pass (the hinge), so the forechecker is beaten.\nC swings behind the play and takes the next pass up the middle at speed.\nRW stretches on the wall to pull their winger away and open the lane.\nTwo passes, then go. Do not hold it at the back.'),
  hyPlay('hy-tip','Stretch and tip it in','reg','Tip',['Neutral zone','Dump-in'],{},[
    [1,'carry','LD',[70,25]],[1,'skate','LW',[114,8]],[1,'skate','C',[90,38]],[1,'skate','xF1',[78,30]],
    [2,'pass','LD','LW'],[2,'skate','C',[108,30]],[2,'skate','RW',[102,73]],
    [3,'bank','LW',[150,2.5],[176,7],[186,15]],[3,'skate','C',[150,20]],[3,'skate','RW',[148,56]],[3,'skate','xD1',[158,20]],
    [4,'skate','C',[178,14]],[4,'skate','xD1',[184,19]],[4,'skate','RW',[164,42]],[4,'skate','LW',[146,12]]],
    'Against a team that stands up in the neutral zone. LW gets to their blue line and tips the long pass deep.\nLW has to touch it past the red line, or it is icing.\nC is the one with speed: first on the puck. RW comes to the slot, LW takes the wall.\nWe want their D turning around and skating back.'),
  hyPlay('hy-dump','Dump it cross-corner and chase','rush','Dump',['Neutral zone','Dump-in'],{},[
    [1,'carry','C',[108,33]],[1,'skate','RW',[108,73]],[1,'skate','LW',[106,14]],[1,'skate','xF1',[110,41]],
    [2,'pass','C',[130,44],[183,70]],[2,'skate','RW',[152,76]],[2,'skate','xD2',[166,64]],[2,'skate','LW',[140,24]],
    [3,'skate','RW',[177,74]],[3,'skate','xD2',[183,66]],[3,'skate','LW',[170,54]],[3,'skate','C',[152,42]],[3,'skate','RD',[96,68],[124,62]],[3,'skate','LD',[126,28]]],
    'They have four or five back, so put it behind them. Get over the red line first.\nShoot it to the far corner where RW already has speed. Keep it away from the goalie.\nRW is first in and takes away the D’s time. LW is second, on the loose puck. C stays high.\nA dump-in without a chaser is just giving it away.'),
  hyPlay('hy-chipchase','Beat the D wide: chip and go','rushw','Chip & go',['Neutral zone','Zone entry','Rush'],{},[
    [1,'carry','RW',[114,74]],[1,'back','xD2',[132,66]],[1,'skate','C',[106,46]],[1,'skate','LW',[106,18]],
    [2,'bank','RW',[128,83],'RW'],[2,'skate','RW',[126,63],[140,62],[152,73]],[2,'skate','xD2',[138,77]],[2,'skate','C',[140,48]],[2,'skate','LW',[138,24]],[2,'back','xD1',[156,40]],
    [3,'carry','RW',[172,71]],[3,'skate','C',[177,49]],[3,'back','xD1',[176,43]],[3,'skate','LW',[162,32]],[3,'skate','xD2',[164,62]],
    [4,'pass','RW','LW'],[5,'shot','LW','net']],
    'RW is 1-on-1 against a D who is standing up at the line.\nChip it off the boards past the D, skate around the other side and pick it up again.\nC drives the far post and takes the other D along. LW stays high in the slot for the pass.\nNo chip in the middle of the ice, only along the wall.'),
  hyPlay('hy-drive','Entry: middle drive and the trailer','rushw','Drive',['Zone entry','Rush','Neutral zone'],{},[
    [1,'carry','RW',[118,75]],[1,'skate','C',[112,50]],[1,'skate','LW',[108,16]],[1,'skate','xF1',[118,40]],[1,'skate','xF2',[114,26]],[1,'back','xD1',[146,34]],[1,'back','xD2',[146,58]],[1,'skate','LD',[88,28]],
    [2,'carry','RW',[148,72]],[2,'skate','xF1',[140,52]],[2,'skate','xF2',[146,24]],[2,'skate','C',[150,48],[173,48]],[2,'back','xD1',[174,40]],[2,'back','xD2',[160,62]],[2,'skate','LW',[150,16],[168,22]],[2,'skate','LD',[128,33]],
    [3,'pass','RW','LD'],[3,'skate','LD',[152,42]],
    [4,'shot','LD','net']],
    'RW takes it wide with speed. C drives straight to the net and pushes their D back.\nThat opens the high slot. LD comes late as the fourth attacker and gets the pass.\nLW goes to the far post for the rebound.\nRD stays home. If the pass is not there, RW puts it on net or behind it.'),
  hyPlay('hy-delay','Entry: delay and hit the late D','rushw','Delay',['Zone entry','Rush','Neutral zone'],{},[
    [1,'carry','RW',[118,76]],[1,'skate','C',[112,48]],[1,'skate','LW',[108,16]],[1,'back','xD2',[148,66]],[1,'back','xD1',[148,36]],[1,'skate','RD',[84,61]],
    [2,'carry','RW',[158,77]],[2,'skate','C',[174,46]],[2,'back','xD2',[166,69]],[2,'back','xD1',[173,40]],[2,'skate','LW',[168,24]],[2,'skate','RD',[114,60]],
    [3,'carry','RW',[163,72],[154,68]],[3,'skate','RD',[132,50]],
    [4,'pass','RW','RD'],[4,'skate','RD',[146,46]],[5,'shot','RD','net']],
    'RW drives wide but the D has the angle. Do not force it: turn up toward the wall and away from the D.\nThe turn buys two seconds, and their backcheckers skate past the play.\nRD jumps in late down the middle and shoots.\nC and LW are at the net for the rebound. LD stays back.'),
  // ---- neutral zone, without it ----
  hyPlay('hy-nz122','1-2-2 neutral zone: steer it to the wall','n122','NZ 1-2-2',['Neutral zone','Forecheck','Defense'],{},[
    [1,'carry','xD1',[142,22]],[1,'skate','C',[134,34]],[1,'skate','LW',[108,14]],[1,'skate','RW',[108,48]],[1,'back','LD',[84,22]],[1,'back','RD',[82,46]],
    [2,'pass','xD1','xF2'],[2,'skate','xF2',[112,5]],[2,'skate','LW',[108.5,8]],[2,'skate','C',[121,17]],[2,'skate','LD',[94,12]],[2,'skate','RW',[104,34]],[2,'back','RD',[78,36]],
    [3,'pass','LW','RW'],[3,'skate','RW',[116,38]],
    [4,'carry','RW',[130,36],[146,37]],[4,'skate','C',[134,14],[150,14]],[4,'skate','LW',[140,10]]],
    'C goes at the puck from the inside, so the only way left is up the wall.\nLW waits on that wall and LD steps up behind. RW slides across to take away the middle pass.\nFive blue sweaters in a small area: that is where we win it back.\nRD always stays deep in the middle.'),
  hyPlay('hy-nz131','1-3-1 neutral zone: a wall across the middle','n131','NZ 1-3-1',['Neutral zone','Forecheck','Defense'],{},[
    [1,'carry','xD1',[142,24]],[1,'skate','C',[134,35]],[1,'skate','LD',[104,32]],[1,'skate','RW',[106,60]],
    [2,'pass','xD1','xF2'],[2,'skate','xF2',[113,5]],[2,'skate','LW',[109.5,8]],[2,'skate','LD',[101,20]],[2,'skate','RW',[104,44]],[2,'skate','C',[121,22]],[2,'back','RD',[72,28]],
    [3,'pass','LW','LD'],[4,'pass','LD','RW'],[4,'skate','RW',[118,48]],
    [5,'carry','RW',[130,38],[146,36]],[5,'skate','C',[134,16],[150,14]],[5,'skate','LW',[138,12]]],
    'C picks a side and forces the puck there. LW, LD and RW stand in a line across the middle.\nThe near player steps up, the other two slide toward the puck.\nRD plays alone at the back and gets to every dump-in first, so RD has to skate and move the puck well.\nIt is patient hockey: good with a lead, and it needs a D the team trusts.'),

  // ---- forechecks ----
  hyPlay('hy-fc122','1-2-2: angle and close the wall','fc122','1-2-2',['Forecheck'],{},[
    [1,'skate','F1',[173,26],[179,20]],[1,'carry','xD1',[177,8]],[1,'skate','F2',[154,12]],[1,'skate','F3',[154,46]],[1,'skate','LD',[130,18]],
    [2,'pass','xD1','xF2'],[2,'skate','F2',[158,9]],[2,'skate','F1',[171,16]],[2,'skate','F3',[159,36]],[2,'skate','LD',[142,9]],[2,'skate','RD',[128,48]],
    [3,'pass','F2','F3'],[4,'shot','F3','net']],
    'F1 skates in from the middle of the ice, never straight at the D. That leaves only the wall.\nF2 is waiting on that wall. F3 stays high in the slot and takes away the middle.\nLD can step down when F3 is in place. RD holds the line.\nOne goes in, two read, two stay: the safest forecheck to start with.'),
  hyPlay('hy-fc212','2-1-2: two in hard','fc212','2-1-2',['Forecheck'],{},[
    [1,'skate','F1',[172,24],[179,19]],[1,'skate','F2',[177,56]],[1,'skate','F3',[152,44]],
    [2,'bank','xD1',[195,25],[197.5,42.5],[194,60],'xD2'],[2,'skate','xD2',[186,67]],[2,'skate','F2',[181,63]],[2,'skate','F1',[175,34]],[2,'skate','F3',[156,62]],[2,'skate','RD',[136,72]],
    [3,'pass','xD2','xF3'],[3,'skate','F3',[157,73]],[3,'skate','RD',[146,79]],
    [4,'pass','F3','F1'],[5,'shot','F1','net']],
    'F1 goes at the puck, F2 goes at the pass to the other D. Neither gets time.\nF3 reads it from the high slot and moves to the side the puck goes.\nRD closes the wall because F3 is there to cover.\nStrong against slow D or when we need a goal. If both get beaten it is an odd-man rush, so F3 must stay high.'),
  hyPlay('hy-pinch','2-1-2: D pinches, F3 covers','fc212','Pinch',['Forecheck'],{},[
    [1,'skate','F1',[172,24],[179,19]],[1,'skate','F2',[176,54]],[1,'skate','LD',[142,12]],[1,'skate','F3',[140,32]],
    [2,'bank','xD1',[172,2.5],[158,4]],[2,'skate','xF2',[163,13]],[2,'skate','xD1',[184,23]],[2,'skate','LD',[156,7]],[2,'skate','F3',[131,22]],[2,'skate','F1',[176,22]],
    [3,'bank','LD',[168,2.5],'F1'],[3,'skate','F1',[181,12]],[3,'skate','F2',[177,49]],
    [4,'pass','F1','F2'],[5,'shot','F2','net']],
    'LD sees the puck coming up the wall and gets there first. That is a pinch.\nF3 drops into LD’s spot at the blue line before LD goes. No cover, no pinch.\nLD does not need to make a play: just send it back down the wall to F1.\nCall it: F3 yells “Go!” when the spot is covered.'),
  hyPlay('hy-lock','Left wing lock','fclock','LW lock',['Forecheck','Defense'],{},[
    [1,'skate','F1',[177,12]],[1,'skate','F2',[172,56]],[1,'back','F3',[124,13]],[1,'back','LD',[123,38]],[1,'back','RD',[123,64]],
    [2,'pass','xD1','xF1'],[2,'skate','xF1',[158,40]],[2,'skate','F1',[168,21]],[2,'skate','F2',[164,50]],
    [3,'pass','xF1','xF2'],[3,'skate','xF2',[132,7]],[3,'skate','F3',[131,10.5]],[3,'back','LD',[118,26]],[3,'back','RD',[118,54]],
    [4,'pass','F3',[152,12],[172,6]],[4,'skate','F1',[170,9]],[4,'skate','F2',[166,44]]],
    'Two forwards chase. LW (F3) drops back beside the D as soon as we lose the puck, so three defend the blue line.\nLD slides to the middle, RD takes the far side.\nTheir wingers never get behind us, and the long pass up our left wall is covered.\nWin it, and send it right back in deep.'),
  hyPlay('hy-fcset','Forecheck a set breakout: contain, then trap','fcset','Contain',['Forecheck'],{},[
    [1,'carry','xD1',[192,24],[185,14]],[1,'skate','F1',[177,26],[178,19]],[1,'skate','F2',[156,11]],[1,'skate','F3',[156,46]],[1,'skate','xF1',[168,32]],[1,'skate','LD',[130,18]],
    [2,'pass','xD1','xF2'],[2,'skate','F2',[158.5,8.5]],[2,'skate','F1',[171,17]],[2,'skate','F3',[163,38]],[2,'skate','LD',[142,8]],
    [3,'pass','F2','F3'],[4,'shot','F3','net']],
    'Their D has stopped behind the net. Do not chase in there: you lose the race and open a side.\nF1 waits in front, picks a side and makes the D come out there.\nThe moment the D leaves the net, everyone closes that side: F1 inside, F2 on the wall, F3 in the middle.'),
  hyPlay('hy-fc113','1-1-3: protect the lead','fc113','1-1-3',['Forecheck','Defense'],{},[
    [1,'skate','F1',[178,12.5]],[1,'skate','F2',[148,30]],
    [2,'pass','xD1','xF1'],[2,'skate','xF1',[152,54]],[2,'skate','F2',[147,48]],[2,'skate','F1',[172,21]],[2,'skate','xF3',[140,78]],[2,'back','LD',[108,46]],
    [3,'pass','xF1','xF3'],[3,'skate','xF3',[129,79]],[3,'skate','RD',[125.8,75.5]],[3,'skate','LD',[106,58]],[3,'skate','F3',[110,34]],
    [4,'pass','RD',[150,70],[180,71]],[4,'skate','F1',[172,62]],[4,'skate','F2',[146,58],[156,66]]],
    'Late in the game with a lead. F1 puts on a little pressure, F2 stays in the middle.\nF3, LD and RD stand across the blue line and nobody gets behind them.\nThey have to make three good passes to get through.\nThe near one steps up, the other two slide over. Then the puck goes deep, not across the middle.'),

  // ---- defensive zone ----
  hyPlay('hy-dzlow','Low coverage: first man, second man','dz','D-zone',['Defensive zone','Defense'],{},[
    [1,'carry','xF1',[20,7]],[1,'skate','LD',[18,13]],[1,'skate','C',[23.5,9.5]],[1,'skate','RD',[18,47]],[1,'skate','RW',[34,44]],[1,'skate','LW',[50,14]],[1,'skate','xF2',[29,30]],
    [2,'pass','C','LW'],[2,'skate','RW',[52,46]],
    [3,'carry','LW',[84,14]],[3,'skate','RW',[86,46]],[3,'skate','C',[56,24]],[3,'back','xD1',[104,24]],[3,'back','xD2',[96,58]]],
    'Everyone has a job. LD is first and takes the body and the space. C is second and takes the puck.\nRD never leaves the net front. RW drops into the slot. LW covers the point on the puck side.\nStay between your player and our net, stick on the ice.\nWhen C gets it, LW is the first pass out.','full'),
  hyPlay('hy-dzhouse','Collapse: protect the house','dz','House',['Defensive zone','Defense'],{},[
    [1,'pass','xF1','xD1'],[1,'skate','LW',[56,21]],[1,'skate','LD',[18,35]],[1,'skate','C',[33,36]],[1,'skate','RW',[38,46]],
    [2,'pass','xD1','xD2'],[2,'skate','LW',[43,36]],[2,'skate','RW',[56,58]],[2,'skate','C',[29,40]],[2,'skate','xF1',[18,28]],
    [3,'shot','xD2','ourNet'],[3,'skate','RD',[19,49.5]],[3,'skate','LD',[18,34]]],
    'The house is the area from the posts out to the dots and up to the top of the circles. Most goals come from there.\nGive them the outside. All five stay inside and face the puck.\nThe wingers go out to the points in the shooting lane, one at a time.\nLow three: find a stick, tie it up, clear the rebound to the corner.'),
  hyPlay('hy-dzman','Man-to-man: stay with yours','dz','Man',['Defensive zone','Defense'],{},[
    [1,'carry','xF1',[32,7]],[1,'skate','LD',[31,13]],[1,'skate','xF2',[20,35],[11,26]],[1,'skate','C',[18,27]],[1,'skate','xD1',[56,22]],[1,'skate','LW',[50,25]],
    [2,'pass','xF1','xF2'],[2,'skate','xF2',[13,16]],[2,'skate','xF1',[34,26]],[2,'skate','LD',[28,28]],[2,'skate','C',[18,20]],[2,'skate','xD1',[48,10]],[2,'skate','LW',[43,14]],
    [3,'skate','xF3',[30,48]],[3,'skate','RD',[25,46]],[3,'skate','xD2',[56,50]],[3,'skate','RW',[48,48]],[3,'carry','xF2',[10,28]],[3,'skate','C',[14.5,27]]],
    'Everybody has one player and goes where they go. No passing them off.\nStay goal side: between your player and the net, close enough to touch.\nWatch the player, not the puck. Two on the puck means somebody is open.\nIt takes good skating, so it suits teams that can keep up all shift.'),
  hyPlay('hy-dzswitch','Cover the cycle: switch, don’t chase','dz','Switch',['Defensive zone','Defense'],{},[
    [1,'carry','xF1',[34,7]],[1,'skate','LD',[20,20],[31,14]],[1,'skate','xF2',[20,35],[12,25]],[1,'skate','C',[19,26]],
    [2,'bank','xF1',[23,2.5],'xF2'],[2,'skate','xF2',[13,13]],[2,'skate','C',[16.5,15.5]],[2,'skate','LD',[24,30]],[2,'skate','xF1',[34,30]],[2,'skate','LW',[42,20]],
    [3,'pass','C','LD'],[4,'pass','LD','LW'],[4,'skate','LW',[50,8]],[4,'skate','C',[34,16]]],
    'They cycle: one carries up the wall and drops it back down to the next.\nDo not both follow. C and LD call “Switch!”: C takes the new puck carrier, LD drops to the slot and picks up the first one.\nNow nobody is chasing from behind.\nThe low two talk the whole time.'),
  hyPlay('hy-dzload','Strong-side overload: lock the wall','dz','Overload D',['Defensive zone','Defense'],{},[
    [1,'carry','xF1',[17,9]],[1,'skate','LD',[17,15]],[1,'skate','C',[26,16]],[1,'skate','LW',[39,8]],[1,'skate','RW',[34,38]],
    [2,'bank','xF1',[27,2.5],'LW'],[2,'skate','C',[36,24]],
    [3,'pass','LW','C'],[3,'skate','C',[52,24]],[3,'skate','RW',[54,46]],
    [4,'carry','C',[84,28]],[4,'skate','RW',[86,54]],[4,'back','xD1',[106,28]],[4,'back','xD2',[104,56]]],
    'Four of us on the puck side, so they are outnumbered in the corner.\nLW comes down the wall and is there when they try to throw it up the boards.\nRW leaves the far point and guards the slot. RD stays at the net.\nThe risk is a quick pass to the far side, so RW keeps looking over the shoulder.','full'),
  hyPlay('hy-dz3on2','Backcheck: turn a 3-on-2 into a 3-on-3','dz','Backcheck',['Defensive zone','Defense','Rush'],{LD:[84,32],RD:[84,54],C:[128,43],LW:[136,18],RW:[136,68],xF1:[110,42],xF2:[110,14],xF3:[110,71],xD1:[132,30],xD2:[132,56],puck:[107.6,42]},[
    [1,'carry','xF1',[82,42]],[1,'skate','xF2',[84,12]],[1,'skate','xF3',[84,72]],[1,'back','LD',[62,34]],[1,'back','RD',[62,52]],[1,'skate','C',[90,46]],[1,'skate','LW',[104,22]],[1,'skate','RW',[104,64]],
    [2,'pass','xF1','xF2'],[2,'skate','xF2',[64,12]],[2,'skate','C',[70,42]],[2,'back','LD',[48,24]],[2,'back','RD',[44,46]],[2,'skate','xF1',[66,46]],[2,'skate','xF3',[62,68]],[2,'skate','RW',[78,62]],
    [3,'carry','xF2',[42,11]],[3,'back','LD',[33,18]],[3,'back','RD',[26,46]],[3,'skate','C',[37,40]],[3,'skate','xF1',[42,44]],[3,'skate','xF3',[36,64]],[3,'skate','RW',[42,60]]],
    'C skates hard back through the middle, not to the puck, and picks up the open player.\nLD and RD hold the middle and keep a stick’s length of gap, so the rush is pushed outside.\nOnce C is back, LD can step to the puck. RD keeps the net front.\nFirst three strides decide it. Come back inside the dots.','full'),
  hyPlay('hy-dz2on1','Defend a 2-on-1','dz','2-on-1',['Defensive zone','Defense','Rush'],{LD:[64,41],RD:[96,58],C:[108,44],LW:[116,20],RW:[118,66],xF1:[86,22],xF2:[86,60],xF3:[122,40],xD1:[130,28],xD2:[130,56],puck:[83.6,22]},[
    [1,'carry','xF1',[56,23]],[1,'skate','xF2',[56,58]],[1,'back','LD',[38,40]],[1,'skate','RD',[70,56]],[1,'skate','C',[80,46]],
    [2,'carry','xF1',[36,28]],[2,'skate','xF2',[32,54]],[2,'back','LD',[24,40]],[2,'skate','RD',[46,53]],[2,'skate','C',[54,44]],
    [3,'shot','xF1','ourNet'],[3,'skate','RD',[33,49]],[3,'skate','LD',[19,46]]],
    'The goalie takes the shooter, the D takes away the pass.\nLD stays in the middle, stick in the passing lane, skating backward at their speed.\nDo not lunge at the puck. Make them shoot from the outside.\nRD comes back hard to the player without the puck. After the shot, everyone finds a stick.','full'),

  // ---- offensive zone ----
  hyPlay('hy-cycle','Cycle low and roll to the slot','oz','Cycle',['Offensive zone'],{xD1:[178,17]},[
    [1,'carry','LW',[156,6]],[1,'skate','xD1',[159,13]],[1,'skate','C',[176,19],[182,14]],
    [2,'bank','LW',[168,2.5],'C'],[2,'skate','C',[184,13]],[2,'skate','LW',[158,24]],[2,'skate','xF1',[179,28]],[2,'skate','xD1',[166,18]],
    [3,'pass','C','LW'],[3,'skate','LW',[164,32]],[3,'skate','RW',[181,46]],[3,'skate','xF2',[150,36]],
    [4,'shot','LW','net']],
    'LW carries up the wall and brings the D along, then leaves the puck behind off the boards.\nC comes in underneath and picks it up. Now they have to switch, and that is when somebody is open.\nLW rolls to the slot for the pass and shot. RW stays at the net.\nShort passes along the wall, always moving.'),
  hyPlay('hy-lowhigh','Low to high, D to D, shot with a screen','oz','Low-high',['Offensive zone'],{},[
    [1,'pass','LW','LD'],[1,'skate','xF2',[138,22]],[1,'skate','C',[174,38]],
    [2,'pass','LD','RD'],[2,'skate','xF3',[141,55]],[2,'skate','RD',[131,44]],[2,'skate','RW',[182,46]],[2,'skate','LW',[172,20]],
    [3,'shot','RD','net'],[3,'skate','C',[178,40]],[3,'skate','LW',[180,34]]],
    'When nothing is open down low, send it up to the point.\nD to D makes the goalie and the shot blockers move. RD slides to the middle and shoots right away.\nLow and on net: C tips it, RW stands in the goalie’s eyes, LW hunts the rebound.\nIf the lane is blocked, put it behind the net and start again.'),
  hyPlay('hy-office','From behind the net','oz','Office',['Offensive zone'],{RW:[177,58],xD1:[180,18]},[
    [1,'carry','LW',[190,19],[195,34]],[1,'skate','xD1',[185,30]],[1,'skate','C',[164,28]],[1,'skate','xD2',[181,43]],
    [2,'pass','LW','C'],[2,'skate','C',[172,34]],[2,'skate','RW',[180,54]],[2,'skate','xF1',[163,42]],
    [3,'shot','C','net'],[3,'skate','RW',[183,49]]],
    'LW takes it behind the net. Their D have to turn around, and the goalie loses sight of the slot.\nC waits high, then steps into the open ice as LW looks up. Shoot in one motion.\nRW is at the far post for the pass or the rebound.\nKeep the net between you and the D.'),
  hyPlay('hy-activate','D slides down, forward covers','oz','Activate',['Offensive zone'],{},[
    [1,'carry','LW',[152,6]],[1,'skate','xD1',[158,14]],[1,'skate','LD',[138,23],[152,28]],[1,'skate','C',[150,41],[136,32]],[1,'skate','xF2',[146,20]],
    [2,'pass','LW','C'],[2,'skate','C',[131,24]],[2,'skate','LD',[168,27]],
    [3,'pass','C','RD'],[3,'skate','RD',[131,50]],[3,'skate','xF3',[142,44]],[3,'skate','xF2',[143,30]],[3,'skate','LD',[178,30]],
    [4,'pass','RD',[164,64],[181,60],'RW'],[4,'skate','RW',[183,55]],[5,'shot','RW','net'],[5,'skate','LD',[183,35]]],
    'LD skates down the middle without the puck. C sees it and goes to LD’s place at the point.\nTheir wingers have to decide who to follow, and somebody is late.\nMove it across the top. RD puts it low to the far side for RW, and LD is at the near post.\nThere are always two players at the blue line.'),

  // ---- power play ----
  hyPlay('hy-pp131','1-3-1: cross-seam one-timer','p131','PP Seam',['Power play','5 on 4'],{},[
    [1,'carry','LW',[166,14]],[1,'skate','xF1',[158,19]],[1,'skate','xD1',[175,24]],[1,'skate','xF2',[152,38]],[1,'skate','xD2',[178,40]],[1,'skate','C',[157,49]],[1,'skate','RW',[163,69]],
    [2,'onetimer','LW','RW'],[2,'skate','F1',[183,46]]],
    'LW walks down off the wall and looks like a shooter. The whole box leans over.\nThe pass goes through the seam, across the middle, to RW for a one-timer.\nRW’s stick is back before the puck comes. The goalie has to go post to post.\nIf the seam is closed, the bumper (C) or the top (LD) is open.'),
  hyPlay('hy-pp131low','1-3-1: low play to the bumper','p131','PP Low',['Power play','5 on 4'],{F1:[185.5,22]},[
    [1,'pass','LW','F1'],[1,'skate','xD1',[181,18]],[1,'skate','xD2',[178,50]],[1,'skate','xF1',[156,26]],
    [2,'skate','C',[166,39]],[2,'onetimer','F1','C'],[2,'skate','RW',[174,60]]],
    'F1 starts on the goal line beside the net instead of in front.\nOne pass down low and their D has to turn away from the middle.\nC (the bumper) slides into the open spot and shoots it first time.\nRW comes down the far side for the rebound.'),
  hyPlay('hy-pp131top','1-3-1: around the top and shoot','p131','PP Top',['Power play','5 on 4'],{},[
    [1,'pass','LW','LD'],[1,'skate','xF1',[146,38]],[1,'skate','xF2',[154,48]],
    [2,'pass','LD','RW'],[2,'skate','xF2',[157,61]],[2,'skate','RW',[160,71]],[2,'skate','xD2',[173,57]],[2,'skate','xD1',[179,41]],[2,'skate','xF1',[152,46]],
    [3,'shot','RW','net'],[3,'skate','F1',[183,46]],[3,'skate','C',[174,46]]],
    'The simplest look out of the 1-3-1: wall, top, far side, shot. Two quick passes.\nMove the puck faster than the box can move. Catch it ready to shoot.\nF1 is in the goalie’s eyes, C goes to the rebound.\nLD stays at the top as the safety.'),
  hyPlay('hy-ppumb','Umbrella: top to the flank one-timer','pumb','PP Umb',['Power play','5 on 4'],{},[
    [1,'pass','LW','LD'],[1,'skate','xF1',[146,38]],
    [2,'carry','LD',[138,35]],[2,'skate','xF2',[148,45]],[2,'skate','xD2',[177,46]],[2,'skate','RW',[152,68]],
    [3,'onetimer','LD','RW'],[3,'skate','C',[179,38]],[3,'skate','F1',[182,49]]],
    'Three shooters up top, two at the net.\nLD walks to the middle and makes both high killers step in. That opens RW.\nRW one-times it. Two in front: one screens, one goes for the rebound.\nGood for a team with big shots from the outside.'),
  hyPlay('hy-ppover','Overload: back-door D','povr','PP Back door',['Power play','5 on 4'],{},[
    [1,'pass','LW','C'],[1,'skate','xD1',[180,19]],[1,'skate','xF1',[158,18]],
    [2,'pass','C','LW'],[2,'skate','LW',[160,10]],[2,'skate','xF2',[158,36]],[2,'skate','RD',[150,64]],
    [3,'pass','LW','RD'],[3,'skate','RD',[173,58]],[3,'skate','F1',[176,36]],[3,'skate','xD2',[178,43]],
    [4,'shot','RD','net']],
    'Three on one side play catch and pull all four killers over.\nRD is all alone on the far side. When they all look at the puck, RD slides in to the back door.\nLW puts it across, flat and hard.\nLD stays high in case it gets picked off. If RD is covered, the slot (F1) is open.'),
  hyPlay('hy-ppspread','First power play: 2-1-2 spread','pspr','PP Spread',['Power play','5 on 4'],{},[
    [1,'pass','LW','LD'],[1,'skate','xF1',[144,29]],
    [2,'pass','LD','RD'],[2,'skate','xF2',[146,58]],[2,'skate','RD',[137,51]],[2,'skate','xD1',[176,34]],
    [3,'shot','RD','net'],[3,'skate','C',[181,44]],[3,'skate','LW',[177,30]],[3,'skate','RW',[177,58]]],
    'Easy to learn: two at the points, two on the sides, one in front.\nSpread out and make four players cover the whole zone.\nThree passes at most, then shoot. C screens, the sides go to the net.\nEvery pass goes to a stick on the ice. No skating with it through the middle.'),
  hyPlay('hy-pp53','5 on 3: low, then the slot','p53','5v3',['Power play','5 on 3'],{},[
    [1,'pass','LD','RD'],[1,'skate','xF1',[152,50]],
    [2,'pass','RD','RW'],[2,'skate','xD2',[177,58]],[2,'skate','xD1',[181,36]],[2,'skate','xF1',[154,55]],
    [3,'onetimer','RW','C'],[3,'skate','LW',[182,33]]],
    'Two up top, two down low, one in the middle. Three killers cannot cover five.\nTake your time and make them move. Each pass pulls one of them out of the triangle.\nWhen the low D goes to RW, C is open in the slot. LW has the far post.\nTwo minutes of shots from the outside is what they want. Get it inside.'),
  hyPlay('hy-ppdrop','Power-play breakout: the drop pass','pbk','PP Drop',['Power play','Breakout','Zone entry','5 on 4'],{},[
    [1,'carry','LD',[72,42]],[1,'skate','C',[46,54]],[1,'skate','F1',[52,28]],[1,'skate','LW',[119,6]],[1,'skate','RW',[119,79]],[1,'back','xF1',[96,36]],[1,'back','xF2',[104,50]],
    [2,'pass','LD','C'],[2,'skate','C',[60,54]],[2,'skate','LD',[92,38]],
    [3,'carry','C',[114,58]],[3,'skate','F1',[106,28]],[3,'back','xF2',[126,54]],[3,'back','xF1',[122,38]],[3,'skate','LD',[96,37]],
    [4,'pass','C','RW'],[5,'carry','RW',[152,74]],[5,'skate','C',[146,46]],[5,'skate','LW',[150,12]],[5,'skate','F1',[142,30]],[5,'back','xD2',[164,60]],[5,'back','xD1',[168,38]],[5,'back','xF2',[150,56]]],
    'LD skates it up and backs the killers off, then leaves it for C coming behind at full speed.\nLW and RW wait wide at their blue line, onside, and stretch the killers.\nC reads it: carry it in the middle, or give it to the wall.\nDrop it straight back and soft, never sideways. Set up when everyone is in.'),

  // ---- penalty kill ----
  hyPlay('hy-pkbox','Box: shift together','kb','PK Box',['Penalty kill','4 on 5'],{},[
    [1,'pass','xF1','xD1'],[1,'skate','F1',[52,33]],[1,'skate','F2',[48,52]],[1,'skate','LD',[26,33]],[1,'skate','RD',[23,51]],
    [2,'pass','xD1','xF3'],[2,'skate','F2',[47,66]],[2,'skate','F1',[48,42]],[2,'skate','RD',[28,61]],[2,'skate','LD',[21,43]],
    [3,'shot','xF3','ourNet'],[3,'skate','LD',[19.5,44.5]],[3,'skate','RD',[30,63]]],
    'Four corners of a box that slides with the puck. Keep it tight, sticks on the ice and in the lanes.\nThe near forward goes out to the puck, the other comes to the middle.\nThe far D always has the net front.\nLet them pass around the outside. Nothing goes through the box.'),
  hyPlay('hy-pkdia','Diamond: against a 1-3-1','kd','PK Diamond',['Penalty kill','4 on 5'],{},[
    [1,'pass','xF1','xD1'],[1,'skate','F1',[57,41]],[1,'skate','F2',[41,25]],[1,'skate','RD',[39,57]],[1,'skate','LD',[21,43]],
    [2,'pass','xD1','xF3'],[2,'skate','RD',[41,67]],[2,'skate','F1',[52,48]],[2,'skate','F2',[38,37]],[2,'skate','LD',[21,45]],
    [3,'pass','xF3','xD1'],[3,'skate','F1',[57,43]],[3,'skate','RD',[39,60]],[3,'skate','F2',[40,28]]],
    'One high, one on each side, one at the net. Everybody has somebody in their 1-3-1.\nF1 has the player at the top. F2 and RD have the shooters on the sides.\nThe far side squeezes in to take the middle player (the bumper).\nLD is alone at the net, so nobody gets caught low.'),
  hyPlay('hy-pkwedge','Wedge plus one','kw','PK Wedge',['Penalty kill','4 on 5'],{},[
    [1,'pass','xF1','xD1'],[1,'skate','F1',[57,37]],[1,'skate','F2',[43,46]],[1,'skate','LD',[26,34]],[1,'skate','RD',[23,51]],
    [2,'pass','xD1','xF3'],[2,'skate','F2',[46,66]],[2,'skate','F1',[42,46]],[2,'skate','RD',[27,56]],[2,'skate','LD',[22,42]],
    [3,'carry','xF3',[34,69]],[3,'skate','F2',[38,63]],[3,'skate','RD',[26,55]],[3,'skate','F1',[38,46]]],
    'Three stay in a tight triangle (the wedge) in front of the net. One chases the puck up high.\nWhen the puck goes to the far side, F2 goes out and F1 drops into the wedge. They trade jobs.\nIt closes the seam pass and the bumper, and gives up shots from far out.\nThe chaser works hard, so change often.'),
  hyPlay('hy-pk53','3 on 5: the triangle','k3','PK 3v5',['Penalty kill','3 on 5'],{},[
    [1,'pass','xD1','xD2'],[1,'skate','F1',[47,47]],[1,'skate','LD',[25,34]],[1,'skate','RD',[25,52]],
    [2,'pass','xD2','xF3'],[2,'skate','RD',[23,59]],[2,'skate','LD',[21,43]],[2,'skate','F1',[38,46]],
    [3,'pass','xF3','xD2'],[3,'skate','F1',[45,48]],[3,'skate','RD',[24,51]],[3,'skate','LD',[25,36]]],
    'One forward high, two D low, all inside the dots. Small and tight.\nTake away the slot and the back door. Give them the long shot and let the goalie see it.\nTurn as one: when the near D goes out, the other covers the net and F1 drops to the slot.\nNobody goes down to block early.'),
  hyPlay('hy-pkclear','Win it and clear it','kclr','PK Clear',['Penalty kill','4 on 5','Breakout'],{},[
    [1,'carry','LD',[20,7]],[1,'skate','xF1',[24,13]],[1,'skate','F1',[52,10]],
    [2,'bank','LD',[60,2.5],[120,3],[166,12]],[2,'skate','F1',[96,16]],
    [3,'skate','F1',[150,22]],[3,'skate','F2',[70,40]],[3,'skate','xD1',[118,30]],[3,'skate','xD2',[116,52]]],
    'First touch on the wall: get it out. High off the glass, all the way down.\nOut means past the blue line. Half a clear is a shot against.\nF1 chases to make them go back for it, and everyone else changes.\n14U and younger (girls 14U and younger too): icing still counts when short-handed. Chip it past the blue line and skate, or carry it over the red line first.'),
  hyPlay('hy-pkfc','Kill it up ice: steer the entry','kfc','PK Steer',['Penalty kill','Forecheck','4 on 5'],{},[
    [1,'carry','xD1',[146,36]],[1,'skate','xF1',[150,56]],[1,'back','F1',[134,45]],[1,'back','F2',[106,32]],[1,'back','LD',[86,20]],[1,'back','RD',[84,50]],
    [2,'pass','xD1','xF2'],[2,'skate','xF2',[106,6]],[2,'skate','F2',[103,8.8]],[2,'skate','LD',[88,12]],[2,'skate','F1',[116,28]],[2,'back','RD',[76,34]],
    [3,'pass','F2',[130,14],[170,8],[186,16]],[3,'skate','F1',[136,24]]],
    'The best kill never lets them set up. F1 skates backward in the middle and shows them the wall.\nF2 and LD close that wall at our blue line. RD stays in the middle behind them.\nStand up at the line. Make them dump it, or take it away.\nWin it past the red line and shoot it deep.'),

  // ---- faceoffs ----
  hyPlay('hy-foback','O-zone win: D to D and shoot','foo','O Back',['Faceoff','Offensive zone'],{},[
    [1,'pass',[169,64.5],'RD'],[1,'skate','LW',[170,41],[180,45]],[1,'skate','xW2',[167,74],[155,73]],[1,'skate','LD',[138,42]],
    [2,'pass','RD','LD'],[2,'skate','C',[175,55]],[2,'skate','RW',[172,68]],[2,'skate','xW1',[152,49]],
    [3,'shot','LD','net'],[3,'skate','LW',[182,46]],[3,'skate','C',[179,51]]],
    'C wins it straight back to RD. Tell everyone the play before you go in the circle.\nRD goes across to LD right away, before their wingers get out.\nLW goes to the front of the net for the screen, C and RW to the rebound.\nIf we lose it, RW is first in on the puck.'),
  hyPlay('hy-fowing','O-zone win: wing steps in and shoots','foo','O Wing',['Faceoff','Offensive zone'],{},[
    [1,'skate','LW',[158,55]],[1,'pass',[169,64.5],'LW'],[1,'skate','RW',[174,72]],[1,'skate','xW1',[165,51]],
    [2,'shot','LW','net'],[2,'skate','C',[176,56]],[2,'skate','RW',[180,60]]],
    'LW starts on the hash marks and drops in behind C as the puck comes down.\nC pulls it back softly, only a stick length or two. LW shoots in stride.\nC boxes out the other center after the draw.\nThe shot is off in about a second, so the goalie is still moving.'),
  hyPlay('hy-foshot','O-zone: shoot off the draw','foo','O Shot',['Faceoff','Offensive zone'],{},[
    [1,'shot',[169,64.5],'net'],[1,'skate','LW',[170,41],[179,47]],[1,'skate','RW',[178,65]],
    [2,'skate','LW',[183,46]],[2,'skate','C',[177,56]],[2,'skate','RD',[146,66]]],
    'C does not draw it back. As it drops, turn the blade and shoot it straight at the net.\nLW drives to the crease for the rebound. RW comes in behind.\nBest when their goalie is slow to set, or with a few seconds left.\nTry it once a game, so the other center cannot cheat on the next one.'),
  hyPlay('hy-fopp','Power-play draw into the 1-3-1','fopp','PP Draw',['Faceoff','Power play','5 on 4'],{},[
    [1,'pass',[169,64.5],'LD'],[1,'skate','RW',[158,76]],[1,'skate','LW',[158,56],[150,40]],[1,'skate','xC',[169,58],[158,60]],[1,'skate','F1',[158,14]],
    [2,'pass','LD','RW'],[2,'skate','LD',[136,46]],[2,'skate','C',[181,46]],[2,'skate','LW',[162,42]],[2,'skate','xW1',[153,44]],[2,'skate','xD1',[179,38]],[2,'skate','xD2',[174,62]],
    [3,'carry','RW',[163,71]],[3,'skate','F1',[163,16]]],
    'Winning the draw saves twenty seconds of the power play.\nC wins it back to LD, and everyone goes to a spot in the 1-3-1: RW and F1 on the walls, LW in the middle, C at the net.\nPut it on RW’s wall and we are set.\nRW helps on the wall if the draw is tied up: we have one more player than they do.'),
  hyPlay('hy-fodover','D-zone win: over behind the net','fod','D Over',['Faceoff','Defensive zone','Breakout'],{},[
    [1,'pass',[31,64.5],'RD'],[1,'skate','RD',[14,70]],[1,'skate','LD',[5,49],[4.5,36],[12,25]],[1,'skate','LW',[34,24]],[1,'skate','xW2',[24,75]],
    [2,'bank','RD',[5,58],[4,42.5],'LD'],[2,'skate','LD',[13,18]],[2,'skate','LW',[38,6]],[2,'skate','C',[27,44]],
    [3,'pass','LD','LW'],[3,'skate','C',[46,24]],[3,'skate','RW',[54,60]],[3,'skate','xD1',[70,36]],
    [4,'carry','LW',[72,9]],[4,'skate','C',[76,28]],[4,'skate','RW',[82,54]]],
    'C wins it back to RD, who sends it behind the net to the far side.\nTheir forwards are all on the draw side, so LD has time.\nLW leaves the hash marks at the drop and is on the far wall for the pass.\nRW steps in front of their winger for a second. In the way is fine, holding is not.'),
  hyPlay('hy-fodup','D-zone win: quick up the wall','fod','D Up',['Faceoff','Defensive zone','Breakout'],{},[
    [1,'pass',[31,64.5],'RD'],[1,'skate','RD',[15,71]],[1,'skate','xW2',[33,74],[24,74]],[1,'skate','RW',[42,81]],[1,'skate','C',[33,57]],
    [2,'pass','RD',[24,82],'RW'],[2,'skate','RW',[48,81]],[2,'skate','C',[48,66]],[2,'skate','xD2',[56,78]],
    [3,'pass','RW','C'],[3,'skate','C',[66,62]],[3,'skate','LW',[36,40],[62,34]],
    [4,'carry','C',[92,54]],[4,'skate','LW',[92,26]],[4,'back','xD1',[104,42]]],
    'RD picks up the win and goes straight up the wall to RW. Quick and hard.\nRW lets the other winger go by, then gets open on the boards.\nC comes out of the circle underneath RW for the short pass inside.\nIf their D pinches, RW chips it past.','full'),
  hyPlay('hy-fodlost','D-zone loss: who has whom','fod','D Lost',['Faceoff','Defensive zone','Defense'],{},[
    [1,'pass',[31,64.5],'xD2'],[1,'skate','RW',[33,74],[46,73]],[1,'skate','LW',[34,40],[43,46]],[1,'skate','xW1',[29,54],[22,52]],[1,'skate','LD',[18,48]],
    [2,'pass','xD2','xD1'],[2,'skate','LW',[53,49]],[2,'skate','RW',[44,60]],[2,'skate','xC',[26,56]],[2,'skate','C',[21.5,58]],
    [3,'shot','xD1','ourNet'],[3,'skate','RD',[16,50]]],
    'Plan for the loss too. Everyone knows their player before the puck drops.\nRW goes out to the point on the wall, LW through the middle to the other point.\nC stays with their center. LD and RD take the two wingers, sticks tied up.\nGet in the shooting lane and stay on your feet.'),
  hyPlay('hy-fodpk','Penalty-kill draw: win it and clear it','fodpk','PK Draw',['Faceoff','Penalty kill','4 on 5'],{},[
    [1,'pass',[31,64.5],'RD'],[1,'skate','RD',[15,72]],[1,'skate','xW2',[24,78]],[1,'skate','F2',[33,54],[45,55]],[1,'skate','LD',[17,49]],
    [2,'bank','RD',[24,82.3],[70,82.5],[130,82]],[2,'skate','F2',[82,68]],[2,'skate','C',[34,56]]],
    'They have an extra player on the wall, so RD has to be quick.\nWin it to the corner, then one hard clear up the boards and out.\nF2 leaves early and goes after it. If C gets tied up, LD helps on the loose puck.\n14U and younger: icing still counts when short-handed. Chip it out softly to F2 instead.','full'),
  hyPlay('hy-foncenter','Center ice: win it, D to D, up the wall','fon','N Back',['Faceoff','Neutral zone'],{},[
    [1,'pass',[100,42.5],'LD'],[1,'skate','xW1',[98,32],[89,30]],[1,'skate','RW',[88,77]],
    [2,'pass','LD','RD'],[2,'skate','C',[84,60]],[2,'skate','LW',[106,18]],[2,'skate','RW',[96,79]],[2,'skate','xC',[92,50]],
    [3,'pass','RD','RW'],[3,'skate','RW',[108,79]],[3,'skate','C',[100,60]],[3,'skate','xW2',[104,71]],
    [4,'carry','RW',[142,75]],[4,'skate','C',[146,50]],[4,'skate','LW',[146,18]],[4,'back','xD1',[158,36]],[4,'back','xD2',[156,62]]],
    'The safe start to a period. C wins it back to LD and we keep it.\nD to D changes sides and beats their first forward.\nRW comes back a little, then goes. C is right inside for help.\nIf it is crowded at their line, get it deep and chase.'),
  hyPlay('hy-fonpush','Center ice: push it ahead and go','fon','N Push',['Faceoff','Neutral zone','Rush'],{},[
    [1,'pass',[100,42.5],'RW'],[1,'skate','RW',[104,53],[113,46]],[1,'skate','LW',[104,16],[112,18]],[1,'skate','xD2',[126,52]],
    [2,'carry','RW',[132,40],[152,34]],[2,'skate','C',[108,51],[144,54]],[2,'skate','LW',[146,18]],[2,'back','xD1',[162,34]],[2,'back','xD2',[158,48]],
    [3,'carry','RW',[166,28]],[3,'skate','C',[176,50]],[3,'skate','xD1',[172,33]],[4,'pass','RW','C'],[5,'shot','C','net']],
    'A surprise. C knocks it forward between the other center’s skates.\nRW cuts inside, picks it up at full speed and goes at the D.\nLW stays wide to spread them out, C follows to the net.\nLD and RD stay back in case it does not work.'),
  hyPlay('hy-foblue','Outside their blue line: win it and dump it','fob','N Dump',['Faceoff','Neutral zone','Dump-in'],{},[
    [1,'pass',[120,64.5],'RD'],[1,'skate','RD',[103,70]],[1,'skate','RW',[121,76]],
    [2,'bank','RD',[140,82.5],[172,80],[186,68]],[2,'skate','RW',[158,76]],[2,'skate','LW',[124,40],[150,46]],[2,'skate','xD2',[166,72]],
    [3,'skate','RW',[178,71]],[3,'skate','xD2',[184,63]],[3,'skate','LW',[172,48]],[3,'skate','C',[122,57],[154,58]],[3,'skate','RD',[116,72],[128,66]],[3,'skate','LD',[128,34]]],
    'Win it back to RD, who puts it deep off the boards right away.\nRD must be past the red line, or it is icing.\nRW is first in, LW second, C stays high: we are already in our forecheck.\nWingers wait for the puck to cross the line, then go.'),

  // ---- extra skater ----
  hyPlay('hy-65draw','6 on 5: win the draw, one-timer','x65','6v5 Draw',['6 on 5','Faceoff'],{},[
    [1,'pass',[169,64.5],'RD'],[1,'skate','LW',[170,41],[180,45]],[1,'skate','xW2',[167,74],[155,73]],[1,'skate','F1',[159,29]],[1,'skate','LD',[143,38]],
    [2,'pass','RD','LD'],[2,'skate','xW1',[153,46]],[2,'skate','C',[176,54]],[2,'skate','RW',[173,68]],
    [3,'onetimer','LD','F1'],[3,'skate','LW',[182,46]],[3,'skate','C',[180,50]]],
    'Goalie out, six skaters, last minute. Use your timeout and set this up.\nWin it back, go across the top, then to F1 alone on the far side for the shot.\nThree at the net: screen, tip and rebound.\nLD and RD stay at the line and keep it in. A bad pass there is an empty-net goal.'),
  hyPlay('hy-56def','5 on 6: protect the lead','x56','5v6 Def',['5 on 6','Defensive zone','Defense'],{},[
    [1,'pass','xF1','xD1'],[1,'skate','LW',[56,25]],[1,'skate','C',[31,32]],[1,'skate','LD',[21,31]],
    [2,'pass','xD1','xD2'],[2,'skate','RW',[56,56]],[2,'skate','LW',[45,37]],[2,'skate','C',[32,38]],[2,'skate','xF2',[20,27]],
    [3,'shot','xD2','ourNet'],[3,'skate','RD',[17,49]],[3,'skate','LD',[18,33]]],
    'Their goalie is out and they have an extra skater. Do not chase it: stay in the house.\nC takes the player in the high slot. LD and RD tie up the two at the net.\nOnly the near winger goes out to the point, in the lane.\nFirst puck you get: off the glass and out. Shoot at the empty net only once you are past the red line.')];

/* ================= playbooks by age ================= */
// One tap adds a whole set. How much and when follows USA Hockey's age guides (Skill Progression
// Manual): no systems at 8U, basic positions and coverage at 10U, forechecks, faceoffs, entries and
// first power-play and man-short ideas at 12U, different systems from 14U.
export const HY_BOOKS=[
  {id:'10u',name:'10U',note:'Three breakouts, one way to cover our own end, the 2-on-1 and a center-ice faceoff. No forecheck systems yet.',plays:['hy-up','hy-over','hy-wheel','hy-dzlow','hy-dz2on1','hy-drive','hy-fonpush']},
  {id:'12u',name:'12U',note:'Adds the rim and chip, a first forecheck, zone entries, faceoffs in every zone, and a simple power play and box.',plays:['hy-up','hy-over','hy-wheel','hy-rim','hy-chip','hy-regroup','hy-dump','hy-chipchase','hy-drive','hy-fc122','hy-dzlow','hy-dzhouse','hy-dz2on1','hy-dz3on2','hy-lowhigh','hy-ppspread','hy-pkbox','hy-pkclear','hy-foback','hy-fodup','hy-fodlost','hy-foncenter','hy-fonpush']},
  {id:'14u',name:'14U',note:'Every breakout, a second forecheck, the cycle and how to cover it, umbrella and 1-3-1 power plays, box and diamond.',plays:['hy-up','hy-over','hy-wheel','hy-reverse','hy-rim','hy-middle','hy-stretch','hy-setbk','hy-chip','hy-regroup','hy-hinge','hy-dump','hy-chipchase','hy-drive','hy-delay','hy-nz122','hy-fc122','hy-fc212','hy-pinch','hy-fcset','hy-dzlow','hy-dzhouse','hy-dzswitch','hy-dz3on2','hy-dz2on1','hy-cycle','hy-lowhigh','hy-office','hy-pp131top','hy-pp131','hy-ppumb','hy-pp53','hy-pkbox','hy-pkdia','hy-pk53','hy-pkclear','hy-foback','hy-fowing','hy-fopp','hy-fodover','hy-fodup','hy-fodlost','hy-fodpk','hy-foncenter','hy-foblue','hy-65draw','hy-56def']},
  {id:'hs',name:'16U, 18U and high school',note:'The whole pack: every breakout, forecheck, coverage, power play, penalty kill and faceoff.',plays:null},
  {id:'adult',name:'Adult league',note:'Easy to learn without practice time: four breakouts, a safe forecheck, simple coverage and basic special teams.',plays:['hy-up','hy-over','hy-rim','hy-stretch','hy-regroup','hy-dump','hy-drive','hy-fc122','hy-nz122','hy-fc113','hy-dzhouse','hy-dz2on1','hy-lowhigh','hy-pp131top','hy-pkbox','hy-pkclear','hy-foback','hy-fodup','hy-fodlost','hy-65draw','hy-56def']}];
for(const b of HY_BOOKS) if(!b.plays) b.plays=HY_PACK.filter(e=>e.id!=='hy-ppspread').map(e=>e.id);
