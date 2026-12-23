// 🦓 Hockey Officiating: the drills, the call-trainer scenarios and the ready-made clinic plans.
// officials.js switches the mode on and lists these; coaches never see them in team mode.
//
// Rules: checked against the USA Hockey 2025-29 Official Rules and Casebook (youth, girls, high school and adult). Where officials
// stand and skate is not in the rulebook: it follows USA Hockey's Basic and Intermediate Officials
// Manuals (February 2025) and, for four officials, its Four-Official System manual (2011).
// All wording here is our own. In-app text says "Linesman" and "Linesmen" (Kurt's choice; the 2025-29 rulebook says Linesperson).
//
// A drill's `calls` make it stop and ask: [{after: step, q, opts, ans: index, why, sig: signal id, stop: the right call is a whistle}].
// Same rink and line rules as drills.js: Blue (team A) attacks to the right.
import { OF_ACTS, OF_SHOWN } from './offshow.js';
import { normDrill, newDrill } from '../../shared/planner/data.js';
import { oBlu, oG, oL, oLin, oLn, oP, oPuck, oR, oRed, oRef, oTxt } from './offkit.js';
import { OF_CALLS, OF_CALL_PLANS } from './offcalls.js';
import { OF_CALLS4, OF_CALL_PLANS4 } from './offcalls4.js';
import { OF_CALLS5, OF_CALL_PLANS5, OF_SHOWN5 } from './offcalls5.js';
import { OF_CALLS6, OF_CALL_PLANS6 } from './offcalls6.js';
import { OF_CALLS7, OF_CALL_PLANS7 } from './offcalls7.js';
import { OF_ICE, OF_ICE_IDS } from './office.js';
import { OF_MAN, OF_MAN_PLANS } from './offmanual.js';
import { ofLevel } from './offlevel.js';
import { OF_SYSTEMS, OF_SYS_IDS } from './offsystems.js';

const OFC_ICE=['Icing','No icing'], OFC_OFF=['Offside','Onside'];
const TAGUP='Youth 15-Only and up, Girls 16U and up, high school and adult';

