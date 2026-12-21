// Football's starter drill pack: original position drills that ship with the app. They show in
// the drill library (📚, "⭐ Starter pack") and make up the drawn starter practices by age in
// ＋ New plan (samples.js). They are not saved in the coach's data, so a new app version can
// improve them; adding one to a plan makes the coach's own copy.
//
// The offense works to the right (larger x). Most drills sit around the line of scrimmage at
// x≈133 (the opponent's 30) in the half-field view (x 94–206); y runs 0–88.9 between the
// sidelines, middle 44.4. A line's first point must be within 5 units of the player (or ball)
// it moves; tests/smoke.mjs checks that every line in the pack finds one.
import { newDrill, normDrill } from '../../shared/planner/data.js';
import { fpRoutePts } from './plays.js';

const fdO=(type,x,y,extra={})=>({type,x,y,...extra});
const fdP=(role,num,team,x,y)=>fdO('player',x,y,{role,num,team});
const fdL=(kind,pts,step,color='#111827',extra={})=>({kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x,y})),...extra});
const fdRt=(x,y,code,by=44.4)=>fpRoutePts({x,y},code,by).pts;
const fdB='#2563eb', fdRd='#dc2626', fdPu='#9333ea';

// ---- flag football drills, on the flag field (70 × 30 yards, 1 yard = 1.667 units) ----
// x runs 41.7 to 158.3 with goal lines at 58.3 and 141.7; y runs 19.4 to 69.4. The no-run zones are
// 133.4–141.7 (goal) and 91.7–108.3 (midfield). Rushers start 7 yards (11.7 units) off the ball.
const FF={fieldSize:'flag'};
const ffTeam=(x,ys,at=0)=>[fdP('C',1,'A',x-2,44.4),fdO('puck',x,44.4),fdP('QB',1,'A',x-8,44.4),...ys.map((y,i)=>fdP('WR',i+1,'A',x-2,y+at))];
const ffSnap=(x,step=1)=>fdL('pass',[[x,44.4],[x-6.5,44.4]],step);
const FF_DRILLS=[
  ['ff-gauntlet','Flag: pull gauntlet',8,'full',['Flag','Tackling','Agility','U8','U10','U12','U14'],
    'Three defenders, each in a box of cones, 10 yards apart. The runner has to get through all three.\nDefender: short steps, hips low, eyes on the belt, grab with the near hand.\nRunner: change speed and direction. No spinning with the hand or ball over the flags (flag guarding).',
    [fdP('RB',1,'A',66,44.4),fdO('puck',67.5,44.4),...[84,101,118].flatMap((x,i)=>[fdP('LB',i+1,'B',x,i%2?40:49),fdO('cone',x,35),fdO('cone',x,54)])],
    [fdL('carry',[[66,44.4],[76,42],[84,38.5],[93,44],[101,50.5],[110,45],[118,38.5],[134,42]],1,fdRd),fdL('skate',[[84,49],[83,41.5]],1,fdB),fdL('skate',[[101,40],[100,47.5]],1,fdB,{delay:.9}),fdL('skate',[[118,49],[117.5,40]],1,fdB,{delay:1.9})],FF],
  ['ff-mirror','Flag: mirror and pull, 1 on 1',8,'full',['Flag','Tackling','Agility','Defensive backs','U8','U10','U12','U14','High school'],
    'Runner and defender face each other in a 10-yard lane. Runner makes one move and goes.\nDefender shuffles to stay in front, closes the gap, then pulls. Don’t dive and don’t grab the jersey.\nBest of three, then switch.',
    [28,44.4,61].flatMap((y,i)=>[fdP('RB',i+1,'A',88,y),fdO('puck',89.5,y),fdP('CB',i+1,'B',106,y),fdO('cone',88,y-6.5),fdO('cone',106,y-6.5)]),
    [28,44.4,61].flatMap(y=>[fdL('carry',[[88,y],[94,y-3],[100,y+3],[104,y+3.5]],1,fdRd),fdL('back',[[106,y],[107,y-2]],1,fdB),fdL('skate',[[107,y-2],[105.8,y+3]],2,fdB)]),FF],
  ['ff-angle','Flag: chase to the sideline',8,'full',['Flag','Tackling','Linebackers','Defensive backs','U10','U12','U14','High school'],
    'The runner takes a handoff and heads for the sideline. The defender runs to where the runner is going, not where the runner is.\nUse the sideline as a second defender. Pull with the hand nearest the runner.',
    [fdP('QB',1,'A',78,40),fdO('puck',79.5,40),fdP('RB',1,'A',76,48),fdP('S',1,'B',104,40),fdO('cone',98,66)],
    [fdL('pass',[[79.5,40],[77,46.5]],1),fdL('carry',[[76,48],[80,58],[90,64],[98,65]],2,fdRd),fdL('skate',[[104,40],[102,52],[98.8,63]],2,fdB)],FF],
  ['ff-rush','Flag: rush from 7 yards',8,'full',['Flag','Defensive line','Passing','U10','U12','U14','High school'],
    'The rusher starts on the cone 7 yards from the ball and goes on the snap. Aim for the QB’s throwing-side hip, not the chest.\nPull the flag; never touch the arm. QB has to throw or step away inside 7 seconds.',
    [...ffTeam(78,[28,60]),fdP('DL',1,'B',89.7,47),fdO('cone',89.7,50)],
    [ffSnap(78),fdL('skate',[[89.7,47],[81,50],[72,46]],2,fdRd),fdL('carry',[[70,44.4],[67,40]],2),fdL('skate',[[76,28],[86,28],[88,33]],2,fdB),fdL('skate',[[76,60],[90,60]],2,fdPu),fdL('pass',[[67,40],[88,33]],3)],FF],
  ['ff-center','Flag: snap and go (center)',8,'full',['Flag','Passing','Receivers','U8','U10','U12'],
    'The center can catch passes in flag. Snap it, take one step back to see the QB, then run the route.\nWork a 5-yard sit, a drag and a seam. Bad snaps count as drops: keep score.',
    [fdP('C',1,'A',76,32),fdO('puck',78,32),fdP('QB',1,'A',70,32),fdP('C',2,'A',76,57),fdO('puck',78,57),fdP('QB',2,'A',70,57)],
    [fdL('pass',[[78,32],[71.5,32]],1),fdL('pass',[[78,57],[71.5,57]],1),fdL('skate',[[76,32],[86,32]],2,fdB,{end:'pivot'}),fdL('skate',[[76,57],[80,55],[83,45]],2,fdPu),fdL('pass',[[70,32],[86,32]],3),fdL('pass',[[70,57],[83,45]],3)],FF],
  ['ff-jet','Flag: handoff timing, jet and middle',8,'full',['Flag','Running backs','Quarterbacks','Run game','U8','U10','U12'],
    'QB in the middle. The first runner comes across from the side, the second comes from behind.\nQB holds the ball still at belly height; the runner makes a pocket and doesn’t slow down.\nHandoffs have to happen behind the line.',
    [fdP('QB',1,'A',86,44.4),fdO('puck',87.5,44.4),fdP('WR',1,'A',88,64),fdP('RB',1,'A',74,44.4),fdO('cone',94,38),fdO('cone',94,51)],
    [fdL('skate',[[88,64],[88,47]],1,fdB),fdL('pass',[[87.5,44.4],[88,47]],2),fdL('carry',[[88,47],[89,34],[98,26],[116,24]],3,fdRd),fdL('skate',[[74,44.4],[84,48]],3,fdPu)],FF],
  ['ff-1v1','Flag: 1 on 1 routes',10,'full',['Flag','Receivers','Routes','Defensive backs','U10','U12','U14','High school'],
    'Receiver against defender with a QB throwing. The receiver calls the route in secret.\nReceiver: run at the defender’s toes, then break. Defender: stay a step behind the hip and play the hands.\nA catch with both flags on is 2 points, a catch and a pull is 1 each.',
    [fdP('QB',1,'A',84,44.4),fdO('puck',85.5,44.4),fdP('WR',1,'A',92,27),fdP('CB',1,'B',99,27),fdP('WR',2,'A',92,62),fdP('CB',2,'B',99,62)],
    [fdL('skate',[[92,27],[107,27],[107,40]],1,fdB),fdL('back',[[99,27],[109,28],[110,36]],1,fdRd),fdL('skate',[[92,62],[126,63]],1,fdPu),fdL('back',[[99,62],[123,60.5]],1,fdRd),fdL('pass',[[85.5,44.4],[107,40]],2),fdL('carry',[[107,40],[118,36]],3,fdB),fdL('skate',[[110,36],[116.6,36]],3,fdRd)],FF],
  ['ff-zone','Flag: zone drops and break on the ball',8,'full',['Flag','Defensive backs','Linebackers','U10','U12','U14','High school'],
    'Four defenders drop to their spots on the snap: two outside, one middle, one deep. Eyes on the QB.\nThe coach points, then throws. Everyone breaks to the ball; the nearest one catches it, the rest get to a runner’s flags.',
    [fdO('coach',84,44.4,{num:1}),fdO('puck',85.5,44.4),fdP('CB',1,'B',99,27),fdP('CB',2,'B',99,62),fdP('LB',1,'B',98,44.4),fdP('S',1,'B',110,44.4)],
    [fdL('back',[[99,27],[110,28]],1,fdB),fdL('back',[[99,62],[110,61]],1,fdB),fdL('back',[[98,44.4],[104,44.4]],1,fdB),fdL('back',[[110,44.4],[124,44.4]],1,fdB),fdL('pass',[[85.5,44.4],[112,34]],2),
     fdL('skate',[[110,28],[112,34]],2,fdRd),fdL('skate',[[104,44.4],[110,37]],2,fdRd),fdL('skate',[[124,44.4],[115,36]],2,fdRd)],FF],
  ['ff-norun','Flag: no-run zone, 3 on 3',10,'full',['Flag','Passing','Receivers','Team','U10','U12','U14','High school'],
    'Ball on the 5, inside the no-run zone: the offense has to throw. Four downs to score, then switch.\nQuick routes that end past the goal line. Defenders stand on the goal line and keep everything in front of them.',
    [fdP('C',1,'A',131.5,44.4),fdO('puck',133.5,44.4),fdP('QB',1,'A',125,44.4),fdP('WR',1,'A',132,30),fdP('WR',2,'A',132,52),fdP('WR',3,'A',132,62),fdP('CB',1,'B',142,30),fdP('LB',1,'B',142,48),fdP('CB',2,'B',142,62)],
    [ffSnap(133.5),fdL('skate',[[132,30],[136,30],[145,37]],2,fdRd),fdL('skate',[[132,52],[136,54],[140,63]],2,fdB),fdL('skate',[[132,62],[142,60],[152,65]],2,fdPu),fdL('back',[[142,30],[146,33]],2),fdL('back',[[142,48],[145,50]],2),fdL('back',[[142,62],[149,63]],2),fdL('pass',[[125,44.4],[145,37]],3)],FF],
  ['ff-tag','Fun: everyone’s it (flag tag)',6,'full',['Flag','Fun','Warm-up','U8','U10','U12'],
    'Everyone wears flags inside a 15 × 15-yard box. Pull as many as you can without losing your own.\nHold up a flag you pull, drop it and keep going. Lost both? Five jumping jacks, put them back on, back in.',
    [...[[88,32],[112,32],[88,57],[112,57]].map(([x,y])=>fdO('cone',x,y)),...[[92,36],[104,34],[97,47],[109,45]].map(([x,y],i)=>fdP('RB',i+1,'A',x,y)),...[[99,38],[92,52],[105,53],[110,38]].map(([x,y],i)=>fdP('LB',i+1,'B',x,y))],
    [...[[[92,36],[90,45],[97,53]],[[104,34],[96,35],[90,41]],[[97,47],[104,45],[108,51]],[[109,45],[104,39],[96,43]]].map(p=>fdL('skate',p,1,fdB)),...[[[99,38],[93,47],[98.5,50]],[[92,52],[94,42],[92,40]],[[105,53],[98,49],[106,48]],[[110,38],[107,42],[99,42]]].map(p=>fdL('skate',p,1,fdRd))],FF],
  ['ff-script','Flag: 5v5 drive, midfield to the goal line',12,'full',['Flag','Team','Passing','U10','U12','U14','High school'],
    'Walk the ball down the field like a game: cross midfield for a first down, then score. Coach calls the plays.\nStop at each no-run zone and ask: can we run here? Rusher from 7 yards, everyone else covers.\nSwitch offense and defense after every drive.',
    [...ffTeam(80,[27,54,62]),fdP('DL',1,'B',91.7,44.4),fdP('CB',1,'B',88,27),fdP('CB',2,'B',88,62),fdP('LB',1,'B',90,54),fdP('S',1,'B',104,44.4)],
    [ffSnap(80),fdL('skate',[[78,27],[86,27],[98,38]],2,fdRd),fdL('skate',[[78,54],[82,57],[84,65]],2,fdB),fdL('skate',[[78,62],[116,63]],2,fdPu),fdL('skate',[[78,44.4],[87,41]],2),fdL('skate',[[91.7,44.4],[82,48],[75,46]],2,fdRd),fdL('back',[[88,27],[98,33]],2),fdL('back',[[88,62],[112,61]],2),fdL('back',[[90,54],[88,62]],2),
     fdL('pass',[[72,44.4],[98,38]],3),fdL('carry',[[98,38],[112,42]],4,fdRd),fdL('skate',[[104,44.4],[111,43.5]],4)],FF]];

