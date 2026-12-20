// Soccer's starter drill pack: original drills that ship with the app. They show in the drill
// library (📚, "Starter pack") and make up the drawn starter practices by age in ＋ New plan
// (samples.js). They are not saved in the coach's data, so a new app version can improve them;
// adding one to a plan makes the coach's own copy.
//
// Drawn with the language in plays.js: positions in metres from the right goal line ([dx, dy]:
// dx in front of the goal line, dy to the side, negative = top). A line's first point is always
// where its player stands, and tests/smoke.mjs checks that every line finds its player or ball.
import { normDrill } from '../../shared/planner/data.js';
import { SC_GRN, scDrill } from './plays.js';

const sdA=(r,n,dx,dy)=>['A',r,n,dx,dy], sdB=(r,n,dx,dy)=>['B',r,n,dx,dy], sdBall=(dx,dy)=>['ball',dx,dy], sdCone=(dx,dy)=>['cone',dx,dy], sdDisc=(dx,dy)=>['disc',dx,dy];
const SD_G=sdB('G',1,1,0);
// A square of marker discs: centre [dx, dy], half-size h (metres).
const sdBox=(dx,dy,h)=>[sdDisc(dx-h,dy-h),sdDisc(dx+h,dy-h),sdDisc(dx+h,dy+h),sdDisc(dx-h,dy+h)];

