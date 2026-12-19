// Hockey's starter drill pack: original drills that ship with the app. They show in the
// drill library (📚, "Starter pack") and make up the drawn starter practices by age in
// ＋ New plan (samples.js). They are not saved in the coach's data, so a new app version
// can improve them; adding one to a plan makes the coach's own copy.
//
// The rink is 200 × 85 feet: blue lines x=75 and 125, goal lines x=11 and 189, end-zone
// dots (31|169, 20.5|64.5), nets on the goal lines at y=42.5. A line's first point must
// be within 5 ft of the player (or puck) it moves, where that player is at the start of
// its step; tests/smoke.mjs checks that every line in the pack finds one.
import { newDrill, normDrill } from '../../shared/planner/data.js';

const pkO=(type,x,y,extra={})=>({type,x,y,...extra});
const pkP=(role,num,team,x,y)=>pkO('player',x,y,{role,num,team});
const pkG=(team='B',x=185.5)=>pkP('G',1,team,x,42.5);
const pkL=(kind,pts,step,color='#111827',extra={})=>({kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x,y})),...extra});
const pkBlu='#2563eb', pkRed='#dc2626', pkGrn='#16a34a', pkOrg='#ea580c';
// Points around a circle, for figure-8s and crossovers (start angle a0, sweep in degrees).
const pkArc=(cx,cy,r,a0,sweep,n=8)=>Array.from({length:n+1},(_,i)=>{ const a=(a0+sweep*i/n)*Math.PI/180; return [Math.round((cx+r*Math.cos(a))*10)/10,Math.round((cy+r*Math.sin(a))*10)/10]; });

