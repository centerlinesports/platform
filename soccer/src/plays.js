// Soccer's play library for the Playbook (shared/planner/playbook.js): formations for 11 v 11,
// 9 v 9 and 7 v 7, pressing shapes, set pieces and build-out patterns, the starter play pack and
// playbooks by age, plus the little drawing language the starter drills use too.
// Everything here is original, drawn from standard soccer terms that nobody owns.
//
// Positions are written in METRES from the RIGHT goal line, the goal team A attacks:
// [dx, dy] where dx is how far in front of that goal line (the halfway line is dx=52.5 and our
// own goal line dx=105) and dy is how far from the middle (negative = the top touchline, dy=-34).
// The penalty spot is dx=11, the edge of the box dx=16.5 (box width dy -20.16 to 20.16).
// Pack plays and starter drills are built once when the app starts and are never saved in the
// coach's data, so a new app version can improve them; adding one makes the coach's own copy.
import { newDrill, normDrill } from '../../shared/planner/data.js';
import { CY, FL, MU } from './sport.js';
import { uid } from '../../shared/planner/util.js';

const scR=v=>Math.round(v*100)/100;
export const scX=dx=>scR(FL-dx*MU), scY=dy=>scR(CY+dy*MU);
const scPt=([dx,dy])=>[scX(dx),scY(dy)];
const SC_MOVES=['skate','back','carry'];
export const SC_BLUE='#2563eb', SC_RED='#dc2626', SC_INK='#111827', SC_GRN='#16a34a';

/* ---------------- the drawing language ----------------
   Objects:  ['A',role,num,dx,dy]  a team A player (key: role+num, e.g. M1)
             ['B',role,num,dx,dy]  a team B player (key: 'x'+role+num, e.g. xD1)
             ['coach',dx,dy,num]   (key: C+num)   ['ball',dx,dy]   ['balls',dx,dy]
             ['cone'|'disc'|'pole',dx,dy]   ['goal'|'mini',dx,dy,rot] (rot 0 = opening faces right)
             [gear type,dx,dy,rot] for 'hurdle', 'ladder', 'mannequin'
   Lines:    [step, kind, who, ...targets]. A move (run, backpedal, dribble) starts where that
             player is and goes through the target points. A pass or shot starts at the passer; its
             target is a point, a player key (where that player is at the end of the step's moves)
             or 'goal' / 'goalL' (the right / left goal mouth). A pass can also start from a point
             ([dx,dy] instead of a player). An optional last element {color, end, stop} styles the line.
   left:     a setup drawn at the right goal and then turned around to our own (left) goal, so
             team A still attacks the right goal in every play. */
export function scObjs(list){
  const objs=list.map(e=>{ const [t]=e;
    if(t==='A'||t==='B'){ const [,role,num,dx,dy]=e; return {id:uid(),type:'player',role,num,team:t,x:scX(dx),y:scY(dy)}; }
    if(t==='coach') return {id:uid(),type:'coach',num:e[3]||1,x:scX(e[1]),y:scY(e[2])};
    if(t==='ball') return {id:uid(),type:'puck',x:scX(e[1]),y:scY(e[2])};
    if(t==='balls') return {id:uid(),type:'pucks',x:scX(e[1]),y:scY(e[2])};
    if(t==='goal'||t==='mini') return {id:uid(),type:t==='goal'?'net':'minigoal',rot:e[3]||0,x:scX(e[1]),y:scY(e[2])};
    const o={id:uid(),type:t,x:scX(e[1]),y:scY(e[2])}; if(e[3]) o.rot=e[3]; return o; });
  // A ball written right next to a player is moved just outside the player's circle (in the same
  // direction), so it can be seen and is still close enough for that player's first line to pick up.
  for(const b of objs){ if(b.type!=='puck') continue; const near=objs.filter(o=>o.type==='player'&&Math.hypot(o.x-b.x,o.y-b.y)<2.6); if(near.length!==1) continue; const p=near[0];
    const vx=b.x-p.x, vy=b.y-p.y, l=Math.hypot(vx,vy)||1; b.x=scR(p.x+vx/l*2.8); b.y=scR(p.y+(l>1e-6?vy/l:1)*2.8); }
  return objs; }
