// Lacrosse's play library for the Playbook (shared/planner/playbook.js): formations, the starter
// play pack and playbooks by age, plus the little drawing language the starter drills use too.
// Everything here is original, drawn from standard lacrosse terms that nobody owns.
//
// Positions are written in YARDS from the RIGHT goal, the one the offense (team A) attacks:
// [dx, dy] where dx is how far in front of the goal line (negative = behind the goal, toward X)
// and dy is how far to the side (negative = the top sideline). The left goal line is dx=80, the
// midfield line dx=40 and the right restraining line (boys) dx=20.
// Pack plays and starter drills are built once when the app starts and are never saved in the
// coach's data, so a new app version can improve them; adding one makes the coach's own copy.
import { newDrill, normDrill } from '../../shared/planner/data.js';
import { CY, FL, GL, YD } from './sport.js';
import { uid } from '../../shared/planner/util.js';

const lxR=v=>Math.round(v*100)/100, LX_GR=FL-GL;
export const lxX=dx=>lxR(LX_GR-dx*YD), lxY=dy=>lxR(CY+dy*YD);
const lxPt=([dx,dy])=>[lxX(dx),lxY(dy)];
const LX_MOVES=['skate','back','carry','dodge','ground','pick'];
export const LX_BLUE='#2563eb', LX_RED='#dc2626', LX_INK='#111827', LX_GRN='#16a34a', LX_ORG='#ea580c';

/* ---------------- the drawing language ----------------
   Objects:  ['A',role,num,dx,dy]  a team A player (key: role+num, e.g. M1)
             ['B',role,num,dx,dy]  a team B player (key: 'x'+role+num, e.g. xD1)
             ['coach',dx,dy,num]   (key: C+num)   ['ball',dx,dy]   ['balls',dx,dy]
             ['cone'|'disc'|'pole',dx,dy]   ['goal'|'pug',dx,dy,rot] (rot 0 = opening faces right)
             [gear type,dx,dy,rot] for 'rebounder', 'ladder', 'hurdle', 'dummy'
   Lines:    [step, kind, who, ...targets]. A move (run, cradle, dodge, ground ball, backpedal,
             pick) starts where that player is and goes through the target points. A pass or shot
             starts at the passer; its target is a point, a player key (where that player is at
             the end of the step's moves) or 'goal' / 'goalL' (the right / left goal mouth). A pass
             can also start from a point ([dx,dy] instead of a player): a ball coming off a rebounder.
             An optional last element {color, end, stop} styles the line. */
export function lxObjs(list){
  const objs=list.map(e=>{ const [t]=e;
    if(t==='A'||t==='B'){ const [,role,num,dx,dy]=e; return {id:uid(),type:'player',role,num,team:t,x:lxX(dx),y:lxY(dy)}; }
    if(t==='coach') return {id:uid(),type:'coach',num:e[3]||1,x:lxX(e[1]),y:lxY(e[2])};
    if(t==='ball') return {id:uid(),type:'puck',x:lxX(e[1]),y:lxY(e[2])};
    if(t==='balls') return {id:uid(),type:'pucks',x:lxX(e[1]),y:lxY(e[2])};
    if(t==='goal'||t==='pug') return {id:uid(),type:t==='goal'?'net':'minigoal',rot:e[3]||0,x:lxX(e[1]),y:lxY(e[2])};
    const o={id:uid(),type:t,x:lxX(e[1]),y:lxY(e[2])}; if(e[3]) o.rot=e[3]; return o; });
  // A ball written right next to a player is moved just outside the player's circle (in the same
  // direction; not a faceoff ball between two players), so it can be seen and is still close enough for that player's first line to pick up.
  for(const b of objs){ if(b.type!=='puck') continue; const near=objs.filter(o=>o.type==='player'&&Math.hypot(o.x-b.x,o.y-b.y)<2.6); if(near.length!==1) continue; const p=near[0];
    const vx=b.x-p.x, vy=b.y-p.y, l=Math.hypot(vx,vy)||1; b.x=lxR(p.x+vx/l*2.8); b.y=lxR(p.y+(l>1e-6?vy/l:1)*2.8); }
  return objs; }
