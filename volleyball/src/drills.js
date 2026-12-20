// Volleyball's starter drill pack: original drills that ship with the app. They show in the
// drill library (📚, "⭐ Starter pack") and make up the drawn starter practices by age in
// ＋ New plan (samples.js). They are not saved in the coach's data, so a new app version can
// improve them; adding one to a plan makes the coach's own copy.
//
// Spots are in meters from the net (+ our side, the right; − theirs) and from the middle of the
// court (− toward the top sideline); see plays.js. A line's first point must be within 5 units
// of the player (or ball) it moves; tests/smoke.mjs checks that every line in the pack finds one.
import { newDrill, normDrill } from '../../shared/planner/data.js';
import { VB_TGT, vbBallAt, vbLn, vbS } from './plays.js';

const vdO=(type,s,extra={})=>{ const [x,y]=vbS(s); return {type,x,y,...extra}; };
const vdP=(role,num,team,s)=>vdO('player',s,{role,num,team});
const vdC=(s,num=1)=>vdO('coach',s,{num});
const vdBall=s=>{ const [x,y]=vbBallAt(s); return {type:'puck',x,y}; };
// Lines from meter spots: the first spot is where the player is.
const vdL=(kind,spots,step,color='#111827',extra={})=>vbLn(kind,spots.map(vbS),step,color,extra);
// A ball line that starts at the ball in front of the player at `from` (the first touch).
const vdB=(kind,from,to,step,color)=>vbLn(kind,[vbBallAt(from),vbS(to)],step,color);
// A ball line from a player who has just received it (the ball is where they are).
const vdK=(kind,from,to,step,color)=>vdL(kind,[from,to],step,color);
const VD_B='#2563eb', VD_R='#dc2626', VD_P='#9333ea';
const VD_T=VB_TGT, VD_OUT=[.8,3.6];

