// Volleyball's Playbook content: formations (serve receive in every rotation, attack spots,
// serving, defense) and the starter play pack. All plays are original diagrams of common
// volleyball ideas, written for this app. The Playbook engine (shared/planner/playbook.js)
// reads them through samples.js.
//
// Our team plays the RIGHT side of the net and faces left. Spots are written in meters:
// [distance from the net (+ on our side, − on theirs), distance from the middle of the court
// (− toward the top sideline, which is on our right, + toward the bottom)]. vbS() turns them
// into drawing units. A line's first point always starts on the player (or the ball) it moves;
// tests/smoke.mjs checks that every line in the pack finds one.
import { newDrill, normDrill } from '../../shared/planner/data.js';
import { CY, M } from './sport.js';

const vbR=v=>Math.round(v*100)/100;
export const vbS=([d,lat])=>[vbR(100+d*M),vbR(CY+lat*M)];
// The setter's target: at the net, just right of the middle.
export const VB_TGT=[0.8,-1.5];
// A player: role like 'OH1' (num 0 shows the bare role) on team A (ours) or B (the opponent).
// key: what the play builder calls it ('OH1', or 'xOH1' for an opponent).
function vbObj(role,team,spot){ const m=/^([A-Z]+?)(\d*)$/.exec(role), [x,y]=vbS(spot); return {type:'player',role:m[1],num:+(m[2]||0),team,x,y}; }
const vbKey=o=>(o.team==='B'?'x':'')+o.role+(o.num||'');
// The ball sits just in front of the player who has it (toward the net).
export function vbBallAt(spot){ const [x,y]=vbS(spot); return [vbR(x+(spot[0]>0?-1.9:1.9)),vbR(y+1.1)]; }
function vbBall(spot){ const [x,y]=vbBallAt(spot); return {type:'puck',x,y}; }

/* ================= formations ================= */
// {id, name, side, group, view, objs()}: side picks the ＋ Play tab (offense = Serve receive,
// special = Offense and serving, defense = Defense).
const vbF=(id,name,side,group,objs,view)=>({id,name,side,group,objs,...(view?{view}:{})});
// Serve receive: our six (the libero in for the back-row middle) and the opponent's server.
const VB_OPPSRV=[-10,2.5];
const vbRecv=ps=>()=>[...Object.entries(ps).map(([r,s])=>vbObj(r,'A',s)),vbObj('DS','B',VB_OPPSRV),vbBall(VB_OPPSRV)];
// A 5-1 in each rotation, named by where the setter starts. Every spot keeps the overlap rule:
// each front-row player ahead of the back-row player behind them, and the order across each row.
const VB_R={
  s1:{S:[8.2,-3.9],OH1:[6,-2.8],MB2:[.9,-.6],OPP:[.9,3.6],OH2:[6,2.9],L:[6.6,.1]},
  s6:{S:[3.2,-1.6],OH1:[6.6,-3],MB2:[.9,-3.6],OPP:[1,-2.2],OH2:[5.8,3],L:[6.6,.4]},
  s5:{S:[2.4,3.8],OH1:[6.6,-.3],L:[6.6,-3],OPP:[.9,-3.8],OH2:[5.6,2.2],MB1:[.9,3.4]},
  s4:{S:[.7,3.6],MB1:[.9,1.4],OH2:[5.6,-3],OPP:[8.2,-3.9],L:[6.6,0],OH1:[6.6,3]},
  s3:{S:[.7,-1],MB1:[.9,-3.4],OH1:[5.6,3.1],L:[6.6,.3],OPP:[8.2,-.4],OH2:[6.6,-3]},
  s2:{S:[.7,-2.4],OH1:[5.6,2.4],MB2:[.9,3.5],OPP:[3,3.9],OH2:[6.6,0],L:[6.6,-3]}};
