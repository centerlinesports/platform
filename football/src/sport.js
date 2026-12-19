// Football's sport pack: the facts about (American) football that the shared planner core
// (shared/planner/) asks for. Plain data only, no imports, so it can load first.
// The field drawing is in markup.js and the football-only controls are in ui.js.

/* ================= sport pack: football ================= */
export const APP_VERSION='2026.12.19.19';
// What's new starts here: older entries in the shared CHANGES list are other sports' history.
// id names the saved data (IndexedDB 'footballPlanner', localStorage 'footballPlanner.*', files,
// sync gist), so it must never change or coaches lose their plans.
// Field: 120 × 53⅓ yards (100 yards plus two 10-yard end zones) drawn 200 units long.
// YD units per yard; goal lines at GL and FL-GL; the 50-yard line at x=100.
export const FL=200, YD=200/120, FW=Math.round(160/3*YD*100)/100, CY=FW/2, GL=Math.round(10*YD*100)/100;
// High school hash marks: 53 ft 4 in (17.78 yards) in from each sideline, so they split the width in thirds.
export const HASH=Math.round(160/9*YD*100)/100;
export const SPORT={id:'football',name:'Football',title:'Football Playbook',emoji:'🏈',styleKey:'field',styleDefault:'stripes',centerSpot:{x:100,y:CY,r:15},since:'2026.12.19.10'};
// Words the shared screens use for this sport.
export const TERM={surface:'field',Surface:'Field',area:'field',ball:'ball',Ball:'Ball',center:'midfield logo',Center:'Midfield logo',centerTip:'double-tap the 50-yard line on the field',moveLines:'Running lines'};
// skate/back/carry are the core's movement kinds; move:true makes Block and Motion move a player too.
export const KIND={skate:{label:'Route',speed:13},back:{label:'Backpedal',speed:7},carry:{label:'Ball carrier',speed:12},
  block:{label:'Block',speed:5,move:true},motion:{label:'Motion',speed:8,move:true},
  pass:{label:'Pass',speed:30},shot:{label:'Kick',speed:40}};
export const COLORS=['#111827','#ffffff','#dc2626','#2563eb','#facc15','#9333ea'];
// Offense: QB, RB, FB, WR, TE, OL (C is the center). Defense: DL, LB, CB, S. K kicks, P punts.
export const ROLES=['QB','RB','FB','WR','TE','OL','C','DL','LB','CB','S','K','P'];
// 👥 Team (shared/planner/people.js): roster positions; no line sets in this sport.
export const TEAM={positions:ROLES,lineSets:null};
export const VIEWS={full:{x:-6,y:-6,w:212,h:FW+12},half:{x:94,y:-6,w:112,h:FW+12},zone:{x:136,y:-6,w:70,h:FW+12},halfL:{x:-6,y:-6,w:112,h:FW+12},zoneL:{x:-6,y:-6,w:70,h:FW+12}};
export const OBJ_NAMES={player:'Player',coach:'Coach',puck:'Ball',pucks:'Balls',cone:'Cone',disc:'Marker',pole:'Pole',net:'Goalpost',text:'Text',number:'Number',dummy:'Dummy',sled:'Sled',bag:'Bag',ladder:'Ladder',hurdle:'Hurdle',gear:'Training gear'};
export const GEAR=[['dummy','Dummy'],['bag','Bag'],['sled','Sled'],['ladder','Ladder'],['hurdle','Hurdle']];
// Goalpost seen from above: the crossbar is 2h wide (high school 23 ft 4 in), d is how far the
// base sits behind it.
export const GOAL={net:{h:Math.round(70/18*YD*100)/100,d:1.6}};
export const isGoal=t=>t==='net';
export const ORDER={dummy:2.5,bag:.5,sled:.6,ladder:.4,hurdle:.5,number:4.5,text:5,net:0,disc:1,cone:1,pole:1,pucks:2,player:3,coach:3,puck:4};
export const isMover=o=>o.type==='player'||o.type==='coach';
// Things a line snaps to when it starts or ends on them.
export const SNAP_TYPES=['player','coach','puck'];
// The place-an-object tools, between Select and the line tools.
export const PLACE_TOOLS=[{id:'player',label:'Player'},{id:'coach',label:'Coach'},{id:'puck',label:'Ball'},{id:'cone',label:'Cone'},{id:'disc',label:'Marker'},{id:'pole',label:'Pole'},{id:'gear',label:'Training'},{id:'net',label:'Goalpost'},{id:'text',label:'Text'},{id:'number',label:'Number'}];
// The toolbar's groups (shared/planner/render.js): each is one button with a flyout menu that
// remembers the last tool used. Ids are PLACE_TOOLS ids and KIND keys.
export const TOOL_GROUPS=[{id:'people',label:'People',tools:['player','coach']},
  {id:'gear',label:'Gear',tools:['puck','cone','disc','pole','gear','net']},
  {id:'running',label:'Running',tools:['skate','back','carry','motion','block']},
  {id:'passing',label:'Pass & kick',tools:['pass','shot']},
  {id:'labels',label:'Labels',tools:['text','number']}];
