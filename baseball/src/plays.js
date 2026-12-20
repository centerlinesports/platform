// Baseball's play library for the Playbook (shared/planner/playbook.js): defensive setups, the
// starter play pack and playbooks by age, plus the little drawing language the starter drills use
// too. Everything here is original, drawn from standard baseball terms that nobody owns.
//
// Positions are written in FEET from home plate on a 90 ft diamond: [fx, fy] where fx is to the
// right (toward first base, negative = the third-base side) and fy is out toward center field
// (negative = behind home plate). First base is [63.64, 63.64], second [0, 127.28], third
// [-63.64, 63.64] and the rubber [0, 60.5]. The infield is drawn the same size on every field size
// (sport.js), so the same feet fit Little League too.
// Pack plays and starter drills are built once when the app starts and are never saved in the
// coach's data, so a new app version can improve them; adding one makes the coach's own copy.
import { newDrill, normDrill } from '../../shared/planner/data.js';
import { HP, U } from './sport.js';
import { uid } from '../../shared/planner/util.js';

const bsR=v=>Math.round(v*100)/100;
export const bsX=fx=>bsR(HP.x+fx*U), bsY=fy=>bsR(HP.y-fy*U);
// Named spots a line can go to: the bases, and where a fielder stands to take a throw at one.
export const BS_SPOT={home:[0,0],first:[63.64,63.64],second:[0,127.28],third:[-63.64,63.64],rubber:[0,60.5],
  cov1:[61,66],cov2:[1.5,124.5],cov3:[-61,66],covH:[0,1.5]};
const bsPt=t=>{ const p=typeof t==='string'?BS_SPOT[t]:t; return [bsX(p[0]),bsY(p[1])]; };
const BS_MOVES=['skate','back','carry','slide'];
export const BS_BLUE='#2563eb', BS_RED='#dc2626', BS_INK='#111827', BS_GRN='#16a34a', BS_ORG='#ea580c';

/* ---------------- the drawing language ----------------
   Objects:  ['A',role,num,fx,fy]  a defense player (key: role plus its number if it has one: SS, IF2)
             ['B',role,num,fx,fy]  an offense player (key: 'x' + role + number: xB, xR1)
             ['coach',fx,fy,num]   (key: CO + num)   ['ball',fx,fy]   ['balls',fx,fy] (a bucket)
             ['cone'|'disc'|'base'|'tee',fx,fy]   ['screen'|'hnet',fx,fy,rot] (an L-screen or a
             hitting net; rot 0 faces right, 90 faces home plate)   ['rebounder'|'ladder'|'hurdle',fx,fy,rot]
   Lines:    [step, kind, who, ...targets]. A move (run, run with ball, slide, shuffle) starts where
             that player is and goes through the target points. A throw, pitch, ground ball or fly
             ball starts at the player who has the ball; its target is a point, a named spot
             (BS_SPOT: home, first, second, third, cov1…) or a player key (where that player is at
             the end of the step's moves). It can also start from a point ([fx,fy]).
             An optional last element {color, end, stop} styles the line. */
export function bsObjs(list){
  const objs=list.map(e=>{ const [t]=e;
    if(t==='A'||t==='B'){ const [,role,num,fx,fy]=e; return {id:uid(),type:'player',role,num,team:t,x:bsX(fx),y:bsY(fy)}; }
    if(t==='coach') return {id:uid(),type:'coach',num:e[3]||1,x:bsX(e[1]),y:bsY(e[2])};
    if(t==='ball') return {id:uid(),type:'puck',x:bsX(e[1]),y:bsY(e[2])};
    if(t==='balls') return {id:uid(),type:'pucks',x:bsX(e[1]),y:bsY(e[2])};
    if(t==='screen'||t==='hnet') return {id:uid(),type:t==='screen'?'net':'minigoal',rot:e[3]??90,x:bsX(e[1]),y:bsY(e[2])};
    const o={id:uid(),type:t,x:bsX(e[1]),y:bsY(e[2])}; if(e[3]) o.rot=e[3]; return o; });
  // A ball written right next to a player is moved just outside the player's circle (in the same
  // direction), so it can be seen and is still close enough for that player's first throw.
  for(const b of objs){ if(b.type!=='puck') continue; const near=objs.filter(o=>(o.type==='player'||o.type==='coach')&&Math.hypot(o.x-b.x,o.y-b.y)<3.4); if(near.length!==1) continue; const p=near[0];
    const vx=b.x-p.x, vy=b.y-p.y, l=Math.hypot(vx,vy)||1; b.x=bsR(p.x+vx/l*3.6); b.y=bsR(p.y+(l>1e-6?vy/l:1)*3.6); }
  return objs; }