// [id, name, minutes, view, tags, notes, objects, lines, extra drill fields]
const VD_LIST=[
  // ---- warm-up and ball control ----
  ['vd-pepper','Partner pepper',8,'half',['Warm-up','Passing','Setting','Ball control','U12','U14','High school','Adult'],
    'Partners 4 to 5 meters apart: one hits a controlled down ball, the other digs it back high.\nThe hitter sets it to themselves or to the partner, then swing again. Pass, set, hit; keep it going.\nCount the touches in a row; switch roles every minute.',
    [vdP('OH',1,'A',[2,-2.6]),vdBall([2,-2.6]),vdP('OH',2,'A',[6.4,-2.6]),vdP('MB',1,'A',[2,2.2]),vdBall([2,2.2]),vdP('MB',2,'A',[6.4,2.2])],
    [-2.6,2.2].flatMap(l=>[vdB('shot',[2,l],[6.4,l],1),vdL('pass',[[6.4,l],[4.3,l+.9],[2.3,l+.3]],2),vdL('set',[[2.3,l+.3],[4.2,l-.9],[6.2,l-.2]],3)])],
  ['vd-shuttle','Shuttle passing',8,'half',['Warm-up','Passing','U10','U12','U14'],
    'Two lines facing each other about 6 meters apart, on the same side of the net.\nPass to the first player in the other line, then jog to the back of that line.\nForearms flat, feet to the ball, finish facing the target.',
    [vdP('DS',1,'A',[2.5,0]),vdBall([2.5,0]),vdP('DS',2,'A',[2.5,-.9]),vdP('DS',3,'A',[2.5,.9]),vdP('L',1,'A',[8,0]),vdP('L',2,'A',[8,-.9]),vdP('L',3,'A',[8,.9])],
    [vdB('pass',[2.5,0],[7.6,0],1),vdL('skate',[[2.5,0],[3.4,1.8],[8.6,1.8]],2,VD_B),vdK('pass',[7.6,0],[2.9,0],2)]],
  ['vd-ready','Ready position and quick feet',6,'half',['Warm-up','Footwork','Defense','U10','U12'],
    'Everyone in a low ready position, facing the coach.\nThe coach points left, right, up or back; players shuffle two steps that way and freeze.\nStay low, weight forward, hands out in front. Finish with a sprint to the net.',
    [vdC([1.2,0]),...[[4,-2.8],[4,0],[4,2.8],[7,-1.4],[7,1.4]].map((s,i)=>vdP('DS',i+1,'A',s))],
    [[4,-2.8],[4,0],[4,2.8],[7,-1.4],[7,1.4]].flatMap(([d,l])=>[vdL('back',[[d,l],[d,l-1.6]],1),vdL('back',[[d,l-1.6],[d,l+1]],2,VD_B)])],
  ['vd-newcomb','Newcomb: catch and throw',10,'full',['Fun','Youth','Small-sided games','U8','U10'],
    'Volleyball with catching: catch the ball, take one step and throw it over the net.\nThree catches per side before it goes over (pass, set, hit), just like the real game.\nA great first game: everyone learns to move to the ball and call it.',
    [...[[2.5,-2.2],[2.5,2.2],[6.5,-2.2],[6.5,2.2]].map((s,i)=>vdP('OH',i+1,'A',s)),...[[-2.5,-2.2],[-2.5,2.2],[-6.5,-2.2],[-6.5,2.2]].map((s,i)=>vdP('OH',i+1,'B',s)),vdBall([-6.5,2.2])],
    [vdB('pass',[-6.5,2.2],[6.5,-2.2],1,VD_R),vdK('pass',[6.5,-2.2],[2.5,2.2],2),vdK('set',[2.5,2.2],[2.5,-2.2],3),vdK('shot',[2.5,-2.2],[-6,1.5],4)]],
  // ---- passing and serve receive ----
  ['vd-toss','Coach toss: pass to the target',8,'half',['Passing','U10','U12','U14'],
    'The coach tosses (or hits) a ball to the passer from the other side of the attack line.\nPass high to the target at the net, then go to the back of the line.\nCall "Mine!" early. Move the feet first, then the arms.',
    [vdC([2,3.2]),vdBall([2,3.2]),vdP('DS',1,'A',[6,0]),vdP('DS',2,'A',[10,1]),vdP('DS',3,'A',[10.6,1]),vdO('mat',VD_T),vdP('S',0,'A',[.6,-2.4])],
    [vdB('pass',[2,3.2],[6,0],1,VD_R),vdK('pass',[6,0],VD_T,2),vdL('skate',[[6,0],[7.5,2.2],[10,2]],3,VD_B)]],
  ['vd-butterfly','Butterfly passing',10,'full',['Passing','Serve receive','Warm-up','U12','U14','High school'],
    'Three lines: servers on the far side, passers in zone 1, targets at the net.\nServe (or toss) to the passer, who passes to the target; everyone follows the ball:\nthe server goes to passing, the passer to the target, the target ducks under the net to serve.',
    [vdP('DS',1,'B',[-7,3]),vdBall([-7,3]),vdP('DS',2,'B',[-8,3.6]),vdP('L',1,'A',[6.5,-3]),vdP('L',2,'A',[8,-3.6]),vdP('S',1,'A',[.9,-1.5])],
    [vdB('serve',[-7,3],[6.5,-3],1,VD_R),vdK('pass',[6.5,-3],[1.2,-1.4],2),vdL('skate',[[6.5,-3],[3,-2.2],[1.6,-1.2]],3,VD_B),vdL('skate',[[.9,-1.5],[.6,1],[-6,3.8]],3,VD_P)]],
  ['vd-3pass','Serve receive: three passers',12,'full',['Serve receive','Passing','U14','High school','Adult'],
    'A server (or a coach on the far end line) serves at three passers: two outsides and the libero.\nPass to the setter at the target; the setter catches or sets.\nRotate after 10 good passes. Score each pass 3, 2, 1 or 0 and keep the average.',
    [vdP('DS',1,'B',[-10,2.5]),vdBall([-10,2.5]),vdP('OH',1,'A',[6,-2.8]),vdP('L',0,'A',[6.6,0]),vdP('OH',2,'A',[6,2.9]),vdP('S',0,'A',[.8,-1.2]),vdO('pucks',[-10,4.2])],
    [vdB('serve',[-10,2.5],[6.6,0],1,VD_R),vdK('pass',[6.6,0],[.9,-1.4],2),vdK('set',[.9,-1.4],[.8,3.6],3)]],
  ['vd-scramble','Scramble: out-of-system',8,'half',['Defense','Passing','Hustle','U14','High school'],
    'The coach throws a ball wide, short or off the net. The nearest player calls it and plays it up high.\nA teammate runs under it and sets a high ball to the outside.\nTeaches that a bad pass is still a playable ball.',
    [vdC([1.4,-1.5]),vdBall([1.4,-1.5]),vdP('DS',1,'A',[6.5,0]),vdP('OH',1,'A',[5,3]),vdO('pucks',[2.5,-3])],
    [vdB('pass',[1.4,-1.5],[7.5,-4.5],1,VD_R),vdL('skate',[[6.5,0],[7.5,-4.4]],1),vdK('pass',[7.5,-4.5],[4.5,-.5],2),vdL('skate',[[5,3],[4.4,-.2]],2,VD_B),vdK('set',[4.5,-.5],[1,3.6],3)]],
  // ---- setting ----
  ['vd-setpartner','Partner setting',6,'half',['Setting','Ball control','U10','U12','U14'],
    'Partners 4 meters apart set back and forth. Hands up early, a window over the forehead.\nThen add a quarter turn: set, turn to face the other way, turn back.\nFinish with 10 sets in a row each.',
    [vdP('S',1,'A',[2,-2.4]),vdBall([2,-2.4]),vdP('S',2,'A',[6,-2.4]),vdP('OH',1,'A',[2,2.4]),vdBall([2,2.4]),vdP('OH',2,'A',[6,2.4])],
    [vdB('set',[2,-2.4],[6,-2.4],1),vdK('set',[6,-2.4],[2.4,-2.4],2),vdB('set',[2,2.4],[6,2.4],1),vdK('set',[6,2.4],[2.4,2.4],2)]],
  ['vd-setter','Setter footwork to the target',8,'half',['Setting','Footwork','U14','High school'],
    'The setter starts in zone 1 and releases to the target as the coach tosses a pass.\nGet there early, right foot forward, square to the left antenna.\nSet the target outside; then a back set to the right side.',
    [vdP('S',0,'A',[6.6,-3.6]),vdC([5,1]),vdBall([5,1]),vdO('mat',VD_OUT),vdO('mat',[.8,-3.8])],
    [vdL('skate',[[6.6,-3.6],[3,-2.4],VD_T],1),vdB('pass',[5,1],[.9,-1.3],1,VD_R),vdK('set',[.9,-1.3],[.9,3.6],2)]],
  // ---- serving ----
  ['vd-servezones','Serve to zones',10,'full',['Serving','U12','U14','High school','Adult'],
    'Servers behind the end line with a ball each; targets in the other court\'s zones 1, 6 and 5.\nToss in front of the hitting shoulder; firm wrist; follow through to the target.\nOne point per target hit; first server to 5 wins.',
    [vdP('DS',1,'A',[10,-3]),vdBall([10,-3]),vdP('DS',2,'A',[10,0]),vdBall([10,0]),vdP('DS',3,'A',[10,3]),vdBall([10,3]),vdO('mat',[-7,3]),vdO('mat',[-7.6,0]),vdO('mat',[-7,-3]),vdO('pucks',[11.4,0])],
    [vdB('serve',[10,-3],[-7,3],1),vdB('serve',[10,0],[-7.6,0],2),vdB('serve',[10,3],[-7,-3],3)]],
  ['vd-serveyouth','Serving ladder (youth)',8,'full',['Serving','Youth','U8','U10','U12'],
    'Start close: serve underhand from inside the court, two steps from the net.\nThree good serves in a row and you take a step back. Make it to the end line!\nHold the ball low and still, swing from the shoulder like a pendulum.',
    [vdP('DS',1,'A',[3.5,-2.6]),vdBall([3.5,-2.6]),vdP('DS',2,'A',[5.5,0]),vdBall([5.5,0]),vdP('DS',3,'A',[8,2.6]),vdBall([8,2.6]),vdO('cone',[3.5,-3.8]),vdO('cone',[5.5,-1.2]),vdO('cone',[8,1.4])],
    [vdB('serve',[3.5,-2.6],[-4,-1.5],1),vdB('serve',[5.5,0],[-5,1],1),vdB('serve',[8,2.6],[-6,2],1)]],
  // ---- attacking ----
  ['vd-approach','Approach footwork',8,'half',['Hitting','Footwork','U10','U12','U14','High school'],
    'Three lines: outside, middle and right side. No ball at first.\nLeft-right-left (for right-handers): a slow first step, a long fast second, close and jump.\nArms back on the big step, both arms up on the jump. Land on two feet.',
    [vdP('OH',1,'A',[5,4.2]),vdP('OH',2,'A',[5.8,4.4]),vdP('MB',1,'A',[4,-.2]),vdP('MB',2,'A',[4.8,-.2]),vdP('OPP',1,'A',[5,-4.2]),vdP('OPP',2,'A',[5.8,-4.4])],
    [vdL('approach',[[5,4.2],[2.6,4],[.9,3.6]],1),vdL('approach',[[4,-.2],[.9,-.4]],1,VD_B),vdL('approach',[[5,-4.2],[2.6,-4],[.9,-3.8]],1,VD_P)]],
  ['vd-hitlines','Hitting lines: outside',12,'full',['Hitting','Setting','U12','U14','High school','Adult'],
    'The coach tosses to the setter; the setter sets a high ball to the outside.\nThe hitter approaches, swings cross-court at the target, then shags and joins the line.\nAdd a blocker on the far side after a few rounds.',
    [vdC([3,1]),vdBall([3,1]),vdP('S',0,'A',[.8,-1.4]),vdP('OH',1,'A',[4.4,4.6]),vdP('OH',2,'A',[5.4,4.8]),vdP('OH',3,'A',[6.3,4.9]),vdO('mat',[-6.5,-3]),vdP('DS',1,'B',[-7,1])],
    [vdB('pass',[3,1],[.9,-1.3],1,VD_R),vdL('approach',[[4.4,4.6],[2.4,4.2],VD_OUT],2),vdK('set',[.9,-1.3],VD_OUT,2),vdK('shot',VD_OUT,[-6.5,-3],3)]],
  ['vd-quick','Middles: the quick',10,'half',['Hitting','Quick','Setting','U14','High school'],
    'The coach tosses to the setter; the middle starts at the attack line and is in the air as the ball reaches the setter.\nA short set just above the setter\'s hands. Fast arm, hit straight down.\nThen add a slide behind the setter.',
    [vdC([3.5,1.5]),vdBall([3.5,1.5]),vdP('S',0,'A',[.8,-1.4]),vdP('MB',1,'A',[3.2,-.4]),vdP('MB',2,'A',[4.2,-.2])],
    [vdB('pass',[3.5,1.5],[.9,-1.3],1,VD_R),vdL('approach',[[3.2,-.4],[.9,-.5]],1),vdK('set',[.9,-1.3],[.9,-.5],2),vdK('shot',[.9,-.5],[-4,.8],3)]],
  // ---- blocking ----
  ['vd-blockfeet','Block footwork along the net',8,'zone',['Blocking','Footwork','U12','U14','High school'],
    'Blockers start in base at the net. On the call, move to the antenna, block, land and move back.\nShort trips: two shuffle steps. Long trips (the middle): crossover step, then close.\nHands up and over the net, thumbs up, eyes on the hitter.',
    [vdP('OPP',0,'A',[.5,-2.8]),vdP('MB',0,'A',[.5,0]),vdP('OH',0,'A',[.5,2.8])],
    [vdL('block',[[.5,0],[.4,-2.2]],1,VD_P),vdL('block',[[.5,-2.8],[.4,-3.4]],1,VD_P),vdL('block',[[.4,-2.2],[.4,0]],2),vdL('block',[[.4,0],[.4,2.2]],3,VD_P),vdL('block',[[.5,2.8],[.4,3.4]],3,VD_P)]],
  ['vd-blockread','Read the setter, then block',10,'full',['Blocking','Defense','U14','High school'],
    'A setter on the far side sets left or right; our blockers read the set and close the block.\nThe middle watches the setter\'s hands, then goes. The outside blocker sets the edge.\nThe coach (or a hitter) on a box hits into the block.',
    [vdP('S',0,'B',[-.8,1.5]),vdBall([-.8,1.5]),vdO('box',[-1.2,-3.6]),vdC([-1.2,-3.6]),vdP('OPP',0,'A',[.5,-2.8]),vdP('MB',0,'A',[.5,0]),vdP('OH',0,'A',[.5,2.8])],
    [vdB('set',[-.8,1.5],[-1.2,-3.6],1,VD_R),vdL('block',[[.5,0],[.4,-2.6]],1,VD_P),vdL('block',[[.5,-2.8],[.4,-3.5]],1,VD_P),vdL('back',[[.5,2.8],[3,3.2]],1),vdK('shot',[-1.2,-3.6],[.3,-3.1],2,VD_R)]],
  // ---- defense ----
  ['vd-digbox','Dig from a coach on a box',10,'full',['Defense','Digging','U14','High school','Adult'],
    'The coach stands on a box on the far side (like a hitter) and hits at the diggers.\nDiggers start at line, cross-court and deep; dig high to the middle of the court.\nStay low, arms out early; the platform angles the ball up and in.',
    [vdO('box',[-1.2,-3.4]),vdC([-1.2,-3.4]),vdBall([-1.2,-3.4]),vdP('DS',1,'A',[6.8,-4]),vdP('L',0,'A',[5.6,3.4]),vdP('DS',2,'A',[8.4,-1]),vdO('pucks',[-2.6,-4.4])],
    [vdB('shot',[-1.2,-3.4],[5.6,3.4],1,VD_R),vdK('pass',[5.6,3.4],[2.6,0],2)]],
  ['vd-tips','Tip and roll coverage',8,'full',['Defense','Hustle','U12','U14','High school'],
    'The coach on the box tips short behind the block or rolls the ball to the middle.\nThe player behind the block (zone 6 up, or the right back rotating) runs it down.\nPlay it up, not over: a high ball to the middle gives the setter time.',
    [vdO('box',[-1.2,-3.4]),vdC([-1.2,-3.4]),vdBall([-1.2,-3.4]),vdP('OPP',0,'A',[.4,-3.4]),vdP('MB',0,'A',[.4,-2.4]),vdP('DS',0,'A',[7,-1]),vdP('L',0,'A',[6,3.2])],
    [vdB('shot',[-1.2,-3.4],[2.8,-1.6],1,VD_R),vdL('skate',[[7,-1],[3,-1.6]],1),vdK('pass',[2.8,-1.6],[3,0],2)]],
  // ---- team and games ----
  ['vd-free','Free ball to attack',10,'full',['Transition','Team','U12','U14','High school'],
    'The coach sends a free ball over. Call "Free!": the front row drops off to the attack line,\nthe setter runs to the target, and the back row passes it high.\nAttack with all three front-row hitters. Then the next free ball.',
    [vdC([-5,1]),vdBall([-5,1]),vdP('OPP',0,'A',[.6,-3.2]),vdP('MB',0,'A',[.6,-.2]),vdP('OH',0,'A',[.6,3.2]),vdP('S',0,'A',[6.4,-3.6]),vdP('DS',0,'A',[8,0]),vdP('L',0,'A',[6.4,3.6])],
    [vdB('pass',[-5,1],[6.2,1.2],1,VD_R),vdL('back',[[.6,-3.2],[3.5,-3.8]],1),vdL('back',[[.6,-.2],[3.2,0]],1),vdL('back',[[.6,3.2],[3.8,4.2]],1),vdL('skate',[[6.4,-3.6],VD_T],1,VD_B),vdL('skate',[[6.4,3.6],[6.2,1.2]],1),
     vdK('pass',[6.2,1.2],VD_T,2),vdL('approach',[[3.8,4.2],VD_OUT],3),vdK('set',VD_T,VD_OUT,3),vdK('shot',VD_OUT,[-6.5,-3],4)]],
  ['vd-wash','Wash drill (6 v 6)',15,'full',['Team','Serve receive','Game-like','U14','High school','Adult'],
    'Six on each side. One team serves; the other must win the serve-receive rally AND the free ball the coach sends next to earn a "big point".\nWin one of the two: a wash, no point. First to 3 big points rotates.\nKeeps every rally game-like and rewards winning in a row.',
    [...[[1,-3],[1,0],[1,3],[6.5,-3],[6.5,0],[6.5,3]].map((s,i)=>vdP(['OPP','MB','OH','S','L','OH'][i],0,'A',s)),...[[-1,3],[-1,0],[-1,-3],[-6.5,3],[-6.5,0],[-6.5,-3]].map((s,i)=>vdP(['OPP','MB','OH','S','L','OH'][i],0,'B',s)),vdP('DS',0,'B',[-10,2.5]),vdBall([-10,2.5]),vdC([3,5.8])],
    [vdB('serve',[-10,2.5],[6.5,0],1,VD_R),vdK('pass',[6.5,0],[.9,-1.4],2),vdL('skate',[[6.5,-3],[1,-1.6]],1,VD_B),vdK('set',[.9,-1.4],[1,3.2],3),vdK('shot',[1,3.2],[-6,-2],4)]],
  ['vd-queen','Queen of the court (2 v 2)',15,'full',['Small-sided games','Fun','Game-like','U12','U14','High school','Adult'],
    'Pairs. The "queen" pair stays on the queen side; challengers serve in from the far side.\nWin the rally on the queen side to score; challengers who win step across and become queen.\nFast rotation, lots of touches, great for beach doubles too.',
    [vdP('OH',1,'A',[3,-1.8]),vdP('OH',2,'A',[6.5,1.8]),vdP('DS',1,'B',[-3,1.8]),vdP('DS',2,'B',[-10,-1]),vdBall([-10,-1]),vdP('MB',1,'B',[-11,1]),vdP('MB',2,'B',[-11.2,2]),vdO('text',[6,5.6],{text:'Queen side',size:3})],
    [vdB('serve',[-10,-1],[6.5,1.8],1,VD_R),vdK('pass',[6.5,1.8],[2.5,0],2),vdL('skate',[[3,-1.8],[2.5,-.3]],2,VD_B),vdK('set',[2.5,0],[1,2.6],3),vdL('approach',[[6.5,1.8],[1,2.6]],3),vdK('shot',[1,2.6],[-6,-2.5],4)]],
  ['vd-triples','Triples (3 v 3)',12,'full',['Small-sided games','Game-like','U10','U12','U14'],
    'Three on each side on the full court (or on a narrow court, sideline to the middle).\nEvery player passes, sets and hits; three touches every time.\nRotate one spot after each side-out.',
    [...[[1.6,0],[6,-2.4],[6,2.4]].map((s,i)=>vdP(['S','OH','OH'][i],i?i:0,'A',s)),...[[-1.6,0],[-6,2.4],[-10,-2.4]].map((s,i)=>vdP(['S','OH','OH'][i],i?i:0,'B',s)),vdBall([-10,-2.4])],
    [vdB('serve',[-10,-2.4],[6,2.4],1,VD_R),vdK('pass',[6,2.4],[1.4,-.6],2),vdL('skate',[[1.6,0],[1.4,-.6]],1,VD_B),vdK('set',[1.4,-.6],[1,-3.4],3),vdL('approach',[[6,-2.4],[1,-3.4]],3),vdK('shot',[1,-3.4],[-6,2.4],4)]],
  // ---- conditioning ----
  ['vd-lines','Court lines: sprint, shuffle, back',6,'full',['Conditioning','Footwork','U12','U14','High school'],
    'Start on the end line. Sprint to the attack line, shuffle back to the end line, sprint to the net,\ntouch it with a block jump, backpedal to the end line.\nRest 30 seconds; 4 to 6 rounds.',
    [-3,-1,1,3].map((l,i)=>vdP('DS',i+1,'A',[9,l])),
    [-3,-1,1,3].flatMap(l=>[vdL('skate',[[9,l],[3,l]],1,VD_B,{stop:true}),vdL('back',[[3,l],[8.8,l]],2,VD_R,{stop:true}),vdL('skate',[[8.8,l],[.6,l]],3,VD_B,{stop:true}),vdL('back',[[.6,l],[8.6,l]],4,VD_R)])]];

/* ================= starter drill pack ================= */
// Each entry is shaped like a library entry ({id, tags, drill}) so the library can list it
// beside the coach's own drills; starter:true marks it as built in.
export const VD_DRILLS=VD_LIST.map(([id,name,min,view,tags,notes,objs,lines,extra])=>{
  const d=newDrill(name); Object.assign(d,{minutes:min,view,notes,objects:objs,lines},extra||{});
  return {id,tags,starter:true,drill:normDrill(d)}; });