const lxKey=o=>o.type==='coach'?'C'+(o.num||1):(o.team==='B'?'x':'')+o.role+o.num;
export function lxLines(objs,spec,where){
  const pos={}; for(const o of objs) if(o.type==='player'||o.type==='coach') pos[lxKey(o)]=[o.x,o.y];
  const out=[], steps=[...new Set(spec.map(s=>s[0]))].sort((a,b)=>a-b); let shotN=0;
  const opt=s=>{ const z=s[s.length-1]; return z&&typeof z==='object'&&!Array.isArray(z)?z:{}; };
  const tg=s=>s.slice(3).filter(z=>typeof z==='string'||Array.isArray(z));
  const ln=(kind,pts,step,o,who)=>({id:uid(),kind,color:o.color||(who&&who[0]==='x'?LX_RED:kind==='skate'||kind==='pick'?LX_BLUE:LX_INK),step,stop:!!o.stop,actor:null,points:pts.map(([x,y])=>({x:lxR(x),y:lxR(y)})),...(o.end?{end:o.end}:{})});
  for(const st of steps){ const items=spec.filter(s=>s[0]===st), start={...pos};
    for(const s of items){ if(!LX_MOVES.includes(s[1])) continue; const k=s[2]; if(!pos[k]) throw new Error(`${where}: no player ${k}`);
      const pts=[pos[k],...tg(s).map(lxPt)]; out.push(ln(s[1],pts,st,opt(s),k)); pos[k]=pts[pts.length-1]; }
    for(const s of items){ if(LX_MOVES.includes(s[1])) continue; const k=s[2], from=Array.isArray(k)?lxPt(k):start[k]; if(!from) throw new Error(`${where}: no player ${k}`);
      const t=tg(s)[0]; let end;
      if(t==='goal'||t==='goalL'){ const dy=[.35,-.4,.15,-.2][shotN++%4]; end=lxPt(t==='goal'?[.35,dy]:[79.65,dy]); }
      else if(typeof t==='string'){ if(!pos[t]) throw new Error(`${where}: no player ${t}`); end=pos[t]; }
      else end=lxPt(t);
      out.push(ln(s[1],[from,end],st,opt(s),Array.isArray(k)?'':k)); } }
  return out; }
// A drill or play from objects and lines in the language above.
export function lxDrill(name,view,objList,spec,where){ const d=newDrill(name); d.view=view; d.objects=lxObjs(objList); d.lines=lxLines(d.objects,spec,where||name); return d; }

/* ---------------- defense helpers ---------------- */
// Man-to-man: a defender a step and a half goal-side of each offensive player (attack get a
// close defenseman, midfielders a short-stick middie), plus the goalie.
const lxMan=(off,ex={})=>{ const n={}; return [...off.filter(e=>e[0]==='A').map(([,r,,dx,dy])=>{ const role=ex[r]||(r==='A'?'D':'M'); n[role]=(n[role]||0)+1;
    const vx=1.2-dx, vy=-dy, l=Math.hypot(vx,vy)||1, s=Math.min(2.8,l*.5); return ['B',role,n[role],lxR(dx+vx/l*s),lxR(dy+vy/l*s)]; }),['B','G',1,1.6,0]]; };
const LX_G=['B','G',1,1.6,0];

