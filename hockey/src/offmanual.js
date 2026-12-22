// 🦓 Hockey Officiating: practice plans that follow USA Hockey's officials manuals, one set for each manual, and the drills
// that were still missing for them. The plans mostly reuse the other drills. Rows are written like OF_PACK in offdrills.js.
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
    {1:'Horn. Skate straight in between the two teams.',2:'The line forms. One of you on each side, near opposite ends.',3:'Handshakes. Watch every pair, all the way down the line.',4:'One door: Red goes first. R2 stands in front of Blue and asks them to wait.',5:'Red is off, so Blue may go. The officials leave last.'}]];

// Ready-made plans by manual, in the manual's order. of-boards is the one drill from the next manual: the Basic one says to
// let play pass along the boards, the Intermediate one shows how to get out of the way.
export const OF_MAN_PLANS=[
  {id:'ofB1',manual:'Basic manual',name:'Basic 1: skating and face-offs',note:'Stride, stops, the hand-off and three face-offs',drills:['of-warmup','of-stride','of-stops','of-handoff','of-faceoff','os2-center','os2-neutral','of-2faceoff']},
  {id:'ofB2',manual:'Basic manual',name:'Basic 2: positioning',note:'Goal line, boards, the rush and goals',drills:['of-warmup','of-goalline','of-boards','of-2rush','of-3rush','os2-goal','os3-goal','of-count']},
  {id:'ofB3',manual:'Basic manual',name:'Basic 3: offside and icing',note:'Stations first, then with 2 officials',drills:['of-warmup','of-offside','of-tagup','os2-offside','of-2tagup','of-icing','of-noicing','os2-icing']},
  {id:'ofB4',manual:'Basic manual',name:'Basic 4: penalties and player safety',note:'Reports, penalty shot, scrums, injuries, end of the game',drills:['of-warmup','of-penalty','of-relay','os2-delayed','os2-pshot','os2-scrum','of-injured','of-endgame']}];