// [id, name, minutes, view, tags, notes, objects, lines, extra drill fields]
const FD_PACK=[
  // ---- quarterbacks ----
  ['fd-qbdrops','QB: 3- and 5-step drops',8,'half',['Quarterbacks','Passing','U10','U12','U14','High school'],
    'Three QBs side by side, ball in two hands at the chest.\nQB1 and QB3 take a 3-step drop, QB2 a 5-step drop. Plant on the last step and throw on time.\nFeet stay under the shoulders; the ball stays high.',
    [fdP('QB',1,'A',130,24),fdO('puck',131.5,24),fdP('QB',2,'A',130,44),fdO('puck',131.5,44),fdP('QB',3,'A',130,64),fdO('puck',131.5,64),fdP('WR',1,'A',158,24),fdP('WR',2,'A',164,44),fdP('WR',3,'A',158,64)],
    [fdL('carry',[[130,24],[125,24]],1),fdL('carry',[[130,44],[121.5,44]],1),fdL('carry',[[130,64],[125,64]],1),
     fdL('pass',[[125,24],[157,24]],2),fdL('pass',[[121.5,44],[163,44]],2),fdL('pass',[[125,64],[157,64]],2)]],
  ['fd-qbgun','QB: shotgun snap, set and throw',8,'half',['Quarterbacks','Passing','Receivers','U12','U14','High school'],
    'Center snaps to the QB at 5 yards. Catch it, find the laces, settle the feet.\nThe receiver runs a slant; throw it as he breaks.\nRotate receivers; QBs take 6 throws each.',
    [fdP('C',1,'A',131.5,44.4),fdO('puck',133.5,44.4),fdP('QB',1,'A',124,44.4),fdP('WR',1,'A',132,20)],
    [fdL('pass',[[133.5,44.4],[125.5,44.4]],1),fdL('carry',[[124,44.4],[122,44.4]],2),fdL('skate',fdRt(132,20,'2'),2,fdB),fdL('pass',[[122,44.4],[145.3,30.4]],3)]],
  ['fd-qbroll','QB: rollout throws on the run',8,'half',['Quarterbacks','Passing','U12','U14','High school'],
    'QB opens, gains depth, then rolls around the cone and runs downhill toward the sideline.\nSquare the shoulders to the target and throw on the run.\nWork both directions.',
    [fdP('QB',1,'A',128,30),fdO('puck',129.5,30),fdO('cone',123,38),fdP('WR',1,'A',150,72)],
    [fdL('carry',[[128,30],[123,38],[126,58]],1),fdL('skate',[[150,72],[147,64]],1,fdB),fdL('pass',[[126,58],[147,64]],2)]],
  ['fd-qbpa','QB: play-action fake and boot',10,'half',['Quarterbacks','Passing','Running backs','U14','High school'],
    'QB fakes the handoff with the ball hidden on the far hip; the back sells it through the line.\nQB boots the other way and finds the drag coming across.\nThe fake is only as good as the back.',
    [fdP('QB',1,'A',128,44.4),fdO('puck',129.5,44.4),fdP('RB',1,'A',120,44.4),fdP('TE',1,'A',131.5,60)],
    [fdL('carry',[[128,44.4],[126,48],[123,44.4]],1),fdL('skate',[[120,44.4],[126,50],[133,56]],1,fdB),
     fdL('carry',[[123,44.4],[124,30]],2),fdL('skate',[[131.5,60],[136,44],[139,26]],2,fdPu),fdL('pass',[[124,30],[139,26]],3)]],
  // ---- receivers ----
  ['fd-wrrelease','WR: release vs press',8,'half',['Receivers','Routes','U12','U14','High school'],
    'A dummy plays the pressing corner. Top receiver: outside release, hands up to keep the defender off.\nBottom receiver: inside release.\nWin the first two steps, then get back on your line and run.',
    [fdP('WR',1,'A',132,24),fdO('dummy',135,24),fdP('WR',2,'A',132,64),fdO('dummy',135,64),fdO('coach',124,44.4,{num:1}),fdO('puck',125.5,44.4)],
    [fdL('skate',[[132,24],[134,21],[138,19],[152,19]],1,fdB),fdL('skate',[[132,64],[134,67],[138,61],[152,61]],1,fdPu),fdL('pass',[[125.5,44.4],[152,19]],2)]],
  ['fd-wrtree','WR: route tree on air',10,'half',['Receivers','Routes','Passing','Quarterbacks','U10','U12','U14','High school','Flag'],
    'Three receivers, one QB. Top: post (8). Slot: hitch (0), the throw here. Bottom: out (5).\nCall a different number each rep; run every route at full speed and finish 5 yards past the catch.',
    [fdP('QB',1,'A',124,44.4),fdO('puck',125.5,44.4),fdP('WR',1,'A',132,12),fdP('WR',2,'A',130,24),fdP('WR',3,'A',132,76.9)],
    [fdL('carry',[[124,44.4],[122,44.4]],1),fdL('skate',fdRt(132,12,'8'),1,fdRd),fdL('skate',fdRt(130,24,'0'),1,fdB),fdL('skate',fdRt(132,76.9,'5'),1,fdPu),
     fdL('pass',[[122,44.4],[136.7,25.2]],2)]],
  ['fd-wrtoetap','WR: sideline toe-tap catches',6,'half',['Receivers','Catching','U12','U14','High school'],
    'Receiver runs up the sideline; the QB throws it to the boundary.\nCatch it with the hands, then drag the toes in bounds before going out.',
    [fdP('WR',1,'A',140,78),fdO('coach',130,60,{num:1}),fdO('puck',131.5,60),fdO('cone',150,87),fdO('cone',168,87)],
    [fdL('skate',[[140,78],[160,84.5]],1,fdB),fdL('pass',[[131.5,60],[160,84.5]],2)]],
  ['fd-wrstalk','WR: stalk block',8,'half',['Receivers','Blocking','Run game','U12','U14','High school'],
    'Sell the go route for three steps so the corner backs up.\nBreak down, hands inside, and stay between him and the ball.\nThe back runs behind you; hold the block until the whistle.',
    [fdP('WR',1,'A',132,20),fdP('CB',1,'B',146,20),fdP('RB',1,'A',122,30),fdO('puck',123.5,30)],
    [fdL('skate',[[132,20],[141,20]],1,fdB),fdL('back',[[146,20],[147.5,20]],1,fdRd),fdL('block',[[141,20],[144,20.5]],2),fdL('carry',[[122,30],[135,24],[160,23]],2,fdRd)]],
  ['fd-wrgauntlet','WR: catching gauntlet',8,'half',['Receivers','Catching','Fun','U8','U10','U12','Flag'],
    'Three passers stand in a row. The receiver runs across in front of them.\nEach passer throws one in turn: catch it, drop it to the side and get your hands ready for the next.',
    [fdP('WR',1,'A',110,44.4),fdP('QB',1,'A',130,30),fdO('puck',130,31.5),fdP('QB',2,'A',145,30),fdO('puck',145,31.5),fdP('QB',3,'A',160,30),fdO('puck',160,31.5)],
    [fdL('skate',[[110,44.4],[176,44.4]],1,fdB),fdL('pass',[[130,31.5],[131,44.4]],1,'#111827',{delay:1.1}),fdL('pass',[[145,31.5],[146,44.4]],1,'#111827',{delay:2.3}),fdL('pass',[[160,31.5],[161,44.4]],1,'#111827',{delay:3.4})]],
  // ---- running backs ----
  ['fd-rbmesh','RB: handoff mesh',8,'half',['Running backs','Quarterbacks','Ball security','U8','U10','U12','Flag'],
    'Back makes a pocket: inside elbow up, outside hand under. The QB places the ball in, doesn’t throw it.\nBack squeezes it, eyes up, and runs to daylight. Next pair goes.',
    [fdP('QB',1,'A',128,44.4),fdO('puck',129.5,44.4),fdP('RB',1,'A',120,44.4),fdP('RB',2,'A',114,44.4),fdP('RB',3,'A',108,44.4)],
    [fdL('carry',[[128,44.4],[127,48]],1),fdL('skate',[[120,44.4],[125,49.5]],1,fdB),fdL('pass',[[127,48],[125,49.5]],2),fdL('carry',[[125,49.5],[134,52],[152,54]],3,fdRd)]],
  ['fd-rbgauntlet','RB: ball security gauntlet',6,'half',['Running backs','Ball security','U8','U10','U12','U14','High school'],
    'Players on both sides try to rip and punch the ball out as the back runs through.\nTwo hands over the ball in traffic, high and tight, then back to one arm in the open.',
    [fdP('RB',1,'A',118,44.4),fdO('puck',119.5,44.4),...[128,136,144,152].flatMap((x,i)=>[fdP('DL',i+1,'B',x,38),fdP('LB',i+1,'B',x,51)])],
    [fdL('carry',[[118,44.4],[166,44.4]],1,fdRd)]],
  ['fd-rbcut','RB: jump cut and burst',8,'half',['Running backs','Agility','U10','U12','U14','High school'],
    'Run at the first cone, jump cut sideways without turning the shoulders, then burst.\nWeave the next two cones and finish 10 yards past the last one.',
    [fdP('RB',1,'A',120,44.4),fdO('puck',121.5,44.4),fdO('cone',132,44.4),fdO('cone',142,36),fdO('cone',152,50)],
    [fdL('carry',[[120,44.4],[131,44.4],[132,38],[141,36],[143,44],[151,50],[166,50]],1,fdRd)]],
  ['fd-rbprotect','RB: pass pro, step up and take on the blitz',8,'half',['Running backs','Blocking','Pass game','U14','High school'],
    'The back reads the linebacker. When he comes, step up into the hole, stay square and hit him with the hands.\nNever turn your back to the rusher; the QB needs two seconds.',
    [fdP('QB',1,'A',126,44.4),fdO('puck',127.5,44.4),fdP('RB',1,'A',124,49),fdP('LB',1,'B',145,40),fdO('dummy',131.5,38),fdO('dummy',131.5,51)],
    [fdL('skate',[[145,40],[133,44]],1,fdRd),fdL('block',[[124,49],[130,44]],1,fdB),fdL('carry',[[126,44.4],[120,44.4]],1)]],
  // ---- offensive line ----
  ['fd-olstance','OL: stance and first step',8,'half',['Offensive line','Blocking','U8','U10','U12','U14'],
    'Five linemen in a three-point stance: feet shoulder-width, back flat, eyes up.\nOn the snap count, fire out with a short first step and hands inside.\nThe coach watches for anybody moving early.',
    [...[34,39,44.4,49,54].map((y,i)=>fdP(i===2?'C':'OL',i===2?1:i+1,'A',131.5,y)),fdO('coach',145,44.4,{num:1})],
    [34,39,44.4,49,54].map(y=>fdL('block',[[131.5,y],[135.5,y]],1))],
  ['fd-olsled','OL: sled drive',8,'half',['Offensive line','Blocking','Conditioning','U10','U12','U14','High school'],
    'Three linemen hit the sled together on the whistle: low pads, hands inside, short choppy steps.\nDrive it 5 yards and finish. Reset and go again.',
    [fdO('sled',143,44.4),fdP('OL',1,'A',137,38),fdP('OL',2,'A',137,44.4),fdP('OL',3,'A',137,50.8),fdO('coach',150,32,{num:1})],
    [38,44.4,50.8].map(y=>fdL('block',[[137,y],[146,y]],1))],
  ['fd-olkick','OL: kick-slide pass set',8,'half',['Offensive line','Pass game','Blocking','U12','U14','High school'],
    'The rusher goes for the corner. The tackle kick-slides back, keeps the shoulders square and stays inside-out.\nPunch with both hands when he gets close; don’t lunge.',
    [fdP('OL',1,'A',131.5,30),fdP('DL',1,'B',134.5,26),fdP('OL',2,'A',131.5,58),fdP('DL',2,'B',134.5,62),fdO('cone',122,44.4)],
    [fdL('skate',[[134.5,26],[130,24],[124,30]],1,fdRd),fdL('block',[[131.5,30],[127,28],[125,31]],1),fdL('skate',[[134.5,62],[130,64.5],[124,58.5]],1,fdRd),fdL('block',[[131.5,58],[127,60.5],[125,57.5]],1)]],
  ['fd-olpull','OL: pull and kick out',8,'half',['Offensive line','Blocking','Run game','U14','High school'],
    'The guard opens, gains a little depth and runs flat along the line.\nKick out the dummy at the end with the inside shoulder. Then the next guard.',
    [fdP('OL',1,'A',131.5,40),fdP('OL',2,'A',131.5,48),fdP('OL',3,'A',131.5,53),fdO('dummy',136,64)],
    [fdL('block',[[131.5,40],[129,40],[129,60],[134,64]],1,'#111827',{speed:2})]],
  // ---- defensive line ----
  ['fd-dlgetoff','DL: get-off on the ball',6,'half',['Defensive line','Agility','U10','U12','U14','High school'],
    'The coach holds the ball. Linemen move on the ball, not the voice.\nFirst step hits the ground fast and stays low. Sprint 5 yards through the line.',
    [fdO('coach',130,44.4,{num:1}),fdO('puck',132,44.4),...[32,40,48,56].map((y,i)=>fdP('DL',i+1,'B',136,y))],
    [fdL('pass',[[132,44.4],[130.5,44.4]],1),...[32,40,48,56].map(y=>fdL('skate',[[136,y],[126,y]],2,fdRd))]],
  ['fd-dlswim','DL: swim and rip past the bag',8,'half',['Defensive line','Agility','U12','U14','High school'],
    'Top lineman swims over the dummy; bottom lineman rips under it.\nWin the half-man, flatten to the cone (the QB), and finish.',
    [fdP('DL',1,'B',140,30),fdO('dummy',134,30),fdP('DL',2,'B',140,58),fdO('dummy',134,58),fdO('cone',122,44.4)],
    [fdL('skate',[[140,30],[136,31],[132,27.5],[123,42]],1,fdRd),fdL('skate',[[140,58],[136,57],[132,61],[123,47]],1,fdRd)]],
  ['fd-dlshed','DL: shed the block and pursue',8,'half',['Defensive line','Tackling','U12','U14','High school'],
    'Engage the blocker with the hands, find the ball, throw him aside.\nTake an angle to cut off the ball carrier, not to where he is now.',
    [fdP('OL',1,'A',131.5,44.4),fdP('DL',1,'B',136,44.4),fdP('RB',1,'A',120,40),fdO('puck',121.5,40)],
    [fdL('skate',[[136,44.4],[133.5,45]],1,fdRd),fdL('block',[[131.5,44.4],[132.5,44.6]],1),fdL('carry',[[120,40],[122,52],[127,68]],2,fdB),fdL('skate',[[133.5,45],[131,54],[128,64]],2,fdRd)]],
  // ---- linebackers ----
  ['fd-lbshuffle','LB: shuffle and fill',8,'half',['Linebackers','Tackling','Agility','U10','U12','U14','High school'],
    'Shuffle across without crossing the feet, shoulders square to the line.\nOn the point, fill downhill through the gap between the bags. Back out and go again.',
    [fdO('bag',145,36),fdO('bag',145,44.4),fdO('bag',145,52.8),fdP('LB',1,'B',151,30),fdO('coach',132,44.4,{num:1})],
    [fdL('skate',[[151,30],[151,40],[140,40]],1,fdRd),fdL('skate',[[140,40],[151,48.6],[140,48.6]],2,fdRd)]],
  ['fd-lbdrops','LB: zone drops',8,'half',['Linebackers','Defensive backs','Pass game','U12','U14','High school'],
    'On the drop call, open and run to your landmark: curl (top) or hook (bottom).\nEyes on the QB; break on the throw and catch it at the highest point.',
    [fdP('LB',1,'B',142,34),fdP('LB',2,'B',142,54),fdP('QB',1,'A',126,44.4),fdO('puck',127.5,44.4)],
    [fdL('back',[[142,34],[153,26]],1,fdRd),fdL('back',[[142,54],[153,46]],1,fdRd),fdL('pass',[[127.5,44.4],[155,30]],2),fdL('skate',[[153,26],[155,30]],2,fdRd)]],
  ['fd-lbread','LB: read steps (key the guard)',8,'half',['Linebackers','Run game','U14','High school'],
    'Linebackers key the guard in front of them.\nGuard blocks down: fill the gap he left. Guard pulls: run with him and beat him to the hole.',
    [fdP('OL',1,'A',131.5,40),fdP('OL',2,'A',131.5,48),fdP('LB',1,'B',142,40),fdP('LB',2,'B',142,48)],
    [fdL('block',[[131.5,40],[133,46]],1),fdL('block',[[131.5,48],[129,48],[129,58]],1,'#111827',{speed:2}),fdL('skate',[[142,40],[136,42]],2,fdRd),fdL('skate',[[142,48],[137,61]],2,fdRd)]],
  // ---- defensive backs ----
  ['fd-dbw','DB: backpedal and break (W drill)',8,'half',['Defensive backs','Agility','U10','U12','U14','High school'],
    'Backpedal low with the weight forward, then break at 45 degrees to the next cone.\nPedal again, break again. Keep the eyes level the whole way.',
    [fdP('CB',1,'B',145,30),fdO('cone',157,30),fdO('cone',151,40),fdO('cone',163,50)],
    [fdL('back',[[145,30],[157,30]],1,fdRd),fdL('skate',[[157,30],[151,40]],2,fdRd),fdL('back',[[151,40],[163,50]],3,fdRd)]],
  ['fd-dbpress','DB: press jam, turn and run',8,'half',['Defensive backs','Receivers','U14','High school'],
    'Corner jams with the off hand, opens the hips and runs on the receiver’s hip.\nLook back only when he looks back. Swap roles every rep.',
    [fdP('WR',1,'A',132,24),fdP('CB',1,'B',134.5,24),fdP('WR',2,'A',132,64),fdP('CB',2,'B',134.5,64)],
    [fdL('skate',[[132,24],[134,20],[160,19]],1,fdB),fdL('skate',[[134.5,24],[136,22],[160,22]],1,fdRd),fdL('skate',[[132,64],[134,68],[160,69]],1,fdB),fdL('skate',[[134.5,64],[136,66],[160,66]],1,fdRd)]],
  ['fd-dbhigh','DB: high-point the ball',6,'half',['Defensive backs','Catching','U10','U12','U14','High school'],
    'DB backpedals, the coach throws it high. Break on it and catch it at the highest point, not on the chest.\nAfter the pick, yell “Oskie!” and run it back.',
    [fdP('S',1,'B',150,30),fdO('coach',130,44.4,{num:1}),fdO('puck',131.5,44.4)],
    [fdL('back',[[150,30],[160,34]],1,fdRd),fdL('pass',[[131.5,44.4],[166,37]],2),fdL('skate',[[160,34],[166,37]],2,fdRd),fdL('carry',[[166,37],[140,30]],3,fdRd)]],
  // ---- tackling ----
  ['fd-tkfit','Tackling: form fit',8,'half',['Tackling','Defensive line','Linebackers','Defensive backs','U8','U10','U12','U14'],
    'Walk-through speed first. Tackler breaks down, steps close, head to the side and up.\nShoulder into the thigh pad, wrap, and drive the feet. Never lead with the head.',
    [24,44.4,64].flatMap((y,i)=>[fdP('RB',i+1,'A',138,y),fdP('LB',i+1,'B',146,y)]),
    [24,44.4,64].flatMap(y=>[fdL('skate',[[138,y],[140.5,y]],1,fdB),fdL('skate',[[146,y],[142.5,y]],1,fdRd)])],
  ['fd-tkangle','Tackling: angle to the sideline',8,'half',['Tackling','Defensive backs','Linebackers','U10','U12','U14','High school'],
    'Ball carrier runs for the sideline. Tackler takes an angle that cuts him off, leading with the near shoulder.\nUse the sideline as an extra defender.',
    [fdP('RB',1,'A',130,30),fdO('puck',131.5,30),fdP('S',1,'B',150,44.4),fdO('cone',160,4),fdO('cone',140,4)],
    [fdL('carry',[[130,30],[160,10]],1,fdB),fdL('skate',[[150,44.4],[158,13]],1,fdRd)]],
  ['fd-tkcircuit','Tackling circuit (3 stations)',12,'half',['Tackling','Stations','U12','U14','High school'],
    'Three stations, 4 minutes each.\nTop: fit and drive the dummy. Middle: shimmy, then fit. Bottom: angle tackle on the dummy.\nCoaches watch heads: up and to the side.',
    [fdO('dummy',140,24),fdP('LB',1,'B',148,24),fdO('dummy',140,44.4),fdP('LB',2,'B',150,44.4),fdO('dummy',138,64),fdP('LB',3,'B',148,72)],
    [fdL('skate',[[148,24],[142,24]],1,fdRd),fdL('skate',[[150,44.4],[147,41],[145,47],[142,44.4]],1,fdRd),fdL('skate',[[148,72],[140,66]],1,fdRd)]],
  // ---- special teams ----
  ['fd-stsnap','Special teams: long snap and punt',8,'half',['Special teams','Kicking','U12','U14','High school'],
    'Long snapper puts it on the punter’s kicking hip at 13–15 yards.\nPunter catches, takes two steps and kicks. Count the time: under 2.1 seconds snap to kick.',
    [fdP('C',1,'A',131.5,44.4),fdO('puck',133.5,44.4),fdP('P',1,'A',111,44.4)],
    [fdL('pass',[[133.5,44.4],[112.5,44.4]],1),fdL('shot',[[111,44.4],[175,44.4]],2)]],
  ['fd-stko','Special teams: kickoff coverage lanes',8,'full',['Special teams','Kicking','U10','U12','U14','High school'],
    'Line up 5 yards behind the ball, run together and don’t pass the ball before it’s kicked.\nStay in your lane, a few yards apart; outside players keep contain.',
    [fdP('K',1,'A',78,44.4),fdO('puck',83.3,44.4),...[10,24,36,53,65,79].map((y,i)=>fdP('LB',i+1,'A',80,y))],
    [fdL('skate',[[78,44.4],[82,44.4]],1),fdL('shot',[[83.3,44.4],[175,44.4]],2),...[10,24,36,53,65,79].map(y=>fdL('skate',[[80,y],[150,y+(y<44?6:-6)]],2,fdB))]],
  ['fd-stfg','Special teams: snap, hold, kick',8,'half',['Special teams','Kicking','U12','U14','High school'],
    'Snap to the holder at 7 yards. Holder catches, spins the laces out and puts it down.\nKicker steps in on the hold. Snap to kick in about 1.3 seconds.',
    [fdP('C',1,'A',131.5,44.4),fdO('puck',133.5,44.4),fdP('QB',1,'A',122,44.4),fdP('K',1,'A',117.5,41)],
    [fdL('pass',[[133.5,44.4],[123.5,44.4]],1),fdL('skate',[[117.5,41],[121,43]],2),fdL('shot',[[123.5,44.4],[199,44.4]],3)]],
  ['fd-stcatch','Special teams: catching punts',8,'half',['Special teams','Catching','Returns','U10','U12','U14','High school'],
    'The coach punts or throws it high. Returner gets under it early, elbows in, catches it in the hands and pulls it in.\nThen tuck it away and get upfield.',
    [fdO('coach',175,44.4,{num:1}),fdO('puck',173.5,44.4),fdP('RB',1,'A',110,44.4)],
    [fdL('shot',[[173.5,44.4],[112,44.4]],1),fdL('skate',[[110,44.4],[112,46]],1,fdB),fdL('carry',[[112,46],[130,40],[150,30]],2,fdRd)]],
  // ---- flag, fun and conditioning ----
  ['fd-flagpull','Flag: break down and pull',8,'full',['Flag','Tackling','U8','U10','U12'],
    'Defender breaks down in front of the runner: feet wide, knees bent, eyes on the belt.\nGrab the flag, pull, hold it up high. Then switch.',
    [29,44.4,60].flatMap((y,i)=>[fdP('RB',i+1,'A',88,y),fdO('puck',89.5,y),fdP('LB',i+1,'B',108,y)]),
    [29,44.4,60].flatMap(y=>[fdL('carry',[[88,y],[98,y+4]],1,fdB),fdL('skate',[[108,y],[99.5,y+3]],1,fdRd)]),FF],
  ['fd-sharks','Fun: sharks and minnows (flags)',7,'full',['Fun','Flag','Warm-up','U8','U10'],
    'Minnows run from one end to the other. The shark in the middle pulls as many flags as it can.\nMinnows who lose a flag become sharks next time.',
    [...[23,31,39,47,55,64].map((y,i)=>fdP('RB',i+1,'A',60,y)),fdP('LB',1,'B',100,44.4)],
    [...[23,31,39,47,55,64].map((y,i)=>fdL('skate',[[60,y],[100,y+(i%2?4:-2)],[140,y]],1,fdB)),fdL('skate',[[100,44.4],[106,48],[116,44]],1,fdRd)],FF],
  ...FF_DRILLS,
  ['fd-gassers','Conditioning: gassers',5,'half',['Conditioning','U10','U12','U14','High school'],
    'Sprint sideline to sideline and back. Rest 30 seconds; repeat 4 times.\nTouch the line with a hand each time.',
    [110,124,138,152].map((x,i)=>fdP('OL',i+1,'A',x,3)),
    [110,124,138,152].flatMap(x=>[fdL('skate',[[x,3],[x,86]],1,fdB,{stop:true}),fdL('skate',[[x,86],[x+2,3]],2,fdRd)])]];

/* ================= starter drill pack ================= */
// Each entry is shaped like a library entry ({id, tags, drill}) so the library can list it
// beside the coach's own drills; starter:true marks it as built in.
export const FD_DRILLS=FD_PACK.map(([id,name,min,view,tags,notes,objs,lines,extra])=>{
  const d=newDrill(name); Object.assign(d,{minutes:min,view,notes,objects:objs,lines},extra||{});
  return {id,tags,starter:true,drill:normDrill(d)}; });
