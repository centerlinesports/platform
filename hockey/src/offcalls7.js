// 🦓 Hockey Officiating: make-the-call plays, seventh batch: a player is hurt, a goal goes in and somebody may leave the
// penalty bench, and who gets the goal and the assists. Written like offcalls.js.
//
// Rules 206, 402, 403, 409 and 617 with their casebook situations, and the injured player, penalty and goal chapters of USA
// Hockey's Basic and Intermediate Officials Manuals (2025). In the penalty plays the text on the ice is the penalty clock.
import { oG, oL, oP, oPuck, oR, oTxt } from './offkit.js';
import { occ, occA, occB, occC, occL, occN, occP, occR, occS } from './offcalls.js';

const HU=occ('hu','Injured player',['Injured player','Safety'],[
  ['full',[...occL(),oP('F',2,'A',44,12),oP('D',4,'A',26,52),oP('D',5,'A',32,34),oP('F',1,'B',62,46),oPuck(60,46),oP('F',3,'B',58,16)],
    [occA(1,[[44,12],[38,3.5]]),occC(1,[[62,46],[48,60]],'B'),occP(2,[[46,60],[57,20]]),occA(2,[[32,34],[40,32]])],
    'Blue 2 falls at the boards and is slow to get up. It is clearly not serious. Red is attacking. When do you stop play?',['When Blue gets the puck','Right now','Only when the puck is frozen'],0,'Red may not lose a chance because of a small knock. Stop it once Blue has the puck and is not about to score (Rule 206(a), casebook 206 situation 1). Any doubt at all: stop now.'],
  ['full',[...occN(),oP('F',2,'A',112,64),oP('F',1,'A',92,36),oP('D',4,'A',62,44),oP('F',1,'B',116,30),oPuck(114,30),oP('D',4,'B',136,56)],
    [occA(1,[[112,64],[130,81.5]],{speed:1.4}),occB(1,[[136,56],[134,71]]),occC(2,[[116,30],[90,22]],'B'),occA(2,[[62,44],[60,34]])],
    'Blue 2 goes head first into the boards and lies still. Red has the puck and is going the other way. What do you do?',['Whistle right away','Wait until Blue has the puck','Wait for Red’s shot'],0,'A serious injury, or one that might be, stops play at once, no matter who has the puck (Rule 206(a)). Any official may blow it. Do not touch or move the player.'],
  ['full',[...occR(),oP('F',2,'A',158,24),oP('F',1,'A',150,56),oPuck(152,56),oP('F',3,'A',134,40),oP('D',4,'B',166,50),oP('D',5,'B',170,28)],
    [occS(1,[[152,56],[158.6,25]]),occA(2,[[158,24],[155,20]]),occA(2,[[134,40],[152,34]]),occB(2,[[166,50],[164,40]])],
    'A shot hits Blue 2, who goes down, and you stop play. Now Blue 2 is up, feels fine, and wants to take the face-off. May they?',['No, off until the face-off is done','Yes, if they feel fine','No, off for two minutes'],0,'Once play is stopped for a skater, that skater leaves the ice until the next face-off is done, even if it was nothing (Rule 206(a), casebook 206 situation 2). Refusing is a bench minor for delay of game.'],
  ['full',[...occR(),oP('F',1,'A',142,60),oPuck(144,60),oP('F',2,'A',150,30),oP('D',4,'B',160,56),oP('F',3,'B',148,36)],
    [occB(1,[[148,36],[136,24]]),occC(1,[[142,60],[154,68]]),occB(2,[[136,24],[130,22]]),occA(2,[[150,30],[164,36]])],
    'Red 3 is on their feet, but you see blood running down their face. Blue has the puck in Red’s end. What now?',['Whistle right away','Wait until Red has the puck','Play on, Red 3 can skate off'],0,'A player who is clearly bleeding stops play at once. They stay off until the bleeding has stopped, the cut is covered and bloody gear is cleaned or changed (Rule 206(c)).']]);

