// Basketball's starter drill pack: original drills that ship with the app. They show in the
// drill library (📚, "⭐ Starter pack") and make up the drawn starter practices by age in
// ＋ New plan (samples.js). They are not saved in the coach's data, so a new app version can
// improve them; adding one to a plan makes the coach's own copy.
//
// Spots are in feet from the RIGHT baseline and from the middle of the court (see plays.js);
// past 47 ft is the other half. A line's first point must be within 5 units of the player (or
// ball) it moves; tests/smoke.mjs checks that every line in the pack finds one.
import { newDrill, normDrill } from '../../shared/planner/data.js';
import { BB_RIM, bbLn, bbS } from './plays.js';

const bdO=(type,s,extra={})=>{ const [x,y]=bbS(s); return {type,x,y,...extra}; };
const bdP=(role,num,team,s)=>bdO('player',s,{role,num,team});
const bdBall=s=>{ const [x,y]=bbS(s); return {type:'puck',x:Math.round((x-1.9)*100)/100,y:Math.round((y+1.2)*100)/100}; };
const bdBallAt=(s)=>{ const [x,y]=bbS(s); return [Math.round((x-1.9)*100)/100,Math.round((y+1.2)*100)/100]; };
// Lines from feet spots: the first spot is where the player (or the ball) is.
const bdL=(kind,spots,step,color='#111827',extra={})=>bbLn(kind,spots.map(bbS),step,color,extra);
const bdPass=(fromXY,toSpot,step)=>bbLn('pass',[fromXY,bbS(toSpot)],step);
const bdShot=(fromXY,step,left)=>bbLn('shot',[fromXY,left?[200-BB_RIM[0],BB_RIM[1]]:BB_RIM],step);
const BD_B='#2563eb', BD_R='#dc2626', BD_P='#9333ea';

