// Basketball's sport pack: the facts about basketball that the shared planner core
// (shared/planner/) asks for. Plain data only, no imports, so it can load first.
// The court drawing is in markup.js and the basketball-only controls are in ui.js.

/* ================= sport pack: basketball ================= */
export const APP_VERSION='2026.12.21.91'; // mockup branch: above main so preview copies offer the update
// id names the saved data (IndexedDB 'basketballPlanner', localStorage 'basketballPlanner.*', files,
// sync gist), so it must never change or coaches lose their plans.
// Court: 94 × 50 feet drawn 200 units long (the length every planner uses), so FT units per foot.
// The left basket is at x=BX, the right one at FL-BX; the half-court line is x=100.
export const FL=200, FT=200/94, CW=Math.round(50*FT*100)/100, CY=CW/2;
const bbR2=v=>Math.round(v*100)/100;
export const BX=bbR2(5.25*FT);   // basket center: backboard 4 ft in, rim center 15 in in front of it
export const BB=bbR2(4*FT);      // backboard face
export const FTL=bbR2(19*FT);    // free-throw line: 15 ft from the backboard, 19 ft from the baseline
// Court lines (Settings → Look → Court lines): arc = 3-point radius, corner = 3-point distance in
// the corners (the straight part), lane = lane width, ra = restricted-area arc (0: none), all in feet.
// High school (NFHS) 19 ft 9 in with a 12 ft lane; college (NCAA men and women since 2021)
// 22 ft 1.75 in, 21 ft 8 in in the corners; NBA 23 ft 9 in, 22 ft in the corners, 16 ft lane.
export const COURT_LINES={hs:{label:'High school',arc:19.75,corner:19.75,lane:12,ra:0},
  college:{label:'College',arc:22.146,corner:21.65,lane:12,ra:4},
  nba:{label:'NBA',arc:23.75,corner:22,lane:16,ra:4}};
export const SPORT={id:'basketball',name:'Basketball',title:'Basketball Plans',emoji:'🏀',styleKey:'court',styleDefault:'wood',centerSpot:{x:100,y:CY,r:14},since:'2026.12.19.20'};
// Words the shared screens use for this sport.
export const TERM={surface:'court',Surface:'Court',area:'court',ball:'ball',Ball:'Ball',center:'center court logo',Center:'Center court logo',centerTip:'double-tap the center circle on the court',moveLines:'Cuts and dribbles'};
// skate/back/carry are the core's movement kinds; move:true makes a Screen move a player too.
// Handoff and Pass move the ball (any kind without move:true does).
export const KIND={skate:{label:'Cut',speed:20},back:{label:'Slide',speed:10},carry:{label:'Dribble',speed:17},
  screen:{label:'Screen',speed:7,move:true},
  pass:{label:'Pass',speed:50},handoff:{label:'Handoff',speed:10},shot:{label:'Shot',speed:50}};
export const COLORS=['#111827','#ffffff','#dc2626','#2563eb','#facc15','#9333ea'];
// The five positions (1 PG to 5 C), plus G and F for coaches who just say guard and forward.
export const ROLES=['PG','SG','SF','PF','C','G','F'];
// 👥 Team (shared/planner/people.js): roster positions; no line sets in this sport.
export const TEAM={positions:ROLES,lineSets:null};
// Full court, half court (the right basket) and Close (inside the 3-point line).
export const VIEWS={full:{x:-6,y:-6,w:212,h:CW+12},half:{x:94,y:-6,w:112,h:CW+12},zone:{x:134,y:-6,w:72,h:CW+12},halfL:{x:-6,y:-6,w:112,h:CW+12},zoneL:{x:-6,y:-6,w:72,h:CW+12}};
export const OBJ_NAMES={player:'Player',coach:'Coach',puck:'Ball',pucks:'Ball rack',cone:'Cone',disc:'Spot marker',pole:'Pole',net:'Hoop',text:'Text',number:'Number',chair:'Chair',rebounder:'Rebounder',pad:'Contact pad',ladder:'Ladder',hurdle:'Hurdle',gear:'Training gear'};
export const GEAR=[['chair','Chair'],['rebounder','Rebounder'],['pad','Contact pad'],['ladder','Ladder'],['hurdle','Hurdle']];
// A hoop seen from above: a backboard 6 ft wide (2h), the rim center d in front of it.
export const GOAL={net:{h:bbR2(3*FT),d:bbR2(1.25*FT)}};
export const isGoal=t=>t==='net';
export const ORDER={chair:.6,rebounder:.5,pad:2.5,ladder:.4,hurdle:.5,number:4.5,text:5,net:0,disc:1,cone:1,pole:1,pucks:2,player:3,coach:3,puck:4};
export const isMover=o=>o.type==='player'||o.type==='coach';
// Things a line snaps to when it starts or ends on them.
export const SNAP_TYPES=['player','coach','puck'];
// The place-an-object tools, between Select and the line tools.
export const PLACE_TOOLS=[{id:'player',label:'Player'},{id:'coach',label:'Coach'},{id:'puck',label:'Ball'},{id:'cone',label:'Cone'},{id:'disc',label:'Spot'},{id:'gear',label:'Training'},{id:'net',label:'Hoop'},{id:'text',label:'Text'},{id:'number',label:'Number'}];
// The toolbar's groups (shared/planner/render.js): each is one button with a flyout menu that
// remembers the last tool used. Ids are PLACE_TOOLS ids and KIND keys.
export const TOOL_GROUPS=[{id:'people',label:'People',tools:['player','coach']},
  {id:'gear',label:'Gear',tools:['puck','cone','disc','gear','net']},
  {id:'moving',label:'Moving',tools:['skate','carry','back','screen']},
  {id:'ball',label:'Pass & shoot',tools:['pass','handoff','shot']},
  {id:'labels',label:'Labels',tools:['text','number']}];
