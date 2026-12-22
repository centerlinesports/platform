// Lacrosse's sport pack: the facts about field lacrosse that the shared planner core
// (shared/planner/) asks for. Plain data only, no imports, so it can load first.
// The field drawing is in markup.js and the lacrosse-only controls are in ui.js.

/* ================= sport pack: lacrosse ================= */
export const APP_VERSION='2026.12.21.24';
// id names the saved data (IndexedDB 'lacrossePlanner', localStorage 'lacrossePlanner.*', files,
// sync gist), so it must never change or coaches lose their plans.
// Field: 110 × 60 yards drawn 200 units long (YD units per yard). Goal lines 15 yards in from
// each end line, so there is room to play behind the goal (X).
const R2=v=>Math.round(v*100)/100;
export const FL=200, YD=200/110, FW=R2(60*YD), CY=R2(FW/2), GL=R2(15*YD);
// Boys/men's markings: restraining lines 20 yards in front of each goal, wing lines 20 yards from
// the center X (10 yards long), crease radius 9 ft.
// Girls/women's markings: restraining lines 30 yards from the goal line, a center circle (radius 10
// yards) with the draw line, crease radius 8.5 ft, the 8-meter arc and the 12-meter fan.
export const LAX={restrainB:R2(35*YD),restrainG:R2(45*YD),wing:R2(20*YD),wingHalf:R2(5*YD),creaseB:R2(3*YD),creaseG:R2(8.5/3*YD),
  circleG:R2(10*YD),drawG:R2(10/6*YD),arc8:R2(8.75*YD),fan12:R2(13.12*YD)};
export const SPORT={id:'lacrosse',name:'Lacrosse',title:'Lacrosse Plans',emoji:'🥍',styleKey:'field',styleDefault:'stripes',centerSpot:{x:100,y:CY,r:15},since:'2026.12.19.21',
  // 🟣 Pro only (level.js): line types 🟢 Rookie and 🔵 Coach leave out. Drills that have them still show them.
  proTools:['back','pick']};
// Words the shared screens use for this sport.
export const TERM={surface:'field',Surface:'Field',area:'field',ball:'ball',Ball:'Ball',center:'center logo',Center:'Center logo',centerTip:'double-tap the center X on the field',moveLines:'Running lines'};
// skate/back/carry are the core's movement kinds. Dodge moves the ball with the player (ball:true,
// like Cradle); Ground ball and Pick move only the player (move:true).
export const KIND={skate:{label:'Run',speed:13},back:{label:'Backpedal',speed:7},carry:{label:'Cradle',speed:11},
  dodge:{label:'Dodge',speed:10,ball:true},ground:{label:'Ground ball',speed:12,move:true},pick:{label:'Pick',speed:6,move:true},
  pass:{label:'Pass',speed:32},shot:{label:'Shot',speed:55}};
export const COLORS=['#111827','#ffffff','#dc2626','#2563eb','#facc15','#9333ea'];
// A attack, M midfield, D defense, G goalie, FOGO faceoff specialist, LSM long-stick midfielder,
// SSDM short-stick defensive midfielder.
export const ROLES=['A','M','D','G','FOGO','LSM','SSDM'];
// 👥 Team (shared/planner/people.js): roster positions, and the lines a coach fills from the roster.
// A slot is [label, drill roles it fits]; Use lines puts the slot's player on a drill player with that role.
export const TEAM={positions:ROLES,lineSets:[
  {id:'m',label:'Midfield lines',one:'Midfield line',count:3,slots:[['M',['M','SSDM']],['M',['M','SSDM']],['M',['M','LSM','SSDM']]],fill:['M','SSDM'],open:true},
  {id:'a',label:'Attack',one:'Attack',count:1,slots:[['A',['A']],['A',['A']],['A',['A']]],fill:['A'],open:true},
  {id:'d',label:'Close defense',one:'Defense',count:1,slots:[['D',['D']],['D',['D']],['D',['D']]],fill:['D']},
  {id:'s',label:'Specialists',one:'FO unit',count:2,slots:[['FOGO',['FOGO','M']],['LSM',['LSM','D']]],fill:['FOGO','LSM']},
  {id:'g',label:'Goalies',one:'Goalie',count:2,slots:[['G',['G']]],fill:['G']}]};