// Attack spots: the setter at the target with the ball, hitters ready to approach, the
// opponent's front row at the net.
const VB_ATK={S:VB_TGT,OH1:[4.2,4.2],MB1:[3,-.2],OPP:[4.2,-4],OH2:[7,.8],L:[6.6,-2.6]};
const VB_OPPNET={OH:[-.6,-3.4],MB:[-.6,0],OPP:[-.6,3.4]};
const vbAtk=()=>[...Object.entries(VB_ATK).map(([r,s])=>vbObj(r,'A',s)),...Object.entries(VB_OPPNET).map(([r,s])=>vbObj(r,'B',s)),vbBall(VB_TGT)];
// Base defense before the opponent attacks: front row at the net, back row in its zones.
const VB_BASE={OPP:[.6,-3.2],MB1:[.6,-.2],OH1:[.6,3.2],S:[6.4,-3.6],DS:[8,0],L:[6.4,3.6]};
// The opponent sets their outside hitter (their left side is our top) or their opposite (our bottom).
const vbDef=side=>()=>{ const top=side==='L';
  return [...Object.entries(VB_BASE).map(([r,s])=>vbObj(r,'A',s)),vbObj('S','B',[-.8,1.5]),vbObj(top?'OH':'OPP','B',[-4,top?-4.2:4.2]),vbObj('MB','B',[-3,.2]),vbBall([-.8,1.5])]; };
export const VB_FORMS=[
  vbF('s1','5-1: setter in 1','offense','5-1 serve receive',vbRecv(VB_R.s1)),
  vbF('s6','5-1: setter in 6','offense','5-1 serve receive',vbRecv(VB_R.s6)),
  vbF('s5','5-1: setter in 5','offense','5-1 serve receive',vbRecv(VB_R.s5)),
  vbF('s4','5-1: setter in 4','offense','5-1 serve receive',vbRecv(VB_R.s4)),
  vbF('s3','5-1: setter in 3','offense','5-1 serve receive',vbRecv(VB_R.s3)),
  vbF('s2','5-1: setter in 2','offense','5-1 serve receive',vbRecv(VB_R.s2)),
  vbF('w','W receive (5 passers)','offense','Youth serve receive',vbRecv({S:[.8,-1.2],OPP:[4.4,-3.2],MB1:[4.6,.2],OH1:[4.4,3.3],DS:[7.2,-1.8],OH2:[7.2,1.8]})),
  vbF('f42','4-2: setter in front','offense','Youth serve receive',vbRecv({S:[.8,-2.6],MB1:[.9,-.2],OH1:[5.4,3.2],OH2:[6.6,-3.2],L:[7,0],DS:[6.8,3.4]})),
  vbF('atk','Attack spots (5-1)','special','Offense',vbAtk),
  vbF('free','Free ball','special','Transition',()=>[...Object.entries(VB_BASE).map(([r,s])=>vbObj(r,'A',s)),vbObj('DS','B',[-5,1]),vbBall([-5,1])]),
  vbF('cover','Cover the hitter','special','Transition',()=>[...Object.entries({S:VB_TGT,OH1:[4,4.2],MB1:[3,0],OPP:[4,-4],L:[6.5,1.5],DS:[7.5,-2]}).map(([r,s])=>vbObj(r,'A',s)),vbObj('MB','B',[-.5,2.8]),vbObj('OPP','B',[-.5,3.8]),vbBall(VB_TGT)]),
  vbF('serve','Serving (setter in 1)','special','Serving',()=>[...Object.entries({S:[10,-3],OH1:[1,-3],MB2:[1,0],OPP:[1,3],OH2:[6.5,3],L:[6.5,0]}).map(([r,s])=>vbObj(r,'A',s)),
    ...Object.entries({OH1:[-6.2,2.8],L:[-6.6,0],OH2:[-6.2,-2.8],S:[-3,1.5]}).map(([r,s])=>vbObj(r,'B',s)),vbBall([10,-3])],'full'),
  vbF('defL','Base vs their outside','defense','Defense',vbDef('L')),
  vbF('defR','Base vs their opposite','defense','Defense',vbDef('R'))];