const scKey=o=>o.type==='coach'?'C'+(o.num||1):(o.team==='B'?'x':'')+o.role+o.num;
export function scLines(objs,spec,where){
  const pos={}; for(const o of objs) if(o.type==='player'||o.type==='coach') pos[scKey(o)]=[o.x,o.y];
  const out=[], steps=[...new Set(spec.map(s=>s[0]))].sort((a,b)=>a-b); let shotN=0;
  const opt=s=>{ const z=s[s.length-1]; return z&&typeof z==='object'&&!Array.isArray(z)?z:{}; };
  const tg=s=>s.slice(3).filter(z=>typeof z==='string'||Array.isArray(z));
  const ln=(kind,pts,step,o,who)=>({id:uid(),kind,color:o.color||(who&&who[0]==='x'?SC_RED:kind==='skate'?SC_BLUE:SC_INK),step,stop:!!o.stop,actor:null,points:pts.map(([x,y])=>({x:scR(x),y:scR(y)})),...(o.end?{end:o.end}:{})});
  for(const st of steps){ const items=spec.filter(s=>s[0]===st), start={...pos};
    for(const s of items){ if(!SC_MOVES.includes(s[1])) continue; const k=s[2]; if(!pos[k]) throw new Error(`${where}: no player ${k}`);
      const pts=[pos[k],...tg(s).map(scPt)]; out.push(ln(s[1],pts,st,opt(s),k)); pos[k]=pts[pts.length-1]; }
    for(const s of items){ if(SC_MOVES.includes(s[1])) continue; const k=s[2], from=Array.isArray(k)?scPt(k):start[k]; if(!from) throw new Error(`${where}: no player ${k}`);
      const t=tg(s)[0]; let end;
      if(t==='goal'||t==='goalL'){ const dy=[1.6,-2.1,.7,-1.2][shotN++%4]; end=scPt(t==='goal'?[.3,dy]:[104.7,dy]); }
      else if(typeof t==='string'){ if(!pos[t]) throw new Error(`${where}: no player ${t}`); end=pos[t]; }
      else end=scPt(t);
      out.push(ln(s[1],[from,end],st,opt(s),Array.isArray(k)?'':k)); } }
  return out; }
// Turn a drawing around end to end (right goal ↔ left goal); top stays top.
export function scTurn(d){ for(const o of d.objects){ o.x=scR(FL-o.x); if(o.type==='net'||o.type==='minigoal') o.rot=((o.rot||0)+180)%360; }
  for(const l of d.lines) for(const p of l.points) p.x=scR(FL-p.x); return d; }
// A drill or play from objects and lines in the language above.
export function scDrill(name,view,objList,spec,where){ const d=newDrill(name); d.view=view; d.objects=scObjs(objList); d.lines=scLines(d.objects,spec,where||name); return d; }

/* ================= formations ================= */
// side: offense (formations), defense (pressing and defending), special (set pieces) or flag
// (build-out and kickoffs); group: the heading in ＋ Play. Formations are drawn across the whole
// field like a tactics board, our goalkeeper at the left goal, so they read the same on any field size.
const SC_G=['A','G',1,102,0];
const scF=(id,name,side,group,list,extra={})=>({id,name,side,group,...extra,list,
  objs:()=>{ const d={objects:scObjs(list),lines:[]}; if(extra.left) scTurn(d); return d.objects; }});
const SC_442=[SC_G,['A','D',1,82,-24],['A','D',2,85,-8],['A','D',3,85,8],['A','D',4,82,24],['A','W',1,63,-26],['A','M',1,65,-8],['A','M',2,65,8],['A','W',2,63,26],['A','F',1,45,-7],['A','F',2,45,7]];
const SC_433=[SC_G,['A','D',1,82,-24],['A','D',2,85,-8],['A','D',3,85,8],['A','D',4,82,24],['A','M',1,70,0],['A','M',2,60,-12],['A','M',3,60,12],['A','W',1,43,-26],['A','F',1,40,0],['A','W',2,43,26]];
const SC_4231=[SC_G,['A','D',1,82,-24],['A','D',2,85,-8],['A','D',3,85,8],['A','D',4,82,24],['A','M',1,70,-8],['A','M',2,70,8],['A','W',1,52,-25],['A','M',3,54,0],['A','W',2,52,25],['A','F',1,40,0]];
const SC_352=[SC_G,['A','D',1,85,-15],['A','D',2,87,0],['A','D',3,85,15],['A','W',1,63,-29],['A','M',1,70,0],['A','M',2,61,-11],['A','M',3,61,11],['A','W',2,63,29],['A','F',1,44,-7],['A','F',2,44,7]];
const SC_343=[SC_G,['A','D',1,85,-16],['A','D',2,87,0],['A','D',3,85,16],['A','W',1,65,-28],['A','M',1,67,-8],['A','M',2,67,8],['A','W',2,65,28],['A','F',2,45,-20],['A','F',1,41,0],['A','F',3,45,20]];
const SC_9323=[SC_G,['A','D',1,83,-20],['A','D',2,86,0],['A','D',3,83,20],['A','M',1,67,-10],['A','M',2,67,10],['A','W',1,47,-24],['A','F',1,44,0],['A','W',2,47,24]];
const SC_9332=[SC_G,['A','D',1,83,-20],['A','D',2,86,0],['A','D',3,83,20],['A','W',1,63,-24],['A','M',1,66,0],['A','W',2,63,24],['A','F',1,46,-8],['A','F',2,46,8]];
const SC_9431=[SC_G,['A','D',1,82,-24],['A','D',2,85,-8],['A','D',3,85,8],['A','D',4,82,24],['A','W',1,63,-20],['A','M',1,66,0],['A','W',2,63,20],['A','F',1,46,0]];
const SC_7231=[SC_G,['A','D',1,83,-14],['A','D',2,83,14],['A','W',1,63,-24],['A','M',1,66,0],['A','W',2,63,24],['A','F',1,45,0]];
const SC_7321=[SC_G,['A','D',1,83,-20],['A','D',2,86,0],['A','D',3,83,20],['A','M',1,65,-12],['A','M',2,65,12],['A','F',1,45,0]];
const SC_72121=[SC_G,['A','D',1,83,-14],['A','D',2,83,14],['A','M',1,72,0],['A','W',1,58,-20],['A','W',2,58,20],['A','F',1,44,0]];
const scBall=(dx,dy)=>['ball',dx,dy];
// In possession around the other team's box: our 4-3-3 against their back four and midfield.
const SC_ATK=[['A','D',1,30,-30],['A','D',2,46,-10],['A','D',3,46,10],['A','D',4,30,30],['A','M',1,34,0],['A','M',2,24,-12],['A','M',3,24,12],['A','W',1,14,-26],['A','F',1,13,0],['A','W',2,14,26],scBall(34.6,.8),
  ['B','G',1,1.5,0],['B','D',1,12,-19],['B','D',2,11,-6.5],['B','D',3,11,6.5],['B','D',4,12,19],['B','M',1,21,-15],['B','M',2,23,-4],['B','M',3,23,6],['B','M',4,21,16],['B','F',1,40,-5],['B','F',2,40,5]];