// [id, name, minutes, view, tags, notes, objects, lines, captions, calls]
const OF_PACK=[
  /* ---- Kurt's six stations ---- */
  ['of-warmup','Warm-up and stretch',8,'full',['Warm-up','Skating'],
    'Stretch every muscle group off the ice first, then get the heart rate up.\nOn the ice, skate your own lanes near the boards, not the middle.\nUse inside and outside edges, and practice stops, starts and turns both forward and backward.\nSwap directions halfway.',
    [oR('R1',60,8),oL('L1',46,9),oR('R2',140,77),oL('L2',154,76),oTxt('Stretch',100,42.5,3)],
    [oLn('skate',1,[[60,8],[140,8],[172,11],[190,42],[172,74],[140,77]],oRef,{speed:1.6}),oLn('skate',1,[[46,9],[140,11],[168,15],[185,42],[170,69],[152,74]],oLin,{speed:1.6}),
     oLn('skate',1,[[140,77],[60,77],[28,74],[10,42],[28,11],[60,8]],oRef,{speed:1.6}),oLn('skate',1,[[154,76],[60,74],[32,70],[15,42],[30,16],[48,11]],oLin,{speed:1.6}),
     oLn('skate',2,[[140,77],[125,60]],oRef),oLn('skate',2,[[152,74],[125,72]],oLin),oLn('skate',2,[[60,8],[75,25]],oRef),oLn('skate',2,[[48,11],[75,13]],oLin),
     oLn('skate',3,[[125,60],[75,60]],oRef,{end:'stop',stop:true}),oLn('skate',3,[[125,72],[75,72]],oLin,{end:'stop',stop:true}),oLn('skate',3,[[75,25],[125,25]],oRef,{end:'stop',stop:true}),oLn('skate',3,[[75,13],[125,13]],oLin,{end:'stop',stop:true}),
     oLn('back',4,[[75,60],[125,60]],oRef),oLn('back',4,[[75,72],[125,72]],oLin),oLn('back',4,[[125,25],[75,25]],oRef),oLn('back',4,[[125,13],[75,13]],oLin),
     oLn('skate',5,[[125,60],[108,52]],oRef),oLn('skate',5,[[125,72],[92,53]],oLin),oLn('skate',5,[[75,25],[92,32]],oRef),oLn('skate',5,[[75,13],[108,32]],oLin)],
    {1:'One lap in your lanes, building speed. Long strides, head up.',2:'Glide to a blue line.',3:'Blue line to blue line, then a hard stop. Face the same boards each time.',4:'Backward to where you started. Chest up, eyes on the play.',5:'Bring it in and stretch: calves, groin, hips, back.'}],

  ['of-goalline','Goal line movement',8,'zone',['Positioning','Goal line'],
    'Home base is where a line from the near face-off dot meets the goal line.\nWork from there: toward the net when the play is far away, back to the corner when it comes to you.\nMove only as much as you need, and never let the play get behind you.\nPlayers pass around the zone. Change officials every two trips.',
    [oR('R1',128,7),oP('F',1,'A',152,60),oPuck(154,60),oP('F',2,'A',168,12),oP('D',3,'A',133,30),oG(),oTxt('Home base',176,24.5)],
    [oLn('skate',1,[[128,7],[162,9],[178,14],[187,20.5]],oRef),oLn('carry',1,[[152,60],[168,72],[180,70]],oBlu),
     oLn('carry',2,[[180,70],[188,60]],oBlu),oLn('skate',2,[[187,20.5],[188,33]],oRef),
     oLn('pass',3,[[189,58],[194,42],[186,16],[170,12]]),oLn('back',3,[[188,33],[192,22]],oRef,{speed:1.6}),
     oLn('pass',4,[[170,12],[135,30]]),oLn('skate',4,[[192,22],[187,20.5]],oRef),
     oLn('carry',5,[[133,30],[122,34]],oBlu),oLn('skate',5,[[187,20.5],[172,11],[150,8]],oRef,{delay:1})],
    {1:'Skate hard past the top of the circles to home base. Do not stop short.',2:'Play is on the far side near the net: step in for a better look at the goal line.',3:'Puck comes around to your side: back up to the end boards and let it go in front of you.',4:'Puck goes high: back to home base.',5:'Wait until the play is clearly leaving, then follow it out.'}],

  ['of-offside','Offside station',10,'full',['Offside','Blue line'],
    'Three players rush at the line again and again. Mix in early, late and dead-even entries.\nBe just inside the blue line when the puck crosses, looking straight along it.\nSkates decide it, not sticks. One skate on or behind the line is onside.\nThen back out to 6 to 18 inches outside the line and hold it.\nOffside? Whistle the moment the puck is over the line, and point straight to the face-off spot.\nSwap the two linesmen every five rushes.',
    [oL('L1',124,5.5),oL('L2',108,79.5),oP('F',1,'A',104,25),oPuck(106,25),oP('F',2,'A',100,60),oP('F',3,'A',98,42.5),oP('F',4,'A',99,18),oP('F',5,'A',99,68),oG()],
    [oLn('skate',1,[[124,5.5],[127.5,5.5]],oLin),oLn('carry',1,[[104,25],[145,25]],oBlu),oLn('skate',1,[[100,60],[140,62]],oBlu),oLn('skate',1,[[98,42.5],[132,42.5]],oBlu,{delay:.3}),
     oLn('back',2,[[127.5,5.5],[123.2,5.5]],oLin),oLn('skate',2,[[108,79.5],[112.5,79.5]],oLin),oLn('shot',2,[[147,25],[184,41]]),
     oLn('back',3,[[112.5,79.5],[100,79.5]],oLin)],
    {1:'L1 is just inside the line as the puck gets there. Watch the skates and the puck together.',2:'Good entry: L1 backs out to just outside the line. L2 waits halfway to the red line.',3:'If the play turns around, L2 skates backward and is ready for the next line first.'},
    [{after:1,q:'Puck and three attackers just crossed. What do you have?',opts:OFC_OFF,ans:1,why:'Both wingers still had a skate on or behind the line when the whole puck had crossed it (Rule 630(a)).',sig:'washout'}]],

  ['of-faceoff','Face-off station',10,'half',['Face-offs'],
    'Set your own feet before the players come in: skates shoulder width, knees bent, back straight.\nBlow the whistle: players have five seconds to line up.\nAttacking player puts the stick down first (visiting player at center ice).\nArm out and down, release at full reach, so the puck lands flat. Do not throw it or bend at the waist.\nPause, read the play, then back out to the boards. Never turn your back on the puck.\nSet outside the blue line? Release your partner: one motion out and diagonally down, with the arm closest to center ice.\nTen drops each, then rotate. Next pair waits outside the blue line.',
    [oL('L1',169,71),oPuck(169,71),oP('C',1,'A',166.2,64.5),oP('C',1,'B',171.8,64.5),oP('W',2,'A',164,47.5),oP('W',2,'B',171,47.5),oP('W',3,'A',165,81.5),oP('W',3,'B',173,81),oP('D',4,'A',148,58),oP('D',4,'B',182,56),oG(),
     oR('R',187,20.5),oL('L2',130,8),oL('L3',110,50),oL('L4',110,60)],
    [oLn('drop',1,[[169,71],[169,64.5]]),
     oLn('pass',2,[[169,64.5],[150,58.5]]),oLn('back',2,[[169,71],[166,76.5]],oLin,{delay:.8}),oLn('skate',2,[[171.8,64.5],[160,62]],oRed,{delay:.3}),
     oLn('carry',3,[[148,58],[140,42]],oBlu),oLn('back',3,[[166,76.5],[150,79.5],[123.2,79.5]],oLin),
     oLn('back',4,[[130,8],[112.5,6]],oLin,{delay:1})],
    {1:'Whistle, five seconds, then a flat, firm drop. L2 is just inside the blue line, diagonally across.',2:'Pause and read who won it before you move.',3:'Skate backward to the boards and out to just outside the blue line.',4:'L1 is set and gives the release: one arm out and down toward center ice. L2 backs up to halfway between the lines.'}],

  ['of-icing','Icing simulation',8,'full',['Icing'],
    'Two linesmen work the whole call. Shoot from different spots so nobody can guess.\nBack linesman: call “Icing!” with an arm up the moment the puck leaves from behind the red line, then hustle up to cover the blue line.\nFront linesman: eye contact, skate in, look back at least twice, and decide.\nIcing: the front whistles as the puck crosses the goal line and the back finishes the signal.\nThe referee does not call it. The referee watches the players.',
    [oL('L1',127,5.5),oL('L2',76,79.5),oR('R',30,73),oP('D',1,'A',40,55),oPuck(42,55),oP('D',2,'A',46,29),oP('C',3,'A',84,30),oP('F',1,'B',52,43),oP('D',1,'B',108,22),oP('D',2,'B',108,62),oG()],
    [oLn('carry',1,[[40,55],[60,58]],oBlu),oLn('skate',1,[[52,43],[64,50]],oRed),oLn('back',1,[[76,79.5],[84,79.5]],oLin),
     oLn('shot',2,[[62,58],[193,16]],'#111827',{speed:.5}),oLn('skate',2,[[84,79.5],[122.5,79.5]],oLin),oLn('skate',2,[[127,5.5],[160,7]],oLin,{delay:.3}),oLn('skate',2,[[108,22],[138,14]],oRed,{delay:.4}),oLn('skate',2,[[108,62],[146,56]],oRed,{delay:.4}),oLn('skate',2,[[30,73],[56,75]],oRef,{delay:.5}),
     oLn('skate',3,[[160,7],[178,9],[190,15]],oLin),oLn('skate',3,[[122.5,79.5],[108,74]],oLin,{delay:.6}),
     oLn('back',4,[[108,74],[31,71]],oLin,{speed:2}),oLn('carry',4,[[190,15],[110,34],[38,69]],'#111827',{speed:2}),oLn('skate',4,[[56,75],[28,40],[13,20.5]],oRef)],
    {1:'Blue is under pressure behind the red line.',2:'Shot from behind red: L2 calls “Icing!”, arm up, then goes to the blue line. L1 goes in and checks back twice.',3:'L1 whistle and arm up at the goal line. L2 points to the spot, on the side the shot came from, then three strides forward.',4:'L2 turns backward and folds the arms: icing. L1 brings the puck and hands it over.'},
    [{after:2,q:'The puck just crossed the goal line. No Red player was close. Your call?',opts:OFC_ICE,ans:0,why:'Shot from behind the red line, all the way over the goal line, nobody touched it and no Red skater had a chance to play it (Rule 624(a)). Face-off in Blue’s end, on the side the puck was shot from.',sig:'icing',stop:true}]],

  ['of-noicing','Calling no icing',6,'full',['Icing'],
    'The wave-off is the front linesman’s call.\nNo icing if a Red skater could have played the puck before the goal line and did not, even with no touch. The goalkeeper does not count.\nSweep both arms out from the chest, palms down, and say “No!” loud enough for the players.\nThen get back to the blue line and release your partner: arm closest to center ice, out and diagonally down.\nRun it ten times. The Red defender decides each time: race for it, coast, or stop.',
    [oL('L1',127,5.5),oL('L2',76,79.5),oR('R',30,73),oP('D',1,'A',40,30),oPuck(42,30),oP('D',2,'A',46,56),oP('C',3,'A',84,46),oP('F',1,'B',52,42),oP('D',1,'B',130,30),oP('D',2,'B',112,56),oG()],
    [oLn('carry',1,[[40,30],[60,27]],oBlu),oLn('skate',1,[[52,42],[64,34]],oRed),
     oLn('shot',2,[[62,27],[193,16]],'#111827',{speed:.5}),oLn('skate',2,[[76,79.5],[122.5,79.5]],oLin),oLn('skate',2,[[127,5.5],[160,7]],oLin,{delay:.3}),oLn('skate',2,[[130,30],[164,21],[178,19]],oRed),oLn('skate',2,[[112,56],[146,50]],oRed,{delay:.4}),oLn('skate',2,[[30,73],[60,75]],oRef,{delay:.5}),
     oLn('back',3,[[160,7],[123.2,5.5]],oLin,{speed:2}),oLn('skate',3,[[178,19],[190,16]],oRed),
     oLn('back',4,[[122.5,79.5],[112.5,79.5]],oLin,{delay:1}),oLn('carry',4,[[190,16],[178,14],[166,18]],oRed)],
    {1:'Same start as an icing.',2:'L2 calls “Icing!”, arm up. L1 watches the puck and the Red defender, who eases up.',3:'Washout and “No!” Play is live, so L1 gets straight back to the blue line.',4:'L1 is home and gives the release: one arm out and down toward center ice. L2 backs up toward the red line.'},
    [{after:2,q:'Red’s defender was right there and let it go over the goal line. Your call?',opts:OFC_ICE,ans:1,why:'A Red skater had the opportunity to play it before the goal line and did not, so the icing is off (Rule 624(b.5)).',sig:'washout'}]],

  /* ---- Signals and penalties ---- */
  ['of-penalty','Calling and reporting a penalty',7,'half',['Penalties','Signals'],
    'Arm up when the other team still has the puck. Whistle when the offending team gets it.\nStop, point with an open hand, say color, number and the penalty, then give the signal once, clearly, in front of the chest.\nThree quick strides, then skate backward to the penalty bench so you keep the players in view.\nStop at the bench and repeat it.\nCall out a different penalty each turn and have the group check the signal.',
    [oR('R',187,20.5),oL('L1',123.2,5.5),oL('L2',112.5,79.5),oP('F',1,'A',160,66),oPuck(162,65.5),oP('D',4,'B',178,54),oP('F',2,'A',150,26),oP('F',3,'B',136,42),oG()],
    [oLn('carry',1,[[160,66],[170,62]],oBlu),oLn('skate',1,[[178,54],[173,60]],oRed),
     oLn('pass',2,[[172,61],[152,27]]),
     oLn('carry',3,[[150,26],[144,33]],oBlu),oLn('skate',3,[[136,42],[143,37]],oRed,{snd:{1:'refTweet'}}),oLn('skate',3,[[187,20.5],[180,46]],oRef,{end:'stop',stop:true}),
     oLn('skate',4,[[180,46],[166,56]],oRef),
     oLn('back',5,[[166,56],[106,77]],oRef,{speed:1.7}),oLn('skate',5,[[173,60],[140,76],[110,80]],oRed)],
    {1:'Red 4 trips Blue 1 in the corner.',2:'Blue keeps the puck: arm straight up, no whistle yet.',3:'Red takes it: whistle. Skate toward the player and come to a full stop.',4:'Point, “Red, 4, tripping”, signal. Then three quick strides.',5:'Backward to the penalty bench. Stop, and repeat number, penalty and signal.'},
    [{after:1,q:'Red trips Blue. Blue still has the puck. What now?',opts:['Whistle right away','Arm up, let it play'],ans:1,why:'The whistle waits until the offending team has the puck. Until then the non-whistle arm stays straight up.',sig:'delayed'},
     {after:3,q:'You have stopped and pointed. Which one is tripping?',opts:['Strike the side of the knee, once','Tug both hands to the stomach','Chop one forearm'],ans:0,why:'Tripping: one strike to the side of the knee with a follow-through, head up, both skates on the ice.',sig:'tripping'}]],

  /* ---- Systems ---- */
  ['of-2rush','2 officials: following the rush',6,'full',['Systems','2 officials'],
    'Two referees who also share the linesman work.\nStay diagonally across from each other all the time.\nFront official: makes the line call, then goes deep to the goal line.\nBack official: comes up and takes the blue line.\nWhen play turns around, the jobs swap.',
    [oR('R1',45,79),oR('R2',124,5.5),oP('F',1,'A',50,36),oPuck(52,36),oP('F',2,'A',46,60),oP('D',1,'B',118,36),oP('D',2,'B',118,54),oG()],
    [oLn('carry',1,[[50,36],[102,30]],oBlu),oLn('skate',1,[[46,60],[98,60]],oBlu),oLn('skate',1,[[45,79],[86,79]],oRef),oLn('back',1,[[118,36],[138,34]],oRed),oLn('back',1,[[118,54],[138,52]],oRed),
     oLn('carry',2,[[102,30],[150,24]],oBlu),oLn('skate',2,[[98,60],[146,60]],oBlu,{delay:.8}),oLn('skate',2,[[124,5.5],[127.5,5.5]],oRef),oLn('skate',2,[[86,79],[122.5,79]],oRef),oLn('back',2,[[138,34],[164,32]],oRed),oLn('back',2,[[138,52],[166,50]],oRed),
     oLn('skate',3,[[127.5,5.5],[166,9],[187,20.5]],oRef),oLn('pass',3,[[152,24],[148,60]]),
     oLn('shot',4,[[148,60],[184,43]])],
    {1:'R2 leads the play. R1 trails on the other side of the ice.',2:'R2 is just inside the blue line for the offside call. R1 closes up.',3:'Entry is good: R2 goes deep to home base and R1 takes over the blue line.',4:'R2 has the net. R1 has the line and everything behind the play.'}],

  ['of-2faceoff','2 officials: end-zone face-off',5,'half',['Systems','2 officials','Face-offs'],
    'One official drops, the other covers the blue line from the far side.\nBack official starts about 10 feet off the boards and 5 feet inside the zone, to see the whole draw.\nAfter the drop, the official who dropped takes the goal line if play stays in.',
    [oR('R1',169,71),oPuck(169,71),oR('R2',130,10),oP('C',1,'A',166.2,64.5),oP('C',1,'B',171.8,64.5),oP('W',2,'A',164,47.5),oP('W',2,'B',171,47.5),oP('D',4,'A',148,58),oP('D',4,'B',182,56),oG()],
    [oLn('drop',1,[[169,71],[169,64.5]]),
     oLn('pass',2,[[169,64.5],[150,58.5]]),oLn('back',2,[[169,71],[172,78]],oRef,{delay:.8}),oLn('back',2,[[130,10],[123.2,6]],oRef,{delay:.3}),
     oLn('carry',3,[[148,58],[142,40]],oBlu),oLn('skate',3,[[172,78],[182,73],[187,64.5]],oRef)],
    {1:'R1 drops. R2 is 10 ft off the boards and 5 ft inside the line.',2:'R1 pauses and backs out. R2 moves to just outside the blue line.',3:'Play stays in: R1 goes to the goal line. If it leaves, R1 follows it out.'}],

  ['of-2tagup','2 officials: delayed offside',6,'full',['Systems','2 officials','Offside'],
    'For the ages with tag-up: Youth 15-Only and up, Girls 16U and up, high school and adult (Rule 630(d)).\nThe official on the line raises an arm and lets it play. The partner keeps the center line covered.\nWhistle when an attacker who has not cleared goes for the puck. Then point to the face-off spot.\nThe one who blew it goes to the spot. The partner gets the puck, hands it over and hustles across.\nEverybody clears in time? Arm down, no washout, play on. The attackers decide each time.',
    [oR('R1',72,79),oR('R2',124,5.5),oP('F',1,'A',100,32),oPuck(102,32),oP('F',2,'A',131,58),oP('F',3,'A',98,52),oP('D',1,'B',150,40),oP('D',2,'B',146,58),oG()],
    [oLn('shot',1,[[102,32],[180,24]],'#111827',{speed:.7}),oLn('skate',1,[[124,5.5],[127.5,5.5]],oRef),oLn('skate',1,[[72,79],[98,79]],oRef),oLn('skate',1,[[150,40],[178,26]],oRed,{delay:.3}),
     oLn('skate',2,[[131,58],[160,42],[173,28]],oBlu,{snd:{1:'refTweet'}}),
     oLn('skate',3,[[127.5,5.5],[120,14]],oRef,{delay:1,aim:[120,20.5]}),oLn('skate',3,[[98,79],[140,60],[176,27]],oRef,{speed:1.6}),oLn('skate',3,[[173,28],[117.2,20.5]],oBlu,{delay:.4,speed:1.3}),oLn('skate',3,[[178,26],[140,24]],oRed,{delay:.4}),oLn('skate',3,[[146,58],[122.8,20.5]],oRed,{delay:.6}),
     oLn('carry',4,[[178,25],[150,9],[123,13.6]],oRef,{speed:1.5}),
     oLn('skate',5,[[123,13.6],[131,26],[128,50],[120,78]],oRef,{speed:1.7}),
     oLn('drop',6,[[120,14],[120,20.5]])],
    {1:'Blue 2 is in early and Blue 1 shoots it in. R2’s arm goes up. R1 comes up to the red line.',2:'Blue 2 has not cleared and goes after the puck: whistle, and R2 points straight to the spot.',3:'R2 goes to the dot nearest to where the puck was shot from. R1 gets the puck. Both watch the players.',4:'R1 brings it back and hands it over like a handshake.',5:'R1 hustles across and lines up straight across from the dot.',6:'Whistle, then R2 drops.'},
    [{after:1,q:'High school game. Blue 2 is over the line and the puck has been shot in. R2, what do you do?',opts:['Whistle right away','Arm up, let it play'],ans:1,why:'With tag-up the attackers get the chance to clear the zone (Rule 630(d)).',sig:'delayed'}]],

  ['of-2intent','2 officials: intentional offside',6,'full',['Systems','2 officials','Offside'],
    'An attacker with teammates in the zone puts the puck in just to get a whistle. No tag-up, and no gain.\nWhistle, then point all the way back to the end that team defends (Rule 630(c)).\nThe one who blew it skates backward to the dot there, watching the players.\nThe partner gets the puck, hands it over, then takes the far side, just inside the blue line.\nIf the player tried to keep it in or make a real play, it is an ordinary offside. Mix both and decide.',
    [oR('R1',78,79),oR('R2',124,5.5),oP('D',4,'A',108,34),oPuck(110,34),oP('F',2,'A',160,30),oP('F',3,'A',154,58),oP('D',1,'B',112,48),oP('D',2,'B',164,44),oG(),oP('G',1,'A',14.5,42.5)],
    [oLn('skate',1,[[112,48],[111,38]],oRed),oLn('skate',1,[[78,79],[98,79]],oRef),
     oLn('shot',2,[[110,34],[127.5,35.5]],'#111827',{speed:.8,snd:{1:'refTweet'}}),oLn('shot',3,[[127.5,35.5],[182,40]],'#111827',{speed:.8,snd:{0:'-',1:'-'}}),oLn('skate',2,[[124,5.5],[127,5.5]],oRef),
     oLn('back',3,[[127,5.5],[80,10],[31,14]],oRef,{speed:2,delay:1,aim:[31,20.5]}),oLn('skate',3,[[98,79],[140,60],[180,42]],oRef,{speed:1.6}),oLn('skate',3,[[160,30],[60,28],[28.2,20.5]],oBlu,{delay:.5,speed:1.5}),oLn('skate',3,[[111,38],[60,34],[33.8,20.5]],oRed,{delay:.8}),oLn('skate',3,[[108,34],[17,28]],oBlu,{delay:.6,speed:1.2}),oLn('skate',3,[[154,58],[28,37]],oBlu,{delay:.8,speed:1.5}),oLn('skate',3,[[164,44],[34.5,37]],oRed,{delay:.8,speed:1.5}),
     oLn('carry',4,[[182,40],[120,24],[34,13.6]],oRef,{speed:2}),
     oLn('skate',5,[[34,13.6],[44,30],[56,60],[70,75]],oRef,{speed:1.6}),
     oLn('drop',6,[[31,14],[31,20.5]])],
    {1:'The puck has come out. Two Blue players are still deep, and Red is closing in.',2:'Blue 4 has no play and shoots it in anyway. The moment it is over the line, R2 whistles and points to Blue’s end.',3:'R2 skates backward to the dot in Blue’s end. R1 gets the puck. Watch the players first.',4:'R1 brings the puck down the ice and hands it over.',5:'R1 goes to the far side: about 10 feet off the boards and 5 feet inside the blue line.',6:'Whistle, then R2 drops.'},
    [{after:2,q:'Blue 4 shot it in with two teammates deep and no play on it. Where is the face-off?',opts:['The nearest neutral zone dot','A dot in Blue’s end','Center ice'],ans:1,why:'On an intentional offside the face-off goes to an end zone dot of the team that did it (Rule 630(c)).',sig:'offside',stop:true}]],

  ['of-3rush','3 officials: following the rush',6,'full',['Systems','3 officials'],
    'One referee, two linesmen. USA Hockey’s preferred system.\nReferee follows the play and goes to home base on the goal line.\nFront linesman takes the line. Back linesman comes up to halfway between the blue and red lines.\nLinesmen work across from each other.',
    [oR('R',40,74),oL('L1',124,5.5),oL('L2',72,79.5),oP('F',1,'A',50,36),oPuck(52,36),oP('F',2,'A',46,58),oP('D',1,'B',118,36),oP('D',2,'B',118,54),oG()],
    [oLn('carry',1,[[50,36],[102,30]],oBlu),oLn('skate',1,[[46,58],[98,58]],oBlu),oLn('skate',1,[[40,74],[82,72]],oRef),oLn('skate',1,[[72,79.5],[92,79.5]],oLin),oLn('back',1,[[118,36],[138,34]],oRed),oLn('back',1,[[118,54],[138,52]],oRed),
     oLn('carry',2,[[102,30],[150,24]],oBlu),oLn('skate',2,[[98,58],[146,58]],oBlu,{delay:.8}),oLn('skate',2,[[124,5.5],[127.5,5.5]],oLin),oLn('skate',2,[[92,79.5],[112.5,79.5]],oLin),oLn('skate',2,[[82,72],[134,75]],oRef),oLn('back',2,[[138,34],[164,32]],oRed),oLn('back',2,[[138,52],[166,50]],oRed),
     oLn('back',3,[[127.5,5.5],[123.2,5.5]],oLin),oLn('skate',3,[[134,75],[166,76],[187,64.5]],oRef),oLn('pass',3,[[152,24],[148,58]]),
     oLn('shot',4,[[148,58],[184,43]])],
    {1:'The referee trails the play. L1 waits at the far blue line.',2:'L1 is just inside the line for the entry. L2 closes to halfway.',3:'Good entry: L1 backs out to just outside the line. The referee skates hard to home base.',4:'Referee has the net, L1 the line, L2 the next play out.'}],

  ['of-3faceoff','3 officials: end-zone face-off',5,'half',['Systems','3 officials','Face-offs'],
    'Referee: home base on the goal line, on the side away from the face-off.\nOne linesman drops. The other is diagonally across, just inside the blue line.\nThe linesman who dropped pauses, backs out to just outside the blue line, then gives the release signal.\nThe release: one motion out and diagonally down, with the arm closest to center ice. It says “I have the line.”\nThe partner holds the blue line until then, and backs into the neutral zone on the signal.',
    [oL('L1',169,71),oPuck(169,71),oL('L2',130,8),oR('R',187,20.5),oP('C',1,'A',166.2,64.5),oP('C',1,'B',171.8,64.5),oP('W',2,'A',164,47.5),oP('W',2,'B',171,47.5),oP('D',4,'A',148,58),oP('D',4,'B',182,56),oG()],
    [oLn('drop',1,[[169,71],[169,64.5]]),
     oLn('pass',2,[[169,64.5],[150,58.5]]),oLn('back',2,[[169,71],[162,78]],oLin,{delay:.8}),
     oLn('carry',3,[[148,58],[142,40]],oBlu),oLn('back',3,[[162,78],[123.2,79.5]],oLin,{speed:1.3}),
     oLn('back',4,[[130,8],[112.5,6]],oLin,{delay:1})],
    {1:'L1 drops, L2 watches the wingers, the referee is at home base.',2:'L1 pauses, reads the play and backs to the boards.',3:'L1 skates backward to just outside the blue line. L2 holds the line until then.',4:'L1 gives the release: one arm out and down toward center ice. L2 sees it and backs up to halfway.'}],

  ['of-4rush','4 officials: following the rush',6,'full',['Systems','4 officials'],
    'Two referees, two linesmen. USA Hockey allows it from 14U up.\nThe lead referee skates backward about 15 to 20 feet ahead of the play and goes deep.\nThe other referee follows the play and stops outside the blue line, on the other side.\nLinesmen work the same as with three officials. Stay out of their view of the line.',
    [oR('R1',30,66),oR('R2',92,20),oL('L1',124,5.5),oL('L2',72,79.5),oP('F',1,'A',50,38),oPuck(52,38),oP('F',2,'A',46,58),oP('D',1,'B',118,38),oP('D',2,'B',118,54),oG()],
    [oLn('carry',1,[[50,38],[102,34]],oBlu),oLn('skate',1,[[46,58],[98,58]],oBlu),oLn('skate',1,[[30,66],[80,68]],oRef),oLn('back',1,[[92,20],[134,17]],oRef),oLn('skate',1,[[72,79.5],[92,79.5]],oLin),oLn('back',1,[[118,38],[138,36]],oRed),oLn('back',1,[[118,54],[138,52]],oRed),
     oLn('carry',2,[[102,34],[150,28]],oBlu),oLn('skate',2,[[98,58],[146,58]],oBlu,{delay:.8}),oLn('back',2,[[134,17],[168,13]],oRef),oLn('skate',2,[[80,68],[112,66]],oRef),oLn('skate',2,[[124,5.5],[127.5,5.5]],oLin),oLn('skate',2,[[92,79.5],[112.5,79.5]],oLin),oLn('back',2,[[138,36],[164,34]],oRed),oLn('back',2,[[138,52],[166,50]],oRed),
     oLn('skate',3,[[168,13],[187,20.5]],oRef),oLn('skate',3,[[112,66],[118,63]],oRef),oLn('back',3,[[127.5,5.5],[123.2,5.5]],oLin),oLn('pass',3,[[152,28],[148,58]]),
     oLn('shot',4,[[148,58],[184,43]])],
    {1:'R2 leads, skating backward. R1 follows the play up the ice.',2:'R2 goes deep ahead of the play. L1 has the offside call.',3:'R2 is on the goal line. R1 stops outside the blue line on the other side.',4:'R2 watches the puck and the net. R1 watches everyone behind it.'}],

  ['of-4faceoff','4 officials: end-zone face-off',5,'half',['Systems','4 officials','Face-offs'],
    'Deep referee: goal line, on the side away from the face-off.\nSecond referee: same side as the face-off, just outside the blue line, clear of the linesman’s view.\nLinesmen: the same as with three officials, with the release signal at the blue line.',
    [oL('L1',169,71),oPuck(169,71),oL('L2',130,8),oR('R1',187,20.5),oR('R2',119,66),oP('C',1,'A',166.2,64.5),oP('C',1,'B',171.8,64.5),oP('W',2,'A',164,47.5),oP('W',2,'B',171,47.5),oP('D',4,'A',148,58),oP('D',4,'B',182,56),oG()],
    [oLn('drop',1,[[169,71],[169,64.5]]),
     oLn('pass',2,[[169,64.5],[150,58.5]]),oLn('back',2,[[169,71],[162,78]],oLin,{delay:.8}),
     oLn('carry',3,[[148,58],[142,40]],oBlu),oLn('back',3,[[162,78],[123.2,79.5]],oLin,{speed:1.3}),oLn('back',3,[[119,66],[116,58]],oRef),
     oLn('back',4,[[130,8],[112.5,6]],oLin,{delay:1})],
    {1:'R1 deep, R2 outside the line on the face-off side, L2 across at the blue line.',2:'L1 pauses, reads the play and backs to the boards.',3:'L1 takes the blue line. R2 slides over to stay out of the way.',4:'L1 gives the release: one arm out and down toward center ice. L2 sees it and backs up to halfway.'}]
];