const peC=t=>oTxt(t,45,42.5,4.4);
const PE=occ('pe','Which penalty ends?',['Penalties','Which penalty ends?'],[
  ['full',[...occR(),peC('Red 5: 1:10 left'),oP('F',1,'A',150,60),oPuck(152,60),oP('F',2,'A',168,30),oP('F',3,'A',176,46),oP('D',4,'B',174,52),oP('D',6,'B',172,36),oP('F',7,'B',156,50)],
    [occP(1,[[152,60],[169,31]]),occB(1,[[156,50],[160,44]]),occS(2,[[170,30],[190.5,41]])],
    'Red 5 is serving a minor with 1:10 left. Blue scores. Who leaves the penalty bench?',['Red 5','Nobody'],0,'Red had fewer players on the ice because of a minor, so the goal ends it (Rule 402(c)).'],
  ['full',[...occR(),peC('Red 5: 0:40   Red 8: 1:30'),oP('F',1,'A',140,30),oPuck(142,30),oP('F',2,'A',164,58),oP('F',3,'A',178,38),oP('D',4,'B',176,48),oP('D',6,'B',166,36),oP('F',7,'B',152,44)],
    [occC(1,[[140,30],[152,26]]),occB(1,[[152,44],[156,32]]),occP(2,[[154,26],[165,57]]),occS(3,[[166,58],[190.5,43.5]])],
    'Red 5 has 0:40 left and Red 8 has 1:30 left, both minors. Red has three skaters, Blue has five. Blue scores. Who comes out?',['Red 5','Red 8','Both','Nobody'],0,'One goal ends one minor: the first one still being served (Rule 402(c)). Red 8 stays, so Red now has four skaters.'],
  ['full',[...occR(),peC('Red 5: 1:20 left'),oP('F',1,'A',156,64),oPuck(158,64),oP('F',2,'A',170,28),oP('F',3,'A',178,46),oP('D',4,'B',164,58),oP('D',6,'B',176,36),oP('F',7,'B',152,40)],
    [occB(1,[[164,58],[160,61]]),occP(2,[[158,64],[171,29]]),occS(3,[[172,28],[190.5,41]])],
    'Red 5 is serving a minor. The arm goes up for another minor, on Red 4. Blue scores before the whistle. What happens?',['Red 5 comes out, Red 4 goes in','Red 4’s is washed out, Red 5 stays','Both are washed out','Both are served in full'],0,'Red was already short-handed, so the goal ends the minor being served and Red 4 still goes in for two (Rule 409(b), casebook 402 situation 13). At even strength, the new minor would be washed out instead.'],
  ['full',[...occR(),peC('Red 5, major: 3:15'),oP('F',1,'A',150,24),oPuck(152,24),oP('F',2,'A',160,56),oP('F',3,'A',180,48),oP('D',4,'B',178,40),oP('D',6,'B',166,48),oP('F',7,'B',150,40)],
    [occP(1,[[152,24],[161,55]]),occB(1,[[166,48],[165,52]]),occS(2,[[162,56],[190.5,44]])],
    'Red 5 is serving a five-minute major with 3:15 left. Blue scores. Who leaves the penalty bench?',['Nobody','Red 5','Red 5, after the next whistle'],0,'A goal never ends a major. Red 5 serves all of it, however many Blue scores (Rules 402(c) and 403).'],
  ['full',[...occR(),peC('Red 5, double minor: 3:10'),oP('F',1,'A',138,58),oPuck(140,58),oP('F',2,'A',162,64),oP('F',3,'A',172,34),oP('D',4,'B',170,56),oP('D',6,'B',178,38),oP('F',7,'B',150,48)],
    [occP(1,[[140,58],[163,63]]),occB(1,[[170,56],[168,60]]),occP(2,[[164,64],[173,35]]),occS(3,[[174,34],[190.5,41.5]])],
    'Red 5 has a double minor, 3:10 left of the four minutes. Blue scores. How long does Red 5 have now?',['2:00','1:10','3:10','Red 5 comes out'],0,'A double minor is two minors, one after the other. The goal ends the first one, and the second starts at 2:00 (casebook 402 situation 6).'],
  ['full',[...occR(),peC('Blue 5: 1:00 left'),oP('F',1,'A',116,36),oPuck(118,36),oP('F',2,'A',120,58),oP('D',4,'B',146,52),oP('F',7,'B',112,26)],
    [occC(1,[[116,36],[152,34]]),occB(1,[[146,52],[168,44]]),occB(1,[[112,26],[146,28]]),occS(2,[[154,34],[190.5,41]])],
    'Blue 5 is in the penalty bench, so Blue is short-handed. Blue scores anyway. Does Blue 5 come out?',['No, the penalty goes on','Yes, a goal ends a minor'],0,'A goal only ends a penalty of the team that was scored on, and only when that team is short-handed (Rule 402(c)). Blue scored, so nothing changes.']]);