export const DEF_SETTINGS={teams:{A:{name:'Offense',color:'#1d4ed8'},B:{name:'Defense',color:'#dc2626'}},size:1,orient:'auto',showSteps:true,pwHash:null,field:'stripes',printStyle:'same',center:{type:'none',text:'',initials:'',image:null},roster:{A:[],B:[]},labelMode:'role',animLines:'all'};
// Field styles (Settings → Look). st: mowing stripes every 5 yards; ez: end zone fill (team = team colors).
export const FIELDS={stripes:{label:'Striped grass',bg:'#4e9a4e',st:{c:'#5aa85a'},ez:'#3f8a42',ln:'#fff'},
  team:{label:'Stadium (end zones in team colors)',bg:'#3f9a46',st:{c:'#48a650'},ez:'team',ln:'#fff'},
  turf:{label:'Turf',bg:'#2f8f46',st:null,ez:'#2a8040',ln:'#fff'},
  white:{label:'Whiteboard (white with green lines)',bg:'#ffffff',st:null,ez:null,ln:'#16a34a'},
  // lo: line opacity; noTicks: no 1-yard sideline ticks; chalk: rough chalk lines; grid: 1-yard
  // drafting grid; depth: line of scrimmage and yards-from-the-ball tags (markup.js depthMarkup);
  // dark + ink: black lines and text are drawn in ink instead; live: redraw the field on every edit.
  scout:{label:'Scout card (black and white, prints clean)',bg:'#ffffff',st:null,ez:'#f1f5f9',ln:'#64748b',num:'#334155',noTicks:true},
  chalk:{label:'Chalkboard (dark board, chalk lines)',bg:'#27332e',st:null,ez:'#2f3d37',ln:'#e8ece4',lo:.7,dark:true,ice:'#27332e',ink:'#f8fafc',chalk:true},
  depth:{label:'Coach depth grid (yards from the ball)',bg:'#f8fafc',st:null,ez:'#eef2f7',ln:'#94a3b8',depth:true,live:true},
  blue:{label:'Blueprint (dark navy, bright lines)',bg:'#0b2545',st:null,ez:'#0e2d52',ln:'#7dd3fc',lo:.7,dark:true,ice:'#0b2545',ink:'#f8fafc',grid:true}};
// ✨ Describe a drill (shared/planner/ai.js): the field facts the AI needs to place players
// and lines. w × h is the drawing area in the same units the drill uses (1 yard = 1.667 units).
const Y=v=>Math.round(v*100)/100;
export const AI_PACK={w:FL,h:FW,unit:'units (1 yard = 1.667 units)',guide:`The field is an American football field seen from above, drawn in units: x runs 0 to 200 from the left end line to the right end line, y runs 0 to ${FW} from the top sideline to the bottom sideline (1 yard = 1.667 units).
Landmarks: goal lines x=${GL} (left) and x=${Y(FL-GL)} (right); the end zones are behind them. Yard lines every 5 yards; the 50-yard line is x=100. The right team's 20-yard line is x=${Y(FL-GL-20*YD)} and 40-yard line x=${Y(FL-GL-40*YD)}. Hash marks at y=${HASH} and y=${Y(FW-HASH)}; the middle of the field is y=${Y(CY)}.
Goalposts are drawn automatically on the end lines at (0,${Y(CY)}) and (200,${Y(CY)}). Do NOT add "net" objects (net means a goalpost) unless the coach asks for one.
Unless the coach says otherwise, the offense (team A) attacks to the RIGHT. Put the line of scrimmage at about x=133 (the right team's 30-yard line) with the ball on it at (133.5,${Y(CY)}). Offensive linemen stand 5 units apart just left of the ball, e.g. the center C at (131.5,${Y(CY)}) and guards and tackles at y=${Y(CY-10)}, ${Y(CY-5)}, ${Y(CY+5)}, ${Y(CY+10)}. The QB is under center at (128,${Y(CY)}) or in shotgun at (124,${Y(CY)}); running backs about 7 yards deep (122,${Y(CY)}). Wide receivers line up near the numbers (y about 15 or ${Y(FW-15)}). The defense (team B) lines up just right of the ball.
A snap is a short "pass" from the center to the QB. A handoff is a short "pass" from the QB to the running back, who then runs with a "carry" line. A pass play: routes ("skate") first, then a "pass" from the QB to where the receiver ends up. A "block" line is a short move that ends in a block. "motion" is a receiver moving before the snap.
"Down the field" means toward the right end zone. The "puck" object type is the football and "pucks" is a bag of balls.`,
  // Photo of a whiteboard sketch: how coaches usually draw this sport.
  sketch:`O marks offensive players (often a square or a circle with a line for the center), X or V marks defenders, and letters (QB, RB, WR, TE, C) may label them. A solid line with an arrow is a route or run, a line ending in a short perpendicular bar (a T) is a block, a zigzag line before the snap is motion, a dashed line is a pass, and a thick line is the ball carrier's path. Yard lines and hash marks show which part of the field is drawn.`,
  // ✨ Plan a practice age chips: football says HS for the 15 to 18 group.
  ageLabels:{U16:'HS'}};