/* ---- Call-trainer scenarios: short, no hints in the name, and they stop at the call ---- */
const icO=(...x)=>[oL('L1',127,5.5),oL('L2',76,79.5),oG(),...x], icS=(pts,step=2,speed=.5)=>oLn('shot',step,pts,'#111827',{speed});
const icL=(step=2)=>[oLn('skate',step,[[127,5.5],[160,7]],oLin,{delay:.3}),oLn('skate',step,[[76,79.5],[118,79.5]],oLin,{delay:.2})];
const pk4=[oP('F',2,'A',70,60),oP('D',3,'A',34,34),oP('D',4,'A',36,56)], pp5=[oP('F',1,'B',54,38),oP('F',2,'B',62,64),oP('F',3,'B',44,46),oP('D',4,'B',88,28),oP('D',5,'B',90,58)];
const OFC_NOTE='Press Play. It stops when it is time to make the call.';
const ic=(n,view,objs,lines,q,ans,why)=>['oc-ic'+n,'Icing call '+n,2,view,['Icing','Make the call'],OFC_NOTE,objs,lines,{},[{after:Math.max(...lines.map(l=>l.step)),q,opts:OFC_ICE,ans,why,sig:ans?'washout':'icing',stop:!ans}]];
const of=(n,objs,lines,q,ans,why,opts=OFC_OFF,more=[])=>['oc-of'+n,'Offside call '+n,2,'half',['Offside','Make the call'],OFC_NOTE,[oL('L1',127,5.5),oL('L2',110,79.5),oG(),...objs],lines,{},[{after:Math.max(...lines.map(l=>l.step)),q,opts,ans,why,sig:ans?'washout':'delayed',stop:!ans},...more]];
const OFC_TAG=['Whistle: offside','Arm down: play on'];
const OFC_SCEN=[
  ic(1,'full',icO(oP('D',1,'A',78,30),oPuck(80,30),oP('F',1,'B',90,38),oP('D',1,'B',112,56),oP('D',2,'B',106,24)),
    [oLn('carry',1,[[78,30],[94,28]],oBlu),oLn('skate',1,[[90,38],[98,34]],oRed),icS([[96,28],[193,66]]),...icL(),oLn('skate',2,[[112,56],[142,50]],oRed,{delay:.5}),oLn('skate',2,[[106,24],[136,24]],oRed,{delay:.5})],
    'Released just before the red line. Nobody is near it.',0,'The puck was still on Blue’s half when it was last touched, and it went over the goal line untouched (Rule 624(a)).'),
  ic(2,'full',icO(oP('D',1,'A',78,54),oPuck(80,54),oP('F',1,'B',90,46),oP('D',1,'B',114,30),oP('D',2,'B',112,62)),
    [oLn('carry',1,[[78,54],[102,58]],oBlu),oLn('skate',1,[[90,46],[104,51]],oRed),icS([[104,58.5],[193,66]]),...icL(),oLn('skate',2,[[112,62],[142,60]],oRed,{delay:.6}),oLn('skate',2,[[114,30],[140,34]],oRed,{delay:.6})],
    'Blue carries it, then dumps it in. Nobody is near it.',1,'Blue had gained the red line before the puck left the stick. The rule looks at the point of last contact, and that was past center (Rule 624, Note).'),
  ic(3,'full',icO(oP('D',1,'A',40,30),oPuck(42,30),oP('F',1,'B',56,40),oP('D',1,'B',134,40),oP('D',2,'B',112,60)),
    [oLn('carry',1,[[40,30],[58,28]],oBlu),oLn('skate',1,[[56,40],[62,34]],oRed),icS([[60,28],[150,22]]),...icL(),oLn('skate',2,[[134,40],[150,25]],oRed,{delay:.6}),icS([[150,22],[193,30]],3,.6)],
    'Red’s defender reaches and gets a stick on it. It still goes in deep.',1,'It touched a Red player before the goal line, so the icing is off (Rule 624(b.4)).'),
  ic(4,'full',icO(oP('D',1,'A',40,56),oPuck(42,56),oP('F',1,'B',56,46),oP('D',1,'B',134,58),oP('D',2,'B',112,30)),
    [oLn('carry',1,[[40,56],[58,58]],oBlu),oLn('skate',1,[[56,46],[62,52]],oRed),icS([[60,58],[193,68]]),...icL(),oLn('skate',2,[[134,58],[166,63],[179,64]],oRed)],
    'Red’s defender skates beside it and lets it slide over the line.',1,'No touch is needed. A Red skater had the chance to play it and did not (Rule 624(b.5)).'),
  ic(5,'full',[oL('L1',127,5.5),oL('L2',31,71),oG(),oPuck(31,71),oP('C',1,'A',28.2,64.5),oP('C',1,'B',33.8,64.5),oP('W',2,'A',28,47.5),oP('W',2,'B',34,47.5),oP('D',4,'B',66,58)],
    [oLn('drop',1,[[31,71],[31,64.5]]),icS([[31,64.5],[194,58]],2,.7),oLn('skate',2,[[127,5.5],[160,7]],oLin,{delay:.3}),oLn('back',2,[[31,71],[40,78]],oLin)],
    'Straight off the draw in Blue’s end, it goes the length of the ice.',1,'A puck that goes the length of the ice straight from a player taking the face-off is not icing (Rule 624(b.3)).'),
  ic(6,'full',icO(oP('D',1,'A',40,40),oPuck(42,40),oP('F',1,'B',56,50),oP('D',1,'B',108,30),oP('D',2,'B',106,58)),
    [oLn('carry',1,[[40,40],[58,44]],oBlu),oLn('skate',1,[[56,50],[62,48]],oRed),icS([[60,44],[193,54]]),...icL(),oLn('skate',2,[[185.5,42.5],[182,47]],oRed,{delay:1.5}),oLn('skate',2,[[106,58],[140,54]],oRed,{delay:.5})],
    'Red’s goalie steps out, could reach it, and leaves it alone.',0,'The “could have played it” exception leaves out the goalkeeper. No touch, no skater close: icing (Rule 624(b.5)).'),
  ic(7,'full',icO(oP('F',1,'A',42,28),oPuck(44,28),...pk4,...pp5),
    [oLn('carry',1,[[42,28],[56,24]],oBlu),icS([[58,24],[193,18]]),...icL(),oLn('skate',2,[[88,28],[128,26]],oRed,{delay:.4})],
    '12U game. Blue is short-handed, 4 skaters against 5.',0,'Being short-handed does not cancel icing at 12U. Only '+TAGUP+' may ice it while short-handed (Rule 624(b.1)).'),
  ic(8,'full',icO(oP('F',1,'A',42,28),oPuck(44,28),...pk4,...pp5),
    [oLn('carry',1,[[42,28],[56,24]],oBlu),icS([[58,24],[193,18]]),...icL(),oLn('skate',2,[[88,28],[128,26]],oRed,{delay:.4})],
    'High school game. Blue is short-handed, 4 skaters against 5.',1,TAGUP+' may ice the puck while short-handed (Rule 624(b.1), changed for 2025-29).'),

  of(1,[oP('F',1,'A',104,30),oPuck(106,30),oP('F',2,'A',102,60)],
    [oLn('carry',1,[[104,30],[142,28]],oBlu),oLn('skate',1,[[102,60],[138,62]],oBlu,{delay:.35})],
    'Blue 1 carries it in. Did Blue 2 go too early?',1,'Blue 2 was still behind the line when the whole puck had crossed it (Rule 630(a)).'),
  of(2,[oP('F',1,'A',104,52),oPuck(106,52),oP('F',2,'A',106,24)],
    [oLn('carry',1,[[104,52],[142,56]],oBlu),oLn('skate',1,[[106,24],[142,24]],oBlu)],
    'Blue 1 carries it in. Did Blue 2 go too early?',0,'Blue 2 had both skates over the line before the puck got there. It was carried in, so the face-off is at the nearest neutral zone spot (Rule 630(c)).'),
  of(3,[oP('F',1,'A',106,25),oPuck(108,25),oP('F',2,'A',124.5,62)],
    [oLn('pass',1,[[108,25],[146,58]]),oLn('skate',1,[[124.5,62],[146,58]],oBlu)],
    'A long diagonal pass to Blue 2 at the line.',0,'Blue 2 was in the zone before the puck crossed the line (Rule 630(a)).',OFC_OFF,
    [{after:1,q:'Where is the face-off?',opts:['Nearest spot to where the pass started','Dot beside the blue line, every time','In Blue’s own end, every time'],ans:0,why:'Carried in: nearest neutral zone spot. Passed or shot in: the last-play spot nearest to where the pass came from, so a pass from behind Blue’s own blue line goes back to Blue’s end. An intentional offside always does (Rule 630(c)).'}]),
  of(4,[oP('F',1,'A',106,32),oPuck(108,32),oP('F',2,'A',130,60)],
    [oLn('shot',1,[[108,32],[194,24]],'#111827',{speed:.6}),oLn('skate',1,[[106,32],[120,33]],oBlu),oLn('skate',2,[[130,60],[125,60]],oBlu,{end:'stop',stop:true})],
    'High school game. Blue 2 was in early, then came back and touched the blue line. Nobody else is in.',1,TAGUP+' have the delayed offside. Every attacker was clear at the same moment, so the arm comes down and they can go back in (Rule 630(d)).',OFC_TAG),
  of(5,[oP('F',1,'A',106,32),oPuck(108,32),oP('F',2,'A',130,60),oP('D',1,'B',170,36)],
    [oLn('shot',1,[[108,32],[194,24]],'#111827',{speed:.6}),oLn('skate',1,[[106,32],[120,33]],oBlu),oLn('skate',1,[[170,36],[189,25]],oRed),oLn('skate',2,[[130,60],[160,44],[182,29]],oBlu)],
    'High school game. Blue 2 was in early and goes after the puck carrier.',0,'The delay ends when an attacker who has not cleared the zone touches the puck, goes for it or pressures the puck carrier (Rule 630(d)).',OFC_TAG),
  of(6,[oP('F',1,'A',106,52),oPuck(108,52),oP('F',2,'A',130,26)],
    [oLn('shot',1,[[108,52],[194,60]],'#111827',{speed:.6}),oLn('skate',1,[[106,52],[120,52]],oBlu),oLn('skate',1,[[130,26],[125,26]],oBlu,{delay:1})],
    '12U game. Blue 2 was in early, then turns back to the blue line.',0,'There is no tag-up at 12U. The offside happens when the puck goes in, so blow it right away (Rule 630(c); 630(d) starts at Youth 15-Only and Girls 16U).',OFC_TAG),
  of(7,[oP('F',1,'A',105,40),oPuck(102.5,40),oP('F',2,'A',102,62)],
    [oLn('back',1,[[105,40],[143,40]],oBlu,{speed:2}),oLn('pass',1,[[102.5,40],[140.5,40]],'#111827',{speed:.4}),oLn('skate',1,[[102,62],[122,62]],oBlu,{delay:.3})],
    'Blue 1 turns backward with the puck on the stick and crosses the line first.',1,'A player who has control of the puck before the line may go in ahead of it (Rule 630(b)).'),
  of(8,[oP('D',1,'B',112,40),oPuck(114,40),oP('D',2,'B',158,28),oP('F',2,'A',144,54),oP('F',1,'A',100,44)],
    [oLn('pass',1,[[114,40],[156,28]],'#111827',{speed:.7}),oLn('skate',1,[[100,44],[110,42]],oBlu)],
    'Red passes it back into Red’s own end. Blue 2 is standing in there.',1,'Red put it back into its own zone, so offside is waived (Rule 630(b)).')
];