// [id, name, minutes, view, tags, notes, objects, lines, extra drill fields]
const BD_LIST=[
  // ---- warm-up and ball handling ----
  ['bd-layups','Two-line layups',8,'half',['Warm-up','Layups','Finishing','U8','U10','U12','U14','High school'],
    'Two lines at half court, balls in the right line.\nRight line dribbles in for a right-hand layup; the left line rebounds and passes back to the right line.\nSwitch lines after each turn. Switch sides to work the left hand.',
    [bdP('G',1,'A',[46,12]),bdBall([46,12]),bdP('G',2,'A',[44,16]),bdP('F',1,'A',[46,-12]),bdP('F',2,'A',[44,-16])],
    [bdL('carry',[[46,12],[25,9],[8,3]],1),bdShot(bbS([8,3]),2),bdL('skate',[[46,-12],[24,-8],[5,-2]],1,BD_B),bdL('skate',[[5,-2],[20,10],[42,14]],3,BD_B)]],
  ['bd-weave','Cone weave: change of direction',8,'full',['Ball handling','Warm-up','U8','U10','U12','U14'],
    'Dribble through the cones with a crossover at each one, eyes up.\nLow on the change of direction, then explode to the next cone.\nSprint the last 20 feet and finish with a layup. Two lines, go on the whistle.',
    [bdP('G',1,'A',[88,-12]),bdBall([88,-12]),bdP('G',2,'A',[88,12]),bdBall([88,12]),...[78,66,54,42,30].flatMap(f=>[bdO('cone',[f,-12]),bdO('cone',[f,12])])],
    [bdL('carry',[[88,-12],[78,-7],[66,-17],[54,-7],[42,-17],[30,-7],[12,-4]],1),bdL('carry',[[88,12],[78,17],[66,7],[54,17],[42,7],[30,17],[12,4]],1,BD_B)]],
  ['bd-handling','Stationary ball handling',6,'half',['Ball handling','Warm-up','U8','U10','U12'],
    'Everyone has a ball and a spot. Coach calls the move every 20 seconds:\npound dribbles, crossovers, between the legs, behind the back, figure 8s.\nEyes on the coach, not the ball. Right and left hand.',
    [bdP('G',1,'A',[30,-14]),bdBall([30,-14]),bdP('G',2,'A',[30,0]),bdBall([30,0]),bdP('G',3,'A',[30,14]),bdBall([30,14]),bdP('F',1,'A',[40,-8]),bdBall([40,-8]),bdP('F',2,'A',[40,8]),bdBall([40,8]),bdO('coach',[18,0],{num:1})],[]],
  ['bd-passing','Partner passing: chest, bounce, overhead',6,'half',['Passing','Warm-up','U8','U10','U12','U14'],
    'Partners 12 feet apart. 10 chest passes, 10 bounce passes, 10 overhead.\nStep into every pass and finish with thumbs down. Catch with two hands and a target.\nBack up a step every round.',
    [bdP('G',1,'A',[40,-12]),bdBall([40,-12]),bdP('G',2,'A',[28,-12]),bdP('F',1,'A',[40,4]),bdBall([40,4]),bdP('F',2,'A',[28,4])],
    [bbLn('pass',[bdBallAt([40,-12]),bbS([28,-12])],1),bbLn('pass',[bbS([28,-12]),bbS([40,-11])],2),bbLn('pass',[bdBallAt([40,4]),bbS([28,4])],1),bbLn('pass',[bbS([28,4]),bbS([40,5])],2)]],
  ['bd-weave3','Three-man weave',8,'full',['Passing','Transition','Conditioning','U12','U14','High school'],
    'Three lines on the baseline, ball in the middle. Pass and go behind the player you passed to.\nNo dribbles. Finish with a layup, then the shooter sprints back.\nRun it twice each way.',
    [bdP('G',1,'A',[92,0]),bdBall([92,0]),bdP('G',2,'A',[92,-16]),bdP('G',3,'A',[92,16])],
    [bdPass(bdBallAt([92,0]),[80,-14],1),bdL('skate',[[92,0],[80,4],[66,14]],1),bdL('skate',[[92,-16],[80,-14]],1,BD_B),bdL('skate',[[92,16],[84,16]],1,BD_R),
     bdPass(bbS([80,-14]),[72,14],2),bdL('skate',[[80,-14],[66,-4],[54,-14]],2,BD_B),bdL('skate',[[84,16],[72,14]],2,BD_R),
     bdPass(bbS([72,14]),[54,-14],3),bdL('skate',[[72,14],[56,4],[30,8]],3,BD_R),bdL('skate',[[66,14],[40,16],[20,14]],3),
     bdL('carry',[[54,-14],[30,-8],[8,-3]],4,BD_B),bdShot(bbS([8,-3]),5)]],
  ['bd-mikan','Mikan drill',4,'zone',['Finishing','Layups','Post play','U10','U12','U14','High school'],
    'Under the basket: right-hand layup, catch it out of the net, step across, left-hand layup.\nKeep the ball high, never bring it down. Use the backboard.\n30 seconds, count the makes.',
    [bdP('C',1,'A',[5,4]),bdBall([5,4]),bdO('coach',[16,-10],{num:1})],
    [bdShot(bdBallAt([5,4]),1),bdL('skate',[[5,4],[5,-2]],2),bdShot(bbS([5,-2]),3),bdL('skate',[[5,-2],[5,3]],4)]],
  // ---- shooting ----
  ['bd-form','Form shooting',8,'zone',['Shooting','Warm-up','U8','U10','U12','U14','High school'],
    'Start 3 feet from the rim with one hand: elbow under the ball, hold the follow-through.\nMake 5, step back a foot. Then add the guide hand.\nFive players, five spots around the rim.',
    [[6,-6],[9,-3],[10,0],[9,3],[6,6]].flatMap((s,i)=>[bdP('G',i+1,'A',s),bdBall(s)]),
    [[6,-6],[9,-3],[10,0],[9,3],[6,6]].map(s=>bdShot(bdBallAt(s),1))],
  ['bd-spots','Spot shooting: five spots',10,'half',['Shooting','U10','U12','U14','High school'],
    'Shooter moves around five spots: corner, wing, top, wing, corner.\nThe rebounder passes back every time. 2 makes per spot, then switch.\nFeet set and hands ready before the catch.',
    [bdP('G',1,'A',[3,-20]),bdP('F',1,'A',[6,2]),bdBall([6,2]),bdO('cone',[3,-21.5]),bdO('cone',[17,-19]),bdO('cone',[22,0]),bdO('cone',[17,19]),bdO('cone',[3,21.5])],
    [bdPass(bdBallAt([6,2]),[3,-20],1),bdShot(bbS([3,-20]),2),bdL('skate',[[3,-20],[16,-17]],3),bdL('skate',[[6,2],[5.5,1]],3,BD_B),bdPass(bbS([5.5,1]),[16,-17],4),bdShot(bbS([16,-17]),5)]],
  ['bd-ft','Free throws with a rebounder',6,'zone',['Shooting','Free throws','U10','U12','U14','High school'],
    'Two players a basket: one shoots 5, one rebounds. Same routine every time.\nThe rebounder counts makes out loud. Switch.\nAfter conditioning, shoot two tired.',
    [bdP('G',1,'A',[19,0]),bdBall([19,0]),bdO('rebounder',[3,0],{rot:270}),bdP('F',1,'A',[7,-6])],
    [bdShot(bdBallAt([19,0]),1),bdL('skate',[[7,-6],[6,-1]],2,BD_B)]],
  ['bd-chairs','Chair screens: curl and shoot',8,'half',['Shooting','Screening','Cutting','U12','U14','High school'],
    'Chairs stand in for screeners at the elbow and block.\nCurl tight around the chair, show your hands, catch and shoot.\nPasser at the top; switch every 5 shots.',
    [bdO('chair',[18,-8]),bdO('chair',[10,9]),bdP('G',1,'A',[6,-12]),bdP('G',2,'A',[30,0]),bdBall([30,0]),bdP('F',1,'A',[4,15])],
    [bdL('skate',[[6,-12],[13,-11],[19,-11],[18,-3],[14,-2]],1),bdPass(bdBallAt([30,0]),[14,-2],2),bdShot(bbS([14,-2]),3),bdL('skate',[[4,15],[11,13],[14,6]],1,BD_B)]],
  ['bd-knockout','Knockout',8,'half',['Shooting','Fun','U8','U10','U12'],
    'A line at the free-throw line, the first two have balls.\nMake it before the player behind you does, or you\'re out. Miss? Rebound and keep shooting.\nLast one standing wins.',
    [[19,0],[22,0],[25,0],[28,0],[31,0]].map((s,i)=>bdP('G',i+1,'A',s)).concat([bdBall([19,0]),bdBall([22,0])]),
    [bdShot(bdBallAt([19,0]),1),bdL('skate',[[19,0],[8,2]],2,BD_R),bdShot(bdBallAt([22,0]),2)]],
  // ---- defense and rebounding ----
  ['bd-zigzag','Full-court zigzag',8,'full',['Defense','Ball handling','Conditioning','U10','U12','U14','High school'],
    'Offense zigzags up the floor inside the lane-line lanes. Defense slides, nose on the ball.\nTurn the dribbler at each change; drop step and slide, don\'t cross the feet.\nHalf speed first, then live.',
    [bdP('G',1,'A',[90,-8]),bdBall([90,-8]),bdP('G',1,'B',[86,-8]),bdP('G',2,'A',[90,12]),bdBall([90,12]),bdP('G',2,'B',[86,12])],
    [bdL('carry',[[90,-8],[78,-20],[64,-6],[50,-20],[36,-6]],1),bdL('back',[[86,-8],[75,-18],[61,-8],[47,-18],[34,-8]],1,BD_R),
     bdL('carry',[[90,12],[78,22],[64,6],[50,22],[36,6]],1,BD_B),bdL('back',[[86,12],[75,20],[61,8],[47,20],[34,8]],1,BD_R)]],
  ['bd-closeout','Closeouts',6,'half',['Defense','U10','U12','U14','High school'],
    'Defender starts under the basket and passes out to the shooter.\nSprint two-thirds of the way, then chop the feet, high hand on the shot side.\nShooter shoots or drives one way; defender contains.',
    [bdP('G',1,'B',[4,0]),bdBall([4,0]),bdP('G',1,'A',[19,-18]),bdP('G',2,'A',[19,18])],
    [bdPass(bdBallAt([4,0]),[19,-18],1),bdL('skate',[[4,0],[12,-10]],2,BD_R),bdL('back',[[12,-10],[16,-15]],3,BD_R),bdL('carry',[[19,-18],[12,-15],[6,-8]],4)]],
  ['bd-boxout','Box-out circle',6,'zone',['Rebounding','Defense','U10','U12','U14','High school'],
    'Ball on the floor in the middle of the circle. On the whistle, defenders turn, find a body and hold the box-out.\nOffense tries to get to the ball. Hold for 3 seconds.\nWide base, elbows out, butt in the knees.',
    [bdO('puck',[19,0]),bdP('F',1,'B',[19,-5]),bdP('F',2,'B',[14,0]),bdP('F',3,'B',[19,5]),bdP('F',4,'B',[24,0]),bdP('F',1,'A',[19,-11]),bdP('F',2,'A',[8,0]),bdP('F',3,'A',[19,11]),bdP('F',4,'A',[30,0])],
    [bdL('skate',[[19,-11],[18,-6.6]],1),bdL('skate',[[30,0],[25.6,1]],1),bdL('back',[[19,-5],[19,-5.8]],1,BD_R),bdL('back',[[24,0],[24.8,.4]],1,BD_R)]],
  ['bd-shell','Shell drill (4 on 4)',10,'half',['Defense','Team','U12','U14','High school'],
    'Four on four, offense passes around the perimeter. Defense jumps to the ball on every pass.\nOn ball: pressure. One pass away: deny. Two passes away: help in the lane.\nAdd drives and cuts when the rotations are sharp.',
    [bdP('G',1,'A',[28,-8]),bdBall([28,-8]),bdP('G',2,'A',[28,8]),bdP('F',1,'A',[16,-20]),bdP('F',2,'A',[16,20]),
     bdP('G',1,'B',[24,-7]),bdP('G',2,'B',[23,3]),bdP('F',1,'B',[16,-15]),bdP('F',2,'B',[10,8])],
    [bdPass(bdBallAt([28,-8]),[28,8],1),bdL('back',[[24,-7],[22,-2]],1,BD_R),bdL('back',[[23,3],[25,7]],1,BD_R),bdL('back',[[16,-15],[11,-6]],1,BD_R),bdL('back',[[10,8],[14,16]],1,BD_R),
     bdPass(bbS([28,8]),[16,20],2),bdL('back',[[25,7],[21,10]],2,BD_R),bdL('back',[[14,16],[15,18]],2,BD_R),bdL('back',[[22,-2],[17,-1]],2,BD_R)]],
  // ---- team and transition ----
  ['bd-pnr2','Pick and roll 2 on 0',8,'half',['Pick and roll','Screening','U12','U14','High school'],
    'Big sprints up and sets the screen, guard waits for it, then comes off shoulder to shoulder.\nBig rolls to the rim with hands up. Guard reads: pull-up, pass to the roller, or turn the corner.\nGo both directions.',
    [bdP('G',1,'A',[30,-6]),bdBall([30,-6]),bdP('C',1,'A',[19,6])],
    [bdL('screen',[[19,6],[27,-3]],1,BD_P),bdL('carry',[[30,-6],[25,0],[17,4]],2),bdL('skate',[[27,-3],[8,-1]],2),bbLn('pass',[[bbS([17,4])[0]+1.8,bbS([17,4])[1]+.9],bbS([8,-1])],3),bdShot(bbS([8,-1]),4)]],
  ['bd-vcut','V-cut and catch',6,'half',['Cutting','Passing','U8','U10','U12'],
    'Walk the defender toward the basket, then plant and cut hard out to the wing.\nShow a target hand; catch with two feet, square up to the rim (triple threat).\nPasser at the top. Switch every 3.',
    [bdP('G',1,'A',[28,0]),bdBall([28,0]),bdP('F',1,'A',[18,-20]),bdP('F',2,'A',[18,20])],
    [bdL('skate',[[18,-20],[10,-12],[19,-21]],1),bdPass(bdBallAt([28,0]),[19,-21],2),bdL('skate',[[18,20],[10,12],[19,21]],3,BD_B)]],
  ['bd-1on1','1 on 1 from the wing',8,'half',['Defense','Ball handling','Finishing','U12','U14','High school'],
    'Coach passes to the wing; the defender closes out.\nOffense has two dribbles to score. Defense: keep him out of the middle, contest without fouling.\nWinner stays on offense.',
    [bdO('coach',[30,0],{num:1}),bdBall([30,0]),bdP('G',1,'A',[19,-19]),bdP('G',1,'B',[12,-10])],
    [bdPass(bdBallAt([30,0]),[19,-19],1),bdL('skate',[[12,-10],[16,-16]],1,BD_R),bdL('carry',[[19,-19],[11,-15],[6,-6]],2),bdL('back',[[16,-16],[10,-12],[6,-4]],2,BD_R),bdShot(bbS([6,-6]),3)]],
  ['bd-3on2','3 on 2, 2 on 1',10,'full',['Transition','Team','Conditioning','U12','U14','High school'],
    'Three offense attack two defenders. Keep the ball in the middle, wings run wide.\nThe defenders tandem: top stops the ball, bottom takes the first pass.\nThe two defenders and the shooter go back the other way 2 on 1.',
    [bdP('G',1,'A',[60,0]),bdBall([60,0]),bdP('F',1,'A',[60,-18]),bdP('F',2,'A',[60,18]),bdP('G',1,'B',[24,0]),bdP('G',2,'B',[8,2])],
    [bdL('carry',[[60,0],[30,0]],1),bdL('skate',[[60,-18],[20,-19]],1),bdL('skate',[[60,18],[20,19]],1,BD_B),bdL('back',[[24,0],[26,-1]],1,BD_R),
     bbLn('pass',[[bbS([30,0])[0]+2,bbS([30,0])[1]],bbS([20,19])],2),bdL('skate',[[8,2],[14,14]],2,BD_R),bdL('skate',[[26,-1],[18,-4]],2,BD_R),bdShot(bbS([20,19]),3)]],
  ['bd-outlet','Rebound and outlet',6,'half',['Rebounding','Transition','Passing','U10','U12','U14','High school'],
    'Coach shoots; the rebounder goes up strong with two hands and chins the ball.\nPivot to the outside and hit the guard on the wing with a two-hand overhead pass.\nGuard pushes it up the floor.',
    [bdO('coach',[14,-4],{num:1}),bdBall([14,-4]),bdP('C',1,'A',[7,-5]),bdP('G',1,'A',[20,-22])],
    [bdShot(bdBallAt([14,-4]),1),bdL('skate',[[7,-5],[5,-1]],2),bbLn('pass',[BB_RIM,bbS([25,-22])],3),bdL('skate',[[20,-22],[25,-22]],2,BD_B),bdL('carry',[[25,-22],[45,-18]],4,BD_B)]],
  // ---- conditioning ----
  ['bd-lines','Line sprints',5,'full',['Conditioning','U10','U12','U14','High school'],
    'Baseline to free-throw line and back, half court and back, far free-throw line and back, full court and back.\nTouch every line. Rest 45 seconds; 3 to 5 times.\nShoot two free throws after each one.',
    [[-16,-6,6,16].map((l,i)=>bdP('G',i+1,'A',[93,l]))].flat(),
    [-16,-6,6,16].flatMap((l,i)=>[bdL('skate',[[93,l],[75,l]],1,BD_B,{stop:true}),bdL('skate',[[75,l],[92,l+1]],2,BD_R,{stop:true}),bdL('skate',[[92,l+1],[47,l+1]],3,BD_B,{stop:true}),bdL('skate',[[47,l+1],[92,l]],4,BD_R)])]];

/* ================= starter drill pack ================= */
// Each entry is shaped like a library entry ({id, tags, drill}) so the library can list it
// beside the coach's own drills; starter:true marks it as built in.
export const BD_DRILLS=BD_LIST.map(([id,name,min,view,tags,notes,objs,lines,extra])=>{
  const d=newDrill(name); Object.assign(d,{minutes:min,view,notes,objects:objs,lines},extra||{});
  return {id,tags,starter:true,drill:normDrill(d)}; });