const bsKey=o=>o.type==='coach'?'CO'+(o.num||1):(o.team==='B'?'x':'')+o.role+(o.num||'');
export function bsLines(objs,spec,where){
  const pos={}; for(const o of objs) if(o.type==='player'||o.type==='coach') pos[bsKey(o)]=[o.x,o.y];
  const out=[], steps=[...new Set(spec.map(s=>s[0]))].sort((a,b)=>a-b);
  const opt=s=>{ const z=s[s.length-1]; return z&&typeof z==='object'&&!Array.isArray(z)?z:{}; };
  const tg=s=>s.slice(3).filter(z=>typeof z==='string'||Array.isArray(z));
  const ln=(kind,pts,step,o,who)=>({id:uid(),kind,color:o.color||(who&&who[0]==='x'?BS_RED:kind==='skate'?BS_BLUE:BS_INK),step,stop:!!o.stop,actor:null,points:pts.map(([x,y])=>({x:bsR(x),y:bsR(y)})),...(o.end?{end:o.end}:{})});
  for(const st of steps){ const items=spec.filter(s=>s[0]===st), start={...pos};
    for(const s of items){ if(!BS_MOVES.includes(s[1])) continue; const k=s[2]; if(!pos[k]) throw new Error(`${where}: no player ${k}`);
      const pts=[pos[k],...tg(s).map(bsPt)]; out.push(ln(s[1],pts,st,opt(s),k)); pos[k]=pts[pts.length-1]; }
    for(const s of items){ if(BS_MOVES.includes(s[1])) continue; const k=s[2], from=Array.isArray(k)?bsPt(k):start[k]; if(!from) throw new Error(`${where}: no player ${k}`);
      const t=tg(s)[0]; let end;
      if(typeof t==='string'&&!BS_SPOT[t]){ if(!pos[t]) throw new Error(`${where}: no player ${t}`); end=pos[t]; }
      else end=bsPt(t);
      out.push(ln(s[1],[from,end],st,opt(s),Array.isArray(k)?'':k)); } }
  return out; }
// A drill or play from objects and lines in the language above.
export function bsDrill(name,view,objList,spec,where){ const d=newDrill(name); d.view=view; d.objects=bsObjs(objList); d.lines=bsLines(d.objects,spec,where||name); return d; }