const GA=occ('ga','Goal and assists',['Goals','Goal and assists'],[
  ['zone',[...occR(),oP('F',1,'A',160,64),oPuck(160,66),oP('D',4,'A',134,30),oP('F',2,'A',176,46),oP('D',5,'B',172,50)],
    [occP(1,[[160,66],[136,31]]),occS(2,[[136,30],[176.5,44.5]],{speed:.8}),occS(3,[[176.5,44.5],[190.5,40]])],
    'Blue 1 passes to Blue 4 at the point. The shot goes in off Blue 2’s shin pad. Who gets the goal?',['Blue 2, assists to Blue 4 and Blue 1','Blue 4, assist to Blue 1','Blue 4, assists to Blue 2 and Blue 1'],0,'The last Blue player the puck touched gets the goal, even off a shin pad, as long as it was not kicked or steered in (Rule 617(a) and (b.3)).'],
  ['full',[...occR(),oP('D',5,'A',122,64),oPuck(124,64),oP('F',3,'A',136,28),oP('F',2,'A',160,62),oP('F',1,'A',174,34),oP('D',4,'B',168,46),oP('D',5,'B',150,46)],
    [occP(1,[[124,64],[137,29]]),occP(2,[[138,28],[161,61]]),occP(3,[[162,62],[175,35]]),occS(4,[[176,34],[190.5,41.5]])],
    'Blue 5 to Blue 3, to Blue 2, to Blue 1, who scores. Red never had the puck. Who gets the assists?',['Blue 2 and Blue 3','Blue 2, Blue 3 and Blue 5','Only Blue 2','Blue 3 and Blue 5'],0,'Two assists at most, for the last two who had it before the scorer (Rule 617(a)). Say the goal first, then the assists: “One, from two and three.”'],
  ['zone',[...occR(),oP('F',1,'A',148,56),oPuck(150,56),oP('F',2,'A',162,26),oP('D',4,'B',164,46)],
    [occP(1,[[150,56],[163,27]]),occA(1,[[148,56],[170,56]],{delay:.2}),occP(2,[[164,26],[171,55]]),occB(2,[[164,46],[168,40]]),occS(3,[[172,56],[190.5,43.5]])],
    'Blue 1 passes to Blue 2, gets it right back, and scores. How do you report it?',['Goal Blue 1, assist Blue 2','Goal Blue 1, assists Blue 2 and Blue 1','Goal Blue 1, no assist'],0,'A player gets only one point for a goal, so Blue 1 can’t have an assist on their own goal (Rule 617(a)).'],
  ['zone',[...occR(),oP('F',2,'A',154,30),oPuck(156,30),oP('F',1,'A',172,52),oP('F',3,'A',146,60),oP('D',4,'B',174,38)],
    [occS(1,[[156,30],[184,41.5]]),occP(2,[[184,41.5],[174,51]]),occA(2,[[172,52],[173,52]]),occS(3,[[174,52],[190.5,44.5]])],
    'Blue 2 shoots. The goalkeeper stops it, the rebound comes to Blue 1, and Blue 1 scores. Does Blue 2 get an assist?',['Yes, one assist','No, the save ended the play','Yes, and that makes two'],0,'On a rebound, the player who took the first shot gets an assist (casebook 617 situation 3). It is the only one on that goal.']]);
export const OF_CALLS7=[...HU,...PE,...GA];
export const OF_CALL_PLANS7=[['ofHurt','Make the call: injured player','oc-hu'],['ofEnds','Make the call: which penalty ends?','oc-pe'],['ofCredit','Make the call: goal and assists','oc-ga']];