/* ================= play builder ================= */
export const vbLn=(kind,pts,step,color='#111827',extra={})=>({kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x:vbR(x),y:vbR(y)})),...extra});
const VB_K='#111827', VB_BLK='#9333ea', VB_OPP='#dc2626';
// acts: ['mv'|'shuf'|'app'|'blk', who, [spots…], step] moves a player (who = 'OH1', 'xOH'…);
// ['serve'|'pass'|'set', who, to, step] moves the ball to a player (where they are at that
// moment) or to a spot; ['hit', who, spot, step] attacks to a spot. Spots are meters.
export function vbBuild(id,name,form,call,tags,notes,acts){
  const f=VB_FORMS.find(x=>x.id===form); if(!f) throw new Error('no formation '+form);
  const d=newDrill(name); d.view=f.view||'full'; d.minutes=0; d.objects=f.objs(); d.lines=[];
  d.formation=f.name; d.tags=tags; d.call=call||''; d.notes=notes||'';
  const pos={}; for(const o of d.objects) if(o.type==='player') pos[vbKey(o)]=[o.x,o.y];
  const b0=d.objects.find(o=>o.type==='puck'); let ball=[b0.x,b0.y];
  const P=k=>{ if(!pos[k]) throw new Error(`${id}: no player ${k}`); return pos[k]; };
  for(const [act,who,a,b] of acts){
    if(act==='serve'||act==='pass'||act==='set'||act==='hit'){ P(who); const to=typeof a==='string'?[...P(a)]:vbS(a);
      d.lines.push(vbLn(act==='hit'?'shot':act,[ball,to],b,who[0]==='x'?VB_OPP:VB_K)); ball=to; continue; }
    const kind={mv:'skate',shuf:'back',app:'approach',blk:'block'}[act]; if(!kind) throw new Error(id+': '+act);
    const from=P(who), pts=[from,...a.map(s=>vbS(s))], col=who[0]==='x'?VB_OPP:act==='blk'?VB_BLK:VB_K;
    d.lines.push(vbLn(kind,pts,b,col));
    pos[who]=pts[pts.length-1];
  }
  return d; }