/* ================= formations ================= */
// side: offense (default), defense, special (man-up / man-down) or flag (rides, clears, faceoffs);
// group: the heading in ＋ Play.
const LX_231=[['A','M',1,12,-6],['A','M',2,12,6],['A','A',2,6,-13],['A','M',3,5,0],['A','A',3,6,13],['A','A',1,-4.5,0]];
const LX_141=[['A','M',1,13,0],['A','A',2,3,-12],['A','M',2,5.5,-4.5],['A','M',3,5.5,4.5],['A','A',3,3,12],['A','A',1,-4.5,0]];
const LX_222=[['A','M',1,12,-7],['A','M',2,12,7],['A','M',3,5.5,-4.5],['A','A',3,5.5,4.5],['A','A',1,-3.5,-6],['A','A',2,-3.5,6]];
const LX_33=[['A','M',1,12,-9],['A','M',2,13,0],['A','M',3,12,9],['A','A',2,2.5,-10],['A','A',3,4.5,0],['A','A',1,2.5,10]];
const LX_132=[['A','M',1,13,0],['A','M',2,7,-12],['A','M',3,6.5,0],['A','A',3,7,12],['A','A',1,-3.5,-6],['A','A',2,-3.5,6]];
const LX_E33=[['A','M',1,11,-8],['A','M',2,12,0],['A','M',3,11,8],['A','A',2,3,-8],['A','A',3,4.5,0],['A','A',1,3,8]];
const LX_E141=[['A','M',1,13,0],['A','A',2,5,-12],['A','M',2,6,-4.5],['A','M',3,6,4.5],['A','A',3,5,12],['A','A',1,-4.5,0]];
const LX_MD5=[['B','M',1,8.5,-4.5],['B','M',2,8.5,4.5],['B','D',1,1.5,-5.5],['B','D',2,1.5,5.5],['B','D',3,3.8,-2.6],LX_G];
const lxBall=(dx,dy)=>['ball',dx,dy];
const lxF=(id,name,side,group,list,extra={})=>({id,name,side,group,...extra,objs:()=>lxObjs(list)});
export const LX_FORMS=[
  lxF('o231','2-3-1','offense','Settled offense (6 v 6)',[...LX_231,lxBall(12.6,-5.2),...lxMan(LX_231)]),
  lxF('o141','1-4-1','offense','Settled offense (6 v 6)',[...LX_141,lxBall(13.6,.8),...lxMan(LX_141)]),
  lxF('o222','2-2-2','offense','Settled offense (6 v 6)',[...LX_222,lxBall(12.6,-6.2),...lxMan(LX_222)]),
  lxF('o33','3-3 (horns)','offense','Settled offense (6 v 6)',[...LX_33,lxBall(13.6,.8),...lxMan(LX_33)]),
  lxF('o132','1-3-2','offense','Settled offense (6 v 6)',[...LX_132,lxBall(13.6,.8),...lxMan(LX_132)]),
  lxF('fb43','Fast break 4 v 3','offense','Transition',[['A','M',1,17,-6],['A','A',1,12,6],['A','A',2,3,-6],['A','A',3,3,6],lxBall(17.6,-5.2),
    ['B','D',1,8.5,0],['B','D',2,3.5,-2.5],['B','D',3,3.5,2.5],LX_G],{view:'zone'}),
  lxF('fb32','Fast break 3 v 2','offense','Transition',[['A','M',1,16,0],['A','A',1,6,-7],['A','A',2,6,7],lxBall(16.6,.8),['B','D',1,9,0],['B','D',2,3.5,0],LX_G],{view:'zone'}),
  lxF('dman','Man vs 2-3-1','defense','Team defense',[...LX_231,lxBall(12.6,-5.2),...lxMan(LX_231,{M:'LSM'})]),
  lxF('dman141','Man vs 1-4-1','defense','Team defense',[...LX_141,lxBall(13.6,.8),...lxMan(LX_141)]),
  lxF('dzone','Zone vs 2-3-1','defense','Team defense',[...LX_231,lxBall(12.6,-5.2),['B','M',1,10,-5],['B','M',2,10,5],['B','D',1,4,-9],['B','LSM',1,4.5,0],['B','D',2,4,9],['B','D',3,-2.5,0],LX_G]),
  lxF('emo33','Man-up 3-3','special','Man-up (6 v 5)',[...LX_E33,lxBall(12.6,.8),...LX_MD5]),
  lxF('emo141','Man-up 1-4-1','special','Man-up (6 v 5)',[...LX_E141,lxBall(13.6,.8),...LX_MD5]),
  lxF('md33','Man-down vs 3-3','special','Man-down (5 v 6)',[...LX_E33,lxBall(12.6,.8),...LX_MD5]),
  lxF('clear','Clear vs ride (7 v 6)','flag','Clears',[['A','G',1,79,0],['A','D',1,80,-15],['A','D',2,80,15],['A','D',3,69,-2],['A','M',1,58,-21],['A','M',2,54,3],['A','M',3,58,21],lxBall(78.4,.8),
    ['B','A',1,73,-8],['B','A',2,73,8],['B','A',3,84,0],['B','M',1,53,-15],['B','M',2,48,0],['B','M',3,53,15]],{view:'full'}),
  lxF('ride','Ride vs clear (6 v 7)','flag','Rides',[['A','A',1,-4,0],['A','A',2,7,-9],['A','A',3,7,9],['A','M',1,23,-16],['A','M',2,28,0],['A','M',3,23,16],
    ['B','G',1,1.6,0],['B','D',1,0,-15],['B','D',2,0,15],['B','D',3,11,1],['B','M',1,20,-23],['B','M',2,30,2],['B','M',3,20,23],lxBall(1.6,.8)],{view:'full'}),
  lxF('fo','Faceoff at the X','flag','Faceoffs and draws',[['A','FOGO',1,40.8,0],['A','M',1,40.8,-20],['A','LSM',1,40.8,20],['B','FOGO',1,39.2,0],['B','M',1,39.2,-20],['B','LSM',1,39.2,20],lxBall(40,0),
    ['A','A',1,8,-10],['A','A',2,-3,0],['A','A',3,8,10],['B','D',1,7,-8],['B','D',2,-1.5,-1.5],['B','D',3,7,8],LX_G],{view:'full'}),
  lxF('draw','Draw (girls)','flag','Faceoffs and draws',[['A','M',1,40.7,0],['B','M',1,39.3,0],lxBall(40,0),['A','M',2,47,-7],['A','M',3,47,7],['A','A',1,33,-7.5],['A','D',1,33,7.5],
    ['B','M',2,33,-6.5],['B','M',3,33,6.5],['B','A',1,47,-6.5],['B','D',1,47,6.5]],{view:'full'})];

