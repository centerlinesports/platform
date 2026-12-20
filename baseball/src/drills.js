// Baseball's starter drill pack: original drills that ship with the app. They show in the drill
// library (📚, "Starter pack") and make up the drawn starter practices by age in ＋ New plan
// (samples.js). They are not saved in the coach's data, so a new app version can improve them;
// adding one to a plan makes the coach's own copy.
//
// Drawn with the language in plays.js: positions in feet from home plate on a 90 ft diamond
// ([fx, fy]: fx toward first base, fy toward center field). A line's first point is always where
// its player stands, and tests/smoke.mjs checks that every line finds its player or ball.
import { normDrill } from '../../shared/planner/data.js';
import { bsDrill } from './plays.js';

const bdA=(r,n,fx,fy)=>['A',r,n,fx,fy], bdB=(r,n,fx,fy)=>['B',r,n,fx,fy], bdBall=(fx,fy)=>['ball',fx,fy], bdCone=(fx,fy)=>['cone',fx,fy];
const bdCo=(fx,fy,n=1)=>['coach',fx,fy,n];
// The nine in their usual spots (plays.js has the same), for drills that use the whole defense.
const BD_POS={P:[0,58],C:[0,-10],'1B':[58,82],'2B':[32,135],SS:[-32,135],'3B':[-58,82],LF:[-150,240],CF:[0,300],RF:[150,240]};
const bdDef=(skip=[],ch={})=>Object.entries({...BD_POS,...ch}).filter(([r])=>!skip.includes(r)).map(([r,p])=>bdA(r,0,p[0],p[1]));
// A coach hitting fungoes from in front of home plate, with a bucket and a few balls.
const BD_FUNGO=[bdCo(2,6),['balls',8,2],bdBall(4.5,8),bdBall(4.2,4.2),bdBall(0,9.5)];