export const DEF_SETTINGS={teams:{A:{name:'Offense',color:'#1d4ed8'},B:{name:'Defense',color:'#dc2626'}},size:1,orient:'auto',showSteps:true,pwHash:null,court:'wood',lines:'hs',printStyle:'same',center:{type:'none',text:'',initials:'',image:null},roster:{A:[],B:[]},labelMode:'role',animLines:'all'};
// Court styles (Settings → Look). fl: floor; pl: plank stripe color; key: lane paint (team = team A's color);
// ln: line color; lo: line opacity; dark + ink: dark floor, black lines and text are drawn in ink instead.
export const COURTS={wood:{label:'Hardwood',bg:'#4a3020',fl:'#e8c08a',pl:'#e1b67c',key:'#c98f52',ln:'#ffffff'},
  team:{label:'Arena (key in team colors)',bg:'#1f2937',fl:'#e8c08a',pl:'#e1b67c',key:'team',ln:'#ffffff'},
  white:{label:'Whiteboard (white with orange lines)',bg:'#ffffff',fl:'#ffffff',pl:null,key:null,ln:'#ea580c'},
  scout:{label:'Clipboard (black and white, prints clean)',bg:'#ffffff',fl:'#ffffff',pl:null,key:'#f1f5f9',ln:'#64748b'},
  chalk:{label:'Chalkboard (dark board, chalk lines)',bg:'#27332e',fl:'#27332e',pl:null,key:'#2f3d37',ln:'#e8ece4',lo:.7,dark:true,ice:'#27332e',ink:'#f8fafc',chalk:true},
  blue:{label:'Blueprint (dark navy, bright lines)',bg:'#0b2545',fl:'#0b2545',pl:null,key:'#0e2d52',ln:'#7dd3fc',lo:.75,dark:true,ice:'#0b2545',ink:'#f8fafc',grid:true}};
// ✨ Describe a drill (shared/planner/ai.js): the court facts the AI needs to place players
// and lines. w × h is the drawing area in the same units the drill uses (1 foot = 2.128 units).
const BB_HS=COURT_LINES.hs;
export const AI_PACK={w:FL,h:CW,unit:'units (1 foot = 2.128 units)',guide:`The court is a basketball court seen from above, 94 × 50 feet, drawn in units: x runs 0 to 200 from the left baseline to the right baseline, y runs 0 to ${CW} from the top sideline to the bottom sideline (1 foot = 2.128 units).
Landmarks: the half-court line is x=100 with the center circle at (100,${bbR2(CY)}). The baskets are drawn automatically at (${BX},${bbR2(CY)}) and (${bbR2(FL-BX)},${bbR2(CY)}); do NOT add "net" objects (net means a portable hoop) unless the coach asks for one. The right free-throw line is x=${bbR2(FL-FTL)}; the lane (the paint) runs from the right baseline to it, between y=${bbR2(CY-BB_HS.lane/2*FT)} and y=${bbR2(CY+BB_HS.lane/2*FT)}. The 3-point line is about ${bbR2(BB_HS.arc*FT)} units from the basket (top of the key at x=${bbR2(FL-BX-BB_HS.arc*FT)}); the corners are at y≈${bbR2(CY-BB_HS.corner*FT)} and y≈${bbR2(CY+BB_HS.corner*FT)} near the baseline.
Unless the coach says otherwise, the offense (team A) attacks the RIGHT basket and plays are drawn in the right half (x 100 to 200). Spots: point/top of the key (${bbR2(FL-BX-24*FT)},${bbR2(CY)}); wings (${bbR2(FL-BX-17*FT)},${bbR2(CY-17*FT)}) and (${bbR2(FL-BX-17*FT)},${bbR2(CY+17*FT)}); corners (${bbR2(FL-3*FT)},${bbR2(CY-21*FT)}) and (${bbR2(FL-3*FT)},${bbR2(CY+21*FT)}); low blocks (${bbR2(FL-8*FT)},${bbR2(CY-7.5*FT)}) and (${bbR2(FL-8*FT)},${bbR2(CY+7.5*FT)}); elbows (${bbR2(FL-FTL)},${bbR2(CY-6*FT)}) and (${bbR2(FL-FTL)},${bbR2(CY+6*FT)}). The defense (team B) stands between its player and the basket, a step or two off.
Line kinds: "skate" is a cut without the ball, "carry" is a dribble, "back" is a defensive slide, "screen" is a player moving to set a screen (ends in a T), "pass" moves the ball through the air, "handoff" moves the ball hand to hand between two players standing next to each other, "shot" goes from the shooter to the basket at (${bbR2(FL-BX)},${bbR2(CY)}).
"Down the court" means toward the right basket. The "puck" object type is the basketball and "pucks" is a ball rack.`,
  // Photo of a whiteboard sketch: how coaches usually draw this sport.
  sketch:`Offensive players are numbers 1 to 5 (sometimes in circles) and defenders are X or X1 to X5. A solid line with an arrow is a cut, a zigzag (wavy) line is a dribble, a dashed line is a pass, a line ending in a short perpendicular bar (a T) is a screen, and a line to the basket marked "shot" or with a double line is a shot. Two short parallel bars across a line can mean a handoff. The lane, free-throw circle and 3-point arc show which part of the court is drawn.`};
// 🧊 3D view (shared/planner/view3d.js, basketball's scene in scene3d.js): the drawing's size in
// units, no boards or goals (scene3d.js builds the hoops), and scale 1.7 (units per foot of the shared
// figure: players stand about 6 ft 3 in, a real size beside a 10 ft rim). shine: how glossy the floor is.
export const SCENE3D={w:FL,h:CW,corner:0,boards:0,nets:[],scale:1.7,shine:60};