/* ================= the play pack ================= */
// [id, name, formation, call, tags, notes, acts]
const VP_T=VB_TGT, VP_L4=[.8,3.6], VP_Q1=[.8,-.6], VP_R2=[.8,-3.8], VP_CROSS=[-6.5,-3], VP_LINE4=[-7.5,4], VP_LINE2=[-7.5,-4];
const VP_LIST=[
  // ---- 5-1 serve receive, one per rotation ----
  ['vp-s1','Setter in 1: pass and set the outside','s1','Rotation 1',['Serve receive','5-1','Outside'],
    'Three passers: OH1, the libero and OH2. The setter hides deep in zone 1 and releases on the serve.\nAfter the pass the front row switches: OH1 to the left, the opposite to the right, the middle stays.\nHigh ball to OH1 on the left, swing cross-court.',
    [['serve','xDS','L',1],['mv','S',[VP_T],1],['pass','L','S',2],['mv','OH1',[[3.8,4.3]],2],['mv','OPP',[[3.5,-4.2]],2],['mv','MB2',[[2.8,0]],2],
     ['app','OH1',[VP_L4],3],['app','MB2',[VP_Q1],3],['app','OPP',[VP_R2],3],['set','S','OH1',3],['hit','OH1',VP_CROSS,4]]],
  ['vp-s6','Setter in 6: back set to the opposite','s6','Rotation 6',['Serve receive','5-1','Right side'],
    'The setter hides behind the opposite and runs up the middle on the serve.\nThe opposite clears out to the right; OH1, the libero and OH2 pass.\nBack set to the opposite on the right, hit down the line.',
    [['serve','xDS','OH1',1],['mv','S',[VP_T],1],['mv','OPP',[[3.5,-4.2]],1],['pass','OH1','S',2],['mv','MB2',[[2.8,0]],2],
     ['app','OH2',[[3.6,3.8],VP_L4],3],['app','MB2',[VP_Q1],3],['app','OPP',[VP_R2],3],['set','S','OPP',3],['hit','OPP',VP_LINE2,4]]],
  ['vp-s5','Setter in 5: quick to the middle','s5','Rotation 5',['Serve receive','5-1','Quick'],
    'The setter hides behind the middle in zone 5 and runs along the net to the target.\nOH1 and the libero pass; OH2 passes short and swings out left.\nThe middle steps off the net and hits a quick in front of the setter.',
    [['serve','xDS','OH1',1],['mv','S',[[1.6,1.6],VP_T],1],['pass','OH1','S',2],['mv','MB1',[[2.8,.2]],2],['mv','OH2',[[3.8,4.3]],2],
     ['app','OH2',[VP_L4],3],['app','MB1',[VP_Q1],3],['set','S','MB1',3],['hit','MB1',[-4,.5],4]]],
  ['vp-s4','Setter in 4: outside, opposite in the back row','s4','Rotation 4',['Serve receive','5-1','Outside','Back row'],
    'The setter starts at the net on the left and slides right to the target.\nOH2 passes from the right and swings left; the opposite comes from the back row.\nHigh ball to OH2, hit down the line.',
    [['serve','xDS','OH1',1],['mv','S',[VP_T],1],['pass','OH1','S',2],['mv','OH2',[[4,4.3]],2],['mv','MB1',[[2.8,0]],2],
     ['app','OH2',[VP_L4],3],['app','MB1',[VP_Q1],3],['app','OPP',[[5.5,-3.6],[3.6,-3.2]],3],['set','S','OH2',3],['hit','OH2',VP_LINE4,4]]],
  ['vp-s3','Setter in 3: back quick behind the setter','s3','Rotation 3',['Serve receive','5-1','Quick'],
    'The setter is already at the net; the middle starts right beside them.\nOH1, the libero and OH2 pass. OH1 swings out left as the decoy.\nThe middle hits a quick just behind the setter.',
    [['serve','xDS','OH2',1],['mv','S',[VP_T],1],['pass','OH2','S',2],['mv','MB1',[[2.8,-3]],2],['mv','OH1',[[3.8,4.3]],2],
     ['app','OH1',[VP_L4],3],['app','MB1',[[.8,-2.6]],3],['set','S','MB1',3],['hit','MB1',[-4,-2.5],4]]],
  ['vp-s2','Setter in 2: high ball to the outside','s2','Rotation 2',['Serve receive','5-1','Outside'],
    'The setter is front right, a step from the target. Two hitters in front: OH1 and the middle.\nThe libero, OH2 and OH1 pass; the opposite hides in zone 5.\nHigh ball to OH1 on the left, swing cross-court.',
    [['serve','xDS','L',1],['mv','S',[VP_T],1],['pass','L','S',2],['mv','OH1',[[3.8,4.3]],2],['mv','MB2',[[2.8,.2]],2],
     ['app','OH1',[VP_L4],3],['app','MB2',[VP_Q1],3],['set','S','OH1',3],['hit','OH1',VP_CROSS,4]]],
  // ---- youth serve receive ----
  ['vp-w','W receive: pass, set, hit','w','W',['Serve receive','Youth'],
    'Five passers in a W; the setter waits at the net, just right of the middle.\nWhoever the serve goes to calls "Mine!" and passes high to the setter.\nThe setter faces the left and sets the outside hitter.',
    [['serve','xDS','MB1',1],['mv','S',[VP_T],1],['pass','MB1','S',2],['app','OH1',[VP_L4],3],['set','S','OH1',3],['hit','OH1',VP_CROSS,4]]],
  ['vp-42','4-2: setter in front','f42','4-2',['Serve receive','Youth','4-2'],
    'The front-row setter is at the net on the right; four players pass.\nThe libero takes the middle of the court.\nSet the outside hitter; the middle steps off and approaches as a decoy.',
    [['serve','xDS','L',1],['mv','S',[VP_T],1],['pass','L','S',2],['mv','MB1',[[2.6,.2]],2],['app','OH1',[[3.2,4],VP_L4],3],['app','MB1',[VP_Q1],3],['set','S','OH1',3],['hit','OH1',VP_CROSS,4]]],
  // ---- offense ----
  ['vp-high4','Outside: high ball to 4','atk','4',['Offense','Outside','Youth'],
    'The safest set in volleyball: high and outside to the left-side hitter.\nThe middle runs a quick as a decoy to hold their middle blocker.\nThe outside starts wide, approaches in, and swings cross-court or tools the block.',
    [['app','OH1',[[2.6,4.3],VP_L4],1],['app','MB1',[VP_Q1],1],['set','S','OH1',1],['blk','xOPP',[[-.4,3.4]],1],['blk','xMB',[[-.4,2.6]],1],['hit','OH1',VP_CROSS,2]]],
  ['vp-quick','Quick: 1 in front of the setter','atk','1',['Offense','Quick'],
    'The middle approaches early and is in the air as the setter touches the ball.\nA short, fast set just above the tape. The outside approaches as a decoy.\nHit straight down into the seam before the block forms.',
    [['app','MB1',[[.9,-.9]],1],['app','OH1',[VP_L4],1],['set','S','MB1',1],['blk','xMB',[[-.4,-.8]],1],['hit','MB1',[-4,1.5],2]]],
  ['vp-slide','Slide behind the setter','atk','Slide',['Offense','Quick','Right side'],
    'The middle runs behind the setter and takes off one foot, like a layup.\nThe set is low and fast toward the right antenna.\nTheir middle has to run with the slide; the right side is often one-on-one.',
    [['app','MB1',[[2.5,-1],[1.6,-3],[.8,-3.8]],1],['app','OH1',[VP_L4],1],['set','S','MB1',1],['blk','xOH',[[-.4,-3.6]],1],['hit','MB1',[-6,2.5],2]]],
  ['vp-pipe','Back-row pipe','atk','Pipe',['Offense','Back row'],
    'A back-row attack from the middle of the court: OH2 jumps from behind the attack line.\nThe front row approaches too, so the block has three hitters to watch.\nSet it a little off the net, in front of the 3-meter line.',
    [['app','OH2',[[5,.4],[3.6,.2]],1],['app','OH1',[VP_L4],1],['app','MB1',[[.9,-.9]],1],['set','S','OH2',1],['hit','OH2',[-6,-.5],2]]],
  ['vp-back','Back set to the opposite','atk','Red',['Offense','Right side'],
    'The setter back sets over their head to the opposite on the right.\nThe middle runs a quick in front to hold their middle.\nThe opposite hits line or cuts the ball cross.',
    [['app','OPP',[[2.6,-4.3],VP_R2],1],['app','MB1',[VP_Q1],1],['set','S','OPP',1],['blk','xOH',[[-.4,-3.6]],1],['hit','OPP',VP_LINE2,2]]],
  // ---- transition and serving ----
  ['vp-free','Free ball: drop off and attack','free','Free',['Transition','Free ball','Youth'],
    'They send an easy free ball: call "Free!" and everyone moves.\nThe front row drops off the net to the attack line; the setter runs to the target.\nPass high to the setter and attack with all three front-row hitters.',
    [['pass','xDS',[6.2,1.2],1],['shuf','OPP',[[3.5,-3.8]],1],['shuf','MB1',[[3.2,0]],1],['shuf','OH1',[[3.8,4.2]],1],['mv','S',[VP_T],1],['mv','L',[[6.2,1.2]],1],
     ['pass','L','S',2],['app','OH1',[VP_L4],3],['app','MB1',[VP_Q1],3],['app','OPP',[VP_R2],3],['set','S','OH1',3],['hit','OH1',VP_CROSS,4]]],
  ['vp-cover','Cover the hitter','cover','Cover',['Transition','Coverage'],
    'When our outside swings, everyone else moves in to catch a ball the block sends back.\nThree close (the setter, the middle and the libero), two deep.\nLow and still when the ball is hit; dig it up high to the target.',
    [['app','OH1',[VP_L4],1],['app','MB1',[[.9,0]],1],['set','S','OH1',1],['hit','OH1',[-.6,3.4],2],['mv','S',[[2.2,2.2]],2],['mv','MB1',[[2.2,.8]],2],['mv','L',[[3,3.4]],2],['mv','DS',[[5.4,2.4]],2],['mv','OPP',[[5.4,0]],2],
     ['pass','xMB',[2.9,3.2],3],['mv','L',[[2.9,3.2]],3],['pass','L',[2,-1],4]]],
  ['vp-serve','Serve and switch to base','serve','Serve',['Serving','Defense'],
    'Serve deep to their libero\'s seat, then the whole team switches to base defense.\nFront row: opposite right, middle in the middle, outside left. The setter runs into zone 1.\nThe libero moves to zone 5 and OH2 to zone 6.',
    [['serve','S',[-6.6,0],1],['pass','xL',[-.8,1.5],2],['mv','S',[[6.4,-3.6]],2],['mv','OPP',[[.6,-3.2]],2],['mv','OH1',[[.6,3.2]],2],['mv','L',[[6.4,3.6]],2],['mv','OH2',[[8,0]],2]]],
  // ---- defense ----
  ['vp-perimL','Perimeter vs the outside','defL','Perimeter',['Defense','Perimeter','Block'],
    'Their outside hitter (on our top side) gets the set. The opposite and the middle put up a double block.\nThe off-blocker drops to the attack line for the sharp angle; the back row moves to the edges.\nLine, deep and cross-court are covered; dig the ball high to the middle.',
    [['app','xOH',[[-.8,-3.6]],1],['set','xS','xOH',1],['blk','OPP',[[.4,-3.4]],1],['blk','MB1',[[.4,-2.4]],1],['shuf','OH1',[[3.2,3.4]],1],['shuf','S',[[6.8,-4.1]],1],['shuf','DS',[[8.4,-1.2]],1],['shuf','L',[[5.6,3.4]],1],
     ['hit','xOH',[5.6,3.2],2],['pass','L',[2,-1],3],['mv','S',[[2,-1]],3]]],
  ['vp-rotL','Rotational vs the outside','defL','Rotate',['Defense','Rotational','Block'],
    'Against a hitter who tips a lot: the right back rotates up behind the block to take the tip.\nThe middle back slides to the line, deep; the left back covers cross-court.\nThe off-blocker still drops for the sharp angle.',
    [['app','xOH',[[-.8,-3.6]],1],['set','xS','xOH',1],['blk','OPP',[[.4,-3.4]],1],['blk','MB1',[[.4,-2.4]],1],['shuf','OH1',[[3.4,3.6]],1],['mv','S',[[2.8,-3.2]],1],['shuf','DS',[[8.2,-3.6]],1],['shuf','L',[[6.2,2.6]],1],
     ['hit','xOH',[2.6,-2.8],2],['pass','S',[2,-1],3]]],
  ['vp-perimR','Perimeter vs the opposite','defR','Perimeter R',['Defense','Perimeter','Block'],
    'Their opposite (on our bottom side) gets the set. Our outside and middle double block.\nThe opposite drops off the net; the libero takes the line, the setter the cross-court dig.\nThe middle back stays deep.',
    [['app','xOPP',[[-.8,3.6]],1],['set','xS','xOPP',1],['blk','OH1',[[.4,3.4]],1],['blk','MB1',[[.4,2.4]],1],['shuf','OPP',[[3.2,-3.4]],1],['shuf','L',[[6.8,4.1]],1],['shuf','DS',[[8.4,1.2]],1],['shuf','S',[[5.6,-3.4]],1],
     ['hit','xOPP',[6.8,4],2],['pass','L',[2,-1],3]]],
  ['vp-6up','Middle up: 6 up vs tips','defL','6 Up',['Defense','Youth','Block'],
    'A simple youth defense: the middle back plays right behind the block for tips and short shots.\nThe two corners stay deep on the lines.\nGood against teams that tip and roll; weak against hard, deep hits.',
    [['app','xOH',[[-.8,-3.6]],1],['set','xS','xOH',1],['blk','OPP',[[.4,-3.4]],1],['blk','MB1',[[.4,-2.4]],1],['shuf','OH1',[[3,3.4]],1],['mv','DS',[[3,-2.2]],1],['shuf','S',[[7.6,-4]],1],['shuf','L',[[7.6,3.6]],1],
     ['hit','xOH',[2.6,-1.6],2],['pass','DS',[2,-1],3]]],
  ['vp-down','Down ball: no block','defL','Down',['Defense','Free ball'],
    'They are off the net and will hit standing (a down ball). Call "Down!" and the block stays down.\nThe front row backs off to the attack line and digs with the back row.\nSix diggers spread across the court; dig high to the target.',
    [['pass','xS','xOH',1],['shuf','OPP',[[3,-3.6]],1],['shuf','MB1',[[3,0]],1],['shuf','OH1',[[3,3.6]],1],['shuf','S',[[7,-3.4]],1],['shuf','DS',[[8,0]],1],['shuf','L',[[7,3.4]],1],
     ['hit','xOH',[7,2.4],2],['pass','L',[2,-1],3]]]];