/* ================= setups (the Playbook's formations) ================= */
// The nine in their usual spots, then a few changes for each situation. A ball sits with the pitcher.
const BS_POS={P:[0,58],C:[0,-10],'1B':[58,82],'2B':[32,135],SS:[-32,135],'3B':[-58,82],LF:[-150,240],CF:[0,300],RF:[150,240]};
const bsDef=(ch={})=>Object.entries({...BS_POS,...ch}).map(([r,p])=>['A',r,0,p[0],p[1]]);
const BS_BAT=['B','B',0,-6,1], BS_BALL=['ball',0,57];
const BS_R1=['B','R',1,52,76], BS_R2=['B','R',2,-8.5,118.8], BS_R3=['B','R',3,-58.7,55.9];
const HOLD={'1B':[64,66]}, DP={'2B':[24,124],SS:[-24,124]};
const bsF=(id,name,side,group,list,extra={})=>({id,name,side,group,...extra,objs:()=>bsObjs(list)});
export const BS_FORMS=[
  bsF('base','Bases empty','defense','Defense',[...bsDef(),BS_BAT,BS_BALL],{view:'full'}),
  bsF('dp','Double play depth (runner on 1st)','defense','Defense',[...bsDef({...HOLD,...DP}),BS_BAT,BS_R1,BS_BALL]),
  bsF('inin','Infield in (runner on 3rd)','defense','Defense',[...bsDef({'1B':[52,58],'2B':[24,98],SS:[-24,98],'3B':[-52,58]}),BS_BAT,BS_R3,BS_BALL]),
  bsF('nodbl','No doubles (late innings)','defense','Defense',[...bsDef({'1B':[63,74],'3B':[-63,74],LF:[-165,265],CF:[0,335],RF:[165,265]}),BS_BAT,BS_BALL],{view:'full'}),
  bsF('r1','Runner on 1st','offense','One runner',[...bsDef({...HOLD,...DP}),BS_BAT,BS_R1,BS_BALL]),
  bsF('r2','Runner on 2nd','offense','One runner',[...bsDef({'2B':[28,128],SS:[-26,126]}),BS_BAT,BS_R2,BS_BALL]),
  bsF('r3','Runner on 3rd','offense','One runner',[...bsDef({'3B':[-54,72]}),BS_BAT,BS_R3,BS_BALL]),
  bsF('r13','First and third','offense','Two or more runners',[...bsDef({...HOLD,...DP,'3B':[-54,72]}),BS_BAT,BS_R1,BS_R3,BS_BALL]),
  bsF('r12','Runners on 1st and 2nd','offense','Two or more runners',[...bsDef({...HOLD,...DP}),BS_BAT,BS_R1,BS_R2,BS_BALL]),
  bsF('r123','Bases loaded','offense','Two or more runners',[...bsDef({...HOLD,...DP,'3B':[-56,76]}),BS_BAT,BS_R1,BS_R2,BS_R3,BS_BALL]),
  bsF('bunt1','Bunt defense: runner on 1st','special','Bunt defense',[...bsDef({...HOLD,'3B':[-52,70],'2B':[28,126],SS:[-26,126]}),BS_BAT,BS_R1,BS_BALL]),
  bsF('bunt12','Bunt defense: 1st and 2nd','special','Bunt defense',[...bsDef({...HOLD,'3B':[-54,72],'2B':[28,126],SS:[-20,122]}),BS_BAT,BS_R1,BS_R2,BS_BALL]),
  bsF('f13','First-and-third defense','special','First and third',[...bsDef({...HOLD,...DP,'3B':[-54,72]}),BS_BAT,BS_R1,BS_R3,BS_BALL]),
  bsF('cut0','Ball to the outfield, bases empty','flag','Cutoffs and relays',[...bsDef(),BS_BAT,BS_BALL],{view:'full'}),
  bsF('cut1','Ball to the outfield, runner on 1st','flag','Cutoffs and relays',[...bsDef({...HOLD,...DP}),BS_BAT,BS_R1,BS_BALL],{view:'full'}),
  bsF('cut2','Ball to the outfield, runner on 2nd','flag','Cutoffs and relays',[...bsDef({'2B':[28,128],SS:[-26,126]}),BS_BAT,BS_R2,BS_BALL],{view:'full'})];

/* ================= starter play pack ================= */
const bsForm=id=>BS_FORMS.find(f=>f.id===id);
function bsPlay(id,name,form,call,tags,spec,notes,view){
  const f=bsForm(form); if(!f) throw new Error('no formation '+form);
  const d=newDrill(name); d.view=view||f.view||'half'; d.minutes=0; d.objects=f.objs(); d.lines=bsLines(d.objects,spec,id);
  Object.assign(d,{formation:f.name,tags,call:call||'',notes:notes||''});
  return {id,tags,starter:true,drill:normDrill(d)}; }