// The same 9 v 9 and 7 v 7 shapes in the attacking half, with a defense to play against.
const SC_ATK9=[['A','D',1,40,-20],['A','D',2,46,0],['A','D',3,40,20],['A','M',1,28,-10],['A','M',2,28,10],['A','W',1,14,-24],['A','F',1,13,0],['A','W',2,14,24],scBall(28.6,-9.2),
  ['B','G',1,1.5,0],['B','D',1,10,-14],['B','D',2,10,0],['B','D',3,10,14],['B','M',1,20,-12],['B','M',2,22,0],['B','M',3,20,12],['B','F',1,34,-6],['B','F',2,34,6]];
const SC_ATK7=[['A','D',1,40,-14],['A','D',2,40,14],['A','W',1,22,-22],['A','M',1,26,0],['A','W',2,22,22],['A','F',1,12,0],scBall(26.6,.8),
  ['B','G',1,1.5,0],['B','D',1,9,-10],['B','D',2,10,0],['B','D',3,9,10],['B','M',1,20,-8],['B','M',2,20,8],['B','F',1,32,0]];
// Counter-attack: we just won the ball in midfield, three against two.
const SC_CTR=[['A','M',1,42,0],['A','W',1,38,-18],['A','F',1,36,10],scBall(41.4,.6),['B','D',2,22,-4],['B','D',3,20,6],['B','G',1,1.5,0],['B','M',1,46,4],['B','M',2,50,-10]];
// Their goal kick, our high press (4-4-2 pressing their back four).
const SC_PRESS=[['B','G',1,2,0],scBall(2.6,.8),['B','D',2,9,-14],['B','D',3,9,14],['B','D',1,20,-29],['B','D',4,20,29],['B','M',1,24,0],['B','M',2,34,-14],['B','M',3,34,14],['B','W',1,46,-26],['B','F',1,50,0],['B','W',2,46,26],
  ['A','F',1,15,-7],['A','F',2,15,7],['A','W',1,27,-22],['A','M',1,30,-6],['A','M',2,30,6],['A','W',2,27,22],['A','D',1,44,-21],['A','D',2,47,-7],['A','D',3,47,7],['A','D',4,44,21],SC_G];
// Their build-up at halfway, our 4-4-2 mid block in our own half.
const SC_MID=[['B','D',1,32,-27],['B','D',2,27,-9],['B','D',3,27,9],['B','D',4,32,27],['B','M',1,40,0],scBall(40.6,.8),['B','M',2,50,-13],['B','M',3,50,13],['B','W',1,63,-27],['B','F',1,68,0],['B','W',2,63,27],
  ['A','F',1,50,-6],['A','F',2,50,6],['A','W',1,62,-22],['A','M',1,62,-7],['A','M',2,62,7],['A','W',2,62,22],['A','D',1,76,-21],['A','D',2,77,-7],['A','D',3,77,7],['A','D',4,76,21],SC_G];
// Defending deep: our 4-5-1 low block at our own goal (drawn at the right goal, then turned around).
const SC_LOW=[['A','G',1,1.5,0],['A','D',1,12,-18],['A','D',2,11,-6],['A','D',3,11,6],['A','D',4,12,18],['A','W',1,24,-24],['A','M',1,23,-9],['A','M',3,21,0],['A','M',2,23,9],['A','W',2,24,24],['A','F',1,38,0],
  ['B','W',1,22,-31],scBall(21.4,-30.6),['B','F',1,15,-3],['B','W',2,17,25],['B','M',2,30,-14],['B','M',3,31,10],['B','M',1,42,-4],['B','D',2,50,-11],['B','D',3,50,11],['B','D',1,40,-29],['B','D',4,42,29]];
// Corners at the right goal: our attackers against their zonal and marking setup.
const SC_CORNER=[['A','W',1,-.6,-34.6],scBall(.4,-33.8),['A','W',2,8,-12],['A','F',1,12,-4],['A','D',2,14,2],['A','D',3,11,8],['A','M',2,17,-9],['A','M',1,21,2],['A','M',3,24,-16],
  ['B','G',1,1,.5],['B','W',1,1,-5],['B','D',1,4.5,-3],['B','D',2,4.5,2.5],['B','M',1,4.5,7],['B','D',3,9,-2.5],['B','D',4,10.8,3.2],['B','M',2,8,9.5],['B','M',3,5,-10],['B','F',1,26,-4]];
