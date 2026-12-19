// Lacrosse's starter drill pack: original drills that ship with the app. They show in the
// drill library (📚, "Starter pack") and make up the drawn starter practices by age in
// ＋ New plan (samples.js). They are not saved in the coach's data, so a new app version
// can improve them; adding one to a plan makes the coach's own copy.
//
// Drawn with the language in plays.js: positions in yards from the right goal ([dx, dy]: dx in
// front of the goal line, dy to the side, negative = top). A line's first point is always where
// its player stands, and tests/smoke.mjs checks that every line finds its player or ball.
import { normDrill } from '../../shared/planner/data.js';
import { LX_GRN, lxDrill } from './plays.js';

const ldA=(r,n,dx,dy)=>['A',r,n,dx,dy], ldB=(r,n,dx,dy)=>['B',r,n,dx,dy], ldBall=(dx,dy)=>['ball',dx,dy], ldCone=(dx,dy)=>['cone',dx,dy];
const LD_G=ldB('G',1,1.6,0);
// Five spots around the goal for the goalie warm-up: the shooter and the goalie's step on the arc.
const LD_ARC=[-70,-35,0,35,70].map(a=>{ const t=a*Math.PI/180; return {s:[Math.round(9*Math.cos(t)*10)/10,Math.round(9*Math.sin(t)*10)/10],g:[Math.round((.2+1.3*Math.cos(t))*10)/10,Math.round(1.3*Math.sin(t)*10)/10]}; });