// Each entry looks like a library entry ({id, tags, drill}); pack plays are never saved until a coach adds one.
export const VB_PACK=VP_LIST.map(([id,name,form,call,tags,notes,acts])=>({id,tags,drill:normDrill(vbBuild(id,name,form,call,tags,notes,acts))}));
// Playbooks by age (＋ Play → 📚 Play pack): plays:null means the whole pack.
export const VB_BOOKS=[
  {id:'youth',name:'Youth (10U–12U)',note:'W and 4-2 serve receive, the high ball outside, free ball, covering the hitter and 6 up defense.',plays:['vp-w','vp-42','vp-high4','vp-free','vp-cover','vp-serve','vp-6up']},
  {id:'u14',name:'14U club / middle school',note:'All six 5-1 rotations, the quick and the back set, free ball, perimeter defense.',plays:['vp-s1','vp-s6','vp-s5','vp-s4','vp-s3','vp-s2','vp-high4','vp-quick','vp-back','vp-free','vp-cover','vp-serve','vp-perimL','vp-perimR','vp-down']},
  {id:'hs',name:'High school and 16U+',note:'The whole pack: every rotation, the slide and the pipe, perimeter and rotational defense.',plays:null}];
for(const b of VB_BOOKS) if(!b.plays) b.plays=VB_PACK.map(e=>e.id);