// Their corner at our goal (drawn at the right goal, then turned around): our zonal and marking setup.
const SC_CORNERD=[['B','W',1,-.6,-34.6],scBall(.4,-33.8),['B','W',2,8,-12],['B','F',1,12,-4],['B','D',2,14,2],['B','D',3,11,8],['B','M',2,17,-9],['B','M',1,21,2],
  ['A','G',1,1,.5],['A','W',1,1,-5],['A','D',1,4.5,-3],['A','D',2,4.5,2.5],['A','M',1,4.5,7],['A','D',3,9,-2.5],['A','D',4,10.8,3.2],['A','M',2,8,9.5],['A','M',3,5,-10],['A','F',1,27,-4]];
// A free kick 21 m out, a bit to the left: two takers, a three-man wall 9.15 m away.
const SC_FK=[['A','M',2,21.9,-6.7],scBall(21,-6),['A','M',3,23,-2],['A','F',1,14,4],['A','D',2,15,9.5],['A','W',2,16,15],['A','F',2,14,-14],
  ['B','G',1,1,-.8],['B','M',1,10.9,-8.1],['B','M',2,11.8,-5],['B','M',3,12.6,-2],['B','D',1,11,6.5],['B','D',2,11.5,10.5],['B','D',3,10.5,-14],['B','D',4,12.5,15.5]];
// A free kick out wide (crossing range): runners attack the space between the back line and the keeper.
const SC_FKW=[['A','W',1,26,-27],scBall(26.4,-26.4),['A','D',2,21,-7],['A','D',3,21,-1],['A','F',1,21,5],['A','M',2,21,11],['A','M',1,30,-14],
  ['B','G',1,2,0],['B','D',1,17,-8],['B','D',2,17,-2],['B','D',3,17,4],['B','D',4,17,10],['B','M',1,20,-20]];
// A throw-in in the attacking third.
const SC_THROW=[['A','D',1,20,-34.6],scBall(20.5,-34),['A','W',1,12,-29],['A','M',2,25,-27],['A','F',1,14,-12],['A','M',1,31,-22],
  ['B','D',1,10.5,-25.5],['B','M',1,23.5,-23.5],['B','D',2,10,-12],['B','M',2,29,-17],['B','G',1,1.5,0]];
// A penalty kick: the taker, the keeper on the line and everyone else outside the box and the arc.
const SC_PK=[['A','F',1,11.8,.6],scBall(11,0),['B','G',1,.4,0],['A','W',1,17.5,-8],['A','M',2,17.5,-15],['A','M',3,17.5,12],['B','D',2,17.5,-11.5],['B','D',3,17.5,8.5],['B','M',1,17.5,-18.5],['A','D',3,26,0],['B','F',1,24,7]];
// Our goal kick (drawn at the right goal, then turned around): center backs split wide, the 6 drops.
const SC_GK=[['A','G',1,4,-3],scBall(4.6,-2.4),['A','D',2,13,-17],['A','D',3,13,17],['A','D',1,24,-30],['A','D',4,24,30],['A','M',1,22,0],['A','M',2,36,-12],['A','M',3,36,12],
  ['B','F',1,19,-6],['B','F',2,19,6],['B','W',1,30,-22],['B','W',2,30,22],['B','M',1,32,-4],['B','M',2,32,6]];
// 7 v 7 build-out: their players drop behind the build-out line while our keeper has the ball.
const SC_BO7=[['A','G',1,2.5,0],scBall(3.1,.8),['A','D',1,10,-17],['A','D',2,10,17],['A','M',1,20,0],['A','W',1,26,-24],['A','W',2,26,24],['A','F',1,42,0],
  ['B','F',1,30,-4],['B','M',1,34,-14],['B','M',2,34,12],['B','D',1,46,-10],['B','D',2,46,10],['cone',27,-34],['cone',27,34]];
// Kickoff: two in the center circle, everyone in their own half.
const SC_KO=[['A','F',1,52.2,0],scBall(52.5,.4),['A','M',3,54,-4],['A','M',1,62,0],['A','M',2,58,-14],['A','W',1,55,-26],['A','W',2,55,26],['A','D',1,75,-24],['A','D',2,78,-8],['A','D',3,78,8],['A','D',4,75,24],SC_G,
  ['B','F',1,43,-5],['B','F',2,43,5],['B','M',1,36,-15],['B','M',2,38,0],['B','M',3,36,15]];
