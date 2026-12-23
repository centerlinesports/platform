// Hockey starter drills: checking and angling (pk-c-*) and skating skills by age (pk-s-*).
// Same format and rules as drills.js.
//
// Ages: USA Hockey's 2025-29 rule 604(a) prohibits body checking at 12 & under and below, in all
// girls' and women's age groups, and in non-check adult hockey. Drills that teach a body check are
// tagged 'Body checking', only U14 and U16+, and say so in their first note. The other checking
// drills are stick, angle and body position, which are legal at every age. What each age learns
// first follows USA Hockey's Skill Progressions for Youth Hockey (8U stick on puck and stick lift;
// 10U poke check, gap, angling, backward crossovers and mohawks; 12U giving and taking contact,
// lateral skating, power stops). The drills are our own.
import { pkArc, pkBlu, pkG, pkGrn, pkL, pkO, pkOrg, pkP, pkRed } from './drillkit.js';

const pkBodyNote='Body-checking hockey only: not for 12U and under, girls’, women’s or non-check adult teams.\n';

export const PACK_CHECK=[
  ['pk-c-sticklift','Stick on puck, stick lift',6,'zone',['Checking','Battles','Stations','U8','U10','U12'],
    'Pairs, one puck, slow speed.\nChaser: catch up, get your stick on the puck first.\nThen lift their stick near the blade and take the puck.\nSkate off with it. Swap jobs every time.\nStick down low: no slashing, no hooking.',
    [14,30,55,71].flatMap((y,i)=>[pkP('F',i+1,'A',136,y),pkO('puck',138,y),pkP('F',i+1,'B',130,y+5)]),
    [14,30,55,71].flatMap(y=>[pkL('carry',[[136,y],[162,y]],1,pkBlu,{speed:.8}),pkL('skate',[[130,y+5],[163,y+3]],1,pkRed),
     pkL('carry',[[163,y+3],[150,y+5],[134,y+3]],2,pkRed),pkL('skate',[[162,y],[156,y-1]],2,pkBlu,{speed:.6})])],

  ['pk-c-poke','Poke check and go',8,'half',['Checking','D-zone','Puck control','U10','U12','U14'],
    'Defender skates backward and keeps the puck in front.\nStick in one hand, elbow bent, so you still have reach left.\nPoke when the puck comes out to the side. Don’t lunge.\nPuck is loose: go get it and skate it out.\nTop and bottom lanes go together.',
    [pkP('F',1,'A',108,24),pkO('puck',110,24),pkP('D',1,'B',120,25),pkP('F',2,'A',108,61),pkO('puck',110,61),pkP('D',2,'B',120,60)],
    [0,1].flatMap(m=>{ const f=pts=>pts.map(([x,y])=>[x,m?85-y:y]); return [
     pkL('carry',f([[108,24],[125,22],[140,25]]),1,pkBlu),pkL('back',f([[120,25],[147,26]]),1,pkRed),
     pkL('pass',f([[142,25],[150,13]]),2),pkL('skate',f([[147,26],[150,15]]),2,pkRed),pkL('skate',f([[140,25],[150,29]]),2,pkBlu),
     pkL('carry',f([[150,15],[136,11],[112,12]]),3,pkRed)]; })],

  ['pk-c-mirror','Mirror on the boards',6,'half',['Checking','Skating','Warm-up','U10','U12','U14'],
    'No pucks. Leader skates along the boards; the shadow stays inside, half a step behind.\nShadow: shoulder lined up with their back shoulder, stick out in front on the ice.\nLeader changes speed and stops without warning.\nDon’t cross over toward the boards, or the leader cuts back inside.\nSwitch jobs on the way back.',
    [pkP('F',1,'A',106,8),pkP('F',1,'B',102,15),pkP('F',2,'A',106,77),pkP('F',2,'B',102,70)],
    [0,1].flatMap(m=>{ const f=pts=>pts.map(([x,y])=>[x,m?85-y:y]); return [
     pkL('skate',f([[106,8],[136,7]]),1,pkBlu,{speed:.8}),pkL('skate',f([[102,15],[133,14]]),1,pkRed,{speed:.8}),
     pkL('skate',f([[136,7],[164,8]]),2,pkBlu,{speed:1.2,stop:true}),pkL('skate',f([[133,14],[161,14]]),2,pkRed,{speed:1.2,stop:true}),
     pkL('skate',f([[164,8],[130,8]]),3,pkBlu),pkL('skate',f([[161,14],[133,14]]),3,pkRed)]; })],

  ['pk-c-angle','Angle to the boards',8,'half',['Checking','Battles','Half ice','U10','U12','U14','U16+','Adult'],
    'Carrier skates up the boards. Checker starts in the middle and curves in.\nSkate a curve, not straight at them: take away the middle first.\nSteer them to the boards until there is no room left.\nStick on the puck, then your body between them and the puck.\nWin it and skate back through the middle.',
    [pkP('F',1,'A',110,64),pkO('puck',112,65),pkP('F',1,'B',124,38),pkP('F',2,'A',104,60),pkP('F',2,'B',118,34),pkO('pucks',101,68)],
    [pkL('carry',[[110,64],[126,74],[146,77]],1,pkBlu),pkL('skate',[[124,38],[130,56],[143,69]],1,pkRed),
     pkL('carry',[[146,77],[158,78]],2,pkBlu,{speed:.6}),pkL('skate',[[143,69],[157,73.5]],2,pkRed,{speed:.7}),
     pkL('carry',[[158,75],[152,62],[130,50]],3,pkRed)]],

  ['pk-c-forecheck','Forecheck angle: steer the D',10,'zone',['Checking','Battles','D-zone','U12','U14','U16+','Adult'],
    'Red D goes behind the net with the puck. F1 picks one side and takes it away.\nF1: come from the middle, never straight at the net.\nStick in the passing lane, steer the D into the corner.\nF2 reads it and arrives for the loose puck.\nWin it and score. Then work the other side.',
    [pkP('D',1,'B',181,68),pkO('puck',183,67),pkP('F',1,'A',148,50),pkP('F',2,'A',136,62),pkG()],
    [pkL('carry',[[181,68],[190,60],[195,46],[194,34]],1,pkRed),pkL('skate',[[148,50],[164,36],[182,23]],1,pkBlu),pkL('skate',[[136,62],[146,54]],1,pkGrn),
     pkL('carry',[[194,34],[190,22],[180,10]],2,pkRed,{speed:.8}),pkL('skate',[[182,23],[177,14]],2,pkBlu,{speed:.5}),pkL('skate',[[146,54],[162,38]],2,pkGrn),
     pkL('pass',[[178,9],[162,37]],3),
     pkL('shot',[[162,37],[188.5,41]],4)]],

  ['pk-c-gap','Gap control 1-on-1',10,'half',['Checking','D-zone','Rushes','U12','U14','U16+','Adult'],
    'Defender starts two stick lengths away and matches the forward’s speed.\nSkate backward, inside shoulder lined up with their outside shoulder.\nClose to one stick length by the blue line.\nStick on the puck, make them go wide, then turn and skate with them.\nToo far away: they shoot. Too close: they go around you.',
    [pkP('F',1,'A',100,30),pkO('puck',102,30),pkP('D',1,'B',113,36),pkG(),pkO('pucks',99,42.5)],
    [pkL('carry',[[100,30],[126,25]],1,pkBlu),pkL('back',[[113,36],[134,31]],1,pkRed,{speed:1.2}),
     pkL('carry',[[126,25],[152,17]],2,pkBlu),pkL('back',[[134,31],[156,25]],2,pkRed,{speed:1.2}),
     pkL('carry',[[152,17],[164,11],[173,11]],3,pkBlu,{speed:.8}),pkL('skate',[[156,25],[172,17]],3,pkRed,{speed:.7})]],

  ['pk-c-backcheck','Backcheck and turn it back',10,'full',['Checking','Rushes','Conditioning','Full ice','U12','U14','U16+','Adult'],
    'Forward gets a two-stride head start with the puck. Backchecker chases.\nTake the inside lane, between the carrier and the net.\nCatch up, then lift the stick. No hooking from behind.\nTurn it back up the ice to your D right away.\nGo full speed for the whole trip, then rest.',
    [pkP('F',1,'A',58,28),pkO('puck',60,28),pkP('F',1,'B',46,38),pkP('D',2,'B',84,62)],
    [pkL('carry',[[58,28],[108,26]],1,pkBlu),pkL('skate',[[46,38],[105,33]],1,pkRed),
     pkL('carry',[[108,26],[134,25]],2,pkBlu,{speed:.8}),pkL('skate',[[105,33],[135,28]],2,pkRed),
     pkL('carry',[[135,28],[132,42],[112,50]],3,pkRed),pkL('skate',[[134,25],[142,30]],3,pkBlu,{speed:.6}),
     pkL('pass',[[110,51],[86,61]],4),pkL('skate',[[112,50],[94,34]],4,pkRed)]],

  ['pk-c-contact','Shoulder to shoulder',6,'zone',['Checking','Battles','Stations','U12','U14','U16+'],
    'Pairs glide side by side, no pucks, and lean into each other.\nKnees bent, feet wide, sticks on the ice, head up.\nLean with the shoulder and hip. Hands and elbows stay down.\nIt is a push, not a hit: stay balanced and hold your line.\nThis is legal at every age. It teaches players to be comfortable with contact.',
    [13,35,59].flatMap((y,i)=>[pkP('F',i+1,'A',132,y),pkP('F',i+1,'B',132,y+11)]),
    [13,35,59].flatMap(y=>[pkL('skate',[[132,y],[146,y+3]],1,pkBlu),pkL('skate',[[132,y+11],[146,y+8]],1,pkRed),
     pkL('skate',[[146,y+3],[162,y+3]],2,pkBlu,{speed:.6}),pkL('skate',[[146,y+8],[162,y+8]],2,pkRed,{speed:.6}),
     pkL('skate',[[162,y+3],[174,y]],3,pkBlu),pkL('skate',[[162,y+8],[174,y+11]],3,pkRed)])],

  ['pk-c-wall','Protect it on the wall',8,'zone',['Checking','Battles','Puck control','U12','U14','U16+','Adult'],
    'Carrier has the puck on the boards with a defender leaning on their back.\nFeet wide, back into the defender, puck on the far side.\nFeel which side the pressure is on, then roll off the other way.\nTake it to the net.\nDefender: stay on the net side, stick on the puck, no pushing from behind.',
    [pkP('F',1,'A',148,79),pkO('puck',150,79.5),pkP('D',1,'B',147,73),pkG(),pkO('pucks',130,77)],
    [pkL('carry',[[148,79],[157,79]],1,pkBlu,{speed:.5}),pkL('skate',[[147,73],[156,73.5]],1,pkRed,{speed:.5}),
     pkL('carry',[[157,79],[150,79],[143,73],[146,62]],2,pkBlu),pkL('skate',[[156,73.5],[151,70],[151,65]],2,pkRed,{speed:.6}),
     pkL('carry',[[146,62],[158,54]],3,pkBlu),pkL('skate',[[151,65],[162,60]],3,pkRed),
     pkL('shot',[[160,53],[188.5,44]],4)]],

  ['pk-c-bodycheck','Angle, stick, body',10,'zone',['Checking','Body checking','Battles','U14','U16+'],
    pkBodyNote+'Start at half speed and only go faster when it is clean.\nAngle first, then stick on the puck, then the body.\nHit with the shoulder and hip, stick blade on the ice, knees bent. No hands, no elbows, no jumping.\nCheck to win the puck: a teammate picks it up right behind you.\nIf you see numbers on their back, stop. Never hit from behind.',
    [pkP('F',1,'A',178,70),pkO('puck',176,71),pkP('D',1,'B',150,46),pkP('F',2,'B',136,58),pkO('pucks',184,64)],
    [pkL('carry',[[178,70],[168,77],[156,79]],1,pkBlu),pkL('skate',[[150,46],[146,62],[148,72]],1,pkRed),
     pkL('carry',[[156,79],[149,79.5]],2,pkBlu,{speed:.7}),pkL('skate',[[148,72],[147,75.5]],2,pkRed,{speed:.5}),pkL('skate',[[136,58],[142,76.5]],2,pkOrg),
     pkL('carry',[[143.5,77],[136,66],[131,48]],3,pkOrg)]],

  ['pk-c-takecheck','Take a check the safe way',8,'zone',['Checking','Body checking','Breakouts','U14','U16+'],
    pkBodyNote+'Coach sends a puck to the corner. First player gets it with a checker on the way.\nLook over your shoulder before you reach the puck.\nGet right against the boards. The danger is three or four feet away from them.\nKnees bent, head up, skates along the wall. Never turn your back at the last second.\nChecker: once the pass is gone, let up. A late hit is a penalty.',
    [pkP('D',1,'A',146,52),pkP('F',1,'B',134,46),pkP('F',2,'A',142,66),pkO('coach',130,60,{num:1}),pkO('puck',132,61),pkO('pucks',127.5,66)],
    [pkL('pass',[[132,61],[181,73]],1,pkOrg),pkL('skate',[[146,52],[166,60],[179,71]],1,pkBlu),pkL('skate',[[134,46],[156,56],[170,64]],1,pkRed,{delay:.5}),
     pkL('carry',[[179,71],[170,78],[158,79.5]],2,pkBlu),pkL('skate',[[170,64],[160,74.5]],2,pkRed,{speed:.6}),
     pkL('pass',[[156,79.5],[143,67]],3),pkL('carry',[[142,66],[136,56],[122,50]],4,pkBlu),pkL('skate',[[160,74.5],[154,66]],4,pkRed)]]
];