export const VIEWS={full:{x:-6,y:-6,w:212,h:FW+12},half:{x:94,y:-6,w:112,h:FW+12},zone:{x:130,y:-6,w:76,h:FW+12},halfL:{x:-6,y:-6,w:112,h:FW+12},zoneL:{x:-6,y:-6,w:76,h:FW+12}};
export const OBJ_NAMES={player:'Player',coach:'Coach',puck:'Ball',pucks:'Balls',cone:'Cone',disc:'Marker',pole:'Pole',net:'Goal',minigoal:'Pug goal',text:'Text',number:'Number',rebounder:'Rebounder',ladder:'Ladder',hurdle:'Hurdle',dummy:'Defender dummy',gear:'Training gear'};
export const GEAR=[['rebounder','Rebounder'],['ladder','Ladder'],['hurdle','Hurdle'],['dummy','Defender dummy']];
// A lacrosse goal seen from above: 6 ft wide (h is half the width), the net coming to a point
// about 7 ft behind the goal line (d). A pug goal is a small practice goal.
export const GOAL={net:{h:YD,d:R2(7/3*YD)},minigoal:{h:R2(2/3*YD),d:2.2}};
export const isGoal=t=>t==='net'||t==='minigoal';
export const ORDER={rebounder:.5,ladder:.4,hurdle:.5,dummy:2.5,number:4.5,text:5,net:0,minigoal:0,disc:1,cone:1,pole:1,pucks:2,player:3,coach:3,puck:4};
export const isMover=o=>o.type==='player'||o.type==='coach';
// Things a line snaps to when it starts or ends on them.
export const SNAP_TYPES=['player','coach','puck'];
// The place-an-object tools, between Select and the line tools.
export const PLACE_TOOLS=[{id:'player',label:'Player'},{id:'coach',label:'Coach'},{id:'puck',label:'Ball'},{id:'cone',label:'Cone'},{id:'disc',label:'Marker'},{id:'pole',label:'Pole'},{id:'gear',label:'Training'},{id:'net',label:'Goal'},{id:'text',label:'Text'},{id:'number',label:'Number'}];
// The toolbar's groups (shared/planner/render.js): each is one button with a flyout menu that
// remembers the last tool used. Ids are PLACE_TOOLS ids and KIND keys.
export const TOOL_GROUPS=[{id:'people',label:'People',tools:['player','coach']},
  {id:'gear',label:'Gear',tools:['puck','net','cone','disc','pole','gear']},
  {id:'running',label:'Running',tools:['skate','carry','dodge','ground','back','pick']},
  {id:'passing',label:'Pass & shoot',tools:['pass','shot']},
  {id:'labels',label:'Labels',tools:['text','number']}];
export const DEF_SETTINGS={teams:{A:{name:'Offense',color:'#1d4ed8'},B:{name:'Defense',color:'#dc2626'}},size:1,orient:'auto',showSteps:true,pwHash:null,field:'stripes',marks:'boys',printStyle:'same',center:{type:'none',text:'',initials:'',image:null},roster:{A:[],B:[]},labelMode:'role',animLines:'all'};
// Field styles (Settings → Look). st: mowing stripes every 10 yards. lo: line opacity; chalk: rough
// chalk lines; grid: a faint 5-yard grid; dark + ink: black lines and text are drawn in ink instead.
export const FIELDS={stripes:{label:'Striped grass',bg:'#4e9a4e',st:{c:'#5aa85a'},ln:'#fff'},
  turf:{label:'Turf',bg:'#2f8f46',st:null,ln:'#fff'},
  white:{label:'Whiteboard (white with green lines)',bg:'#ffffff',st:null,ln:'#16a34a'},
  scout:{label:'Scout card (black and white, prints clean)',bg:'#ffffff',st:null,ln:'#64748b'},
  chalk:{label:'Chalkboard (dark board, chalk lines)',bg:'#27332e',st:null,ln:'#e8ece4',lo:.7,dark:true,ice:'#27332e',ink:'#f8fafc',chalk:true},
  blue:{label:'Blueprint (dark navy, bright lines)',bg:'#0b2545',st:null,ln:'#7dd3fc',lo:.7,dark:true,ice:'#0b2545',ink:'#f8fafc',grid:true}};