export const SC_FORMS=[
  scF('f442','4-4-2','offense','11 v 11',SC_442,{view:'full'}),
  scF('f433','4-3-3','offense','11 v 11',SC_433,{view:'full'}),
  scF('f4231','4-2-3-1','offense','11 v 11',SC_4231,{view:'full'}),
  scF('f352','3-5-2','offense','11 v 11',SC_352,{view:'full'}),
  scF('f343','3-4-3','offense','11 v 11',SC_343,{view:'full'}),
  scF('f323','3-2-3','offense','9 v 9',SC_9323,{view:'full'}),
  scF('f332','3-3-2','offense','9 v 9',SC_9332,{view:'full'}),
  scF('f431','4-3-1','offense','9 v 9',SC_9431,{view:'full'}),
  scF('f231','2-3-1','offense','7 v 7',SC_7231,{view:'full'}),
  scF('f321','3-2-1','offense','7 v 7',SC_7321,{view:'full'}),
  scF('f2121','2-1-2-1','offense','7 v 7',SC_72121,{view:'full'}),
  scF('atk','4-3-3 in their half','offense','Attacking',SC_ATK,{view:'half'}),
  scF('atk9','3-2-3 in their half (9 v 9)','offense','Attacking',SC_ATK9,{view:'half'}),
  scF('atk7','2-3-1 in their half (7 v 7)','offense','Attacking',SC_ATK7,{view:'half'}),
  scF('ctr','Counter-attack 3 v 2','offense','Attacking',SC_CTR,{view:'half'}),
  scF('press','High press 4-4-2 vs their goal kick','defense','Pressing',SC_PRESS,{view:'full'}),
  scF('mid','Mid block 4-4-2','defense','Pressing',SC_MID,{view:'full'}),
  scF('low','Low block 4-5-1','defense','Defending deep',SC_LOW,{view:'halfL',left:true}),
  scF('ck','Corner kick (attacking)','special','Corners',SC_CORNER,{view:'zone'}),
  scF('ckd','Corner kick (defending)','special','Corners',SC_CORNERD,{view:'zoneL',left:true}),
  scF('fk','Free kick at goal (wall)','special','Free kicks',SC_FK,{view:'zone'}),
  scF('fkw','Wide free kick (cross)','special','Free kicks',SC_FKW,{view:'zone'}),
  scF('ti','Throw-in (attacking third)','special','Throw-ins and penalties',SC_THROW,{view:'zone'}),
  scF('pk','Penalty kick','special','Throw-ins and penalties',SC_PK,{view:'zone'}),
  scF('gk','Goal kick build-out','flag','Build-out',SC_GK,{view:'halfL',left:true}),
  scF('bo7','7 v 7 build-out line','flag','Build-out',SC_BO7,{view:'halfL',left:true}),
  scF('ko','Kickoff','flag','Kickoffs',SC_KO,{view:'full'})];

/* ================= starter play pack ================= */
const scForm=id=>SC_FORMS.find(f=>f.id===id);
function scPlay(id,name,form,call,tags,spec,notes,view){
  const f=scForm(form); if(!f) throw new Error('no formation '+form);
  const d=newDrill(name); d.view=view||f.view||'half'; d.minutes=0; d.objects=scObjs(f.list); d.lines=scLines(d.objects,spec,id);
  if(f.left) scTurn(d);
  Object.assign(d,{formation:f.name,tags,call:call||'',notes:notes||''});
  return {id,tags,starter:true,drill:normDrill(d)}; }