const pkLanes=[14,28,42.5,57,71];
export const PACK_SKATE=[
  ['pk-s-redlight','Red light, green light',6,'half',['Skating','Fun','Warm-up','U8'],
    'Coach calls “Green light!” and everyone skates. “Red light!” means stop.\nStop with a snowplow: toes in, heels out, knees bent.\nStill moving on red? Take three steps back.\nAdd “Yellow light!” for gliding on two feet.\nLater, try a one-foot snowplow.',
    [...pkLanes.map((y,i)=>pkP('F',i+1,'A',104,y)),pkO('coach',178,42.5,{num:1})],
    [[104,124],[124,144],[144,166]].flatMap(([a,b],s)=>pkLanes.map((y,i)=>pkL('skate',[[a,y],[b-(i%2?3:0),y]].map(([x,q])=>[s&&x===a&&i%2?x-3:x,q]),s+1,pkBlu,{stop:true})))],

  ['pk-s-glide','One-foot glides',6,'zone',['Skating','Stations','Warm-up','U8','U10'],
    'Three hard pushes to the first cone, then glide on one foot to the second.\nKnee bent, arms quiet, look where you are going.\nRight foot one way, left foot the other.\nToo easy? Dip down and touch your knee, or glide in a curve on one edge.',
    [16,32,53,69].flatMap((y,i)=>[pkP('F',i+1,'A',129,y),pkO('cone',144,y+4),pkO('cone',166,y+4)]),
    [16,32,53,69].flatMap(y=>[pkL('skate',[[129,y],[144,y]],1,pkBlu),pkL('skate',[[144,y],[155,y-2],[167,y]],2,pkGrn,{speed:.6})])],

  ['pk-s-ccuts','Backward C-cuts',6,'zone',['Skating','Stations','U8','U10'],
    'Sit back like you are in a chair, chest up, head up.\nPush one foot out and around in the shape of a C, then the other foot.\nOne hand on the stick, blade on the ice.\nStop backward at the cones: heels in, toes out.\nThen race forward to the line.',
    [16,32,53,69].flatMap((y,i)=>[pkP('D',i+1,'A',134,y),pkO('cone',164,y+4)]),
    [16,32,53,69].flatMap(y=>[pkL('back',[[134,y],[164,y]],1,pkRed,{stop:true}),pkL('skate',[[164,y],[131,y]],2,pkBlu)])],

  ['pk-s-crossrace','Crossover circle race',8,'zone',['Skating','Fun','U8','U10','U12'],
    'Two racers, one on each circle. One full lap, then sprint to the blue line.\nOutside foot steps over, inside foot pushes under.\nLean into the circle, with your inside shoulder down.\nTwo hands on the stick for the turn, one hand for the sprint.\nSwitch circles so everyone goes both ways.',
    [pkP('F',1,'A',154,20.5),pkP('F',2,'A',154,64.5),pkP('F',3,'A',146,14),pkP('F',4,'A',146,71)],
    [pkL('skate',pkArc(169,20.5,15,180,360,14),1,pkBlu),pkL('skate',pkArc(169,64.5,15,180,-360,14),1,pkGrn),
     pkL('skate',[[154,20.5],[144,27],[128,28]],2,pkBlu,{speed:1.2}),pkL('skate',[[154,64.5],[144,58],[128,57]],2,pkGrn,{speed:1.2})]],

  ['pk-s-mohawk','Open up: mohawk turns',8,'half',['Skating','Half ice','U10','U12','U14'],
    'Skate forward to the cone, open your hips and turn backward without stopping.\nHeels together, one foot after the other, stay low.\nSkate backward to the next cone, open up again and go forward.\nKeep the same speed all the way through the turn.\nTurn to the left in one lane and to the right in the other.',
    [pkP('F',1,'A',102,30),pkP('F',2,'A',102,55),...[122,144].flatMap(x=>[pkO('cone',x,24),pkO('cone',x,61)])],
    [0,1].flatMap(m=>{ const f=pts=>pts.map(([x,y])=>[x,m?85-y:y]); return [
     pkL('skate',f([[102,30],[122,29]]),1,pkBlu),pkL('back',f([[122,29],[144,29]]),2,pkRed),pkL('skate',f([[144,29],[168,22]]),3,pkBlu)]; })],

  ['pk-s-tight','Tight turns with a puck',8,'zone',['Skating','Puck control','U10','U12','U14'],
    'Skate at the cone, turn around it as tight as you can, then speed out.\nInside foot leads, both knees bent, lean hard on your edges.\nTwo hands on the stick. Stick and puck lead the way into the turn.\nThree quick steps out of every turn.\nFirst without a puck, then with one.',
    [pkP('F',1,'A',130,13),pkO('puck',132,13),pkP('F',2,'A',125,13),pkO('cone',154,19),pkO('cone',138,37),pkO('cone',156,54)],
    [pkL('carry',[[130,13],[146,13],[155,13],[160,19],[155,25],[144,29]],1,pkBlu),
     pkL('carry',[[144,29],[136,31],[132,37],[137,43],[150,47]],2,pkBlu),
     pkL('carry',[[150,47],[158,48],[162,54],[157,60],[132,66]],3,pkBlu)]],

  ['pk-s-lateral','Side to side with the coach',6,'zone',['Skating','D-zone','U12','U14','U16+'],
    'Everyone faces the coach, who points left, right, forward or back.\nMove sideways with crossovers: outside foot over, then push.\nHips stay square to the coach, head up, stick on the ice.\nStop sharp and go the other way.\n20 seconds hard, 40 seconds rest.',
    [pkO('coach',129,42.5,{num:1}),pkP('D',1,'A',148,14),pkP('D',2,'A',148,46),pkP('D',3,'A',162,20),pkP('D',4,'A',162,52)],
    [[148,14],[148,46],[162,20],[162,52]].flatMap(([x,y])=>[pkL('skate',[[x,y],[x,y+16]],1,pkBlu,{stop:true}),pkL('skate',[[x,y+16],[x,y+4]],2,pkGrn,{stop:true}),pkL('back',[[x,y+4],[x+9,y+4]],3,pkRed),pkL('skate',[[x+9,y+4],[x-6,y+4]],4,pkBlu)])],

  ['pk-s-pivots','Pivot box',8,'zone',['Skating','D-zone','U12','U14','U16+'],
    'Skate a box and always face the far net.\nForward up, sideways across, backward down, sideways back.\nPivot at each cone without slowing down.\nTwo players start in opposite corners.\nGo the other way on the next turn. Add pucks when it is smooth.',
    [pkP('D',1,'A',134,62),pkP('D',2,'A',164,23),pkO('cone',137,59),pkO('cone',161,59),pkO('cone',137,26),pkO('cone',161,26)],
    [pkL('skate',[[134,62],[164,62]],1,pkBlu),pkL('back',[[164,23],[134,23]],1,pkRed),
     pkL('skate',[[164,62],[164,23]],2,pkBlu),pkL('skate',[[134,23],[134,62]],2,pkRed),
     pkL('back',[[164,23],[134,23]],3,pkBlu),pkL('skate',[[134,62],[164,62]],3,pkRed),
     pkL('skate',[[134,23],[134,62]],4,pkBlu),pkL('skate',[[164,62],[164,23]],4,pkRed)]],

  ['pk-s-powerstop','Back, power stop, go',8,'half',['Skating','D-zone','Conditioning','Half ice','U12','U14','U16+'],
    'Skate backward from the red line, then stop on one skate: turn it sideways, knee bent.\nCross under and push off right away, no standing up.\nSprint forward to the blue line, stop, and go back again, farther this time.\nStop on the right skate first, then the left.\nThis is how a D closes the gap when a rush slows down.',
    [14,33,52,71].map((y,i)=>pkP('D',i+1,'A',102,y)),
    [14,33,52,71].flatMap(y=>[pkL('back',[[102,y],[136,y]],1,pkRed,{stop:true}),pkL('skate',[[136,y],[122,y]],2,pkBlu,{stop:true}),
     pkL('back',[[122,y],[154,y+3]],3,pkRed,{stop:true}),pkL('skate',[[154,y+3],[106,y+3]],4,pkBlu,{speed:1.2})])],

  ['pk-s-speed','Change of speed loops',8,'full',['Skating','Puck control','Conditioning','Full ice','U14','U16+','Adult'],
    'Curl slowly in the corner, then explode through the middle.\nCrossovers out of the turn to build speed, long strides through the neutral zone.\nPush the puck ahead with one hand when you have open ice.\nSlow, fast, slow: defenders hate a change of speed.\nBoth ends go together, so keep your head up.',
    [pkP('F',1,'A',46,76),pkO('puck',44,76),pkP('F',1,'B',154,9),pkO('puck',156,9)],
    [0,1].flatMap(m=>{ const f=pts=>pts.map(([x,y])=>m?[200-x,85-y]:[x,y]), c=m?pkRed:pkBlu; return [
     pkL('carry',f([[46,76],[30,74],[20,64],[26,54],[42,54]]),1,c,{speed:.7}),
     pkL('carry',f([[42,54],[70,56],[100,62],[140,72]]),2,c,{speed:1.5}),
     pkL('carry',f([[140,72],[158,77],[172,74]]),3,c,{speed:.7})]; })]
];