// [id, name, minutes, view, tags, notes, objects, lines]
const SD_PACK=[
  /* ---------- warm-up, dribbling and fun ---------- */
  ['sd-gates','Dribble through the gates',8,'half',['Warm-up','Dribbling','Fun','U8','U10'],
    'Pairs of cones make gates all over the area; every player has a ball.\nDribble through as many gates as you can in a minute. Count them!\nSmall touches with both feet, head up to find the next open gate.',
    [sdA('M',1,40,-14),sdBall(39.4,-13.4),sdA('M',2,40,10),sdBall(39.4,10.6),sdA('M',3,22,0),sdBall(21.4,.6),
     sdCone(32,-20),sdCone(32,-16),sdCone(28,4),sdCone(28,8),sdCone(16,-10),sdCone(16,-6),sdCone(14,16),sdCone(14,20),sdCone(44,-2),sdCone(44,2)],
    [[1,'carry','M1',[34,-15],[30,-18],[26,-14]],[1,'carry','M2',[33,8],[28,6],[22,8]],[1,'carry','M3',[18,-4],[16,-8],[12,-10]]]],

  ['sd-slalom','Cone slalom (both feet)',8,'half',['Warm-up','Dribbling','U8','U10','U12'],
    'A line of cones 2 m apart. Dribble in and out of them, then jog back with the ball.\nInside of the foot one way, outside of the foot back; then left foot only, right foot only.\nRace a partner on the next line once it gets easy.',
    [sdA('M',1,44,-12),sdBall(43.4,-11.4),sdA('M',2,46,-12),sdA('M',3,44,12),sdBall(43.4,12.6),sdA('M',4,46,12),
     ...[40,36,32,28,24].flatMap(x=>[sdCone(x,-12),sdCone(x,12)])],
    [[1,'carry','M1',[42,-14],[38,-10],[34,-14],[30,-10],[26,-14],[22,-12]],[1,'carry','M3',[42,10],[38,14],[34,10],[30,14],[26,10],[22,12]]]],

  ['sd-sharks','Sharks and minnows',7,'half',['Fun','Dribbling','Warm-up','U8','U10'],
    'Minnows each have a ball and dribble from one end line to the other. Sharks (no ball) try to kick it out of the area.\nLose your ball and you become a shark. Last minnow wins.\nKeep the ball close and look for space.',
    [sdA('M',1,44,-18),sdBall(43.4,-17.4),sdA('M',2,44,-6),sdBall(43.4,-5.4),sdA('M',3,44,6),sdBall(43.4,6.6),sdA('M',4,44,18),sdBall(43.4,18.6),
     sdB('M',1,30,-8),sdB('M',2,30,8),sdCone(46,-24),sdCone(46,24),sdCone(14,-24),sdCone(14,24)],
    [[1,'carry','M1',[32,-20],[16,-16]],[1,'carry','M2',[34,-2],[16,-8]],[1,'carry','M3',[34,2],[16,8]],[1,'carry','M4',[32,21],[16,17]],[1,'skate','xM1',[27,-4]],[1,'skate','xM2',[26,12]]]],

  ['sd-redlight','Red light, green light',6,'half',['Fun','Dribbling','Warm-up','U8'],
    'Everyone dribbles toward the coach. Green light: go. Yellow: slow. Red: stop the ball with the sole of the foot.\nAnyone whose ball is still rolling goes back to the start.\nAdd "turn!" (go back the other way) for older players.',
    [sdA('M',1,44,-15),sdBall(43.4,-14.4),sdA('M',2,44,-5),sdBall(43.4,-4.4),sdA('M',3,44,5),sdBall(43.4,5.6),sdA('M',4,44,15),sdBall(43.4,15.6),['coach',14,0],sdCone(46,-20),sdCone(46,20)],
    [[1,'carry','M1',[30,-14]],[1,'carry','M2',[29,-5]],[1,'carry','M3',[30,5]],[1,'carry','M4',[31,14]],[2,'carry','M1',[20,-13]],[2,'carry','M2',[19,-5]],[2,'carry','M3',[21,4]],[2,'carry','M4',[20,13]]]],

  ['sd-turns','Turns: drag-back, inside hook, Cruyff',8,'half',['Dribbling','Warm-up','U10','U12','U14'],
    'Dribble to the cone, turn with the move the coach calls, and dribble back.\nDrag-back (sole of the foot), inside hook, outside hook, then the Cruyff.\nSell it: look one way, go the other, and explode out of the turn.',
    [sdA('M',1,42,-12),sdBall(41.4,-11.4),sdA('M',2,42,0),sdBall(41.4,.6),sdA('M',3,42,12),sdBall(41.4,12.6),sdCone(28,-12),sdCone(28,0),sdCone(28,12),sdCone(44,-12),sdCone(44,0),sdCone(44,12)],
    [[1,'carry','M1',[29.5,-12]],[1,'carry','M2',[29.5,0]],[1,'carry','M3',[29.5,12]],[2,'carry','M1',[31,-14],[40,-12]],[2,'carry','M2',[31,2],[40,0]],[2,'carry','M3',[31,10],[40,12]]]],

  ['sd-1v1gate','1 v 1 to the end line',10,'half',['Dribbling','Defending','1v1','U10','U12','U14'],
    'The coach passes to the attacker, the defender closes him down. Score by dribbling across the end line between the cones.\nAttacker: attack at speed, use a move, then accelerate. Defender: get there fast, then slow down and stay side-on.\nSwitch roles every turn.',
    [sdA('M',1,44,-6),sdB('D',1,22,6),['coach',44,4],sdBall(43.4,3.4),sdCone(18,-12),sdCone(18,12),sdCone(46,-12),sdCone(46,12)],
    [[1,'pass','C1','M1'],[1,'skate','xD1',[34,0]],[2,'carry','M1',[38,-4],[33,-8]],[2,'back','xD1',[32,-4]],[3,'carry','M1',[26,-10],[18,-8]],[3,'skate','xD1',[24,-6]]]],

  /* ---------- passing and possession ---------- */
  ['sd-pairs','Partner passing (two-touch)',8,'half',['Warm-up','Passing','U8','U10','U12'],
    'Partners 10 m apart, one ball per pair.\nFirst touch out of your feet to the side, second touch pass back with the inside of the foot.\nLeft foot, right foot, then one-touch. Move the cones apart to 15 m for longer passes.',
    [sdA('M',1,40,-16),sdA('M',2,30,-16),sdA('M',3,40,0),sdA('M',4,30,0),sdA('M',5,40,16),sdA('M',6,30,16),sdBall(39.4,-15.4),sdBall(39.4,.6),sdBall(39.4,16.6)],
    [[1,'pass','M1','M2'],[1,'pass','M3','M4'],[1,'pass','M5','M6'],[2,'pass','M2','M1'],[2,'pass','M4','M3'],[2,'pass','M6','M5']]],

  ['sd-triangle','Passing triangle: pass and follow',10,'half',['Passing','Warm-up','U10','U12','U14'],
    'Three cones in a triangle, 12 m apart, with a line at each cone.\nPass to the next cone and follow your pass. Open your body to receive across you.\nTwo-touch, then one-touch; change direction every two minutes.',
    [sdA('M',1,40,-8),sdA('M',2,40,8),sdA('M',3,28,0),sdA('M',4,42,-10),sdBall(39.4,-7.4),sdCone(42,-8),sdCone(42,8),sdCone(26,0)],
    [[1,'pass','M1','M2'],[1,'skate','M1',[40.5,5]],[2,'pass','M2','M3'],[2,'skate','M2',[29.5,2]],[3,'pass','M3','M4'],[3,'skate','M3',[38,-6]],[3,'skate','M4',[40,-8]]]],

  ['sd-third','Third-man passing pattern',12,'half',['Passing','Combination','U12','U14','U16+'],
    'Four cones in a diamond. A passes into B, who lays it back to C; C plays the long pass to D.\nThe third man (C) is the one the defense doesn\'t see coming.\nRotate: everyone follows their own pass. Then add a passive defender in the middle.',
    [sdA('M',1,46,0),sdA('M',2,34,-8),sdA('M',3,38,8),sdA('M',4,22,0),sdBall(45.4,.6),sdCone(48,0),sdCone(34,-10),sdCone(38,10),sdCone(20,0)],
    [[1,'pass','M1','M2'],[1,'skate','M3',[37,4]],[2,'pass','M2','M3'],[3,'pass','M3','M4'],[3,'skate','M1',[35,-7]],[3,'skate','M2',[37,6]]]],

  ['sd-wallpass','Wall pass (one-two) and shoot',12,'zone',['Passing','Finishing','Combination','U10','U12','U14'],
    'A server plays as the "wall" at the top of the box. The player dribbles at a mannequin, plays the wall pass and runs past.\nThe server returns it first time into space; finish low across the keeper.\nAlternate sides; switch the server every few minutes.',
    [sdA('M',1,32,-8),sdBall(31.4,-7.4),sdA('M',2,34,-10),['A','F',1,20,0],['mannequin',24,-6],SD_G,['balls',35,-6]],
    [[1,'carry','M1',[26,-7]],[2,'pass','M1','F1'],[2,'skate','M1',[21,-9],[15,-6]],[3,'pass','F1','M1'],[4,'shot','M1','goal']]],

  ['sd-rondo41','Rondo 4 v 1',10,'half',['Rondos','Passing','Possession','Warm-up','U10','U12','U14'],
    'Four players on the outside of a 10 m square, one defender in the middle.\nKeep the ball with two touches (then one). Pass, move to give your teammate two options.\nIf the defender wins it, the player who lost it goes in.',
    [...sdBox(32,0,5),sdA('M',1,32,-5.5),sdA('M',2,37.5,0),sdA('M',3,32,5.5),sdA('M',4,26.5,0),sdB('M',1,32,0),sdBall(32.6,-4.9)],
    [[1,'pass','M1','M2'],[1,'skate','xM1',[34,-1]],[2,'pass','M2','M4'],[2,'skate','xM1',[30,1]],[3,'pass','M4','M3'],[3,'skate','xM1',[31,3]]]],

  ['sd-rondo52','Rondo 5 v 2 (split the defenders)',12,'half',['Rondos','Passing','Possession','Pressing','U12','U14','U16+'],
    'Five on the outside of a 12 m square, two defenders inside. Two-touch, then one-touch.\nA pass that splits the two defenders scores a point. Defenders press as a pair: one presses, one covers.\nWin it and the defender who has been in longest swaps with the player who lost it.',
    [...sdBox(32,0,6),sdA('M',1,32,-6.6),sdA('M',2,38.6,-2),sdA('M',3,36,6.6),sdA('M',4,27,6.6),sdA('M',5,25.4,-2),sdB('M',1,31,-2),sdB('M',2,33,2),sdBall(32.6,-6)],
    [[1,'pass','M1','M5'],[1,'skate','xM1',[28,-3]],[1,'skate','xM2',[30,0]],[2,'pass','M5','M3'],[2,'skate','xM2',[33,3]]]],

  ['sd-keepaway','4 v 4 + 2 keep-away',12,'half',['Possession','Passing','Small-sided games','U12','U14','U16+'],
    'Two teams of four in a 30 × 25 m area, plus two neutral players on the sidelines (M5 and M6) who always play for the team with the ball (6 v 4).\nTen passes in a row scores a point.\nSpread out wide, move after you pass, and help the player on the ball with an angle.',
    [sdCone(45,-13),sdCone(45,13),sdCone(15,-13),sdCone(15,13),sdA('M',1,40,-8),sdA('M',2,34,8),sdA('M',3,24,-6),sdA('M',4,20,6),sdA('M',5,30,-13.5),sdA('M',6,30,13.5),
     sdB('M',1,36,-3),sdB('M',2,30,3),sdB('M',3,26,-1),sdB('M',4,22,9),sdBall(39.4,-7.4)],
    [[1,'pass','M1','M5'],[1,'skate','xM1',[34,-9]],[2,'pass','M5','M3'],[2,'skate','M2',[28,10]],[2,'skate','xM3',[24,-3]],[3,'pass','M3','M2'],[3,'skate','M1',[33,-4]]]],

  ['sd-switch','Switch the field: four-goal game',14,'half',['Possession','Passing','Small-sided games','U12','U14','U16+'],
    'Two small goals on each end line, spread wide. 5 v 5 (or 6 v 6).\nScore in either goal you attack. When they crowd one side, switch it to the other.\nGood switches: two or three quick passes, or one long ball across.',
    [['mini',6,-22,180],['mini',6,22,180],['mini',48,-22],['mini',48,22],sdA('M',1,36,-16),sdA('M',2,34,2),sdA('M',3,24,-18),sdA('M',4,22,18),sdA('M',5,40,14),
     sdB('M',1,30,-14),sdB('M',2,26,-10),sdB('M',3,20,-14),sdB('M',4,28,4),sdB('M',5,16,6),sdBall(35.4,-15.4)],
    [[1,'pass','M1','M2'],[1,'skate','xM2',[28,-6]],[2,'pass','M2','M4'],[2,'skate','M4',[18,20]],[2,'skate','xM5',[14,14]],[3,'carry','M4',[11,21]],[4,'shot','M4',[6.3,22]]]],

  /* ---------- finishing and crossing ---------- */
  ['sd-layoff','Finishing: lay-off and shoot',12,'zone',['Finishing','Shooting','U10','U12','U14','U16+'],
    'A server at the top of the box. Pass in, the server lays it off to the side, shoot first time.\nPlant foot next to the ball, eyes on the ball, strike with the laces and land on your kicking foot.\nAim low to the corners: keepers hate low shots.',
    [sdA('M',1,26,-4),sdBall(25.4,-3.4),sdA('M',2,28,-6),['A','F',1,18,0],SD_G,['balls',29,-2]],
    [[1,'pass','M1','F1'],[1,'skate','M1',[22,-5]],[2,'pass','F1',[19,-4]],[2,'skate','M1',[19.6,-4.2]],[3,'shot','M1','goal']]],

  ['sd-turnshoot','Receive, turn and shoot',12,'zone',['Finishing','Shooting','U12','U14','U16+'],
    'The striker starts with his back to goal, a defender behind him. The coach plays it into his feet.\nCheck your shoulder, take the first touch away from the defender and turn.\nShoot within two touches of turning.',
    [['A','F',1,18,0],sdB('D',1,15,0.5),['coach',30,0],sdBall(29.4,.6),SD_G,['balls',31,3]],
    [[1,'pass','C1','F1'],[1,'skate','F1',[19,-1]],[2,'carry','F1',[17,-4],[14,-5]],[2,'skate','xD1',[14,-2]],[3,'shot','F1','goal']]],

  ['sd-crossing','Crossing and finishing',14,'half',['Crossing','Finishing','U12','U14','U16+'],
    'A wide player dribbles down the line and crosses. Two runners attack the goal: one near post, one far post.\nCross early or from the byline, low and hard, or lofted to the back post.\nRunners: start wide, arrive late, attack the ball.',
    [sdA('W',1,36,-28),sdBall(35.4,-27.4),sdA('F',1,30,-6),sdA('F',2,30,6),sdA('W',2,38,-30),SD_G,['balls',38,-26]],
    [[1,'carry','W1',[22,-29],[10,-28]],[1,'skate','F1',[18,-6]],[1,'skate','F2',[18,8]],[2,'pass','W1','F1'],[2,'skate','F1',[6,-3]],[2,'skate','F2',[8,5]],[3,'shot','F1','goal']]],

  ['sd-cutback','Cutback finishing',12,'zone',['Crossing','Finishing','U12','U14','U16+'],
    'The winger dribbles to the byline inside the box and pulls the ball back.\nOne runner goes to the near post (takes the defender), the other arrives at the penalty spot.\nShoot first time, side-foot, aim for the far corner.',
    [sdA('W',1,20,-24),sdBall(19.4,-23.4),sdA('F',1,22,-4),sdA('M',1,26,4),sdB('D',1,6,-2),SD_G],
    [[1,'carry','W1',[10,-20],[2,-15]],[1,'skate','F1',[4,-6]],[1,'skate','M1',[12,-2]],[1,'skate','xD1',[4,-4]],[2,'pass','W1','M1'],[3,'shot','M1','goal']]],

  /* ---------- defending and attacking small numbers ---------- */
  ['sd-1v1def','1 v 1 defending: close, slow, stay side-on',10,'half',['Defending','1v1','U10','U12','U14','U16+'],
    'The defender passes to the attacker and closes him down: sprint, then short steps as you get close.\nGet side-on and show him to the outside, away from goal. Be patient, tackle when the ball is too far from his foot.\nAttacker scores by dribbling the ball into the small goal.',
    [sdB('D',1,22,0),sdBall(22.6,-.8),sdA('M',1,40,0),['mini',16,0,180],sdCone(46,-10),sdCone(46,10),sdCone(16,-10),sdCone(16,10)],
    [[1,'pass','xD1','M1'],[1,'skate','xD1',[34,-1]],[2,'carry','M1',[36,5],[32,8]],[2,'back','xD1',[31,4]],[3,'carry','M1',[27,9]],[3,'skate','xD1',[27,7]]]],

  ['sd-2v1','2 v 1 to goal',12,'half',['Finishing','Transitions','U10','U12','U14'],
    'Two attackers against one defender and the keeper.\nThe ball carrier dribbles at the defender to make him commit, then passes to the free player.\nIf the defender doesn\'t come, keep dribbling and shoot.',
    [sdA('F',1,34,-10),sdBall(33.4,-9.4),sdA('F',2,34,10),sdB('D',1,20,0),SD_G,['coach',46,0]],
    [[1,'carry','F1',[26,-8],[21,-4]],[1,'skate','F2',[24,10],[16,7]],[1,'back','xD1',[15,-2],{stop:true}],[2,'pass','F1','F2'],[2,'skate','F1',[12,-6]],[3,'shot','F2','goal']]],

  ['sd-3v2','3 v 2 to goal, then 2 v 1 back',14,'half',['Transitions','Finishing','Defending','U12','U14','U16+'],
    'Three attack two defenders and the keeper. When the attack ends, the two defenders break out 2 v 1 against the attacker who shot.\nAttackers: spread wide and finish fast. Defenders: one presses, one covers.\nNo time to rest: transition both ways.',
    [sdA('M',1,40,0),sdBall(39.4,.6),sdA('W',1,38,-16),sdA('W',2,38,16),sdB('D',1,20,-5),sdB('D',2,20,5),SD_G,['mini',52,0]],
    [[1,'carry','M1',[28,0]],[1,'skate','W1',[22,-14]],[1,'skate','W2',[22,14]],[1,'skate','xD1',[23,-3]],[1,'back','xD2',[18,5]],[2,'pass','M1','W2'],[2,'skate','xD2',[16,9]],[3,'pass','W2','W1'],[3,'skate','W1',[12,-8]],[4,'shot','W1','goal']]],

  ['sd-press2','Press as a pair: pressure and cover',12,'half',['Pressing','Defending','U12','U14','U16+'],
    'Two defenders against three attackers in a 25 × 20 m area. Attackers score by dribbling over the end line.\nThe nearest defender presses the ball; the second covers behind him at an angle.\nWhen the ball moves, they swap jobs. Talk: "I\'ve got ball!", "Cover!"',
    [sdA('M',1,40,-9),sdA('M',2,40,9),sdA('M',3,44,0),sdBall(43.4,.6),sdB('D',1,30,-3),sdB('D',2,28,6),sdCone(46,-12),sdCone(46,12),sdCone(22,-12),sdCone(22,12)],
    [[1,'pass','M3','M2'],[1,'skate','xD2',[36,7]],[1,'skate','xD1',[32,2]],[2,'pass','M2','M1'],[2,'skate','xD1',[37,-7]],[2,'skate','xD2',[33,-2]]]],

  ['sd-transition','Win it, go: 4 v 4 counter game',14,'half',['Transitions','Pressing','Small-sided games','U12','U14','U16+'],
    'Two teams of four plus keepers on a 40 × 30 m field. When you win the ball you have 10 seconds to score (counter).\nWhen you lose it, the three nearest players press it straight away (counter-press).\nGoals from a counter or a quick regain count double.',
    [['goal',44,0,0],SD_G,sdA('G',1,43,0),sdA('M',1,26,-9),sdA('M',2,22,6),sdA('F',1,12,0),sdA('D',1,34,0),sdB('M',1,24,-4),sdB('M',2,18,9),sdB('D',1,10,-6),sdB('F',1,32,4),sdBall(24.6,-3.2)],
    [[1,'skate','M1',[24.5,-5]],[1,'skate','xM1',[25,-2]],[2,'pass','M1','F1'],[2,'skate','M2',[14,8]],[2,'skate','F1',[10,2]],[3,'shot','F1','goal']]],

  /* ---------- games ---------- */
  ['sd-3v3','3 v 3 (no goalkeepers)',12,'half',['Small-sided games','Fun','U8','U10'],
    'Three against three on a small field with two small goals. No goalkeepers, lots of touches.\nKick-ins or dribble-ins instead of throw-ins. Short games of 3 to 4 minutes, then rotate teams.\nLet them play: praise trying a move.',
    [['mini',14,0,180],['mini',44,0],sdA('M',1,34,-6),sdA('M',2,34,6),sdA('M',3,38,0),sdB('M',1,26,-5),sdB('M',2,26,5),sdB('M',3,20,0),sdBall(37.4,.6),
     sdCone(14,-12),sdCone(14,12),sdCone(44,-12),sdCone(44,12)],
    [[1,'pass','M3','M1'],[1,'skate','xM1',[30,-6]],[2,'carry','M1',[28,-9],[22,-6]],[2,'skate','M2',[22,4]],[3,'pass','M1','M2'],[4,'shot','M2',[14.6,.3]]]],

  ['sd-4v4','4 v 4 with goals',14,'half',['Small-sided games','U10','U12','U14','U16+'],
    'Four against four with goalkeepers on a 35 × 25 m field.\nThe most game-like practice there is: everyone attacks and defends.\nConditions to try: two-touch, or a goal only counts if everyone is past halfway.',
    [['goal',38,0,0],SD_G,sdA('G',1,37,0),sdA('D',1,30,-6),sdA('D',2,30,6),sdA('M',1,22,-8),sdA('F',1,14,4),sdB('D',1,10,-4),sdB('D',2,10,6),sdB('M',1,20,-2),sdB('F',1,26,5),sdBall(29.4,-5.4),
     sdCone(0,-13),sdCone(38,-13),sdCone(0,13),sdCone(38,13)],
    [[1,'pass','D1','M1'],[1,'skate','xM1',[21,-5]],[2,'carry','M1',[17,-10]],[2,'skate','F1',[10,0]],[3,'pass','M1','F1'],[4,'shot','F1','goal']]],

  ['sd-scrimmage','Scrimmage (half field)',20,'half',['Small-sided games','Half field','U10','U12','U14','U16+'],
    'Finish practice with a game on half a field: 7 v 7 or 8 v 8 with a goal at each end.\nUse the theme of the day: "score after an overlap", "win it back within 5 seconds".\nFreeze play only to show one coaching point, then let them play.',
    [['goal',52,0,0],SD_G,sdA('G',1,51,0),sdA('D',1,42,-14),sdA('D',2,43,0),sdA('D',3,42,14),sdA('M',1,30,-14),sdA('M',2,32,0),sdA('M',3,30,14),sdA('F',1,16,0),
     sdB('D',1,10,-12),sdB('D',2,9,0),sdB('D',3,10,12),sdB('M',1,22,-14),sdB('M',2,22,0),sdB('M',3,22,14),sdB('F',1,36,0),sdBall(42.6,.8)],
    [[1,'pass','D2','M2'],[1,'skate','F1',[18,-4]],[2,'pass','M2','F1'],[2,'skate','M3',[18,12]],[3,'pass','F1','M3'],[4,'shot','M3','goal']]],

  /* ---------- goalkeepers, set pieces, conditioning ---------- */
  ['sd-gkhands','Goalkeeper handling',10,'zone',['Goalkeepers','U10','U12','U14','U16+'],
    'A server 12 m out with a bag of balls. The keeper sets (feet shoulder-width, on the toes, hands ready) before every serve.\nCatch it at chest height (W-shape hands), scoop the low ones, then distribute: roll, throw or kick back.\nTen serves, then switch keepers.',
    [['A','G',1,1.5,0],['coach',13,0],sdBall(12.4,.6),['balls',14,3],sdCone(0,-3.66),sdCone(0,3.66)],
    [[1,'shot','C1','G1'],[2,'pass','G1',[11,-4]]]],

  ['sd-gkdive','Goalkeeper: set, shuffle and dive',10,'zone',['Goalkeepers','U12','U14','U16+'],
    'Two servers either side of the penalty spot. The keeper shuffles across the goal to set in front of each shot.\nLow dive: lead with the hands, land on the side, not the stomach.\nAlternate servers; get up and set quickly before the next shot.',
    [['A','G',1,1.5,0],['coach',12,-5,1],['coach',12,5,2],sdBall(11.4,-4.4),sdBall(11.4,5.6),['balls',14,0]],
    [[1,'skate','G1',[1.5,-2]],[2,'shot','C1',[.3,-3]],[3,'skate','G1',[1.5,2]],[4,'shot','C2',[.3,3]]]],

  ['sd-buildout','Build out from the keeper (4 + GK v 2)',12,'half',['Build-out','Passing','Possession','U10','U12','U14','U16+'],
    'Our goal is on the right in this drill. The keeper and four defenders play out against two pressing forwards.\nScore by passing to the coach on the halfway line (or dribbling across it).\nCenter backs split wide; full backs high and wide; the keeper is the spare player.',
    [['A','G',1,2,0],sdBall(2.6,.8),sdA('D',2,14,-16),sdA('D',3,14,16),sdA('D',1,24,-28),sdA('D',4,24,28),sdB('F',1,16,-5),sdB('F',2,16,5),['coach',50,0]],
    [[1,'pass','G1','D3'],[1,'skate','xF2',[15,11]],[2,'pass','D3','D4'],[2,'skate','xF1',[18,6]],[3,'carry','D4',[36,26]],[4,'pass','D4','C1']]],

  ['sd-corners','Corner kicks: near and far post runs',10,'zone',['Set pieces','Finishing','U12','U14','U16+'],
    'One taker, three runners and a keeper. Runners start at the edge of the box and attack their zone as the ball is struck.\nNear post: flick it on. Far post: head it back across goal. Edge of the box: the second ball.\nAdd defenders once the timing is right.',
    [['A','W',1,-.6,-34.6],sdBall(.4,-33.8),['A','F',1,15,-6],['A','D',1,16,0],['A','M',1,17,6],SD_G,['balls',-2,-31]],
    [[1,'skate','F1',[4,-4]],[1,'skate','D1',[7,2]],[1,'skate','M1',[14,4]],[2,'pass','W1','D1'],[3,'shot','D1','goal']]],

  ['sd-freekick','Free kicks over a wall',10,'zone',['Set pieces','Shooting','U12','U14','U16+'],
    'Mannequins (or cones) as a wall, 9 m from the ball. Players take turns from 20 to 25 m.\nStrike over the wall and down: approach from an angle, hit through the side of the ball, follow through.\nKeep score: corners count double.',
    [sdA('M',1,21.8,-7),sdBall(21,-6),['mannequin',12,-5.5],['mannequin',12.4,-4.2],['mannequin',12.8,-2.9],SD_G,['balls',24,-9]],
    [[1,'shot','M1','goal']]],

  ['sd-ladder','Speed ladder and sprint',8,'half',['Warm-up','Conditioning','U12','U14','U16+'],
    'Quick feet through the ladder (one foot in each, two feet in each, side steps), then sprint 15 m to the cone.\nStay on the balls of the feet, arms working.\nWalk back; 6 to 8 rounds.',
    [['ladder',40,-10],['ladder',40,10],sdA('M',1,48,-10),sdA('M',2,48,10),sdCone(22,-10),sdCone(22,10)],
    [[1,'skate','M1',[36,-10]],[1,'skate','M2',[36,10]],[2,'skate','M1',[23,-10]],[2,'skate','M2',[23,10]]]],
];

/* ================= starter drill pack ================= */
// Each entry is shaped like a library entry ({id, tags, drill}) so the library can list
// it beside the coach's own drills; starter:true marks it as built in.
export const STARTER_DRILLS=SD_PACK.map(([id,name,min,view,tags,notes,objs,lines])=>{
  const d=scDrill(name,view,objs,lines,id); Object.assign(d,{minutes:min,notes});
  return {id,tags,starter:true,drill:normDrill(d)}; });