const OF_2011='\nThese spots come from USA Hockey’s 2011 four-official manual, the newest there is. Check them with your supervisor.';
// Every icing play has both referees (four officials), so the play after the whistle can show everyone moving, and the
// question gives nothing away.
const ofRefs=(id,objs)=>!(id.startsWith('oc-ic')||id==='oc-of22')||objs.some(o=>o.type==='ref')?objs:[...objs,...(objs.some(o=>o.tag==='L2'&&o.x<40)?[oR('R1',13,20.5),oR('R2',81,64)]:[oR('R1',150,75),oR('R2',28,11)])];
const ofEntry=([id,name,min,view,tags,notes,objs,lines,caps,calls])=>{ objs=ofRefs(id,objs); if(tags.includes('4 officials')) notes+=OF_2011; const d=newDrill(name); Object.assign(d,{minutes:min,view,notes,objects:objs.map(o=>({...o})),lines,captions:caps||{}}); if(calls){ const sh=(OF_SHOWN[id]||OF_SHOWN5[id]); d.calls=calls.map((c,i)=>sh&&!i?{...c,...(sh[0]?{show:sh[0]}:{}),...(/^(off|tag)$/.test(sh[0])?{sig:'offside'}:{}),...(sh[1]?{spot:sh[1]}:{})}:c); if(OF_ACTS[id]) d.calls[0]={...d.calls[0],act:OF_ACTS[id]}; } return {id,tags:[...tags,ofLevel(id)],starter:true,drill:normDrill(d)}; };
export const OFFICIAL_DRILLS=[...OF_PACK,...OF_ICE,...OF_MAN,...OF_SYSTEMS].map(ofEntry);
export const CALL_DRILLS=[...OFC_SCEN,...OF_CALLS,...OF_CALLS4,...OF_CALLS5,...OF_CALLS6,...OF_CALLS7].map(ofEntry);
const ofcTrain=(id,name,k)=>{ const drills=[...OFC_SCEN,...OF_CALLS,...OF_CALLS4,...OF_CALLS5,...OF_CALLS6,...OF_CALLS7].map(r=>r[0]).filter(x=>x.startsWith(k)); return {id,name,note:drills.length+' plays, shuffled and scored',train:true,drills}; };
// Ready-made plans. train marks a call-trainer plan (shuffled, scored).
export const OFFICIAL_PLANS=[
  {id:'ofClinic',name:'Officials clinic',note:'All eight stations: warm-up to penalties',drills:['of-warmup','of-goalline','of-offside','of-faceoff','of-icing','of-noicing','of-3rush','of-penalty']},
  {id:'ofIce',name:'Skating and teamwork',note:OF_ICE_IDS.length+' drills: stops, turns, hand-offs, line changes, face-off ejections',drills:OF_ICE_IDS},
  ...[2,3,4].map(n=>({id:'ofSys'+n,name:`Working with ${n} officials`,note:OF_SYS_IDS(n).length+' drills: face-offs, rush, offside, icing, penalties, goals',drills:OF_SYS_IDS(n)})),
  ...OF_MAN_PLANS,
  ofcTrain('ofIcing','Make the call: icing','oc-ic'),
  ofcTrain('ofOffside','Make the call: offside','oc-of'),
  ...[...OF_CALL_PLANS,...OF_CALL_PLANS4,...OF_CALL_PLANS5,...OF_CALL_PLANS6,...OF_CALL_PLANS7].map(p=>ofcTrain(...p)),
  // Every play a manual covers, from all the subjects.
  ...['Basic','Intermediate'].map(m=>{ const drills=CALL_DRILLS.filter(e=>e.tags.includes(m+' manual')).map(e=>e.id); return {id:`of${m}Calls`,name:`Make the call: ${m} manual`,note:drills.length+' plays, shuffled and scored',train:true,drills}; })];
