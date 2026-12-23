// Hockey starter drills: small-area games (ids pk-g-*). Same format and rules as drills.js.
// The games are our own versions of common rink games. Cross-ice games turn the big nets off
// (nets:false) and put small ones by the side boards.
import { pkBlu, pkG, pkGrn, pkL, pkO, pkOrg, pkP, pkRed } from './drillkit.js';

const pkMini=(x,top)=>pkO('net',x,top?8:77,{rot:top?90:-90,scale:.8});

// [id, name, minutes, view, tags, notes, objects, lines, extra drill fields]
export const PACK_GAMES=[
  ['pk-g-rings','Knockout in the circle',6,'zone',['Small-area games','Puck control','Fun','Warm-up','U8','U10'],
    'Everyone has a puck and stays inside the circle.\nProtect your own puck and poke the others out.\nPuck knocked out: get it, do five quick toe taps, come back in.\nHead up, and put your body between your puck and the crowd.\nOne group per circle, 45-second rounds.',
    [pkP('F',1,'A',163,13),pkO('puck',165,13),pkP('F',2,'A',178,17),pkO('puck',178,19),pkP('F',3,'A',173,30),pkO('puck',171,30),pkP('F',4,'A',159,25),pkO('puck',159,23)],
    [pkL('carry',[[163,13],[170,11],[176,15]],1,pkBlu),pkL('carry',[[178,17],[180,24],[176,29]],1,pkGrn),pkL('carry',[[173,30],[166,30],[161,25]],1,pkOrg),pkL('carry',[[159,25],[158,18],[163,14]],1,pkRed),
     pkL('pass',[[161,24],[142,34]],2),pkL('skate',[[161,25],[145,33]],2,pkOrg,{delay:.4}),pkL('carry',[[163,14],[164,20],[168,24]],2,pkRed),pkL('carry',[[176,15],[172,18],[171,16]],2,pkBlu),pkL('carry',[[176,29],[172,28],[176,23]],2,pkGrn)]],

  ['pk-g-gates','2-on-2 through the gates',8,'zone',['Small-area games','Puck control','Passing','Fun','U8','U10'],
    'Four cone gates, no nets and no goalies.\nCarry the puck through any gate to score a point.\nYou can’t score twice in a row at the same gate, so look up and find an open one.\nPass when a gate is blocked. 45-second shifts.',
    [pkP('F',1,'A',156,30),pkO('puck',154,29),pkP('F',2,'A',162,54),pkP('F',1,'B',160,40),pkP('F',2,'B',174,36),
     ...[[142,14],[142,22],[142,63],[142,71],[172,12],[172,20],[172,65],[172,73]].map(([x,y])=>pkO('cone',x,y))],
    [pkL('carry',[[156,30],[149,20],[136,18]],1,pkBlu),pkL('skate',[[160,40],[153,30],[146,25]],1,pkRed),pkL('skate',[[162,54],[152,50]],1,pkGrn),pkL('skate',[[174,36],[164,45]],1,pkRed),
     pkL('pass',[[134,18],[151,49]],2),pkL('skate',[[146,25],[142,34]],2,pkRed),pkL('skate',[[136,18],[133,34]],2,pkBlu),
     pkL('carry',[[152,50],[149,62],[135,67]],3,pkGrn),pkL('skate',[[164,45],[154,58]],3,pkRed)],{nets:false}],

  ['pk-g-mini1v1','1-on-1 to small nets',8,'zone',['Small-area games','Battles','Puck control','Shooting','U8','U10','U12'],
    'Two games side by side, one small net at each end.\nBeat your player with a change of speed, then shoot along the ice.\nLose the puck and you are the defender right away.\n30-second shifts. Next pair jumps in on the whistle.',
    [pkP('F',1,'A',142,28),pkO('puck',142,30),pkP('F',1,'B',142,48),pkP('F',2,'B',174,56),pkO('puck',174,54),pkP('F',2,'A',174,37),
     pkMini(142,1),pkMini(142,0),pkMini(172,1),pkMini(172,0),...[14,28,42.5,57,71].map(y=>pkO('cone',158,y))],
    [pkL('carry',[[142,28],[137,38],[142,47]],1,pkBlu),pkL('back',[[142,48],[140,57]],1,pkRed),pkL('carry',[[174,56],[180,46],[174,37]],1,pkRed),pkL('back',[[174,37],[176,27]],1,pkBlu),
     pkL('carry',[[142,47],[150,55],[149,63]],2,pkBlu),pkL('skate',[[140,57],[145,63]],2,pkRed),pkL('carry',[[174,37],[166,30],[167,22]],2,pkRed),pkL('skate',[[176,27],[171,22]],2,pkBlu),
     pkL('shot',[[149,65],[143,75.5]],3),pkL('shot',[[167,20],[171.5,9.5]],3)],{nets:false}],

  ['pk-g-numbers','Call the number',10,'zone',['Small-area games','Battles','Fun','Shooting','U8','U10','U12','U14'],
    'Two teams line up on the blue line by opposite boards.\nCoach puts a puck in and calls a number: “One!” is 1-on-1, “Two!” is 2-on-2.\nWhoever gets there first attacks, the other side defends.\nPlay until a goal, a save that is held, or 20 seconds.\nMix the numbers: “Two and one!” gives a 2-on-1.',
    [pkP('F',1,'A',131,23),pkP('F',2,'A',131,16),pkP('F',3,'A',131,9),pkP('F',1,'B',131,62),pkP('F',2,'B',131,69),pkP('F',3,'B',131,76),pkO('coach',129,42.5,{num:1}),pkO('puck',131.5,42.5),pkO('pucks',126.5,37),pkG()],
    [pkL('pass',[[131.5,42.5],[162,42]],1,pkOrg),pkL('skate',[[131,23],[148,30],[160,40]],1,pkBlu),pkL('skate',[[131,62],[147,56],[156,47]],1,pkRed,{speed:.9}),
     pkL('carry',[[160,40],[170,30],[178,33]],2,pkBlu),pkL('skate',[[156,47],[168,40],[175,38]],2,pkRed),
     pkL('shot',[[179,34],[188.5,41]],3)]],

  ['pk-g-jokers','2-on-2 with jokers',10,'zone',['Small-area games','Passing','Puck control','U10','U12','U14','U16+','Adult'],
    'Cross-ice 2-on-2, plus two jokers on the sides (green).\nJokers always play for the team with the puck, so it is really 4-on-2.\nJokers stay on their side, can’t be checked, and have two seconds to pass.\nUse a joker, then get open: give and go.\nChange the jokers every shift.',
    [pkP('F',1,'A',151,27),pkO('puck',150,29),pkP('F',2,'A',168,36),pkP('F',1,'B',152,42),pkP('F',2,'B',168,52),{...pkP('F',8,'A',133,44),color:pkGrn},{...pkP('F',9,'A',184,42),color:pkGrn},pkMini(159,1),pkMini(159,0)],
    [pkL('carry',[[151,27],[147,34]],1,pkBlu),pkL('skate',[[152,42],[150,39]],1,pkRed),
     pkL('pass',[[146,36],[134,43]],2),pkL('skate',[[147,34],[143,46],[147,58]],2,pkBlu),pkL('skate',[[150,39],[151,48]],2,pkRed),pkL('skate',[[168,36],[174,58]],2,pkBlu),pkL('skate',[[168,52],[170,59]],2,pkRed),
     pkL('pass',[[134,43],[147,57]],3,pkGrn),
     pkL('shot',[[147,58],[158,75.5]],4)],{nets:false}],

  ['pk-g-2on1','Non-stop 2-on-1',12,'zone',['Small-area games','Rushes','Passing','U10','U12','U14','U16+','Adult'],
    'Cross-ice 2-on-1 that never stops.\nTwo attack one. When the play ends, the defender joins a new teammate and they attack the other way.\nOne of the first attackers stays to defend; the other leaves.\nCarrier: make the defender choose, then pass or shoot.\nDefender: stay in the middle and take away the pass.',
    [pkP('F',1,'A',150,26),pkO('puck',150,28),pkP('F',2,'A',170,28),pkP('F',1,'B',160,46),pkP('F',2,'B',145,73),pkO('puck',146,71),pkP('F',3,'A',174,11),pkO('pucks',137,76),pkMini(160,1),pkMini(160,0)],
    [pkL('carry',[[150,26],[149,46]],1,pkBlu),pkL('skate',[[170,28],[172,50]],1,pkGrn),pkL('back',[[160,46],[160,60]],1,pkRed),
     pkL('pass',[[149,48],[172,51]],2),pkL('skate',[[160,60],[165,60]],2,pkRed),
     pkL('shot',[[172,52],[161.5,75.5]],3),
     pkL('carry',[[145,73],[146,42]],4,pkRed),pkL('skate',[[165,60],[172,36]],4,pkRed),pkL('skate',[[149,46],[152,30],[160,24]],4,pkBlu,{speed:1.2}),
     pkL('pass',[[146,40],[172,34]],5),pkL('skate',[[160,24],[164,24]],5,pkBlu),
     pkL('shot',[[172,34],[161,9.5]],6)],{nets:false}],

  ['pk-g-fivepass','Five-pass keep-away',8,'zone',['Small-area games','Passing','Puck control','U10','U12','U14','U16+','Adult'],
    '3-on-3 in one end, no nets.\nFive passes in a row is a point. Everyone counts out loud.\nMove as soon as you pass, and give the carrier two choices.\nDefenders: sticks in the passing lanes, one player pressures the puck.\nToo easy? Play in half the zone, or allow only two seconds with the puck.',
    [pkP('F',1,'A',143,20),pkO('puck',145,20),pkP('F',2,'A',167,22),pkP('F',3,'A',155,62),pkP('F',1,'B',151,33),pkP('F',2,'B',168,38),pkP('F',3,'B',163,52)],
    [pkL('pass',[[145,20],[166,22]],1),pkL('skate',[[143,20],[137,38]],1,pkBlu),pkL('skate',[[151,33],[149,25]],1,pkRed),
     pkL('pass',[[166,22],[138,38]],2),pkL('skate',[[168,38],[166,28]],2,pkRed),pkL('skate',[[155,62],[150,60]],2,pkBlu),
     pkL('pass',[[138,38],[150,59]],3),pkL('skate',[[149,25],[143,36]],3,pkRed),pkL('skate',[[167,22],[177,30],[176,50]],3,pkBlu),
     pkL('carry',[[150,60],[156,70],[166,72]],4,pkBlu),pkL('skate',[[163,52],[158,62]],4,pkRed),
     pkL('pass',[[168,72],[176,52]],5)],{nets:false}],

  ['pk-g-clear','2-on-2, clear it first',10,'zone',['Small-area games','Battles','Shooting','D-zone','U12','U14','U16+','Adult'],
    'Both teams shoot on the same net.\nWin the puck and you must carry or pass it past the cones before you can attack.\nDefending team: pressure right away, don’t let them clear it.\nGoalie: play the rebound to either side to keep the game going.\n40-second shifts.',
    [pkP('F',1,'A',148,20),pkO('puck',150,20),pkP('F',2,'A',160,64),pkP('F',1,'B',163,28),pkP('F',2,'B',172,56),pkG(),...[10,26,42.5,59,75].map(y=>pkO('cone',139,y))],
    [pkL('carry',[[148,20],[162,13],[175,20]],1,pkBlu),pkL('skate',[[163,28],[173,27]],1,pkRed),pkL('skate',[[160,64],[166,48]],1,pkGrn),
     pkL('pass',[[176,22],[167,47]],2),
     pkL('rebound',[[167,47],[186,43.5],[174,59]],3),
     pkL('carry',[[172,56],[158,69],[134,63]],4,pkRed),pkL('skate',[[166,48],[152,58]],4,pkGrn),pkL('skate',[[173,27],[150,34]],4,pkRed)]],

  ['pk-g-lowhigh','Low to high 3-on-3',10,'zone',['Small-area games','Shooting','Battles','Goalies','U12','U14','U16+'],
    'Each team has two players down low and one at the point.\nA goal only counts after the puck has gone up to your point player.\nLow players: win it, look up, move it high, then go to the net.\nPoint: walk to the middle and get the shot through.\nLose the puck and the other team starts its own low to high.',
    [pkP('F',1,'A',181,66),pkO('puck',179,67),pkP('F',2,'A',164,26),pkP('D',3,'A',131,44),pkP('F',1,'B',172,58),pkP('F',2,'B',171,36),pkP('D',3,'B',150,46),pkG()],
    [pkL('carry',[[181,66],[172,75],[160,74]],1,pkBlu),pkL('skate',[[172,58],[164,68]],1,pkRed),
     pkL('pass',[[158,74],[132,45]],2),pkL('skate',[[164,26],[179,36]],2,pkGrn),pkL('skate',[[150,46],[141,44]],2,pkRed),
     pkL('carry',[[131,44],[132,30]],3,pkBlu),pkL('skate',[[160,74],[172,74],[179,56]],3,pkBlu),pkL('skate',[[141,44],[141,36]],3,pkRed),
     pkL('shot',[[132,28],[188.5,41]],4)]],

  ['pk-g-backtoback','Back-to-back nets',10,'zone',['Small-area games','Puck control','Passing','Goalies','U12','U14','U16+','Adult'],
    'Two nets back to back in the middle of the zone, a goalie in each.\nBlue shoots on the right net, red shoots on the left net.\nThere is no behind the net to hide: a turnover is a chance the other way.\nMove the puck around the nets faster than the goalie can.\n3-on-3, 45-second shifts.',
    [pkP('F',1,'A',138,22),pkO('puck',140,21),pkP('F',2,'A',170,20),pkP('F',3,'A',178,62),pkP('F',1,'B',145,31),pkP('F',2,'B',168,31),pkP('F',3,'B',168,58),
     pkO('net',150,42.5,{rot:180}),pkO('net',158,42.5,{rot:0}),pkP('G',1,'A',145.5,42.5),pkG('B',162.5)],
    [pkL('carry',[[138,22],[147,14],[156,14]],1,pkBlu),pkL('skate',[[145,31],[153,20]],1,pkRed),pkL('skate',[[178,62],[178,50]],1,pkGrn),
     pkL('pass',[[158,14],[170,19]],2),pkL('skate',[[168,31],[168,26]],2,pkRed),pkL('skate',[[168,58],[172,54]],2,pkRed),
     pkL('pass',[[170,19],[178,48]],3),
     pkL('shot',[[178,49],[159,43.5]],4)],{nets:false}]
];