const PITCH=[1,'pitch','P','home'];
export const BS_PACK=[
  // double plays and infield plays
  bsPlay('bp-63','6-4-3 double play','dp','6-4-3',['Defense','Double play'],[PITCH,
    [2,'grounder','xB',[-24,117]],[2,'skate','SS',[-23.5,115]],[2,'skate','2B','cov2'],[2,'skate','1B','cov1'],[2,'skate','xR1',[14,113]],[2,'skate','xB',[22,22]],
    [3,'pass','SS','2B'],[3,'slide','xR1',[3,123]],[3,'skate','xB',[44,44]],[4,'pass','2B','1B'],[4,'skate','xB','first']],
    'Ground ball to the shortstop at double play depth.\nThe shortstop feeds chest-high to the second baseman, who comes across the bag and throws to first.\nGet the sure out at second first: the double play is the bonus.'),
  bsPlay('bp-46','4-6-3 double play','dp','4-6-3',['Defense','Double play'],[PITCH,
    [2,'grounder','xB',[22,117]],[2,'skate','2B',[21.5,115]],[2,'skate','SS','cov2'],[2,'skate','1B','cov1'],[2,'skate','xR1',[14,113]],[2,'skate','xB',[22,22]],
    [3,'pass','2B','SS'],[3,'slide','xR1',[3,123]],[3,'skate','xB',[44,44]],[4,'pass','SS','1B'],[4,'skate','xB','first']],
    'Ground ball to the second baseman. A short toss or a pivot feed to the shortstop coming to the bag.\nThe shortstop drags his foot over the back corner and throws to first, out of the runner\'s way.'),
  bsPlay('bp-543','5-4-3 around the horn','dp','5-4-3',['Defense','Double play'],[PITCH,
    [2,'grounder','xB',[-50,80]],[2,'skate','3B',[-49.5,78]],[2,'skate','2B','cov2'],[2,'skate','1B','cov1'],[2,'skate','xR1',[14,113]],[2,'skate','xB',[22,22]],
    [3,'pass','3B','2B'],[3,'slide','xR1',[3,123]],[3,'skate','xB',[44,44]],[4,'pass','2B','1B'],[4,'skate','xB','first']],
    'Ground ball to the third baseman, throw to the second baseman at the bag, then to first.\nThe second baseman catches it on the bag facing third, then turns and throws.'),
  bsPlay('bp-163','1-6-3: comebacker to the pitcher','dp','1-6-3',['Defense','Double play','Pitchers'],[PITCH,
    [2,'grounder','xB',[0,53]],[2,'skate','P',[0,54.5]],[2,'skate','SS','cov2'],[2,'skate','1B','cov1'],[2,'skate','xR1',[14,113]],[2,'skate','xB',[22,22]],
    [3,'pass','P','SS'],[3,'slide','xR1',[3,123]],[3,'skate','xB',[44,44]],[4,'pass','SS','1B'],[4,'skate','xB','first']],
    'Ball back to the pitcher. Turn to the glove side, find the shortstop and throw to the bag, not to the man.\nAgree before the pitch: shortstop or second baseman takes the throw (who covers depends on the hitter).'),
  bsPlay('bp-bunt1','Bunt defense: runner on 1st','bunt1','Bunt 1',['Defense','Bunt defense'],[PITCH,
    [2,'grounder','xB',[-18,30]],[2,'skate','3B',[-20,33]],[2,'skate','1B',[20,30]],[2,'skate','P',[-6,40]],[2,'skate','2B','cov1'],[2,'skate','SS','cov2'],[2,'skate','C',[-3,6]],[2,'skate','xR1',[22,106]],[2,'skate','xB',[24,24]],
    [3,'pass','3B','2B'],[3,'skate','xB','first'],[3,'skate','xR1',[3,124]]],
    'The first and third basemen charge on the bunt, the pitcher breaks to the middle, the second baseman covers first and the shortstop covers second.\nThe catcher calls where to throw: "Two!" only if it is a sure out, otherwise "One!" and take the out at first.'),
  bsPlay('bp-bunt12','Bunt defense: the wheel (1st and 2nd)','bunt12','Wheel',['Defense','Bunt defense'],[PITCH,
    [2,'grounder','xB',[-16,32]],[2,'skate','3B',[-18,35]],[2,'skate','SS','cov3'],[2,'skate','1B',[18,30]],[2,'skate','2B','cov1'],[2,'skate','P',[-6,42]],[2,'skate','xR2',[-38,92]],[2,'skate','xR1',[22,106]],[2,'skate','xB',[24,24]],
    [3,'pass','3B','SS'],[3,'slide','xR2',[-61.5,66.5]],[3,'skate','xB','first'],[3,'skate','xR1',[3,124]]],
    'With runners on first and second, everyone rotates: the third baseman charges, the shortstop runs to cover third, the second baseman covers first.\nGet the lead runner at third only on a hard bunt fielded early; otherwise take the out at first.'),
  bsPlay('bp-pick1','Pickoff at first','r1','Pick 1',['Defense','Pickoff','Pitchers'],[
    [1,'pass','P','1B'],[1,'slide','xR1',[62,62.5]],[2,'carry','1B',[61.5,65]]],
    'The first baseman holds the runner on the bag. Right-handed pitchers: a quick step-off or jump turn and a firm throw to the knees on the bag\'s inside corner.\nThe first baseman sweeps the tag down to the bag, not out to the runner.'),
  bsPlay('bp-pick2','Pickoff at second: daylight play','r2','Daylight',['Defense','Pickoff','Pitchers'],[
    [1,'skate','SS','cov2'],[1,'back','xR2',[-4.5,122.5]],[2,'pass','P','SS'],[2,'slide','xR2',[-.5,126.5]],[3,'carry','SS',[-1.5,126]]],
    'The shortstop breaks for the bag behind the runner. When the pitcher sees "daylight" between the shortstop and the runner, he turns and throws.\nA count play works too: the pitcher counts after coming set and turns on the count.'),
  bsPlay('bp-13d','First and third: cut at the middle','f13','Cut',['Defense','First and third'],[
    [1,'pitch','P','C'],[1,'skate','xR1',[22,106]],[1,'skate','SS','cov2'],[1,'skate','2B',[8,108]],[1,'back','xR3',[-50,50]],
    [2,'pass','C','2B'],[2,'skate','xR3',[-22,20]],[2,'skate','xR1',[8,118]],[3,'pass','2B','C'],[3,'slide','xR3',[-2,2]]],
    'On the steal of second the catcher throws through, and the second baseman steps up in front of the bag on the line of the throw.\nIf the runner on third breaks, the second baseman cuts the throw and fires home. If not, he lets it go through to the shortstop for the tag.'),
  bsPlay('bp-rundown','Rundown between 1st and 2nd','r1','Pickle',['Defense','Rundown'],[
    [1,'pass','P','1B'],[1,'skate','xR1',[34,92]],[1,'skate','SS','cov2'],[1,'skate','2B',[44,92]],
    [2,'carry','1B',[48,79]],[2,'skate','xR1',[22,106]],[3,'pass','1B','SS'],[3,'skate','SS',[12,116]],[3,'skate','xR1',[28,99]],[4,'carry','SS',[25,102]]],
    'Run the runner back toward the base he came from, ball held high so your partner sees it.\nOne throw if you can: the receiver calls "Now!" when the runner is close, catches and tags.\nAfter you throw, follow your throw and get out of the base path.'),
  bsPlay('bp-popLF','Pop-up behind short: outfielder has it','base','Priority',['Defense','Fly balls','Communication'],[PITCH,
    [2,'fly','xB',[-58,175]],[2,'skate','SS',[-50,168]],[2,'skate','LF',[-60,178]],[2,'skate','xB',[60,58]]],
    'Fly ball between the shortstop and the left fielder: the outfielder coming in has priority.\nCall it loud ("Ball! Ball! Ball!"). The infielder peels off at the call.\nCenter fielder over everyone; outfielders over infielders; shortstop over the rest of the infield.'),
  // cutoffs and relays
  bsPlay('bp-cutLF0','Single to left, bases empty','cut0','Cut 7',['Defense','Cutoff'],[PITCH,
    [2,'grounder','xB',[-110,190]],[2,'skate','LF',[-112,193]],[2,'skate','SS',[-40,150]],[2,'skate','2B','cov2'],[2,'skate','xB',[52,48],[66,62],[70,72]],
    [3,'pass','LF','SS'],[3,'skate','xB','first'],[4,'pass','SS','2B']],
    'The left fielder charges, fields it and throws to the shortstop, who lines up between him and second.\nThe second baseman covers second. Hit the cutoff man chest high and keep the batter at first.'),
  bsPlay('bp-cutRF1','Single to right, runner on 1st: throw to third','cut1','Cut 9-3',['Defense','Cutoff'],[PITCH,
    [2,'grounder','xB',[108,192]],[2,'skate','RF',[110,195]],[2,'skate','SS',[-8,106]],[2,'skate','3B','cov3'],[2,'skate','2B','cov2'],[2,'skate','P',[-95,40]],[2,'skate','1B','cov1'],[2,'skate','xR1',[2,128],[-40,88]],[2,'skate','xB',[52,48],[66,62],[72,74]],
    [3,'pass','RF','SS'],[3,'skate','xR1',[-58,68]],[3,'skate','xB','first'],[4,'pass','SS','3B'],[4,'slide','xR1',[-62.5,64.5]]],
    'With a runner on first, the right fielder throws toward third. The shortstop is the cutoff, lined up between the right fielder and third.\nThe pitcher backs up third, the second baseman covers second, the first baseman stays at first.\nThe third baseman calls the cut: "Cut two!" for the batter going to second, or nothing to let it through.'),
  bsPlay('bp-cutCF2','Single to center, runner on 2nd: throw home','cut2','Cut 8-H',['Defense','Cutoff'],[PITCH,
    [2,'grounder','xB',[8,225]],[2,'skate','CF',[7,228]],[2,'skate','1B',[4,75]],[2,'skate','C','covH'],[2,'skate','P',[8,-30]],[2,'skate','3B','cov3'],[2,'skate','SS','cov2'],[2,'skate','2B','cov1'],[2,'skate','xR2',[-42,92],[-66,64],[-56,48]],[2,'skate','xB',[52,48],[66,62],[72,74]],
    [3,'pass','CF','1B'],[3,'skate','xR2',[-8,8]],[3,'skate','xB','first'],[4,'pass','1B','C'],[4,'slide','xR2',[-1.5,2.5]]],
    'Throw home with a runner on second: the first baseman is the cutoff, about 45 feet in front of the plate, lined up with the throw.\nThe catcher calls it: "Cut!" to stop it, "Cut two!" to throw to second, nothing to let it go home. The pitcher backs up home.'),
  bsPlay('bp-relay','Double in the gap: the double relay','cut0','Relay',['Defense','Relay'],[PITCH,
    [2,'fly','xB',[-82,300]],[2,'skate','LF',[-84,296]],[2,'skate','CF',[-70,306]],[2,'skate','SS',[-50,215]],[2,'skate','2B',[-38,188]],[2,'skate','3B','cov3'],[2,'skate','1B','cov2'],[2,'skate','P',[-95,40]],[2,'skate','xB',[52,48],[66,64],[40,112],[6,128]],
    [3,'pass','LF','SS'],[3,'skate','xB',[-30,100]],[4,'pass','SS','3B'],[4,'slide','xB',[-62.5,64.5]]],
    'A ball in the gap: the shortstop goes out as the relay man and the second baseman trails him 30 feet back, in case of a bad throw.\nThe first baseman follows the runner to second, the pitcher backs up third.\nRelay man: hands up, turn to the glove side and throw.'),
  // offense
  bsPlay('bp-steal','Straight steal of second','r1','Steal',['Offense','Base running','Steal'],[
    [1,'pitch','P','C'],[1,'skate','xR1',[14,114]],[1,'skate','SS','cov2'],[2,'pass','C','SS'],[2,'slide','xR1',[1.5,126]]],
    'The runner goes on the pitcher\'s first move to the plate: a crossover step, stay low, eyes on the bag.\nPeek in after a few steps for the ball, then slide to the back corner, away from the tag.'),
  bsPlay('bp-hitrun','Hit and run','r1','H&R',['Offense','Hitting','Base running'],[
    [1,'pitch','P','home'],[1,'skate','xR1',[30,99]],[1,'skate','2B','cov2'],
    [2,'grounder','xB',[70,170]],[2,'skate','RF',[72,172]],[2,'skate','xR1',[4,128],[-40,88]],[2,'skate','xB',[52,48],[66,62],[72,74]],[2,'skate','3B','cov3'],
    [3,'pass','RF','3B'],[3,'skate','xB','first'],[3,'slide','xR1',[-62.5,64.5]]],
    'The runner goes with the pitch; the batter must swing and hit the ball on the ground.\nThe second baseman runs to cover second, so the hole on the right side opens: hit it there.\nWith a good jump the runner goes first to third.','full'),
  bsPlay('bp-sac','Sacrifice bunt','r1','Sac',['Offense','Bunting'],[PITCH,
    [2,'grounder','xB',[22,28]],[2,'skate','1B',[22,31]],[2,'skate','2B','cov1'],[2,'skate','SS','cov2'],[2,'skate','xR1',[16,112]],[2,'skate','xB',[34,34]],
    [3,'pass','1B','2B'],[3,'skate','xB','first'],[3,'slide','xR1',[1.5,126]]],
    'Square early, bat at the top of the zone, catch the ball with the bat and bunt it down a line.\nGive up the out at first to move the runner to second. The runner waits until the ball is down.'),
  bsPlay('bp-squeeze','Suicide squeeze','r3','Squeeze',['Offense','Bunting','Base running'],[
    [1,'pitch','P','home'],[1,'skate','xR3',[-34,30]],
    [2,'grounder','xB',[-10,28]],[2,'skate','P',[-10,31]],[2,'slide','xR3',[-1.5,2.5]],[2,'skate','xB',[30,30]],[2,'skate','2B','cov1'],
    [3,'pass','P','2B'],[3,'skate','xB','first']],
    'The runner on third breaks as the pitcher\'s arm comes forward. The batter has to bunt the pitch, wherever it is, on the ground.\nPut the bunt away from the pitcher and the runner scores; take the out at first.'),
  bsPlay('bp-dsteal','First and third: double steal','r13','Double',['Offense','Steal','Base running'],[
    [1,'pitch','P','C'],[1,'skate','xR1',[16,112]],[1,'skate','SS','cov2'],[1,'back','xR3',[-50,50]],
    [2,'pass','C','SS'],[2,'skate','xR3',[-20,18]],[2,'skate','xR1',[24,104]],[3,'pass','SS','C'],[3,'slide','xR3',[-1.5,2.5]]],
    'The runner on first steals. When the catcher throws to second, the runner on third breaks for home.\nThe runner on first can stop and get in a rundown to give the runner on third time to score.'),
  bsPlay('bp-tag','Tag up on a fly ball','r3','Tag',['Offense','Base running'],[PITCH,
    [2,'fly','xB',[-122,248]],[2,'skate','LF',[-120,246]],[2,'skate','xR3','third'],[2,'skate','C','covH'],
    [3,'skate','xR3',[-22,20]],[3,'pass','LF','C'],[4,'slide','xR3',[-1.5,2.5]]],
    'On a fly ball with less than two outs, the runner on third goes back to the bag and watches the ball.\nThe third-base coach yells "Go!" on the catch. Run hard straight down the line.','full'),
  bsPlay('bp-score2','Score from second on a single','r2','Score',['Offense','Base running'],[PITCH,
    [2,'grounder','xB',[-102,198]],[2,'skate','LF',[-100,200]],[2,'skate','xR2',[-42,92],[-67,66],[-58,52]],[2,'skate','xB',[52,48],[66,62],[72,74]],[2,'skate','C','covH'],
    [3,'pass','LF','C'],[3,'skate','xR2',[-6,6]],[3,'skate','xB','first'],[4,'slide','xR2',[-1.5,2.5]]],
    'The runner on second reads the ball through the infield and goes on contact with two outs.\nRound third in a banana route, touch the inside corner of the bag, and listen to the third-base coach.','full')];
/* ================= playbooks by age ================= */
export const BS_BOOKS=[
  {id:'youth',name:'Youth (U8–U10)',note:'Where to throw on a ground ball, a fly-ball priority, a cutoff and smart base running.',plays:['bp-163','bp-63','bp-popLF','bp-cutLF0','bp-steal','bp-tag','bp-score2']},
  {id:'u12',name:'U12 / Little League',note:'Double plays, the first bunt defense, cutoffs, a pickoff, rundowns and the basic plays on offense.',plays:['bp-63','bp-46','bp-163','bp-bunt1','bp-pick1','bp-rundown','bp-popLF','bp-cutLF0','bp-cutRF1','bp-cutCF2','bp-steal','bp-sac','bp-hitrun','bp-tag','bp-score2']},
  {id:'u14',name:'13U–14U (50/70)',note:'Adds the wheel play, the daylight pickoff, first-and-third on both sides, the double relay and the squeeze.',plays:null},
  {id:'hs',name:'High school',note:'The whole pack: double plays, bunt defenses, pickoffs, first and third, cutoffs and relays, and the offense.',plays:null}];
for(const b of BS_BOOKS) if(!b.plays) b.plays=BS_PACK.map(e=>e.id);