/* ================= starter play pack ================= */
const lxForm=id=>LX_FORMS.find(f=>f.id===id);
function lxPlay(id,name,form,call,tags,spec,notes,view){
  const f=lxForm(form); if(!f) throw new Error('no formation '+form);
  const d=newDrill(name); d.view=view||f.view||'zone'; d.minutes=0; d.objects=f.objs(); d.lines=lxLines(d.objects,spec,id);
  Object.assign(d,{formation:f.name,tags,call:call||'',notes:notes||''});
  return {id,tags,starter:true,drill:normDrill(d)}; }
export const LX_PACK=[
  // settled offense
  lxPlay('lp-231x','2-3-1: dodge from X, feed the crease','o231','X-Feed',['Offense','Dodge','Feed'],[
    [1,'pass','M1','A2'],[2,'pass','A2','A1'],[3,'dodge','A1',[-2.5,-3],[0,-6.5]],[3,'skate','xD3',[-2,-2.5],[-.5,-5.5]],[3,'skate','M3',[4,1.5],[3.5,3.5]],[3,'skate','xM3',[2,-4.5]],
    [4,'pass','A1','M3'],[5,'shot','M3','goal']],
    'Ball goes around to the wing, then to X.\nA1 dodges hard to the top side (goal line extended). When the crease defender looks at the ball, M3 steps off the crease to the back side.\nFeed and finish high to low.'),
  lxPlay('lp-231split','2-3-1: split dodge up top','o231','Split',['Offense','Dodge','Shot'],[
    [1,'dodge','M1',[10,-3.5],[8.5,.5]],[1,'skate','M2',[13,9],[15,6]],[1,'skate','M3',[6,3]],[1,'skate','xM1',[9.5,-1.5]],
    [2,'shot','M1','goal']],
    'M1 sets up his defender going left, then splits back to the right hand.\nM2 clears out up top; the crease man moves away from the dodge.\nShoot on the run: hands away from the body, follow through to the far pipe.'),
  lxPlay('lp-141pnr','1-4-1: pick-and-roll up top','o141','P&R',['Offense','Pick','Shot'],[
    [1,'pick','M2',[11.3,-2.2]],[2,'dodge','M1',[12,-3.5],[9,-6.5]],[2,'skate','xM2',[9.5,-5]],[2,'skate','M2',[7.5,-1.5],[5.5,0]],
    [3,'pass','M1','M2'],[4,'shot','M2','goal']],
    'M2 steps up from the crease and sets a pick on M1\'s defender (hold still, wide base).\nM1 runs his defender off the pick; M2 rolls back to the goal.\nIf the pick man\'s defender switches, M2 is open on the roll.'),
  lxPlay('lp-141skip','1-4-1: skip pass to the weak side','o141','Skip',['Offense','Shot'],[
    [1,'pass','M1','A2'],[2,'carry','A2',[4.5,-11]],[2,'skate','xM1',[8,-6]],[3,'pass','A2','A3'],[3,'skate','A3',[5.5,10.5]],[4,'shot','A3','goal']],
    'Ball to the wing. A2 sweeps up to draw the slide.\nWhen the defense shifts, skip it across the top of the crease to A3, who steps up and shoots.'),
  lxPlay('lp-222x','2-2-2: two-man game behind the goal','o222','Behind',['Offense','Feed'],[
    [1,'pass','M1','A1'],[2,'carry','A1',[-4,-2]],[2,'pick','A2',[-3,1.5]],[3,'dodge','A1',[-1.5,3],[1,6.5]],[3,'skate','M3',[4,-1],[3.5,2]],
    [4,'pass','A1','M3'],[5,'shot','M3','goal']],
    'Two attackmen behind the goal. A2 picks for A1, who comes around the far pipe.\nThe crease middie slides across to the back side.\nFeed or finish: if the goalie stays home, A1 can tuck it in at the pipe.'),
  lxPlay('lp-33horns','3-3: double pick for the shooter','o33','Horns',['Offense','Pick','Shot'],[
    [1,'pick','A2',[6,-7]],[1,'pick','A1',[6,7]],[2,'skate','M1',[8,-4],[9,-1.5]],[2,'pass','M2','M1'],[3,'shot','M1','goal']],
    'The two wing attackmen come up and pick for the top-side middie.\nM1 curls off the picks into the middle and catches the pass from M2 ready to shoot.\nShoot it on the catch: low to high or high to low.'),
  lxPlay('lp-132wheel','1-3-2: wheel motion','o132','Wheel',['Offense','Motion'],[
    [1,'pass','M1','M2'],[2,'skate','M1',[10,8],[8,12]],[2,'skate','A3',[1,13],[-2,9]],[2,'skate','A2',[-4,2]],[2,'carry','M2',[10,-9]],
    [3,'pass','M2','M3'],[4,'dodge','M3',[8,2],[6,4]],[5,'shot','M3','goal']],
    'Pass and rotate: M1 passes to the wing and fills the far side, everyone moves one spot around.\nKeep 5 yards apart and the middle open.\nThe middle man catches and dodges right away.'),
  lxPlay('lp-43','Fast break 4 v 3: box to the back pipe','fb43','4v3',['Transition','Fast break'],[
    [1,'carry','M1',[13,-6]],[1,'skate','xD1',[10,-3]],[2,'pass','M1','A1'],[2,'skate','xD1',[9.5,3]],[3,'pass','A1','A3'],[3,'skate','xD3',[3,5]],[3,'skate','xD2',[3.5,1.5]],
    [4,'pass','A3','A2'],[5,'shot','A2','goal']],
    'The middie pushes it into the box and draws the point man.\nMove it quickly around the box: top to top, top to bottom, across to the back pipe.\nNever pass across the middle up top. Finish from in close.'),
  lxPlay('lp-32','Fast break 3 v 2: draw and dump','fb32','3v2',['Transition','Fast break'],[
    [1,'carry','M1',[10,-1]],[1,'skate','xD1',[9,-1]],[2,'pass','M1','A2'],[2,'skate','xD2',[5,4]],[3,'pass','A2','A1'],[4,'shot','A1','goal']],
    'The carrier goes hard at the goal until the top defender commits.\nDump it to the open attackman, who moves it across before the crease man recovers.'),
  // team defense
  lxPlay('lp-dadj','Adjacent slide on a top dodge','dman','Adj',['Defense','Slide'],[
    [1,'dodge','M1',[10,-5],[7.5,-4.5]],[1,'skate','xLSM1',[9,-4.5]],[1,'skate','xD1',[6.5,-6]],[1,'back','xLSM3',[5,-8.5]],[1,'skate','xD3',[2.5,-1.5]],
    [2,'pass','M1','A2'],[2,'skate','xLSM3',[5.5,-11]],[3,'shot','A2','goal']],
    'The dodger beats his man up top. The defender next to the ball (adjacent) slides early.\nEveryone else rotates one man toward the ball; the crease is covered first.\nAfter the slide, recover to the open man and talk: "I\'m hot, two!"'),
  lxPlay('lp-dcrease','Crease slide on an X dodge','dman141','Crease',['Defense','Slide'],[
    [1,'pass','M1','A2'],[2,'pass','A2','A1'],[3,'dodge','A1',[-2.5,3],[0,6.5]],[3,'skate','xD3',[-1.5,3.5],[.5,5.5]],[3,'skate','xM3',[1.8,5.2]],[3,'back','xM2',[4,1.5]],
    [4,'pass','A1','M3'],[4,'skate','xM2',[5,3.5]]],
    'The ball carrier turns the corner at goal line extended. The crease defender slides to meet him at the cage.\nThe top man drops to fill the crease, the rest of the defense rotates behind him.\nGoalie calls "Ball behind, X!" and the slide.'),
  lxPlay('lp-dzone','Zone shift with the ball','dzone','Zone',['Defense','Zone'],[
    [1,'pass','M1','A2'],[1,'skate','xD1',[5,-11]],[1,'skate','xM1',[8,-8]],[1,'skate','xLSM1',[5,-3]],[1,'skate','xM2',[9,1]],[1,'skate','xD2',[4,5]],
    [2,'pass','A2','A1'],[2,'skate','xD3',[-3,-2]],[2,'skate','xD1',[3,-8]]],
    'Each defender guards an area, not a man. The whole zone slides toward the ball.\nThe player in the area of the ball plays it; the crease is always covered.\nTalk the ball around: "Ball top!", "Ball wing!", "Ball X!".'),
  // man-up / man-down
  lxPlay('lp-emo33','Man-up 3-3: skip to the back pipe','emo33','EMO 1',['Man-up','Shot'],[
    [1,'pass','M2','M1'],[1,'skate','xM1',[10,-7]],[2,'pass','M1','A2'],[2,'skate','xD1',[3.5,-7.5]],[3,'pass','A2','A1'],[3,'skate','A1',[2.5,6]],[4,'shot','A1','goal']],
    'Move the ball fast; the man-down defense can\'t cover everyone.\nBall up top, down to the low man, then skip across the crease to the back pipe.\nThe back-pipe man steps in toward the goal on the catch and finishes.'),
  lxPlay('lp-emo141','Man-up 1-4-1: X feeds the crease','emo141','EMO 2',['Man-up','Feed'],[
    [1,'pass','M1','A1'],[2,'carry','A1',[-3.5,-3.5]],[2,'skate','M3',[4.5,1.5]],[3,'pass','A1','M3'],[4,'shot','M3','goal']],
    'Ball behind to X. X walks toward the top side to pull the low defender.\nThe back-side crease man steps into the open space; hit him in the stick.'),
  lxPlay('lp-md','Man-down: rotate to the ball','md33','MD',['Man-down','Defense'],[
    [1,'pass','M2','M1'],[1,'skate','xM1',[10,-7]],[1,'skate','xM2',[8.5,-1.5]],[1,'skate','xD3',[3,-2]],[2,'pass','M1','A2'],[2,'skate','xD1',[3.5,-7]],[2,'skate','xM1',[8.5,-5]],[2,'skate','xD2',[3,2]]],
    'Five defenders in a box with one in the middle. Rotate as one unit toward the ball.\nSticks in the passing lanes; give up the outside shot, never the crease.\nThe goalie calls every pass.'),
  // rides, clears, faceoffs
  lxPlay('lp-clear','Clear: goalie to the D up the sideline','clear','Clear 1',['Clear'],[
    [1,'skate','D1',[78,-21]],[1,'skate','M1',[48,-24]],[1,'skate','xA1',[76,-16]],[2,'pass','G1','D1'],[3,'carry','D1',[66,-23],[56,-24]],[3,'skate','xM1',[50,-20]],
    [4,'pass','D1','M1'],[5,'carry','M1',[36,-22]]],
    'The goalie makes the save and turns: D1 breaks to the sideline at goal line extended.\nOutlet pass, then D1 carries up the sideline to draw the riding middie.\nHit the middie breaking up field before the ride closes. Count: 4 players must stay behind midfield, so the clear is 7 against 6.'),
  lxPlay('lp-clear2','Clear: switch the field through the middle','clear','Clear 2',['Clear'],[
    [1,'skate','D2',[78,21]],[1,'skate','D3',[66,-1]],[2,'pass','G1','D3'],[3,'pass','D3','D2'],[3,'skate','M3',[46,22]],[3,'skate','xA2',[74,12]],
    [4,'carry','D2',[64,22]],[5,'pass','D2','M3'],[6,'carry','M3',[34,20]]],
    'When the ride takes away one side, swing it through the middle defender to the far side.\nThe far middie breaks up the sideline for the long pass.\nSafe passes only: no passes across the front of your own goal.'),
  lxPlay('lp-ride','Ride: force it to the sideline','ride','Ride',['Ride'],[
    [1,'skate','A1',[-1,-4]],[1,'skate','A2',[2,-12]],[1,'skate','A3',[4,11]],[1,'skate','M2',[22,-2]],[2,'pass','xG1','xD1'],[2,'skate','A2',[-.5,-16.5]],[2,'skate','M1',[15,-20]],
    [3,'carry','xD1',[6,-24]],[3,'skate','M1',[10,-24]],[3,'skate','A1',[3,-20]]],
    'Attack pressures the goalie and the outlets; never let the ball go through the middle.\nWhen it goes to the sideline, two players trap it against the line.\nMiddies play the passing lanes up field and count: who\'s the open man?'),
  lxPlay('lp-fo','Faceoff: clamp and exit to the wing','fo','FO 1',['Faceoff'],[
    [1,'pass','FOGO1',[41.5,-5]],[1,'skate','M1',[41.5,-8]],[1,'skate','xM1',[39,-12]],[2,'ground','M1',[41.5,-5.5]],[3,'carry','M1',[33,-9],[24,-11]],[3,'skate','FOGO1',[34,-3]]],
    'The FOGO clamps the ball and pops it out to his top wing.\nThe wing runs through the ground ball with two hands on the stick and goes up field.\nThe FOGO follows as the second option. Wing players are released on the whistle.'),
  lxPlay('lp-fo2','Faceoff: win forward to a fast break','fo','FO 2',['Faceoff','Fast break'],[
    [1,'carry','FOGO1',[36,-1],[28,-1]],[1,'skate','M1',[30,-14]],[1,'skate','LSM1',[38,10]],[1,'skate','xFOGO1',[36,2]],
    [2,'carry','FOGO1',[18,-2]],[2,'skate','A1',[11,-7]],[2,'skate','xD2',[4,-1]],[3,'pass','FOGO1','A1'],[4,'pass','A1','A3'],[5,'shot','A3','goal']],
    'The FOGO wins it forward to himself and goes. His wing fills one lane, the attack spread out to make a box.\nPush it hard to the restraining line before the defense sets up: four against three.'),
  lxPlay('lp-draw','Draw: control to the circle player','draw','Draw 1',['Draw'],[
    [1,'pass','M1',[45,-5]],[1,'skate','M2',[45.5,-5.5]],[1,'skate','xA1',[45,-4]],[2,'ground','M2',[45,-5]],[3,'carry','M2',[52,-10]]],
    'The draw taker flicks the ball up and toward her own circle player on the top side.\nThe circle player times her run to catch it in the air or scoop it before the opponent.\nCircle players stay outside the center circle until the whistle.')];
