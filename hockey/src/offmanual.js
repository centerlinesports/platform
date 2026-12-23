// 🦓 Hockey Officiating: practice plans that follow USA Hockey's officials manuals, one set for each manual, and the drills
// that were still missing for them. The plans mostly reuse the other drills. Rows are written like OF_PACK in offdrills.js.
// In our own words. A plan can use drills from an easier manual, never from a harder one, except of-boards.
//
// Basic Officials Manual (2025): skating, injured players, after the game. In our own words.
import { oBlu, oG, oL, oLin, oLn, oP, oPuck, oR, oRed, oRef, oTxt } from './offkit.js';

const mR=(k,s,pts,x)=>oLn(k,s,pts,oRef,x), mL=(k,s,pts,x)=>oLn(k,s,pts,oLin,x), mB=(k,s,pts,x)=>oLn(k,s,pts,oBlu,x), mD=(k,s,pts,x)=>oLn(k,s,pts,oRed,x), HOLD={end:'stop',stop:true};
export const OF_MAN=[
  ['of-stride','Stride and ready position',8,'full',['Skating'],
    'Ready position: skates shoulder width apart, knees bent out over the toes, back straight, head up.\nStride: push down and out, heel first and toe last, until the leg is straight. Then bring the skate back low.\nKeep the gliding knee bent, so your head stays level.\nArms swing front to back, relaxed, not across the body like a player with a stick.\nSkate in your own lane near the boards. Stop facing the middle, every time.',
    [oR('R1',11,8),oL('L1',11,18),oR('R2',11,67),oL('L2',11,77),oTxt('Head up, eyes on the middle',100,42.5,3)],
    [mR('skate',1,[[11,8],[75,8]],HOLD),mL('skate',1,[[11,18],[75,18]],HOLD),mR('skate',1,[[11,67],[75,67]],HOLD),mL('skate',1,[[11,77],[75,77]],HOLD),
     mR('skate',2,[[75,8],[125,8]],{...HOLD,speed:.7}),mL('skate',2,[[75,18],[125,18]],{...HOLD,speed:.7}),mR('skate',2,[[75,67],[125,67]],{...HOLD,speed:.7}),mL('skate',2,[[75,77],[125,77]],{...HOLD,speed:.7}),
     mR('skate',3,[[125,8],[189,8]],HOLD),mL('skate',3,[[125,18],[189,18]],HOLD),mR('skate',3,[[125,67],[189,67]],HOLD),mL('skate',3,[[125,77],[189,77]],HOLD),
     mR('skate',4,[[189,8],[11,8]],{speed:1.6}),mL('skate',4,[[189,18],[11,18]],{speed:1.6}),mR('skate',4,[[189,67],[11,67]],{speed:1.6}),mL('skate',4,[[189,77],[11,77]],{speed:1.6})],
    {1:'Long, full strides to the blue line. Stop in the ready position and hold it for two seconds.',2:'Slowly to the next line: as few strides as you can. Finish every push.',3:'Full strides again. A partner checks: is your head level, or does it bob up and down?',4:'All the way back at game speed, arms front to back. Rest one minute, then swap lanes.'}],

  ['of-injured','Injured player',6,'half',['Safety','Teamwork'],
    'Could it be serious? Blow the whistle right away. If in doubt, stop play.\nSure that it isn’t? Wait until that player’s team has the puck and is not about to score.\nThe nearest official goes to the player, talks calmly and waves the coach or trainer on. Do not touch or move the player.\nThe partner watches everyone else, then helps the trainer across the ice.\nWhen help is there, step back, but stay near enough to help. Never rush a player off.\nIf play was stopped for the injury, the player sits out until the next face-off is done. A player who is bleeding stays off until it has stopped and is covered (Rule 206).',
    [oR('R1',182,18),oR('R2',127,5.5),oP('F',1,'A',150,60),oPuck(152,60),oP('F',2,'A',160,34),oP('D',4,'A',134,52),oP('D',4,'B',168,60),oP('D',5,'B',176,40),oP('C',3,'B',146,40),oG(),oP('C',9,'A',88,2.5),oTxt('Trainer',88,8)],
    [oLn('carry',1,[[150,60],[164,64]],oBlu,HOLD),mD('skate',1,[[168,60],[165.6,63]],HOLD),
     mR('skate',2,[[182,18],[170,36],[163,58]],{speed:1.6,snd:{0:'refTweet'}}),mR('skate',2,[[127,5.5],[142,26]]),mD('skate',2,[[165.6,63],[176,54]],{delay:.6}),
     mB('skate',3,[[88,2.5],[124,28],[158,61]],{speed:.8}),mB('skate',3,[[160,34],[108,6]],{speed:.8}),mD('skate',3,[[146,40],[118,6]],{speed:.8}),mR('skate',3,[[142,26],[136,34]]),
     mR('back',4,[[163,58],[154,48]]),
     mB('skate',5,[[164,64],[120,30],[90,4]],{speed:.7}),mB('skate',5,[[158,61],[116,34],[86,8]],{speed:.7}),mR('back',5,[[136,34],[112,22]],{delay:.6})],
    {1:'Blue 1 goes down in the corner. Could it be serious? If you are not sure, it could be.',2:'Whistle. R1 is nearest and goes to the player. R2 keeps the others apart and in view.',3:'Wave the trainer on. Everyone else goes to the benches.',4:'Help is here. Step back, stay close, and leave the care to them.',5:'Take all the time it needs. Blue 1 sits out until the next face-off is done.'},
    [{after:1,q:'Blue 1 is down in the corner and not moving. Blue still has the puck. What do you do?',opts:['Whistle right away','Wait for a stoppage','Wait until Red has the puck'],ans:0,why:'If it could be serious, or you are not sure, stop play at once. Nothing on the ice matters more.',stop:true}]],

  ['of-endgame','End of the game',5,'full',['Safety','Teamwork'],
    'The game is not over at the horn. Get between the teams right away.\nHandshake line: one official on each side, near opposite ends, watching all of it.\nWatch the pairs who battled all night, and anyone who hurt an opponent.\nOne door off the ice? Hold the team whose bench is farther away until the other team is gone.\nHelmets on until your own room, no talk about judgment calls. Then check and sign the scoresheet.\nA penalty after the horn still counts. Report it.',
    [oR('R1',92,66),oR('R2',108,20),oTxt('Exit',12,8),...[0,1,2,3].flatMap(i=>[oP('F',i+1,'A',60+i*7,34+i*4),oP('F',i+1,'B',140-i*7,34+i*4)])],
    [mR('skate',1,[[92,66],[98,48]],{speed:1.5}),mR('skate',1,[[108,20],[102,36]],{speed:1.5}),
     ...[0,1,2,3].flatMap(i=>[mB('skate',2,[[60+i*7,34+i*4],[76+i*6,41]]),mD('skate',2,[[140-i*7,34+i*4],[124-i*6,44]])]),mR('back',2,[[98,48],[84,56]]),mR('back',2,[[102,36],[116,29]]),
     ...[0,1,2,3].flatMap(i=>[mB('skate',3,[[76+i*6,41],[118+i*6,41]],{speed:.5}),mD('skate',3,[[124-i*6,44],[82-i*6,44]],{speed:.5})]),
     ...[0,1,2,3].map(i=>mB('skate',4,[[118+i*6,41],[130+i*5,34]])),mR('skate',4,[[116,29],[122,32]]),...[0,1,2,3].map(i=>mD('skate',4,[[82-i*6,44],[40-i*5,20],[14,6]],{delay:(3-i)*.3})),mR('skate',4,[[84,56],[44,34]],{delay:.6}),
     ...[0,1,2,3].map(i=>mB('skate',5,[[130+i*5,34],[60,28],[14,6]],{delay:i*.3,speed:1.3})),mR('skate',5,[[122,32],[70,34],[24,14]],{delay:1.6,speed:1.2})],
    {1:'Horn. Skate straight in between the two teams.',2:'The line forms. One of you on each side, near opposite ends.',3:'Handshakes. Watch every pair, all the way down the line.',4:'One door: Red goes first. R2 stands in front of Blue and asks them to wait.',5:'Red is off, so Blue may go. The officials leave last.'}],

  // Intermediate Officials Manual (2025): starts and stops, covering for the referee, altercations.
  ['of-starts','V and T starts, control stop, hockey stop',8,'full',['Skating'],
    'V start, when you need speed: heels together, fall forward, three short powerful strides, then your normal stride.\nT start, along the boards at an easy pace: one heel turned in to make a T, front skate pointing where you go, one full push.\nControl stop, when you know where you will stop: turn hips and shoulders to center ice, weight on the inside edge of the front skate, and finish in the ready position.\nHockey stop, when play turns on you: same turn, more knee bend, lean back a little, and use both skates.\nKnees bent and head up in all four. Swap sides halfway, so you start and stop both ways.',
    [oR('R1',11,8),oL('L1',11,18),oR('R2',11,67),oL('L2',11,77),oTxt('Always stop facing the middle',100,42.5,3)],
    [mR('skate',1,[[11,8],[75,8]],{...HOLD,speed:1.4}),mL('skate',1,[[11,18],[75,18]],{...HOLD,speed:1.4}),mR('skate',1,[[11,67],[75,67]],{...HOLD,speed:1.4}),mL('skate',1,[[11,77],[75,77]],{...HOLD,speed:1.4}),
     mR('skate',2,[[75,8],[125,8]],{...HOLD,speed:.8}),mL('skate',2,[[75,18],[125,18]],{...HOLD,speed:.8}),mR('skate',2,[[75,67],[125,67]],{...HOLD,speed:.8}),mL('skate',2,[[75,77],[125,77]],{...HOLD,speed:.8}),
     mR('skate',3,[[125,8],[165,8]],{...HOLD,speed:1.4}),mL('skate',3,[[125,18],[165,18]],{...HOLD,speed:1.4}),mR('skate',3,[[125,67],[165,67]],{...HOLD,speed:1.4}),mL('skate',3,[[125,77],[165,77]],{...HOLD,speed:1.4}),
     mR('back',4,[[165,8],[125,8]]),mL('back',4,[[165,18],[125,18]]),mR('back',4,[[165,67],[125,67]]),mL('back',4,[[165,77],[125,77]]),
     mR('skate',5,[[125,8],[11,8]],{...HOLD,speed:1.6}),mL('skate',5,[[125,18],[11,18]],{...HOLD,speed:1.6}),mR('skate',5,[[125,67],[11,67]],{...HOLD,speed:1.6}),mL('skate',5,[[125,77],[11,77]],{...HOLD,speed:1.6})],
    {1:'V start: three fast strides, then long ones. Control stop at the blue line.',2:'T start from the boards. One full push, then settle into an easy stride.',3:'V start. The coach blows the whistle when you don’t expect it: hockey stop.',4:'Play has turned. Go the other way backward, so you never lose sight of it.',5:'V start and all the way home. Control stop on the goal line.'}],

  ['of-goalcover','Covering the goal line for the referee',6,'full',['Positioning','Teamwork','3 officials'],
    'A fast break, and the referee is caught a zone behind. Somebody has to see the puck cross the goal line.\nThe linesman at the blue line reads it early and goes straight to the goal line. All the way in, or not at all.\nThe other linesman hurries up to the blue line, so it is never left empty.\nA clear goal: point at the net and blow the whistle. A close one: no signal until you have talked with the referee.\nStay until the referee is in position. On the same side, let the referee skate in front of you.\nThen out of the zone, eyes on the play, and give your partner the release signal.',
    [oR('R',14,64.5),oL('L1',112,5.5),oL('L2',76.8,79.5),oP('D',4,'A',42,52),oPuck(44,52),oP('F',1,'A',78,38),oP('F',2,'A',60,64),oP('F',1,'B',40,40),oP('F',2,'B',36,60),oP('D',4,'B',84,24),oP('D',5,'B',70,56),oG()],
    [oLn('pass',1,[[44,52],[92,40]]),mB('skate',1,[[78,38],[90,40]]),mL('skate',1,[[112,5.5],[127,5.5]]),mR('skate',1,[[14,64.5],[36,72]]),mD('skate',1,[[84,24],[96,28]]),
     mB('carry',2,[[90,40],[126,36],[158,38]]),mL('skate',2,[[127,5.5],[160,8],[187,20.5]],{speed:1.7}),mL('skate',2,[[76.8,79.5],[123.2,79.5]],{speed:1.5}),mR('skate',2,[[36,72],[92,74]],{speed:1.3}),mD('skate',2,[[96,28],[126,30],[152,33]]),mD('skate',2,[[70,56],[112,54]]),mB('skate',2,[[60,64],[108,62]]),
     oLn('shot',3,[[160,38.6],[184,42.5]]),mR('skate',3,[[92,74],[150,75]],{speed:1.3}),mD('skate',3,[[112,54],[150,54]]),mB('skate',3,[[108,62],[146,64]]),
     mR('skate',4,[[150,75],[176,74],[187,64.5]],{speed:1.2}),oLn('pass',4,[[184,42.5],[180,16]]),mD('skate',4,[[152,33],[178,17]]),mB('skate',4,[[158,38],[172,24]]),
     mL('back',5,[[187,20.5],[172,6],[123.2,5.5]],{speed:1.4}),mD('carry',5,[[178,17],[190,28],[194,50]],{speed:.7}),mB('skate',5,[[172,24],[184,28]],{speed:.7}),
     mL('back',6,[[123.2,79.5],[104,79.5]]),mD('carry',6,[[194,50],[176,70]])],
    {1:'A long pass sends Blue 1 away. The referee is still in the other end.',2:'L1 sees it and goes, all the way to the goal line. L2 hurries up to the blue line.',3:'The shot. L1 is there to see it. The goalie makes the save.',4:'The referee gets to the goal line. L1 waits until then.',5:'L1 comes out, watching the play all the way.',6:'Set outside the line: release. L2 backs into the neutral zone.'},
    [{after:1,q:'Blue 1 is alone with the puck and the referee is a zone behind. You are L1. Where do you go?',opts:['All the way to the goal line','Stay on the blue line','Halfway in, to help'],ans:0,why:'The referee is a zone behind and a good chance is coming. Go all the way in: halfway only puts you in the referee’s way.'}]],

  ['of-fights','Fights: on the ice, on the boards, two at once',10,'full',['Altercations','Teamwork','3 officials'],
    'Walk through it with two pairs of skaters holding sleeves. No punches and no real force.\nReferee: stand where you see the fights and both benches. Send everyone else away and write down numbers.\nLinesmen: together, one fight at a time, the most dangerous first. That is where one player has the advantage.\nClear the sticks and gloves. Agree who takes whom, and talk to the players the whole time.\nOpen ice: go in from opposite sides, one arm over and one under, and end up back to back.\nOn the boards there is no room behind: both go in from the open side, still back to back.\nPlayers down: one covers the pair with their weight, the other works in to protect the player underneath. Never grab anyone from behind.\nStraight to the penalty bench, shut the door, then the next one.',
    [oR('R',187,20.5),oL('L1',123.2,79.5),oL('L2',100,5.5),oP('F',1,'A',138,46),oP('D',4,'B',144,48),oP('F',2,'A',162,76),oP('D',5,'B',168,77),oP('F',3,'A',150,30),oP('D',5,'A',126,56),oP('F',1,'B',158,38),oP('F',3,'B',132,34),oPuck(176,60),oG(),oTxt('Penalty benches',72,81.5,2.6)],
    [mB('skate',1,[[138,46],[140,47]],HOLD),mD('skate',1,[[144,48],[142.6,47.6]],HOLD),mB('skate',1,[[162,76],[163.5,80]],HOLD),mD('skate',1,[[168,77],[166.3,80.6]],HOLD),mR('skate',1,[[187,20.5],[160,14]],{snd:{0:'refTweet'}}),mL('skate',1,[[123.2,79.5],[130,62]]),mL('skate',1,[[100,5.5],[124,30]]),
     mR('skate',2,[[160,14],[122,20]]),mB('skate',2,[[150,30],[112,8],[88,4]]),mB('skate',2,[[126,56],[104,16],[84,4]]),mD('skate',2,[[158,38],[132,8],[114,4]]),mD('skate',2,[[132,34],[120,10],[118,4]]),mD('skate',2,[[185.5,42.5],[186.5,42.5]]),mL('skate',2,[[130,62],[137,51.5]]),mL('skate',2,[[124,30],[143.5,43]]),
     mL('skate',3,[[137,51.5],[139.8,49.4]],{speed:.5}),mL('skate',3,[[143.5,43],[142,45.4]],{speed:.5}),
     mB('skate',4,[[140,47],[118,64],[92,80]]),mL('skate',4,[[139.8,49.4],[121,67],[96,77]]),mD('skate',4,[[142.6,47.6],[130,68],[112,81]],{delay:1.6}),mL('skate',4,[[142,45.4],[131,64],[111,76.5]],{delay:1.6}),
     mL('skate',5,[[96,77],[130,70],[161.5,75.6]],{speed:1.6}),mL('skate',5,[[111,76.5],[140,70],[168,75.8]],{speed:1.6}),
     mL('skate',6,[[161.5,75.6],[164,77.2]],{speed:.5}),mL('skate',6,[[168,75.8],[166,77.6]],{speed:.5}),
     mB('skate',7,[[163.5,80],[130,74],[94,80]]),mL('skate',7,[[164,77.2],[132,70],[98,76.5]]),mD('skate',7,[[166.3,80.6],[140,76],[114,81]],{delay:1.6}),mL('skate',7,[[166,77.6],[141,72],[113,76.5]],{delay:1.6}),mR('skate',7,[[122,20],[106,66]],{delay:2})],
    {1:'Whistle. Two fights: one in open ice, where a player goes down, and one on the boards.',2:'R sends everyone else to the benches and watches both. The linesmen go to the player who is down.',3:'One covers the pair, the other works in to protect the player underneath.',4:'Straight to the penalty bench, one at a time. Shut the door.',5:'Now the second fight. Hurry back, together.',6:'On the boards, both go in from the open side, back to back, one player each.',7:'To the penalty bench. Then compare notes, sort out the penalties, and clear one team at a time.'},
    [{after:1,q:'Two fights. In the open-ice one a player is down. Where do the linesmen go?',opts:['One each','Together, open ice first','Together, the boards first'],ans:1,why:'Stay together and break up one fight at a time, starting with the most dangerous. A player underneath can be hurt.'}]]];