// [id, name, minutes, view, tags, notes, objects, lines]
const BD_PACK=[
  ['bd-partner','Partner throwing (play catch)',10,'full',['Warm-up','Throwing','Catching','U8','U10','U12','U14','High school'],
    'Partners 45 to 60 feet apart (closer for the little ones), one ball per pair.\nStep to your target, glove side points, throw through your partner\'s chest. Catch with two hands.\nBack up a few steps every ten throws: finish with long toss for the older players.',
    [bdA('IF',1,-75,170),bdA('IF',2,-25,180),bdA('IF',3,25,180),bdA('IF',4,75,170),bdA('OF',1,-90,225),bdA('OF',2,-30,238),bdA('OF',3,30,238),bdA('OF',4,90,225),
      bdBall(-73,174),bdBall(-23,184),bdBall(27,184),bdBall(77,174)],
    [[1,'pass','IF1','OF1'],[1,'pass','IF2','OF2'],[1,'pass','IF3','OF3'],[1,'pass','IF4','OF4'],[2,'pass','OF1','IF1'],[2,'pass','OF2','IF2'],[2,'pass','OF3','IF3'],[2,'pass','OF4','IF4']]],

  ['bd-horn','Around the horn',8,'half',['Warm-up','Throwing','Catching','Infield','U10','U12','U14','High school'],
    'A player at each base and the catcher at home. Catch, turn to the glove side and throw to the next base.\nHome to first, first to second, second to third, third home. Then reverse it.\nA second player behind each base steps in after every round.',
    [bdA('C',0,0,-2),bdA('1B',0,61,66),bdA('2B',0,1.5,124.5),bdA('3B',0,-61,66),bdA('IF',1,68,58),bdA('IF',2,6,132),bdA('IF',3,-68,58),bdBall(0,1.5)],
    [[1,'pass','C','1B'],[2,'pass','1B','2B'],[3,'pass','2B','3B'],[4,'pass','3B','C']]],

  ['bd-fungo','Fungo ground balls: throw to first',12,'half',['Infield','Ground balls','Throwing','U10','U12','U14','High school'],
    'A line of infielders at shortstop. The coach hits a ground ball, the fielder fields it out front, shuffles and throws to first.\nThe first baseman throws home to the catcher. The next fielder steps up.\nWork the glove: forehand, backhand, then a ball hit right at him.',
    [...BD_FUNGO,bdA('C',0,0,-3),bdA('1B',0,61,66),bdA('SS',0,-32,135),bdA('IF',1,-40,147),bdA('IF',2,-48,159)],
    [[1,'grounder','CO1',[-30,128]],[1,'skate','SS',[-29.5,126]],[2,'pass','SS','1B'],[2,'skate','IF1',[-32,135]],[3,'pass','1B','C']]],

  ['bd-infield','Infield practice: around the diamond',15,'half',['Infield','Ground balls','Double play','Team','U12','U14','High school'],
    'The coach hits to each position in turn: third, short, second, first. Every throw goes to first, then home.\nSecond round: turn two on every ball. Third round: charge the slow roller.\nKeep the pace up: the next ball is hit when the last throw reaches home.',
    [...BD_FUNGO,bdA('C',0,0,-3),bdA('1B',0,58,82),bdA('2B',0,32,135),bdA('SS',0,-32,135),bdA('3B',0,-58,82)],
    [[1,'grounder','CO1',[-54,86]],[1,'skate','3B',[-53.5,84]],[1,'skate','1B','cov1'],[2,'pass','3B','1B'],[3,'pass','1B','C'],
      [4,'grounder','CO1',[-28,128]],[4,'skate','SS',[-27.5,126]],[4,'skate','2B','cov2'],[5,'pass','SS','2B'],[6,'pass','2B','1B']]],

  ['bd-dpfeed','Double play feeds at second',10,'half',['Infield','Double play','U12','U14','High school'],
    'Shortstops and second basemen in two lines. The coach rolls or hits the ball to the shortstop, who feeds the second baseman at the bag.\nSecond baseman: get to the bag early, catch the ball over the bag, step off away from the runner and throw to first.\nSwitch sides: second baseman feeds, shortstop turns it.',
    [bdCo(10,92),bdBall(12,89),['balls',14,94],bdA('SS',0,-26,124),bdA('2B',0,26,124),bdA('1B',0,61,66),bdA('IF',1,-30,131),bdA('IF',2,30,131),bdB('R',1,58,70)],
    [[1,'grounder','CO1',[-23,116]],[1,'skate','SS',[-22.5,114.5]],[1,'skate','2B','cov2'],[1,'skate','xR1',[20,108]],[2,'pass','SS','2B'],[2,'slide','xR1',[4,122]],[3,'pass','2B','1B']]],

  ['bd-slow','Slow roller: charge and throw on the run',8,'half',['Infield','Ground balls','Throwing','U12','U14','High school'],
    'The coach rolls a slow ball toward third. The third baseman charges hard, fields it off the glove-side foot (or bare-handed if it has stopped) and throws on the run to first.\nThrow low across the body; don\'t stop to set your feet.',
    [bdCo(-3,8),bdBall(-.5,10),['balls',-7,6],bdA('3B',0,-56,78),bdA('IF',1,-61,84),bdA('1B',0,61,66),bdB('B',1,6,2)],
    [[1,'grounder','CO1',[-16,32]],[1,'skate','3B',[-17,35]],[1,'skate','xB1',[24,24]],[2,'pass','3B','1B'],[2,'skate','xB1','first']]],

  ['bd-pfp','Pitchers\' fielding: cover first',10,'half',['Pitchers','Infield','Team','U12','U14','High school'],
    'Every ground ball to the right side, the pitcher breaks for first. Run to a spot 10 feet up the line, then turn and run along it to the bag.\nThe first baseman feeds him chest high, leading him to the bag. Catch, touch the inside of the bag and get out of the way.',
    [...BD_FUNGO,bdA('P',0,0,58),bdA('P',2,-6,64),bdA('1B',0,58,82),bdA('2B',0,32,135)],
    [[1,'grounder','CO1',[44,96]],[1,'skate','1B',[44,94]],[1,'skate','P',[38,40],[52,52],[62,64]],[1,'skate','2B',[48,108]],[2,'pass','1B','P']]],

  ['bd-comeback','Pitchers\' fielding: comebacker to second',8,'half',['Pitchers','Double play','U12','U14','High school'],
    'A ball back to the pitcher with a runner on first. Field it, turn to the glove side, step toward second and throw to the shortstop at the bag.\nThe shortstop takes the throw and finishes the double play to first.',
    [...BD_FUNGO,bdA('P',0,0,58),bdA('SS',0,-24,124),bdA('2B',0,24,124),bdA('1B',0,61,66)],
    [[1,'grounder','CO1',[0,53]],[1,'skate','P',[0,54.5]],[1,'skate','SS','cov2'],[2,'pass','P','SS'],[3,'pass','SS','1B']]],

  ['bd-block','Catchers: blocking balls in the dirt',8,'zone',['Catchers','U10','U12','U14','High school'],
    'The coach kneels 20 feet in front of the plate and throws balls into the dirt: straight, to the left, to the right.\nDrop to the knees, glove between the legs, chest over the ball and chin down. Keep it in front.\nStart with tennis balls, then real balls with full gear.',
    [bdCo(0,24),['balls',5,26],bdBall(-1.5,21),bdBall(1.5,21),bdBall(0,20),bdA('C',0,0,-2)],
    [[1,'pass','CO1',[3,1]],[1,'skate','C',[2.5,-1]],[2,'pass','CO1',[-3,1]],[2,'skate','C',[-2.5,-1]],[3,'pass','CO1',[0,1.5]],[3,'skate','C',[0,-1.5]]]],

  ['bd-throwdown','Catchers: throw down to second',10,'half',['Catchers','Throwing','Steal','U12','U14','High school'],
    'The pitcher throws, the runner steals, the catcher catches, comes up throwing and the shortstop takes the throw at the bag.\nQuick feet and a quick exchange beat a big arm. Aim at the bag, knee high, on the first-base side.\nTime it: under 2.2 seconds is good for high school.',
    [bdA('P',0,0,58),bdBall(0,55),bdA('C',0,0,-3),bdA('SS',0,-26,124),bdA('2B',0,26,124),bdB('R',1,52,76),bdB('B',0,-5.5,0)],
    [[1,'pitch','P','C'],[1,'skate','xR1',[14,114]],[1,'skate','SS','cov2'],[2,'pass','C','SS'],[2,'slide','xR1',[2,126]]]],

  ['bd-popups','Catchers: pop-ups around the plate',8,'zone',['Catchers','Fly balls','U12','U14','High school'],
    'The coach tosses or hits a high pop-up behind or beside the plate. The catcher finds the ball, throws the mask away from it and turns his back to the field.\nThe ball drifts back toward the field: catch it with the glove over the forehead.',
    [bdCo(2,6),bdBall(4.5,8),bdBall(0,9.5),bdA('C',0,0,-3),bdA('C',2,-6,-12)],
    [[1,'fly','CO1',[12,-14]],[1,'skate','C',[4,-8],[11,-12]],[2,'pass','C','CO1']]],

  ['bd-crowhop','Outfield: field, crow hop and hit the cutoff',10,'full',['Outfield','Throwing','Cutoff','U10','U12','U14','High school'],
    'The coach hits a ground ball to left. The outfielder charges, fields it on the glove-side foot, crow hops and throws to the cutoff man.\nHit the cutoff man in the chest. The cutoff man turns to the glove side and throws to second.',
    [...BD_FUNGO,bdA('LF',0,-150,240),bdA('OF',1,-158,250),bdA('SS',0,-45,165),bdA('2B',0,1.5,124.5)],
    [[1,'grounder','CO1',[-118,206]],[1,'skate','LF',[-120,208]],[2,'pass','LF','SS'],[2,'skate','OF1',[-150,240]],[3,'pass','SS','2B']]],

  ['bd-dropstep','Fly balls: drop step and go',10,'full',['Outfield','Fly balls','U10','U12','U14','High school'],
    'Outfielders in a line. The coach throws or hits a fly ball over the outfielder\'s head to one side.\nFirst step is a drop step back toward the ball, then run (don\'t backpedal), find the ball and catch it on the run.\nThrow it back in to the coach and go to the end of the line.',
    [bdCo(-30,190),bdBall(-27,192),bdBall(-28,187),['balls',-36,186],bdA('OF',1,-30,240),bdA('OF',2,-32,232),bdA('OF',3,-34,224)],
    [[1,'fly','CO1',[-70,290]],[1,'skate','OF1',[-38,258],[-68,288]],[2,'pass','OF1','CO1'],[2,'skate','OF2',[-30,240]]]],

  ['bd-gap','Gap balls: the center fielder has priority',10,'full',['Outfield','Fly balls','Communication','U12','U14','High school'],
    'The coach hits a fly ball into the gap. Both outfielders go hard. The center fielder calls it ("Ball! Ball!") and the left fielder peels off behind him.\nThe outfielder who catches it throws to the shortstop at the cutoff.',
    [...BD_FUNGO,bdA('LF',0,-150,240),bdA('CF',0,0,300),bdA('SS',0,-32,135)],
    [[1,'fly','CO1',[-78,282]],[1,'skate','CF',[-74,286]],[1,'skate','LF',[-88,272],[-80,294]],[1,'skate','SS',[-40,200]],[2,'pass','CF','SS']]],

  ['bd-tee','Tee and net stations',15,'full',['Hitting','Stations','U8','U10','U12','U14','High school'],
    'Three tees, each with a hitting net 15 feet in front and a bucket of balls. Hitters in groups of three: one hits, one feeds the tee, one waits.\nWork one thing at a station: low tee, high tee, inside and outside.\nTen swings, then rotate.',
    [['tee',-60,168],['tee',0,180],['tee',60,168],['hnet',-60,186,270],['hnet',0,198,270],['hnet',60,186,270],['balls',-66,162],['balls',-6,174],['balls',54,162],
      bdB('B',1,-63.5,167.5),bdB('B',2,-3.5,179.5),bdB('B',3,56.5,167.5),bdBall(-60,168),bdBall(0,180),bdBall(60,168)],
    [[1,'fly','xB1',[-60,185]],[1,'fly','xB2',[0,197]],[1,'fly','xB3',[60,185]]]],

  ['bd-softtoss','Soft toss into a net',10,'half',['Hitting','Stations','U10','U12','U14','High school'],
    'The coach kneels at a 45° angle in front of the hitter and tosses the ball softly into the hitting zone, out in front of the plate.\nThe hitter drives it into the net. Short, quick swings; hands inside the ball.',
    [['hnet',-70,40,315],bdB('B',1,-56,26),bdCo(-48,36),bdBall(-49,33),['balls',-44,38],bdCone(-56,22)],
    [[1,'pass','CO1',[-57,29]],[2,'fly','xB1',[-68,39]]]],

  ['bd-bp','Batting practice with an L-screen',20,'full',['Hitting','Team','Infield','U12','U14','High school'],
    'A coach throws from behind an L-screen in front of the mound. Fielders at every position play every ball live, and runners run the bases.\nRounds of 5 swings: bunt one, then hit. Fielders throw to first on ground balls.\nThrow strikes, keep the pace up, and step behind the screen after every pitch.',
    [...bdDef(['P']),['screen',0,46,90],bdCo(0,52),bdBall(2,50),['balls',-4,52],bdB('B',0,-5.5,0),bdB('B',2,-25,-8)],
    [[1,'pitch','CO1','home'],[2,'grounder','xB',[-30,128]],[2,'skate','SS',[-29.5,126]],[2,'skate','xB',[30,30]],[2,'skate','1B','cov1'],[3,'pass','SS','1B'],[3,'skate','xB','first']]],

  ['bd-bunt','Bunting stations: sacrifice and drag',10,'half',['Hitting','Bunting','Stations','U10','U12','U14','High school'],
    'The coach tosses from 30 feet. Bunt the ball on the ground toward the cones down each line.\nSacrifice: square early and give up the out. Drag: turn late and run as you bunt.\nPoints for every bunt that stops between the cone and the line.',
    [bdCo(0,30),bdBall(0,27),['balls',4,32],bdB('B',0,-5.5,0),bdB('B',2,-12,-10),bdCone(-22,30),bdCone(-28,22),bdCone(22,30),bdCone(28,22)],
    [[1,'pitch','CO1','home'],[2,'grounder','xB',[-24,26]],[2,'skate','xB',[24,24]]]],

  ['bd-runthrough','Home to first: run through the bag',8,'half',['Base running','Conditioning','U8','U10','U12','U14'],
    'Swing, drop the bat (don\'t throw it) and run hard through the bag, touching the front of it.\nRun in the running lane, chin up, and don\'t slow down or leap at the bag.\nAfter the bag, look right for an overthrow.',
    [bdB('B',1,-5.5,0),bdB('B',2,-10,-10),bdB('B',3,-14,-14),['coach',84,52,1],bdCone(80,80)],
    [[1,'skate','xB1',[30,28],'first',[78,78],{stop:true}],[1,'skate','xB2',[-6,1]]]],

  ['bd-round','Rounding first on a hit',8,'half',['Base running','U8','U10','U12','U14'],
    'On a ball to the outfield, swing out a few steps before the bag (a banana route), hit the inside corner of the bag with either foot and head toward second.\nLook for the ball and listen to the first-base coach: go, or round it and come back.',
    [bdB('B',1,-5.5,0),bdB('B',2,-10,-10),['coach',84,52,1],bdCone(46,38)],
    [[1,'skate','xB1',[26,20],[50,40],[62,58],[66,72],[54,90]],[2,'skate','xB2',[-6,1]]]],

  ['bd-leads','Leads and steals from first',10,'half',['Base running','Steal','Pitchers','U12','U14','High school'],
    'The pitcher works from the stretch with the first baseman holding. Take a lead you can get back from in one step and a dive.\nOn the first move to the plate, crossover step and go. The catcher throws to the shortstop at second.\nPitchers: vary your looks and times so the runner can\'t time you.',
    [bdA('P',0,0,58),bdBall(0,55),bdA('C',0,0,-3),bdA('1B',0,64,66),bdA('SS',0,-24,124),bdB('R',1,60,67),bdB('R',2,70,58)],
    [[1,'back','xR1',[54,73]],[2,'pitch','P','C'],[2,'skate','xR1',[14,114]],[2,'skate','SS','cov2'],[3,'pass','C','SS'],[3,'slide','xR1',[2,126]]]],

  ['bd-tagup','Tag up from third on fly balls',8,'full',['Base running','Outfield','Throwing','U10','U12','U14','High school'],
    'Runners on third, the coach hits a fly ball to left. The runner goes back to the bag, watches the catch and runs on "Go!".\nThe left fielder catches it moving in and throws home on one hop. The catcher blocks the plate side and tags.',
    [...BD_FUNGO,bdA('LF',0,-150,240),bdA('C',0,0,-3),bdB('R',3,-63.64,63.64),bdB('R',4,-68,58)],
    [[1,'fly','CO1',[-124,224]],[1,'skate','LF',[-130,232]],[2,'skate','xR3',[-22,20]],[2,'pass','LF','C'],[3,'slide','xR3',[-1.5,2.5]]]],

  ['bd-bullpen','Bullpen: pitch to spots',12,'zone',['Pitchers','Catchers','U12','U14','High school'],
    'The catcher sets up on a spot (down and away, down and in, up) and the pitcher throws to the glove.\nCount strikes to each spot. Fastballs first, then off-speed, then from the stretch.\nFollow your league\'s pitch count and rest rules: track pitches in the notes.',
    [bdA('P',0,0,58),bdBall(0,55),bdBall(-3,57),bdBall(3,57),bdA('C',0,0,-3),bdCone(-8,-4),bdCone(8,-4)],
    [[1,'back','C',[2,-3]],[1,'pitch','P','C'],[2,'back','C',[-2,-3]],[2,'pitch',[-3,57],'C'],[3,'back','C',[0,-3]],[3,'pitch',[3,57],'C']]],

  ['bd-pickle','Pickle: the rundown game',10,'half',['Fun','Rundown','Base running','U8','U10','U12'],
    'Two fielders on two bases, a runner in between. The fielders try to tag the runner out; the runner tries to get to a base.\nFielders: run the runner back, hold the ball high, and throw only when your partner calls "Now!"\nSwitch the runner every time.',
    [bdA('IF',1,61,66),bdA('IF',2,1.5,124.5),bdB('R',1,32,96),bdBall(63,62)],
    [[1,'pass','IF1','IF2'],[1,'skate','xR1',[22,106]],[2,'pass','IF2','IF1'],[2,'skate','xR1',[42,86]],[3,'carry','IF1',[44,84]]]],

  ['bd-teeball','Tee ball: hit and run to first',12,'half',['Hitting','Base running','Fun','U8'],
    'Hit off the tee, drop the bat and run to first. Fielders field the ball and throw to first.\nEveryone hits; the fielders rotate positions after every batter.\nCelebrate a good throw as much as a good hit.',
    [['tee',0,1],bdBall(0,1.5),bdB('B',1,-5.5,0),bdB('B',2,-12,-10),bdA('IF',1,-30,110),bdA('IF',2,30,110),bdA('IF',3,-52,74),bdA('1B',0,61,66),bdCo(-20,-8)],
    [[1,'grounder','xB1',[-28,100]],[1,'skate','IF1',[-28,102]],[1,'skate','xB1',[30,30]],[2,'pass','IF1','1B'],[2,'skate','xB1','first']]],

  ['bd-relayrace','Relay race: outfield to home',8,'full',['Fun','Throwing','Relay','U8','U10','U12'],
    'Two teams in lines from the fence to home. The ball starts at the fence and is thrown from player to player to home plate.\nCatch, turn to the glove side, throw. The first team to get the ball home wins the round.',
    [bdA('OF',1,-120,280),bdA('IF',1,-80,200),bdA('IF',2,-40,120),bdA('C',0,-4,-2),bdBall(-120,284),
      bdB('OF',1,120,280),bdB('IF',1,80,200),bdB('IF',2,40,120),bdB('C',0,4,-2),bdBall(120,284)],
    [[1,'pass','OF1','IF1'],[1,'pass','xOF1','xIF1'],[2,'pass','IF1','IF2'],[2,'pass','xIF1','xIF2'],[3,'pass','IF2','C'],[3,'pass','xIF2','xC']]],

  ['bd-situations','Situations: live defense with runners',20,'full',['Team','Defense','Cutoff','Base running','U12','U14','High school'],
    'The coach calls the outs and the runners, then hits. Fielders play it live and runners run it out.\nBefore every ball: "Where\'s the play? Who covers? Who backs up?"\nExample: runner on second, single to right, throw home with the first baseman as the cutoff.',
    [...bdDef([],{'2B':[28,128],SS:[-26,126]}),...BD_FUNGO.slice(0,3),bdB('R',2,-8.5,118.8)],
    [[1,'grounder','CO1',[100,196]],[1,'skate','RF',[102,198]],[1,'skate','1B',[18,70]],[1,'skate','C','covH'],[1,'skate','P',[8,-28]],[1,'skate','2B','cov1'],[1,'skate','SS','cov2'],[1,'skate','3B','cov3'],[1,'skate','xR2',[-42,92],[-66,64],[-56,48]],
      [2,'pass','RF','1B'],[2,'skate','xR2',[-8,8]],[3,'pass','1B','C'],[3,'slide','xR2',[-1.5,2.5]]]],
];

/* ================= starter drill pack ================= */
// Each entry is shaped like a library entry ({id, tags, drill}) so the library can list
// it beside the coach's own drills; starter:true marks it as built in.
export const STARTER_DRILLS=BD_PACK.map(([id,name,min,view,tags,notes,objs,lines])=>{
  const d=bsDrill(name,view,objs,lines,id); Object.assign(d,{minutes:min,notes});
  return {id,tags,starter:true,drill:normDrill(d)}; });