// [id, name, minutes, view, tags, notes, objects, lines]
const LD_PACK=[
  ['lx-partner','Partner passing (quick sticks)',8,'half',['Warm-up','Passing','Catching','U8','U10','U12'],
    'Partners 10 yards apart, one ball per pair.\nStick up by the ear, give a target, catch with soft hands and pass back.\nTen right-handed, ten left-handed, then quick sticks: catch and pass in one motion.',
    [ldA('M',1,31,-15),ldA('M',2,21,-15),ldA('M',3,31,0),ldA('M',4,21,0),ldA('M',5,31,15),ldA('M',6,21,15),ldBall(30.4,-14.4),ldBall(30.4,.6),ldBall(30.4,15.6)],
    [[1,'pass','M1','M2'],[1,'pass','M3','M4'],[1,'pass','M5','M6'],[2,'pass','M2','M1'],[2,'pass','M4','M3'],[2,'pass','M6','M5']]],

  ['lx-linedrill','Line drill: pass and follow',8,'half',['Warm-up','Passing','Catching','U10','U12','U14'],
    'Two lines facing each other 15 yards apart. The front player passes and follows the pass to the back of the other line.\nCall for the ball, catch on the run, switch hands every few minutes.\nGo to "catch on the move": step to the ball as it comes.',
    [ldA('M',1,32,0),ldA('M',2,34.5,0),ldA('M',3,18,0),ldA('M',4,15.5,0),ldBall(31.4,.6),ldCone(36,-1.5),ldCone(14,-1.5)],
    [[1,'pass','M1','M3'],[1,'skate','M1',[16,1.5],[13.5,1.5]],[1,'skate','M2',[32,0]],[2,'pass','M3','M2'],[2,'skate','M3',[34,-1.5],[36.5,-1.5]],[2,'skate','M4',[18,0]]]],

  ['lx-boxpass','Box passing (four corners)',8,'half',['Warm-up','Passing','U10','U12','U14','High school'],
    'A line at each corner of a 12-yard box. Pass to the next corner and follow your pass.\nCatch, turn to the outside (protect the stick) and pass. Change direction halfway through.\nTwo balls at once when it gets easy.',
    [ldA('M',1,32,-6),ldA('M',2,32,6),ldA('M',3,20,6),ldA('M',4,20,-6),ldBall(31.4,-5.4),ldCone(33.5,-7.5),ldCone(33.5,7.5),ldCone(18.5,7.5),ldCone(18.5,-7.5)],
    [[1,'pass','M1','M2'],[1,'skate','M1',[32.5,4.5]],[2,'pass','M2','M3'],[2,'skate','M2',[21.5,6.5]],[3,'pass','M3','M4'],[3,'skate','M3',[20.5,-4.5]],[4,'pass','M4','M1']]],

  ['lx-gbscoop','Ground balls: scoop through',8,'half',['Ground balls','Warm-up','U8','U10','U12'],
    'Balls on the ground 7 yards in front of each line.\nRun through the ball: knees bent, hands apart, back hand low, scoop and bring the stick up to the face.\nNever stop at the ball. Carry it 7 yards to the cone, then roll it back for the next player.',
    [ldA('M',1,32,-9),ldA('M',2,32,0),ldA('M',3,32,9),ldBall(25,-9),ldBall(25,0),ldBall(25,9),ldCone(17,-9),ldCone(17,0),ldCone(17,9),['coach',34,-16]],
    [[1,'ground','M1',[25.4,-9]],[1,'ground','M2',[25.4,0]],[1,'ground','M3',[25.4,9]],[2,'carry','M1',[17.5,-9]],[2,'carry','M2',[17.5,0]],[2,'carry','M3',[17.5,9]]]],

  ['lx-gb1v1','Ground ball 1 v 1 to goal',10,'zone',['Ground balls','1v1','Shooting','U10','U12','U14','High school'],
    'The coach rolls a ball out between two players. Both go for it.\nBox out with the body, scoop through, then go to the goal and shoot.\nThe one who loses it plays defense.',
    [ldA('M',1,22,-5),ldB('M',1,22,5),ldBall(14,0),['coach',25,0],LD_G],
    [[1,'ground','M1',[14.4,-.4]],[1,'skate','xM1',[15,1.6]],[2,'carry','M1',[10,-3],[7,-5]],[2,'skate','xM1',[9,-1.5]],[3,'shot','M1','goal']]],

  ['lx-gb2v1','Ground balls 2 v 1: man and ball',10,'half',['Ground balls','Team','U12','U14','High school'],
    'Two offensive players and one defender go for a loose ball.\nThe first one there takes the man (a legal body pick on the defender), the second takes the ball and passes out.\nCall it: "Man!" and "Ball!".',
    [ldA('M',1,24,-6),ldA('M',2,25,6),ldB('M',1,25,0),ldBall(17,0),ldCone(10,-10),['coach',28,-10]],
    [[1,'pick','M1',[18.5,-1.5]],[1,'skate','xM1',[19,.5]],[1,'ground','M2',[17.4,.6]],[2,'carry','M2',[14,6]],[2,'skate','M1',[11,-9]],[3,'pass','M2','M1']]],

  ['lx-shootrun','Shooting on the run (alleys)',10,'zone',['Shooting','Midfield','U10','U12','U14','High school'],
    'Two lines up top at the restraining line, one in each alley.\nCarry hard down the alley, hands away from the body, and shoot on the run without slowing down.\nAim for the far pipe; alternate lines.',
    [ldA('M',1,18,-12),ldA('M',2,18,12),ldA('M',3,20,-14),ldA('M',4,20,14),ldBall(17.4,-11.4),ldBall(17.4,12.6),LD_G,['balls',21,-17]],
    [[1,'carry','M1',[13,-10],[9,-7.5]],[2,'shot','M1','goal'],[3,'carry','M2',[13,10],[9,7.5]],[4,'shot','M2','goal']]],

  ['lx-catchshoot','Catch and shoot from the wing',10,'zone',['Shooting','Feeding','U12','U14','High school'],
    'A feeder at X with a bucket of balls; shooters break from the wing toward the middle.\nShow your stick to the feeder, catch with the stick already back and shoot in one motion.\nFeeder: put it right on the shooter\'s ear.',
    [ldA('A',1,-4,0),ldA('M',1,7,-13),ldA('M',2,7,13),ldBall(-3.4,.6),ldBall(-4.6,-.6),['balls',-6,1.5],LD_G],
    [[1,'skate','M1',[7,-8],[6.5,-5]],[1,'pass','A1','M1'],[2,'shot','M1','goal'],[3,'skate','M2',[7,8],[6.5,5]],[3,'pass','A1','M2'],[4,'shot','M2','goal']]],

  ['lx-crease','Inside finishing: feeds from X',10,'zone',['Shooting','Feeding','Attack','U14','High school'],
    'Two crease players, one feeder at X. The crease players move to get open: step away, then come back to the ball.\nCatch and finish quickly in tight: fake high, shoot low, or switch hands.\nThe feeder moves too: one step up the side before every pass.',
    [ldA('A',1,-4,0),ldA('A',2,4.5,-3.5),ldA('A',3,4.5,3.5),ldBall(-3.4,.6),ldBall(-4.6,-.6),LD_G],
    [[1,'skate','A2',[5,-5.5],[4,-1.5]],[1,'pass','A1','A2'],[2,'shot','A2','goal'],[3,'skate','A3',[5,5.5],[4,1.5]],[3,'pass','A1','A3'],[4,'shot','A3','goal']]],

  ['lx-split','Split dodge past the dummy',8,'zone',['Dodging','Midfield','Shooting','U12','U14','High school'],
    'A defender dummy (or a cone) 15 yards out. Carry at it right-handed, plant, and pull the stick across to the left hand.\nKeep the stick protected next to the face; explode past and shoot.\nThen do it the other way.',
    [ldA('M',1,21,-9),ldA('M',2,23,-11),ldBall(20.4,-8.4),['dummy',14,-6],LD_G],
    [[1,'carry','M1',[16,-7.5]],[2,'dodge','M1',[14.5,-4.5],[11,-3]],[3,'shot','M1','goal']]],

  ['lx-roll','Roll dodge at goal line extended',8,'zone',['Dodging','Attack','U14','High school'],
    'From X, drive hard at the defender at goal line extended.\nPlant the inside foot, turn your back and roll off him, keeping the stick protected and switching hands.\nCome up the side and finish at the pipe.',
    [ldA('A',1,-5,-1),['dummy',-1,-6],ldBall(-4.4,-.4),LD_G],
    [[1,'carry','A1',[-3,-4],[-1.5,-5]],[2,'dodge','A1',[0,-4],[1.5,-4.5]],[3,'shot','A1','goal']]],

  ['lx-face','Face dodge and shoot',8,'zone',['Dodging','Midfield','Shooting','High school'],
    'The defender comes out hard to check. Show the stick, then pull it across your face to the other side.\nStep past the check and shoot before he recovers.',
    [ldA('M',1,15,8),ldB('M',1,7,3),ldBall(14.4,8.6),LD_G],
    [[1,'carry','M1',[11.5,6]],[1,'skate','xM1',[9.8,4.6]],[2,'dodge','M1',[10.5,4],[8,2.5]],[3,'shot','M1','goal']]],

  ['lx-2v1','2 v 1 to goal',10,'zone',['Fast break','Shooting','U10','U12','U14'],
    'Two attackers against one defender and the goalie.\nThe ball carrier goes hard at the goal until the defender commits, then passes to the open teammate.\nDefender: play the ball, take away the shot, stick in the passing lane.',
    [ldA('M',1,17,-6),ldA('M',2,17,6),ldB('D',1,8,0),ldBall(16.4,-5.4),LD_G],
    [[1,'carry','M1',[10.5,-4]],[1,'skate','M2',[9,5]],[1,'skate','xD1',[9,-2.5]],[2,'pass','M1','M2'],[3,'shot','M2','goal']]],

  ['lx-3v2','3 v 2 triangle',10,'zone',['Fast break','Team','U10','U12','U14','High school'],
    'Three attackers, two defenders in a stack (top and crease).\nDraw the top defender, pass to the side, then move it across before the crease defender recovers.\nDefense: point man takes the ball, the crease man takes the first pass.',
    [ldA('M',1,17,0),ldA('A',1,10,-8),ldA('A',2,10,8),ldB('D',1,9,0),ldB('D',2,4,0),ldBall(16.4,.6),LD_G],
    [[1,'carry','M1',[12,-1]],[1,'skate','xD1',[10.5,-1.5]],[2,'pass','M1','A1'],[2,'skate','xD2',[6,-4]],[3,'pass','A1','A2'],[4,'shot','A2','goal']]],

  ['lx-43','4 v 3 fast break',12,'zone',['Fast break','Team','U12','U14','High school'],
    'Four on offense in a box, three defenders in a triangle with the goalie.\nOffense: move the ball quickly around the box, never across the middle up top, and finish low.\nDefense: point man stops the ball, everyone rotates down a spot on each pass.',
    [ldA('M',1,17,-6),ldA('A',1,12,6),ldA('A',2,3,-6),ldA('A',3,3,6),ldBall(16.4,-5.4),ldB('D',1,8.5,0),ldB('D',2,3.5,-2.5),ldB('D',3,3.5,2.5),LD_G],
    [[1,'carry','M1',[13,-6]],[1,'skate','xD1',[10,-3]],[2,'pass','M1','A1'],[2,'skate','xD1',[9.5,3]],[3,'pass','A1','A3'],[3,'skate','xD3',[3,5]],[3,'skate','xD2',[3.5,1.5]],[4,'pass','A3','A2'],[5,'shot','A2','goal']]],

  ['lx-approach','Defensive approach and breakdown',8,'half',['Defense','1v1','U10','U12','U14','High school'],
    'Defenders sprint out toward the ball carrier, then break down 3 yards away: short choppy steps, knees bent, stick on the hands.\nTake away the carrier\'s strong hand and steer him to the sideline with poke checks, never a big swing.\nThree pairs at once; switch after each rep.',
    [ldA('M',1,26,-12),ldA('M',2,26,0),ldA('M',3,26,12),ldB('D',1,12,-12),ldB('D',2,12,0),ldB('D',3,12,12),ldBall(25.4,-11.4),ldBall(25.4,.6),ldBall(25.4,12.6)],
    [[1,'skate','xD1',[20,-12]],[1,'skate','xD2',[20,0]],[1,'skate','xD3',[20,12]],[2,'carry','M1',[19,-16]],[2,'carry','M2',[19,-4]],[2,'carry','M3',[19,8]],
     [2,'back','xD1',[17.5,-14.5]],[2,'back','xD2',[17.5,-2.5]],[2,'back','xD3',[17.5,9.5]]]],

  ['lx-slide','Slide and recover (4 v 4)',12,'zone',['Defense','Slide','Team','U14','High school'],
    'Four on four around the crease. The ball carrier at X dodges to goal line extended.\nThe crease defender slides to him; the far defender drops to the crease; the open man is picked up by the next one.\nTalk every second: "I\'m hot!", "Two!", "Fill!".',
    [ldA('A',1,-4.5,0),ldA('A',2,6,-12),ldA('A',3,6,12),ldA('M',1,5.5,0),ldB('D',1,-2.7,0),ldB('D',2,4.8,-10.5),ldB('D',3,4.8,10.5),ldB('M',1,3.8,0),ldBall(-3.9,.6),LD_G],
    [[1,'dodge','A1',[-2.5,-3],[0,-6.5]],[1,'skate','xD1',[-1.5,-3.5],[.5,-5.5]],[1,'skate','xM1',[2,-5]],[1,'back','xD3',[3.5,2.5]],[2,'pass','A1','M1'],[2,'skate','xD3',[4.5,.5]],
     [3,'pass','M1','A3'],[3,'skate','xD2',[4.5,-4]],[4,'shot','A3','goal']]],

  ['lx-goalie','Goalie arc warm-up',8,'zone',['Goalies','Shooting','U10','U12','U14','High school'],
    'Shots from five spots around the goal, one after another.\nThe goalie steps along the arc so he is always square to the shooter, stick and hands out in front.\nStart with easy shots to the stick, then high, hip and low.',
    [...LD_ARC.map((a,i)=>ldA('M',i+1,a.s[0],a.s[1])),...LD_ARC.map((a,i)=>ldBall(a.s[0]-.5,a.s[1]+.5)),LD_G],
    LD_ARC.flatMap((a,i)=>[[i+1,'skate','xG1',a.g,{color:LX_GRN}],[i+1,'shot','M'+(i+1),'goal']])],

  ['lx-fowings','Faceoff and wing play',10,'half',['Faceoffs','Ground balls','U12','U14','High school'],
    'A faceoff at the X with both wings.\nThe FOGO clamps and pops it to his wing; the wing runs through the ground ball and carries it up the field.\nRotate: every middie takes a turn on the wing.',
    [ldA('FOGO',1,40.8,0),ldA('M',1,40.8,-20),ldA('LSM',1,40.8,20),ldB('FOGO',1,39.2,0),ldB('M',1,39.2,-20),ldB('LSM',1,39.2,20),ldBall(40,0),['coach',37,-24]],
    [[1,'pass','FOGO1',[41.5,-5]],[1,'skate','M1',[41.5,-8]],[1,'skate','xM1',[39,-12]],[1,'skate','xLSM1',[39,12]],[2,'ground','M1',[41.5,-5.5]],[2,'skate','xM1',[39.5,-7]],[3,'carry','M1',[33,-9],[24,-11]],[3,'skate','FOGO1',[34,-3]]]],

  ['lx-draw','Draw control (girls)',10,'half',['Draws','Girls','Ground balls','U12','U14','High school'],
    'The draw at the center circle with two circle players each.\nThe draw taker aims the ball up and toward her own circle player; the circle player times her run to it.\nWin the ball in the air or on the ground, then go.',
    [ldA('M',1,40.7,0),ldB('M',1,39.3,0),ldBall(40,0),ldA('M',2,47,-7),ldA('M',3,47,7),ldB('M',2,33,-6.5),ldB('M',3,33,6.5)],
    [[1,'pass','M1',[45,-5]],[1,'skate','M2',[45.5,-5.5]],[1,'skate','xM2',[42,-6]],[2,'ground','M2',[45,-5]],[3,'carry','M2',[52,-10]],[3,'skate','M3',[52,0]]]],

  ['lx-clear','Clearing: outlet and up the sideline',12,'full',['Clears','Transition','Team','U12','U14','High school'],
    'After a save, the defensemen break wide to the sideline at goal line extended.\nGoalie outlets to the open defenseman, who carries up the sideline to draw a rider.\nThe middie breaks up field for the pass. Seven clear against six riders: find the open man.',
    [ldA('G',1,79,0),ldA('D',1,80,-15),ldA('D',2,80,15),ldA('D',3,69,-2),ldA('M',1,58,-21),ldA('M',2,54,3),ldA('M',3,58,21),ldBall(78.4,.6),
     ldB('A',1,73,-8),ldB('A',2,73,8),ldB('A',3,84,0),ldB('M',1,53,-15),ldB('M',2,48,0),ldB('M',3,53,15)],
    [[1,'skate','D1',[78,-21]],[1,'skate','M1',[48,-24]],[1,'skate','xA1',[76,-16]],[2,'pass','G1','D1'],[3,'carry','D1',[66,-23],[56,-24]],[3,'skate','xM1',[50,-20]],[4,'pass','D1','M1'],[5,'carry','M1',[36,-22]]]],

  ['lx-ride','Riding: trap at the sideline',10,'full',['Rides','Transition','Team','U14','High school'],
    'The attack pressures the goalie and the defensemen; middies take away the passes up field.\nWhen the ball goes to the sideline, two riders trap it against the line.\nNever let the ball go back through the middle.',
    [ldA('A',1,-4,0),ldA('A',2,7,-9),ldA('A',3,7,9),ldA('M',1,23,-16),ldA('M',2,28,0),ldA('M',3,23,16),ldB('G',1,1.6,0),ldB('D',1,0,-15),ldB('D',2,0,15),ldB('D',3,11,1),ldB('M',1,20,-23),ldB('M',2,30,2),ldB('M',3,20,23),ldBall(1.6,.6)],
    [[1,'skate','A1',[-1,-4]],[1,'skate','A2',[2,-12]],[1,'skate','A3',[4,11]],[1,'skate','M2',[22,-2]],[2,'pass','xG1','xD1'],[2,'skate','A2',[-.5,-16.5]],[2,'skate','M1',[15,-20]],
     [3,'carry','xD1',[6,-24]],[3,'skate','M1',[10,-24]],[3,'skate','A1',[3,-20]]]],

  ['lx-sharks','Sharks and minnows (cradling)',7,'half',['Fun','Cradling','Warm-up','U8','U10'],
    'Minnows each have a ball and cradle from one line to the other. Sharks (no ball) try to tag them or knock the ball loose with a gentle stick check.\nCaught minnows become sharks.\nKeep the stick close to the body and the head up.',
    [ldA('M',1,34,-15),ldA('M',2,34,-5),ldA('M',3,34,5),ldA('M',4,34,15),ldBall(33.4,-14.4),ldBall(33.4,-4.4),ldBall(33.4,5.6),ldBall(33.4,15.6),ldB('M',1,24,-8),ldB('M',2,24,8),ldCone(36,-20),ldCone(36,20),ldCone(12,-20),ldCone(12,20)],
    [[1,'carry','M1',[24,-17],[13,-14]],[1,'carry','M2',[25,-2],[13,-7]],[1,'carry','M3',[26,2],[13,7]],[1,'carry','M4',[24,17],[13,15]],[1,'skate','xM1',[22,-4]],[1,'skate','xM2',[21,10]]]],

  ['lx-3v3','3 v 3 small-sided game (pug goals)',12,'half',['Small-sided games','Team','Fun','U8','U10','U12'],
    'Three against three on a short field with two pug goals and no goalies.\nEvery player touches the ball before a shot; a turnover goes the other way right away.\nShort games of 3 minutes, then switch teams.',
    [['pug',11,0,180],['pug',34,0],ldA('M',1,26,-6),ldA('M',2,26,6),ldA('M',3,30,0),ldB('M',1,22,-5),ldB('M',2,22,5),ldB('M',3,18,0),ldBall(29.4,.6),ldCone(10,-14),ldCone(10,14),ldCone(35,-14),ldCone(35,14)],
    [[1,'pass','M3','M1'],[1,'skate','xM1',[24,-5.5]],[2,'carry','M1',[21,-8],[17,-5]],[2,'skate','M2',[17,4]],[3,'pass','M1','M2'],[4,'shot','M2',[11.3,.2]]]],

  ['lx-wall','Rebounder: quick sticks',8,'half',['Passing','Catching','Stick skills','U8','U10','U12','U14'],
    'One player per rebounder, 5 yards away. Throw, catch, throw: ten right, ten left, then quick sticks.\nThe ball comes back fast, so keep the stick up by the ear and give a target every time.\nNo rebounder? A brick wall works.',
    [['rebounder',24,-22],['rebounder',24,-7],['rebounder',24,8],ldA('M',1,32,-22),ldA('M',2,32,-7),ldA('M',3,32,8),ldBall(31.4,-21.4),ldBall(31.4,-6.4),ldBall(31.4,8.6)],
    [[1,'pass','M1',[24.6,-22]],[1,'pass','M2',[24.6,-7]],[1,'pass','M3',[24.6,8]],[2,'pass',[24.6,-22],'M1'],[2,'pass',[24.6,-7],'M2'],[2,'pass',[24.6,8],'M3']]],

  ['lx-gauntlet','Protect the stick gauntlet',8,'half',['Cradling','Stick skills','U10','U12','U14'],
    'Two lines of defenders 5 yards apart give gentle stick checks while each player cradles through.\nKeep the stick vertical, close to the body, and the body between the checker and the stick.\nSwitch hands to the side away from the checker.',
    [ldA('M',1,34,0),ldBall(33.4,.6),ldB('D',1,29,-3.5),ldB('D',2,25,3.5),ldB('D',3,21,-3.5),ldB('D',4,17,3.5),ldCone(36,-2),ldCone(36,2),ldCone(13,-2),ldCone(13,2)],
    [[1,'carry','M1',[29,1.5],[25,-1.5],[21,1.5],[17,-1.5],[13,0]],[1,'skate','xD1',[29,-2]],[1,'skate','xD2',[25,2]],[1,'skate','xD3',[21,-2]],[1,'skate','xD4',[17,2]]]],

  ['lx-sprints','Midfield sprints (box to box)',6,'full',['Conditioning','Midfield','U12','U14','High school'],
    'Sprint from one restraining line to the other and back. That\'s one; do six with 30 seconds rest.\nIn a game, middies run box to box on every possession; this is that run.',
    [ldA('M',1,60,-12),ldA('M',2,60,0),ldA('M',3,60,12),ldCone(60,-20),ldCone(20,-20),ldCone(60,20),ldCone(20,20)],
    [[1,'skate','M1',[20,-12]],[1,'skate','M2',[20,0]],[1,'skate','M3',[20,12]],[2,'skate','M1',[60,-11]],[2,'skate','M2',[60,1]],[2,'skate','M3',[60,13]]]],
];

/* ================= starter drill pack ================= */
// Each entry is shaped like a library entry ({id, tags, drill}) so the library can list
// it beside the coach's own drills; starter:true marks it as built in.
export const STARTER_DRILLS=LD_PACK.map(([id,name,min,view,tags,notes,objs,lines])=>{
  const d=lxDrill(name,view,objs,lines,id); Object.assign(d,{minutes:min,notes});
  return {id,tags,starter:true,drill:normDrill(d)}; });