/* ================= playbooks by age ================= */
export const LX_BOOKS=[
  {id:'youth',name:'Youth (U10–U12)',note:'One settled offense, fast breaks, a simple clear and the faceoff or draw.',plays:['lp-231split','lp-141pnr','lp-43','lp-32','lp-dadj','lp-clear','lp-fo','lp-draw']},
  {id:'u14',name:'U14 / middle school',note:'Two sets, picks, slides, man-up and man-down, clears and a ride.',plays:['lp-231x','lp-231split','lp-141pnr','lp-141skip','lp-43','lp-32','lp-dadj','lp-dcrease','lp-emo33','lp-md','lp-clear','lp-ride','lp-fo','lp-draw']},
  {id:'hs',name:'High school',note:'The whole pack: every offense, defense, man-up, man-down, clear, ride, faceoff and draw.',plays:null},
  {id:'girls',name:'Girls',note:'Offense and defense that work 7 v 7, fast breaks, clears and the draw.',plays:['lp-231split','lp-141pnr','lp-141skip','lp-33horns','lp-43','lp-32','lp-dadj','lp-dzone','lp-clear','lp-clear2','lp-draw']}];
for(const b of LX_BOOKS) if(!b.plays) b.plays=LX_PACK.filter(e=>e.id!=='lp-draw').map(e=>e.id);