export const SC_PACK=[
  // attacking
  scPlay('sp-overlap','Overlap down the wing and cross','atk','Overlap',['Attack','Wide','Cross'],[
    [1,'pass','M1','M2'],[2,'pass','M2','W1'],[2,'skate','D1',[22,-31],[13,-31]],[2,'skate','xD1',[13,-23]],
    [3,'carry','W1',[13,-21]],[3,'skate','D1',[6,-30]],[3,'skate','xD1',[12,-19]],[4,'pass','W1','D1'],[4,'skate','F1',[6,-2]],[4,'skate','W2',[7,9]],[4,'skate','M3',[12,6]],
    [5,'pass','D1','F1'],[6,'shot','F1','goal']],
    'Ball to the winger. The full back runs around the outside (the overlap).\nThe winger dribbles inside to pull the defender with him, then slips the ball into the full back\'s path.\nCross early: the striker attacks the near post, the far winger the back post, a midfielder the penalty spot.'),
  scPlay('sp-third','Third-man run through the middle','atk','Third man',['Attack','Combination'],[
    [1,'pass','M1','F1'],[1,'skate','F1',[17,-1]],[2,'pass','F1','M1'],[2,'skate','M2',[18,-9],[13,-6]],[3,'pass','M1','M2'],[4,'shot','M2','goal']],
    'The 6 plays into the striker, who has come short and lays it back first time.\nThe third player (the 8) has already started his run before the lay-off: he is the one who gets the final pass.\nPass, lay off, play through: the defense watches the ball and loses the runner.'),
  scPlay('sp-switch','Switch play to the far winger','atk','Switch',['Attack','Switch'],[
    [1,'pass','M1','D2'],[2,'pass','D2','D3'],[3,'pass','D3','W2'],[3,'skate','W2',[18,28]],[3,'skate','xD4',[15,23]],
    [4,'carry','W2',[10,22]],[4,'skate','F1',[5,3]],[5,'pass','W2','F1'],[6,'shot','F1','goal']],
    'Draw the defense to one side, then move the ball across quickly: back to a center back, across, and out.\nThe far winger stays wide and high until the switch, so he has space to attack 1 v 1.\nTwo or three passes, no more: switch before they can slide across.'),
  scPlay('sp-through','Through ball for the striker\'s run','atk','Through',['Attack','Run in behind'],[
    [1,'pass','M1','M3'],[1,'skate','F1',[15,4]],[2,'skate','F1',[10,-4],[6,-6]],[2,'pass','M3','F1'],[3,'carry','F1',[5,-5],[4,-3]],[4,'shot','F1','goal']],
    'The striker checks toward the ball to pull his marker, then spins in behind between the center backs.\nThe midfielder looks up before the ball arrives and plays it into space, not to feet.\nTime the run off the back line: stay onside until the pass is played.'),
  scPlay('sp-cutback','Cutback from the byline','atk','Cutback',['Attack','Wide','Cross'],[
    [1,'pass','M1','W2'],[2,'carry','W2',[6,24],[2,17]],[2,'skate','F1',[4,-2]],[2,'skate','M2',[11,-2]],[2,'skate','xD3',[3,3]],[3,'pass','W2','M2'],[4,'shot','M2','goal']],
    'The winger beats his man and gets to the byline.\nThe striker runs to the near post and takes the defenders with him; the midfielder arrives late at the penalty spot.\nPull the ball back (a cutback) to the late runner: the easiest finish in soccer.'),
  scPlay('sp-wall','Give-and-go at the top of the box','atk','1-2',['Attack','Combination'],[
    [1,'pass','M1','M2'],[2,'carry','M2',[19,-10]],[2,'skate','F1',[17,-4]],[3,'pass','M2','F1'],[3,'skate','M2',[13,-9],[10,-5]],[4,'pass','F1','M2'],[5,'shot','M2','goal']],
    'A wall pass (one-two): dribble at a defender, play it to a teammate and sprint past.\nThe teammate plays it back first time into the space behind the defender.\nShoot early, low and across the keeper.'),
  scPlay('sp-counter','Counter-attack 3 v 2','ctr','Counter',['Attack','Transition'],[
    [1,'carry','M1',[30,0]],[1,'skate','W1',[24,-16]],[1,'skate','F1',[20,12]],[1,'skate','xD2',[18,-3]],[2,'pass','M1','W1'],[2,'skate','xD2',[18,-10]],
    [3,'carry','W1',[14,-12]],[3,'skate','F1',[9,4]],[3,'skate','M1',[16,0]],[4,'pass','W1','F1'],[5,'shot','F1','goal']],
    'We win the ball in midfield: go forward right away, before they get back.\nThe ball carrier drives at the middle; the other two run wide and forward.\nCommit a defender, then pass to the free man. Finish within 10 seconds.'),
  scPlay('sp-9overlap','9 v 9: overlap with the center mid','atk9','9 Overlap',['Attack','Wide','9 v 9'],[
    [1,'pass','M1','W1'],[1,'skate','xD1',[10,-18]],[2,'skate','M1',[18,-22],[8,-27]],[2,'carry','W1',[14,-18]],[3,'pass','W1','M1'],[3,'skate','F1',[5,-2]],[3,'skate','W2',[6,10]],[4,'pass','M1','F1'],[5,'shot','F1','goal']],
    'In a 3-2-3 the center mid can make the overlap. Pass wide and run around the winger.\nThe winger takes a touch inside to hold the defender, then slides the ball down the line.\nCross low across the six-yard box for the striker and the far winger.'),
  scPlay('sp-7wall','7 v 7: one-two and shoot','atk7','7 1-2',['Attack','Combination','7 v 7'],[
    [1,'carry','M1',[21,-2]],[1,'skate','F1',[14,-3]],[2,'pass','M1','F1'],[2,'skate','M1',[15,4],[11,3]],[3,'pass','F1','M1'],[4,'shot','M1','goal']],
    'The simplest combination to teach young players: pass to the striker and run.\nThe striker plays it back first time, around the defender.\nShoot with the laces, low to the corners.'),
  // defending and pressing
  scPlay('sp-press','High press on their goal kick','press','Press',['Defense','Press'],[
    [1,'pass','xG1','xD2'],[1,'skate','F1',[11,-12]],[1,'skate','F2',[13,0]],[1,'skate','W1',[22,-26]],[1,'skate','M1',[25,-3]],[1,'skate','M2',[27,8]],
    [2,'pass','xD2','xD1'],[2,'skate','W1',[19,-28]],[2,'skate','F1',[14,-20]],[2,'skate','M1',[23,-12]],[2,'skate','D1',[36,-23]]],
    'Press as a team, never alone. The first striker curves his run to the center back so he cuts off the pass back inside (cover shadow).\nThe second striker blocks the pass to their 6.\nWhen the ball goes to the full back, that\'s the trigger: the winger jumps, everyone slides across and steps up.'),
  scPlay('sp-mid','Mid block: stay compact and shift','mid','Block',['Defense','Shape'],[
    [1,'pass','xM1','xD1'],[1,'skate','W1',[56,-26]],[1,'skate','M1',[60,-14]],[1,'skate','M2',[61,-2]],[1,'skate','W2',[62,12]],[1,'skate','F1',[47,-14]],[1,'skate','F2',[48,-3]],
    [1,'skate','D1',[73,-26]],[1,'skate','D2',[76,-13]],[1,'skate','D3',[77,-1]],[1,'skate','D4',[77,12]]],
    'Two lines of four, close together (about 10 m between lines, 10 m between players).\nThe whole team moves with the ball: when it goes wide, slide across and leave the far side open.\nStay between the ball and our goal. Close the middle and let them pass around the outside.'),
  scPlay('sp-low','Low block: defend the cross','low','Low',['Defense','Shape','Cross'],[
    [1,'carry','xW1',[13,-30]],[1,'skate','W1',[14,-27]],[1,'skate','D1',[9,-16]],[1,'skate','D2',[6,-4]],[1,'skate','D3',[6,3]],[1,'skate','M1',[14,-6]],[1,'skate','xF1',[7,-2]],[1,'skate','xW2',[9,17]],
    [2,'pass','xW1','xF1'],[2,'skate','D2',[6.5,-2.5]]],
    'Five across midfield, four across the box. Our goal is on the left.\nThe wide player shows the winger down the line, never inside.\nIn the box: mark the runner, stay goal side and attack the ball. The far midfielder drops to cover the back post.'),
  scPlay('sp-cpress','Counter-press after we lose it','atk','Counter-press',['Defense','Press','Transition'],[
    [1,'pass','M1','M2'],[2,'pass','M2',[15,-23]],[2,'skate','xD1',[15,-23]],[3,'pass','xD1','xM1'],[3,'skate','W1',[18,-22]],[3,'skate','M2',[20,-17]],[3,'skate','D1',[24,-22]],[3,'skate','M1',[26,-12]],[3,'skate','F1',[17,-8]]],
    'We lose the ball near their box. The nearest three players sprint at the ball right away to win it back.\nTake away the easy pass forward; everyone else steps up behind them.\nWin it back within five seconds or drop into shape.'),
  // set pieces
  scPlay('sp-cknear','Corner: near-post flick-on','ck','Near',['Set piece','Corner'],[
    [1,'skate','W2',[3,-6.5]],[1,'skate','F1',[7,0]],[1,'skate','D2',[8.5,-1.5]],[1,'skate','D3',[7,5]],[1,'skate','M2',[12,-5]],[2,'pass','W1','W2'],[3,'pass','W2','F1'],[3,'skate','F1',[3,2]],[4,'shot','F1','goal']],
    'An in-swinging corner to the near post, about head height.\nThe near-post runner flicks it on across the goal; the striker and the two center backs crash the back post.\nOne player stays at the edge of the box for the second ball.'),
  scPlay('sp-ckfar','Corner: far-post header','ck','Far',['Set piece','Corner'],[
    [1,'skate','W2',[3,-6.5]],[1,'skate','F1',[6.5,-1]],[1,'skate','D3',[6,6.5]],[1,'skate','D2',[10,1]],[2,'pass','W1','D3'],[3,'shot','D3','goal']],
    'Runners pull the defense to the near post. The big center back starts deep and arrives at the far post.\nThe taker whips it out-swinging to the back of the six-yard box.\nHead it down, back across the goal.'),
  scPlay('sp-ckshort','Short corner 2 v 1','ck','Short',['Set piece','Corner'],[
    [1,'skate','M3',[3,-28]],[2,'pass','W1','M3'],[2,'skate','W1',[3,-25]],[2,'skate','xM2',[5,-23]],[3,'carry','M3',[9,-20]],[4,'pass','M3','D3'],[4,'skate','D3',[6,2]],[5,'shot','D3','goal']],
    'A player comes short to the corner: now it\'s 2 against 1 out wide.\nPlay it short, take it toward the box and cross from a better angle.\nThe box players reset onside before the cross.'),
  scPlay('sp-ckdef','Defending corners: zones plus markers','ckd','D Corner',['Set piece','Corner','Defense'],[
    [1,'skate','xW2',[3,-6.5]],[1,'skate','M3',[3.5,-9]],[1,'skate','xF1',[7,0]],[1,'skate','D3',[5.5,-1]],[1,'skate','xD2',[9.5,3]],[1,'skate','D4',[7.5,4.5]],[2,'pass','xW1','D1'],[2,'skate','D1',[4.5,-4.5]],[3,'pass','D1',[30,-12]]],
    'Our goal is on the left. Three in zones in front of the goal (near post, middle, far side), plus a man on the near post.\nMarkers stay goal side of their runner and go with him.\nEverybody attacks the ball. Clear it high and wide, then step out together.'),
  scPlay('sp-fk','Direct free kick: over the wall','fk','FK',['Set piece','Free kick'],[
    [1,'skate','M3',[21.8,-4.4],[20,-2]],[2,'shot','M2','goal'],[2,'skate','F1',[7,2]],[2,'skate','D2',[7,6.5]]],
    'The dummy runner runs over the ball first; the real taker strikes it.\nAim over the end of the wall, curling back down into the near corner, or across to the far corner.\nRunners follow in for a rebound.'),
  scPlay('sp-fkwide','Wide free kick: whip it behind the line','fkw','FK Wide',['Set piece','Free kick','Cross'],[
    [1,'skate','D2',[22,-5]],[1,'skate','D3',[22,1]],[2,'skate','D2',[7,-4]],[2,'skate','D3',[8,1]],[2,'skate','F1',[7,6]],[2,'pass','W1','D3'],[3,'shot','D3','goal']],
    'Line up level with the last defender, then all go together when the taker raises his arm.\nThe ball is whipped into the space between the defenders and the keeper.\nThe first one to it gets a touch toward goal.'),
  scPlay('sp-throw','Throw-in: down the line and back','ti','Throw',['Set piece','Throw-in'],[
    [1,'skate','W1',[14,-31]],[1,'skate','M2',[23,-30]],[2,'pass','D1','M2'],[3,'pass','M2','D1'],[3,'skate','D1',[18,-32]],[4,'carry','D1',[11,-30]],[4,'skate','F1',[6,-6]],[5,'pass','D1','F1'],[6,'shot','F1','goal']],
    'Throw quickly, before they mark up. One player checks short to the thrower, one runs away.\nThrow to the short player\'s feet; he plays it straight back first time.\nNow the thrower is unmarked on the line: cross it.'),
  scPlay('sp-pk','Penalty: the kick and the rebound','pk','PK',['Set piece','Penalty'],[
    [1,'shot','F1','goal'],[1,'skate','W1',[8,-5]],[1,'skate','M3',[8,6]]],
    'Pick a side before you run up and don\'t change your mind.\nEveryone else waits outside the box and the arc, then crashes in for the rebound the moment it\'s kicked.'),
  // build-out and kickoffs
  scPlay('sp-gk','Goal kick: split center backs, out to the full back','gk','Build',['Build-out','Goal kick'],[
    [1,'skate','D2',[12,-19]],[1,'skate','M1',[20,-4]],[1,'skate','xF1',[14,-12]],[2,'pass','G1','D2'],[2,'skate','D1',[28,-31]],
    [3,'pass','D2','D1'],[3,'skate','xW1',[26,-26]],[4,'pass','D1','M2'],[4,'skate','M2',[33,-17]],[5,'carry','M2',[44,-14]]],
    'Our goal is on the left. The center backs split to the edges of the box; the 6 drops between them.\nThe keeper plays to the free center back, who plays out to the full back.\nBreak the first line of pressure with a pass into the midfielder who turns.'),
  scPlay('sp-pivot','Build through the 6','gk','Pivot',['Build-out'],[
    [1,'pass','G1','D3'],[1,'skate','M1',[18,4]],[2,'pass','D3','M1'],[2,'skate','M3',[30,15]],[3,'pass','M1','M3'],[4,'carry','M3',[42,18]]],
    'Our goal is on the left. The 6 shows between the strikers, half-turned, so he can see forward.\nThe center back plays into him; he turns or plays it first time to the free 8.\nCheck your shoulder before the ball arrives.'),
  scPlay('sp-bo7','7 v 7: build out to the wide defender','bo7','Build 7',['Build-out','7 v 7'],[
    [1,'skate','D1',[12,-22]],[1,'skate','W1',[30,-25]],[2,'pass','G1','D1'],[2,'skate','xM1',[24,-18]],[3,'carry','D1',[22,-24]],[4,'pass','D1','W1'],[4,'skate','M1',[30,-6]],[5,'pass','W1','M1']],
    'Our goal is on the left. The other team waits behind the build-out line (the cones) until the keeper\'s pass is received.\nThe defenders split wide; the keeper passes or rolls it to one of them.\nDribble forward into the space, then pass up the line.'),
  scPlay('sp-ko','Kickoff: back, then switch','ko','KO',['Kickoff'],[
    [1,'pass','F1','M1'],[1,'skate','W2',[40,24]],[1,'skate','F1',[44,4]],[2,'pass','M1','D3'],[3,'pass','D3','W2'],[4,'carry','W2',[30,24]]],
    'Play it back to the 6 to keep the ball.\nThe right-sided winger runs forward as their forwards press, and one pass switches it out wide to him.')];