// Ready-made plans by manual, in the manual's order. of-boards is the one drill from the next manual: the Basic one says to
// let play pass along the boards, the Intermediate one shows how to get out of the way.
export const OF_MAN_PLANS=[
  {id:'ofB1',manual:'Basic manual',name:'Basic 1: skating and face-offs',note:'Stride, stops, the hand-off and three face-offs',drills:['of-warmup','of-stride','of-stops','of-handoff','of-faceoff','os2-center','os2-neutral','of-2faceoff']},
  {id:'ofB2',manual:'Basic manual',name:'Basic 2: positioning',note:'Goal line, boards, the rush and goals',drills:['of-warmup','of-goalline','of-boards','of-2rush','of-3rush','os2-goal','os3-goal','of-count']},
  {id:'ofB3',manual:'Basic manual',name:'Basic 3: offside and icing',note:'Stations first, then with 2 officials',drills:['of-warmup','of-offside','of-tagup','os2-offside','of-2tagup','of-icing','of-noicing','os2-icing']},
  {id:'ofB4',manual:'Basic manual',name:'Basic 4: penalties and player safety',note:'Reports, penalty shot, scrums, injuries, end of the game',drills:['of-warmup','of-penalty','of-relay','os2-delayed','os2-pshot','os2-scrum','of-injured','of-endgame']},
  {id:'ofI1',manual:'Intermediate manual',name:'Intermediate 1: skating and stoppages',note:'Starts, stops, backward skating, line changes, face-offs',drills:['of-warmup','of-starts','of-pivots','of-change','of-eject','os3-center','os3-neutral','of-3faceoff']},
  {id:'ofI2',manual:'Intermediate manual',name:'Intermediate 2: lines and teamwork',note:'Offside, icing, and covering for a partner',drills:['of-warmup','os3-offside','of-2intent','os3-icing','of-cover','of-goalcover','of-handoff','of-count']},
  {id:'ofI3',manual:'Intermediate manual',name:'Intermediate 3: penalties and control',note:'Reports, goals, penalty shot, scrums and fights',drills:['of-warmup','of-relay','os3-delayed','os3-goal','os3-pshot','os3-scrum','of-fights']}];
