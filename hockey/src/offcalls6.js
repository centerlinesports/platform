// 🦓 Hockey Officiating: make-the-call plays, sixth batch: the players at a face-off. Who lines up where, who puts the
// stick down first, and when a center is sent out. Written like offcalls.js.
//
// Rule 613, and the face-off chapters of USA Hockey's Intermediate and Advanced Officials Manuals (2025). All of them are at the
// dot at the bottom of Red's end. Linesman 1 drops the puck and faces the wingers on the far side; Linesman 2 watches those behind.
import { oG, oL, oLn, oP, oPuck, oR } from './offkit.js';
import { occ, occA, occB, occP } from './offcalls.js';

const faO=()=>[oR('R',187,20.5),oL('L1',169,71),oL('L2',130,8),oPuck(169,71),oG(),oP('C',1,'A',166.2,64.5),oP('C',1,'B',171.8,64.5),oP('W',2,'A',164,47.5),oP('W',2,'B',171,47.5),oP('W',3,'A',165,81.5),oP('W',3,'B',173,81.5),oP('D',4,'A',146,58),oP('D',5,'A',146,36),oP('D',4,'B',182,56),oP('D',5,'B',180,42)];
const FA=occ('fa','Face-off line-up',['Face-offs','Encroachment'],[
  ['half',faO(),[occA(1,[[165,81.5],[166.6,75]])],
    'Before the drop, Blue 3 slides into the circle behind Linesman 1. First time on this face-off. What happens?',['Blue’s center is out','Two minutes for Blue 3','Drop it anyway','Blue 3 is out'],0,'When a teammate comes in too early, the center pays for it (Rule 613(d)). Linesman 2 watches the players Linesman 1 can’t see, so Linesman 2 blows it.'],
  ['half',faO(),[occB(1,[[171,47.5],[170.4,53.5]])],
    'Red 2 steps over the hash mark right in front of Linesman 1. What does Linesman 1 do?',['Points toward Red’s end and sends Red’s center out','Sends Red 2 out','Waits for Linesman 2 to blow it','Calls a minor'],0,'In front is Linesman 1’s to see: point toward the end that team defends, then say it (Rule 613(d)). The officials manual has no whistle here, because play has not started.'],
  ['half',faO(),[occA(1,[[165,81.5],[166.6,75]])],
    'Blue’s center was just sent out of this face-off. Now Blue 3 is in the circle again. What happens?',['A minor on Blue 3 for delay of game','The new center is out too','A bench minor on Blue','A warning'],0,'The second violation by the same team on the same face-off is two minutes for delay of game. It goes to the player who did it (Rule 613(d)).'],
  ['half',faO(),[occA(1,[[166.2,64.5],[169.4,64]])],
    'Before the drop, Blue’s center drives a shoulder into Red’s center. What is it?',['A minor for interference','Blue’s center is out','Play on','A minor for roughing'],0,'A player taking the face-off may not touch the opponent’s body, with body or stick, until the draw is done (Rule 613(e)).','interference'],
  ['half',faO(),[occB(1,[[171.8,64.5],[173.6,67]])],
    'Red’s center stands turned sideways. You say “Square around,” then say it once more. Nothing changes. Now what?',['Send Red’s center out','Ask a third time','Drop the puck','A minor for delay of game'],0,'Told once and reminded once is enough. Any teammate on the ice takes the center’s place, and nobody gets a new five seconds (Rule 613(d)).'],
  ['half',faO(),[occA(1,[[163,66],[166.2,64.5]]),occB(1,[[176,66],[171.8,64.5]])],
    'Face-off in Red’s end. Whose stick goes down first?',['Blue’s, the attacking team','Red’s, the defending team','The visiting team’s'],0,'The attacking player goes first. At center ice it is the visiting team’s player (Rule 613(a)).'],
  ['half',faO(),[oLn('drop',1,[[169,71],[169,65.5]]),occP(2,[[169,65.5],[175,69]]),occB(2,[[182,56],[180,60]])],
    'You drop the puck. It lands on the shaft of Red’s stick and hops away. Neither center did anything wrong. What now?',['Stop play and drop it again, same centers','Play on','Send Red’s center out','Face-off outside the zone'],0,'It was not a fair drop, so play never really started. Do it again, with no time off the clock and nobody sent out (casebook 613 situation 4).'],
  ['half',faO(),[oLn('drop',1,[[169,71],[169,66.5]]),occP(2,[[169,66.5],[148,58]]),occA(2,[[146,58],[147,58]])],
    'Blue’s center knocks the puck out of the air, just before it lands. What now?',['Play on','Stop play and drop it again','Blue’s center is out','A minor for delay of game'],0,'The puck was dropped, and the center made a fair try to win it. Play goes on (casebook 613 situation 4).']]);
FA[5][7].forEach((l,i)=>{ const o=FA[5][6].find(o=>o.role==='C'&&o.team==='AB'[i]); [o.x,o.y]=[l.points[0].x,l.points[0].y]; });
export const OF_CALLS6=FA;
export const OF_CALL_PLANS6=[['ofAlign','Make the call: face-off line-up','oc-fa']];