// Settings → Look → Markings: which lines the field shows.
export const MARKS=[['boys','Boys / men'],['girls','Girls / women'],['both','Both']];
// ✨ Describe a drill (shared/planner/ai.js): the field facts the AI needs to place players
// and lines. w × h is the drawing area in the same units the drill uses (1 yard = 1.818 units).
const GR=R2(FL-GL);
export const AI_PACK={w:FL,h:FW,unit:'units (1 yard = 1.818 units)',guide:`The field is a 110 × 60 yard field lacrosse field seen from above, drawn in units: x runs 0 to 200 from the left end line to the right end line, y runs 0 to ${FW} from the top sideline to the bottom sideline (1 yard = 1.818 units).
Landmarks: the midfield line is x=100 with the center X (faceoff spot) at (100,${CY}). Goal lines (the goal mouths) are at x=${GL} (left goal) and x=${GR} (right goal), both centered at y=${CY}, 15 yards in from the end lines, so players can go behind the goal. Each goal has a crease circle of radius ${LAX.creaseB} around it that attackers may not step into. Boys' restraining lines are at x=${LAX.restrainB} and x=${R2(FL-LAX.restrainB)} (the offensive and defensive areas are between them and the end lines); boys' wing lines are at y=${R2(CY-LAX.wing)} and y=${R2(CY+LAX.wing)} near midfield. Girls' fields have restraining lines at x=${LAX.restrainG} and x=${R2(FL-LAX.restrainG)}, a center circle of radius ${LAX.circleG}, and an 8-meter arc (radius ${LAX.arc8}) in front of each goal.
Goals are drawn automatically on the goal lines at (${GL},${CY}) (left goal, opening faces right) and (${GR},${CY}) (right goal, opening faces left). Do NOT add "net" objects unless the coach asks for extra goals; use "minigoal" for small practice (pug) goals. To shoot at the right goal, end the shot at about (${R2(GR-1)},${CY}); at the left goal, (${R2(GL+1)},${CY}).
A goalie (role G) stands in the crease just in front of the goal: (${R2(GR-2)},${CY}) for the right goal, (${R2(GL+2)},${CY}) for the left goal. "X" is the spot right behind the goal: (${R2(GR+9)},${CY}) for the right goal. "Goal line extended" (GLE) is the line x=${GR} carried out to the sidelines. "Up top" is about 12 yards in front of the goal (x≈${R2(GR-22)}); "the wings" are at about y=${R2(CY-20)} and y=${R2(CY+20)}.
Unless the coach says otherwise, the offense (team A) attacks the RIGHT goal and settled offense happens in the right offensive area (x ${R2(FL-LAX.restrainB)} to ${R2(FL-GL+12)}). Positions: A attack, M midfield, D close defense (long pole), G goalie, FOGO faceoff specialist, LSM long-stick midfielder, SSDM short-stick defensive midfielder.
A "carry" line is cradling (running with the ball), "dodge" is a ball carrier's change of direction (split, roll, face or bull dodge) and also moves the ball, "ground" is a player running to scoop a loose ball, "pick" is a player setting a pick (screen) for a teammate, "skate" is a run or cut without the ball, "back" is a defender backpedaling, "pass" moves the ball through the air and "shot" is a shot on goal. "Down the field" means toward the right goal. The "puck" object type is the ball and "pucks" is a bucket of balls.`,
  // Photo of a whiteboard sketch: how coaches usually draw this sport.
  sketch:`O or letters (A, M, D) mark offensive players, X marks defenders, and G the goalie; a small triangle is usually a cone. A solid line with an arrow is a run or cut, a wavy (squiggly) line is cradling with the ball, a sharp zigzag near the end is a dodge, a line ending in a short bar (a T) is a pick, a dashed line is a pass, and a double or thick arrow into the goal is a shot. The goal with its crease circle, goal line extended and the restraining line show which part of the field is drawn.`,
  // Examples in the ✨ windows (shared/planner/ai.js AI_PACK.examples).
  examples:{drill:'2v1 to goal: two attackmen start at the restraining line with one defender at the top of the crease. The first attacker cradles in and draws the slide, passes to his teammate on the wing, who shoots past the goalie.',
    change:'For example: add a second defender who slides from the crease, or make it a 3v2',
    plan:'75 minutes, U12 boys, work on ground balls, clearing and shooting. 20 players and 2 goalies, full field.'},
  // Age-group presets for ✨ Plan a practice, in the spirit of USA Lacrosse's athlete development model.
  ages:{U8:`Ages 8 and under. Mostly fun stick skills and small games: cradling, scooping ground balls, short passes to a partner, shooting at a big target with no goalie or a soft ball. Lots of touches, small groups, stations that rotate every 5 to 7 minutes, and small-sided 3v3 or 4v4 games on a short field with pug goals. No long lines, no positions or systems. Practices are about 45 to 60 minutes.`,
    U10:`Ages 9 and 10. Stick skills at speed (both hands), ground balls with a man on, passing and catching on the run, shooting with the goalie, simple 2v1 and 3v2 fast breaks, and small-sided games. One simple offense and the idea of sliding on defense. Drills of 6 to 10 minutes.`,
    U12:`Ages 11 and 12. Skills under pressure plus first team play: ground balls in traffic, dodges (split, face, roll), shooting on the run, 4v3 fast break, simple clears and rides, man-to-man defense with one slide, and faceoffs or draws. Half stations, half team drills, then a scrimmage.`,
    U14:`Ages 13 and 14. Game-speed drills with reads: settled offense with motion (2-3-1 or 1-4-1), dodging and drawing slides, extra-man and man-down basics, clears and rides with all 10 players, faceoff wing play, and transition. Compete in most drills, finish with a game situation.`,
    U16:`High school. High tempo with short, intense drills: 6v6 offense and defense, slide packages, extra-man offense and man-down defense, clears against a 10-man ride, faceoff and wing play, fast breaks and conditioning through pace. Settled offense sets like 2-3-1, 1-4-1 and 2-2-2.`,
    Adult:`Adult or college club players. A short warm-up and line drills, shooting with the goalie, fast breaks, 6v6 offense and defense, then a long scrimmage. Mixed skill levels, so keep patterns simple.`},
  // ✨ Plan a practice age chips: lacrosse says HS for the 15 to 18 group.
  ageLabels:{U16:'HS'}};
// 🧊 3D view (shared/planner/view3d.js, lacrosse's scene in scene3d.js): the drawing's size in units,
// no boards, the two goals (rot 0 opens to the right), and scale: drill units per foot of the shared
// figure (1 foot is 0.606 units; .58 draws players 1.2 times real size so they read on a phone).
// shine: how glossy the grass looks.
export const SCENE3D={w:FL,h:FW,corner:0,boards:0,nets:[{x:GL,y:CY,rot:0},{x:FL-GL,y:CY,rot:180}],scale:.58,shine:4};