// [id, name, minutes, view, tags, notes, objects, lines, extra drill fields]
const PACK=[
  ['pk-fig8','Figure-8 edges',8,'half',['Warm-up','Skating','Half ice','U8','U10','U12'],
    'Figure-8 around the two end-zone circles.\nLean on the edges, knees bent, stick on the ice.\nNext player goes when the one ahead reaches the far circle.\nSwitch direction halfway through.',
    [pkP('F',1,'A',140,42.5),pkP('F',2,'A',134,42.5),pkP('F',3,'A',128,42.5)],
    [pkL('skate',[[140,42.5],[154,34],[157,17],[169,7],[181,11],[184,23],[178,34],[169,42.5]],1,pkBlu),
     pkL('skate',[[169,42.5],[160,52],[156,65],[163,77],[176,77],[184,65],[178,51],[164,44],[146,42.5]],2,pkBlu)]],

  ['pk-stopstart','Blue line stop-and-starts',6,'full',['Skating','Conditioning','Warm-up','Full ice','U10','U12','U14','U16+'],
    'Sprint blue line to blue line, hard stop.\nSkate backward to the red line, stop.\nForward back to the start.\nStop facing the same boards every time, then switch.',
    [pkP('F',1,'A',75,18),pkP('F',2,'A',75,34),pkP('D',1,'A',75,51),pkP('D',2,'A',75,67)],
    [18,34,51,67].flatMap(y=>[pkL('skate',[[75,y],[125,y]],1,pkBlu,{stop:true}),pkL('back',[[125,y],[100,y+4]],2,pkRed,{stop:true}),pkL('skate',[[100,y+4],[75,y+4]],3,pkBlu,{stop:true})])],

  ['pk-backcircle','Backward crossover circles',8,'zone',['Skating','D-zone','U10','U12','U14','U16+'],
    'Skate backward around the circle with crossovers.\nHead up, chest over the knees, push with the outside leg.\nAt the top, pivot and sprint forward to the blue line.\nSwitch circles to work both directions.',
    [pkP('D',1,'A',169,7),pkP('D',2,'A',169,78)],
    [pkL('back',pkArc(169,20.5,13.5,-90,-340,10),1,pkRed),
     pkL('back',pkArc(169,64.5,13.5,90,340,10),1,pkRed),
     pkL('skate',[[173.6,7.8],[155,6],[130,12]],2,pkBlu),
     pkL('skate',[[173.6,77.2],[155,79],[130,73]],2,pkBlu)]],

  ['pk-weave','Cone weave and shoot',10,'half',['Puck control','Shooting','Half ice','U8','U10','U12'],
    'Weave through the cones with the puck, head up.\nKeep the puck in front, not out to the side.\nShoot in stride from the top of the circle.\nTwo lines: top line shoots first, bottom line next.',
    [pkP('F',1,'A',100,24),pkO('puck',102.5,24.5),pkP('F',2,'A',100,61),pkO('puck',102.5,61.5),pkG(),pkO('pucks',100,42.5),
     ...[110,120,130,140,150].flatMap(x=>[pkO('cone',x,24),pkO('cone',x,61)])],
    [pkL('carry',[[100,24],[110,19],[120,29],[130,19],[140,29],[150,19],[162,28]],1,pkBlu),
     pkL('carry',[[100,61],[110,66],[120,56],[130,66],[140,56],[150,66],[162,57]],1,pkGrn),
     pkL('shot',[[163,29],[188.5,40.5]],2),
     pkL('shot',[[163,56],[188.5,44.5]],3)]],

  ['pk-keepaway','Circle keep-away 1-on-1',8,'zone',['Battles','Puck control','Small-area games','U10','U12','U14','U16+'],
    'One puck carrier, one defender, inside the faceoff circle.\nCarrier protects: body between the puck and the defender.\nDefender: stick on the puck, angle to the boards side.\n30-second shifts, then switch.',
    [pkP('F',1,'A',163,60),pkO('puck',165,61),pkP('D',1,'B',175,70),pkP('F',2,'A',163,16),pkO('puck',165,17),pkP('D',2,'B',175,26)],
    [pkL('carry',[[163,60],[157,68],[163,76]],1,pkBlu),pkL('skate',[[175,70],[170,77]],1,pkRed),
     pkL('carry',[[165,77],[178,73],[181,62],[174,53]],2,pkBlu),pkL('skate',[[170,77],[179,68],[178,58]],2,pkRed)]],

  ['pk-partner','Partner passing up the ice',10,'full',['Passing','Full ice','Warm-up','U10','U12','U14','U16+','Adult'],
    'Partners skate the length of the ice passing back and forth.\nPass ahead of your partner, to the stick.\nReceive with soft hands, then pass right away.\nLast pass sets up a shot on the goalie.',
    [pkP('F',1,'A',20,30),pkO('puck',22.5,30.5),pkP('F',2,'A',20,55),pkG()],
    [pkL('pass',[[22,30],[45,55]],1),pkL('skate',[[20,30],[50,30]],1,pkBlu),pkL('skate',[[20,55],[45,55]],1,pkGrn),
     pkL('pass',[[45,55],[80,30]],2),pkL('skate',[[50,30],[80,30]],2,pkBlu),pkL('skate',[[45,55],[85,55]],2,pkGrn),
     pkL('pass',[[80,30],[120,55]],3),pkL('skate',[[80,30],[125,30]],3,pkBlu),pkL('skate',[[85,55],[120,55]],3,pkGrn),
     pkL('carry',[[120,55],[160,52]],4,pkGrn),pkL('skate',[[125,30],[168,34]],4,pkBlu),
     pkL('shot',[[162,52],[188.5,44.5]],5)]],

  ['pk-giveandgo','Give-and-go to the net',10,'half',['Passing','Shooting','Half ice','U10','U12','U14'],
    'Carry in, pass to the coach on the wall, then go hard to the slot.\nCoach returns the pass into the open space.\nShoot quickly, before the goalie sets.\nAlternate sides each rep.',
    [pkP('F',1,'A',128,70),pkO('puck',130.5,70.5),pkO('coach',150,12,{num:1}),pkG(),pkO('pucks',126,76)],
    [pkL('carry',[[128,70],[145,66]],1,pkBlu),
     pkL('pass',[[147,66],[150,14]],2),pkL('skate',[[145,66],[166,49]],2,pkBlu),
     pkL('pass',[[150,14],[167,48]],3,pkOrg),
     pkL('shot',[[167,48],[188.5,41]],4)]],

  ['pk-triangle','Triangle passing',8,'full',['Passing','Stations','Warm-up','U8','U10'],
    'Three players on three cones, one puck.\nPass, then call for it: "Stick on the ice!"\nAfter a full turn, everyone moves to the next cone.\nRace: how many clean passes in 30 seconds?',
    [pkP('F',1,'A',88,28),pkO('puck',90,29),pkP('F',2,'A',112,28),pkP('F',3,'A',100,50),pkO('cone',88,32),pkO('cone',112,32),pkO('cone',100,54)],
    [pkL('pass',[[90,29],[110,28]],1),pkL('pass',[[110,28],[100,48]],2),pkL('pass',[[100,48],[90,29]],3),
     pkL('skate',[[88,28],[110,28]],4,pkBlu),pkL('skate',[[112,28],[100,49]],4,pkBlu),pkL('skate',[[100,50],[89,29]],4,pkBlu)]],

  ['pk-cornerslot','Corner to slot shooting',10,'zone',['Shooting','Goalies','Puck control','U8','U10','U12','U14','U16+'],
    'Start in the corner with a puck.\nCut to the slot, head up, shoot.\nOther corner goes as soon as the shot is taken.\nGoalie: square up to the shooter, then reset.',
    [pkP('F',1,'A',182,74),pkO('puck',180,72),pkP('F',2,'A',182,11),pkO('puck',180,13),pkO('pucks',186,70),pkO('pucks',186,15),pkG()],
    [pkL('carry',[[182,74],[168,66],[160,52]],1,pkBlu),pkL('shot',[[160,51],[188.5,44.5]],2),
     pkL('carry',[[182,11],[168,19],[160,33]],3,pkGrn),pkL('shot',[[160,34],[188.5,40.5]],4)]],

  ['pk-pointscreen','Point shot, screen and rebound',10,'zone',['Shooting','Power play','Goalies','U14','U16+','Adult'],
    'D walks the line to open a shooting lane and shoots low.\nForward screens the goalie, stick on the ice.\nPuck kicks out: forward buries the rebound.\nGoalie: find the puck around the screen.',
    [pkP('D',1,'A',130,20),pkO('puck',132.5,20.5),pkP('F',1,'A',160,62),pkG()],
    [pkL('carry',[[130,20],[136,32]],1,pkBlu),pkL('skate',[[160,62],[180,48]],1,pkGrn),
     pkL('rebound',[[138,33],[186,42],[180,49]],2),
     pkL('shot',[[180,49],[188.5,44]],3)]],

  ['pk-dtod','D-to-D breakout',12,'halfL',['Breakouts','Half ice','U12','U14','U16+'],
    'Coach rims the puck into the corner.\nRD gets there first; LD goes to the far post.\nD-to-D behind the net, up to the wing on the wall.\nCenter swings low and takes the pass in stride.',
    [pkP('LD',1,'A',40,30),pkP('RD',2,'A',40,55),pkP('LW',3,'A',55,8),pkP('RW',4,'A',55,77),pkP('C',5,'A',70,42.5),pkO('coach',95,44,{num:1}),pkO('puck',93,45),pkO('pucks',97,49),pkG('B',14.5)],
    [pkL('pass',[[93,45],[16,70]],1,pkOrg),pkL('skate',[[40,55],[18,68]],1,pkRed),pkL('skate',[[40,30],[14,24]],1,pkRed),pkL('skate',[[55,8],[36,7]],1,pkBlu),pkL('skate',[[70,42.5],[45,52]],1,pkBlu),
     pkL('bank',[[16,70],[1.5,42.5],[14,24]],2),pkL('skate',[[45,52],[50,30]],2,pkBlu),
     pkL('pass',[[14,24],[36,8]],3),
     pkL('pass',[[36,8],[68,26]],4),pkL('skate',[[50,30],[68,26]],4,pkBlu),pkL('skate',[[36,7],[70,8]],4,pkBlu),pkL('skate',[[55,77],[80,72]],4,pkBlu),
     pkL('carry',[[68,26],[98,30]],5,pkBlu)]],

  ['pk-wheel','Wheel breakout',10,'halfL',['Breakouts','Puck control','Half ice','U12','U14','U16+'],
    'D picks up the puck in the corner and wheels behind the net.\nLook over the shoulder before you get there.\nWing gets open on the wall; center supports in the middle.\nD passes or skates it out if there is room.',
    [pkP('D',1,'A',35,42.5),pkP('LW',2,'A',55,9),pkP('C',3,'A',62,42.5),pkO('coach',95,60,{num:1}),pkO('puck',93,61),pkO('pucks',97,65),pkG('B',14.5)],
    [pkL('pass',[[93,61],[17,72]],1,pkOrg),pkL('skate',[[35,42.5],[16,70]],1,pkRed),
     pkL('carry',[[16,70],[7,58],[5,42.5],[7,28],[18,15],[36,11]],2,pkRed),pkL('skate',[[55,9],[66,15]],2,pkBlu),pkL('skate',[[62,42.5],[52,30]],2,pkBlu),
     pkL('pass',[[38,11],[66,15]],3),
     pkL('carry',[[66,15],[98,20]],4,pkBlu),pkL('skate',[[52,30],[96,36]],4,pkBlu)]],

  ['pk-3on2','3-on-2 rush',12,'half',['Rushes','Half ice','U12','U14','U16+','Adult'],
    'Three forwards attack two defenders.\nPuck carrier drives wide, drops to the middle.\nMiddle lane gets it in stride; far winger drives the net.\nD: stay inside, take away the pass across.',
    [pkP('LW',1,'A',105,20),pkO('puck',107.5,20.5),pkP('C',2,'A',105,42.5),pkP('RW',3,'A',105,65),pkP('D',1,'B',150,30),pkP('D',2,'B',150,55),pkG()],
    [pkL('carry',[[105,20],[130,18]],1,pkBlu),pkL('skate',[[105,42.5],[135,42]],1,pkBlu),pkL('skate',[[105,65],[130,67]],1,pkBlu),
     pkL('back',[[150,30],[162,33]],1,pkRed),pkL('back',[[150,55],[162,52]],1,pkRed),
     pkL('pass',[[132,19],[136,42]],2),pkL('skate',[[130,18],[165,22]],2,pkBlu),pkL('skate',[[130,67],[160,66]],2,pkBlu),
     pkL('back',[[162,33],[170,36]],2,pkRed,{stop:true}),pkL('back',[[162,52],[170,50]],2,pkRed,{stop:true}),
     pkL('carry',[[136,42],[148,44]],3,pkBlu),pkL('skate',[[160,66],[170,64]],3,pkBlu),
     pkL('pass',[[150,45],[170,63]],4),pkL('skate',[[165,22],[181,37]],4,pkBlu),
     pkL('shot',[[170,63],[188.5,44.5]],5)]],

  ['pk-2on0','2-on-0 crisscross',8,'half',['Rushes','Passing','Shooting','Warm-up','Half ice','U10','U12','U14','U16+','Adult'],
    'Two forwards, one puck, no defenders.\nCarrier cuts across the middle; partner crosses behind.\nLead pass into the space, shot in stride.\nPasser drives the net for the rebound.',
    [pkP('F',1,'A',100,22),pkO('puck',102.5,22.5),pkP('F',2,'A',100,63),pkG(),pkO('pucks',98,42.5)],
    [pkL('carry',[[100,22],[130,48]],1,pkBlu),pkL('skate',[[100,63],[128,58],[134,32]],1,pkGrn),
     pkL('pass',[[132,49],[160,28]],2),pkL('skate',[[134,32],[160,28]],2,pkGrn),pkL('skate',[[130,48],[178,50]],2,pkBlu),
     pkL('shot',[[160,28],[188.5,40.5]],3)]],

  ['pk-netfront','Net-front battle',8,'zone',['Battles','D-zone','Shooting','U14','U16+'],
    'Forward fights for the screen; defender boxes out.\nCoach shoots from the point.\nForward: tip or rebound. Defender: tie up the stick, clear the rebound.\nShort shifts, then switch roles.',
    [pkP('F',1,'A',172,56),pkP('D',1,'B',178,36),pkO('coach',135,30,{num:1}),pkO('puck',137,31),pkO('pucks',132,26),pkG()],
    [pkL('skate',[[172,56],[180,48]],1,pkBlu),pkL('skate',[[178,36],[182,43]],1,pkRed),
     pkL('shot',[[137,31],[188.5,42]],2,pkOrg),
     pkL('skate',[[180,48],[184,45]],3,pkBlu)]],

  ['pk-corner1on1','Corner 1-on-1 to the net',8,'zone',['Battles','D-zone','U10','U12','U14','U16+'],
    'Coach rims a puck into the corner.\nForward and defender race for it.\nWin it, protect it, and take it to the net.\nDefender: angle the carrier to the boards, stick on the puck.',
    [pkP('F',1,'A',152,62),pkP('D',1,'B',166,48),pkO('coach',140,80,{num:1}),pkO('puck',142,79),pkO('pucks',137,80),pkG()],
    [pkL('pass',[[142,79],[183,72]],1,pkOrg),pkL('skate',[[152,62],[181,71]],1,pkBlu),pkL('skate',[[166,48],[177,64]],1,pkRed),
     pkL('carry',[[183,72],[176,60],[171,52]],2,pkBlu),pkL('skate',[[177,64],[175,55]],2,pkRed),
     pkL('shot',[[172,51],[188.5,44.5]],3)]],

  ['pk-cross3v3','Cross-ice 3-on-3, small nets',12,'zone',['Small-area games','Fun','Stations','U8','U10','U12'],
    'Cross-ice game in one end with two small nets.\nNo offside, no icing; puck out of play, coach puts in a new one.\nShifts of 60 to 90 seconds, then change.\nCount passes before a goal for bonus points.',
    [pkP('F',1,'A',157,42),pkO('puck',159,43),pkP('F',2,'A',172,30),pkP('F',3,'A',145,26),pkP('F',1,'B',150,55),pkP('F',2,'B',172,58),pkP('F',3,'B',162,66),
     pkO('net',160,8,{rot:90,scale:.8}),pkO('net',160,77,{rot:-90,scale:.8}),...[14,28,42.5,57,71].map(y=>pkO('cone',128,y))],
    [pkL('carry',[[157,42],[148,58]],1,pkBlu),pkL('skate',[[172,30],[176,56]],1,pkBlu),pkL('skate',[[150,55],[152,60]],1,pkRed),
     pkL('pass',[[150,59],[175,60]],2),pkL('skate',[[172,58],[168,52]],2,pkRed),
     pkL('shot',[[175,60],[161,75]],3)],{nets:false}],

  ['pk-goaliepost','Goalie post-to-post shots',8,'zone',['Goalies','Shooting','U10','U12','U14','U16+','Adult'],
    'Shooters on each side, one puck each.\nGoalie squares to the first shooter, then pushes across.\nSecond shooter waits until the goalie is set.\nShoot low to the pads first; add high shots later.',
    [pkP('F',1,'A',165,28),pkO('puck',167,29),pkP('F',2,'A',165,57),pkO('puck',167,56),pkG()],
    [pkL('skate',[[185.5,42.5],[186,39]],1,pkRed),pkL('shot',[[167,29],[188.5,40.5]],2),
     pkL('skate',[[186,39],[186,46]],3,pkRed),pkL('shot',[[167,56],[188.5,44.5]],4)]],

  ['pk-sharks','Sharks and minnows',8,'full',['Fun','Skating','Warm-up','Full ice','U8','U10'],
    'Minnows skate from one end to the other.\nThe shark in the middle tags as many as it can.\nTagged minnows become sharks next time.\nWith pucks: minnows carry one, sharks poke it away.',
    [...[20,32,44,56,68].map((y,i)=>pkP('F',i+1,'A',20,y)),pkP('F',1,'B',100,42.5)],
    [...[20,32,44,56,68].map((y,i)=>pkL('skate',[[20,y],[100,y+(i%2?8:-8)],[180,y]],1,pkBlu)),pkL('skate',[[100,42.5],[112,47],[128,44]],1,pkRed)],{nets:false}],

  ['pk-ppumbrella','Power play: umbrella pass and shoot',10,'zone',['Power play','Shooting','Passing','U14','U16+','Adult'],
    'Umbrella setup: D at the top, two flankers on the half-walls, one at the net.\nMove the puck quickly: D to flank, back to D, across to the other flank.\nShoot off the pass; net-front player screens and looks for the rebound.\nAdd three penalty killers when it runs smoothly.',
    [pkP('D',1,'A',132,42.5),pkO('puck',134.5,43),pkP('F',1,'A',150,16),pkP('F',2,'A',150,69),pkP('F',3,'A',178,52),pkG()],
    [pkL('pass',[[134.5,43],[150,18]],1),pkL('pass',[[150,18],[134,41]],2),pkL('pass',[[134,41],[150,67]],3),
     pkL('skate',[[178,52],[182,46]],3,pkBlu),
     pkL('shot',[[150,67],[188.5,44.5]],4)]],

  ['pk-agility','Agility station: tires, sticks and cones',10,'zone',['Skating','Stations','Fun','U8','U10'],
    'Skate through the tires with quick feet.\nJump over the two sticks, land on both feet.\nSlalom back through the cones on your edges.\nNext player starts when the one ahead reaches the sticks.',
    [pkP('F',1,'A',130,20),pkP('F',2,'A',124,20),pkO('tire',138,20),pkO('tire',145,20),pkO('tire',152,20),pkO('stick',160,20,{rot:90}),pkO('stick',167,20,{rot:90}),
     ...[157,147,137].map(x=>pkO('cone',x,40))],
    [pkL('skate',[[130,20],[138,20],[145,20],[152,20],[160,20],[167,20],[174,24]],1,pkBlu),
     pkL('skate',[[174,24],[168,36],[162,44],[157,35],[152,44],[147,35],[142,44],[137,35],[132,44],[126,40]],2,pkBlu)]]
];

/* ================= starter drill pack ================= */
// Each entry is shaped like a library entry ({id, tags, drill}) so the library can list
// it beside the coach's own drills; starter:true marks it as built in.
export const STARTER_DRILLS=PACK.map(([id,name,min,view,tags,notes,objs,lines,extra])=>{
  const d=newDrill(name); Object.assign(d,{minutes:min,view,notes,objects:objs,lines},extra||{});
  return {id,tags,starter:true,drill:normDrill(d)}; });