/* ================= playbooks by age ================= */
export const SC_BOOKS=[
  {id:'u10',name:'7 v 7 (U9–U10)',note:'The 7 v 7 build-out line, a simple one-two, counter-attacks, a corner and kickoffs.',plays:['sp-bo7','sp-7wall','sp-counter','sp-wall','sp-cknear','sp-throw','sp-ko']},
  {id:'u12',name:'9 v 9 (U11–U12)',note:'Wing overlaps, combinations, the counter, a simple press, corners, free kicks and goal kicks.',plays:['sp-9overlap','sp-wall','sp-third','sp-counter','sp-cpress','sp-mid','sp-cknear','sp-ckshort','sp-ckdef','sp-fk','sp-throw','sp-gk','sp-ko']},
  {id:'u14',name:'11 v 11 (U13–U14)',note:'Combinations, overlaps, switching play, pressing and blocks, the main set pieces and building out.',plays:['sp-overlap','sp-third','sp-switch','sp-through','sp-cutback','sp-counter','sp-press','sp-mid','sp-cpress','sp-cknear','sp-ckfar','sp-ckdef','sp-fk','sp-throw','sp-pk','sp-gk','sp-pivot']},
  {id:'hs',name:'High school',note:'The whole 11 v 11 pack: attacking patterns, high press, mid and low block, every set piece and the build-out.',plays:null}];
for(const b of SC_BOOKS) if(!b.plays) b.plays=SC_PACK.filter(e=>!/7 v 7|9 v 9/.test(e.tags.join())).map(e=>e.id);
