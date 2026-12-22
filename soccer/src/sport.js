// Soccer's sport pack: the facts about soccer that the shared planner core
// (shared/planner/) asks for. Plain data only, no imports, so it can load first.
// The field drawing is in markup.js and the soccer-only controls are in ui.js.

/* ================= sport pack: soccer ================= */
export const APP_VERSION='2026.12.22.14';
// id names the saved data (IndexedDB 'soccerPlanner', localStorage 'soccerPlanner.*', files,
// sync gist), so it must never change or coaches lose their plans.
// Field: 105 × 68 m pitch drawn 200 units long (MU units per metre).
export const FL=200, MU=200/105, FW=Math.round(68*MU*100)/100, CY=FW/2;
export const SPORT={id:'soccer',name:'Soccer',emoji:'⚽',styleKey:'field',styleDefault:'stripes',centerSpot:{x:100,y:CY,r:17.5}};
// Words the shared screens use for this sport.
export const TERM={surface:'field',Surface:'Field',area:'field',ball:'ball',Ball:'Ball',center:'center logo',Center:'Center logo',centerTip:'double-tap the center circle on the field',moveLines:'Running lines'};
export const KIND={skate:{label:'Run',speed:14},back:{label:'Backpedal',speed:8},carry:{label:'Dribble',speed:11},pass:{label:'Pass',speed:34},shot:{label:'Shot',speed:60}};
export const COLORS=['#111827','#ffffff','#dc2626','#2563eb','#facc15','#9333ea'];
export const ROLES=['F','W','M','D','G'];
// 👥 Team (shared/planner/people.js): roster positions; no line sets in this sport.
export const TEAM={positions:ROLES,lineSets:null};
export const VIEWS={full:{x:-6,y:-6,w:212,h:FW+12},half:{x:94,y:-6,w:112,h:FW+12},zone:{x:128,y:-6,w:78,h:FW+12},halfL:{x:-6,y:-6,w:112,h:FW+12},zoneL:{x:-6,y:-6,w:78,h:FW+12}};
export const OBJ_NAMES={player:'Player',coach:'Coach',puck:'Ball',pucks:'Balls',cone:'Cone',disc:'Marker',pole:'Pole',net:'Goal',minigoal:'Mini goal',text:'Text',number:'Number',hurdle:'Hurdle',ladder:'Ladder',mannequin:'Mannequin',gear:'Training gear'};
export const GEAR=[['hurdle','Hurdle'],['ladder','Ladder'],['mannequin','Mannequin']];
export const GOAL={net:{h:6.97,d:3.8},minigoal:{h:3,d:2.2}};
export const isGoal=t=>t==='net'||t==='minigoal';
export const ORDER={hurdle:.5,ladder:.4,mannequin:2.5,number:4.5,text:5,net:0,minigoal:0,disc:1,cone:1,pole:1,pucks:2,player:3,coach:3,puck:4};
export const isMover=o=>o.type==='player'||o.type==='coach';
// Things a line snaps to when it starts or ends on them.
export const SNAP_TYPES=['player','coach','puck'];
// The place-an-object tools, between Select and the line tools.
export const PLACE_TOOLS=[{id:'player',label:'Player'},{id:'coach',label:'Coach'},{id:'puck',label:'Ball'},{id:'cone',label:'Cone'},{id:'disc',label:'Marker'},{id:'pole',label:'Pole'},{id:'gear',label:'Training'},{id:'net',label:'Goal'},{id:'text',label:'Text'},{id:'number',label:'Number'}];
// The toolbar's groups (shared/planner/render.js): each is one button with a flyout menu that
// remembers the last tool used. Ids are PLACE_TOOLS ids and KIND keys.
export const TOOL_GROUPS=[{id:'people',label:'People',tools:['player','coach']},
  {id:'gear',label:'Gear',tools:['puck','net','cone','disc','pole','gear']},
  {id:'running',label:'Running',tools:['skate','back','carry']},
  {id:'passing',label:'Pass & shoot',tools:['pass','shot']},
  {id:'labels',label:'Labels',tools:['text','number']}];
export const DEF_SETTINGS={teams:{A:{name:'Team A',color:'#1d4ed8'},B:{name:'Team B',color:'#dc2626'}},size:1,orient:'auto',showSteps:true,pwHash:null,field:'stripes',printStyle:'same',center:{type:'none',text:'',initials:'',image:null},roster:{A:[],B:[]},labelMode:'role',animLines:'all'};
export const FIELDS={stripes:{label:'Striped grass',bg:'#5aa85a',st:{c:'#64b464',dir:'v',n:14},ln:'#fff'},checker:{label:'Stadium checkerboard',bg:'#3f9a46',st:{c:'#48a650',dir:'chk',n:12},ln:'#fff'},bands:{label:'Horizontal stripes',bg:'#4f9d55',st:{c:'#5aab60',dir:'h',n:8},ln:'#fff'},flat:{label:'Classic coaching board',bg:'#2f8f46',st:null,ln:'#fff'},white:{label:'Whiteboard (white with green lines)',bg:'#ffffff',st:null,ln:'#16a34a'}};
// ✨ Describe a drill (shared/planner/ai.js): the field facts the AI needs to place players
// and lines. w × h is the drawing area in the same units the drill uses (1 metre = 1.905 units).
export const AI_PACK={w:FL,h:FW,unit:'units (1 metre = 1.905 units)',guide:`The field is a 105 × 68 metre pitch seen from above, drawn in units: x runs 0 to 200 from the left goal line to the right goal line, y runs 0 to ${FW} from the top touchline to the bottom touchline (1 metre = 1.905 units).
Landmarks: center spot (100,${CY}); halfway line x=100; center circle radius 17.4.
Goals are drawn automatically in the middle of each goal line at (0,${CY}) (left) and (200,${CY}) (right), 14 units wide. Do NOT add "net" objects unless the coach asks for extra goals; use "minigoal" for small goals. To shoot at the right goal, end the shot at about (199,${CY}); at the left goal, (1,${CY}).
Penalty areas: x 0 to 31.4 (left) and 168.6 to 200 (right), y 26.4 to 103.2. Goal areas: x 0 to 10.5 and 189.5 to 200, y 47.3 to 82.2. Penalty spots (21,${CY}) and (179,${CY}).
A goalkeeper stands just in front of the goal: (196,${CY}) right, (4,${CY}) left. Corners: top-left (2,2), bottom-left (2,${Math.round((FW-2)*10)/10}), top-right (198,2), bottom-right (198,${Math.round((FW-2)*10)/10}).
"Down the field" means toward the far goal. The "puck" object type is the ball and "pucks" is a pile of balls.`,
  // Photo of a whiteboard sketch: how coaches usually draw this sport.
  sketch:`X, O or numbers mark players and GK the goalkeeper; a small triangle or dot is usually a cone, and C is a coach. A solid line is a run without the ball, a wavy (squiggly) line is dribbling, a dashed line is a pass, and a double or thick arrow is a shot. The penalty box, the halfway line and the center circle show which part of the field is drawn.`};
// 🧊 3D view (shared/planner/view3d.js, soccer's scene in scene3d.js): the drawing's size in units, no
// boards, the two goals (7.32 × 2.44 m inside the posts) and scale: drill units per foot of the shared
// figure. .52 draws players about 1.2 times real size so they read on a phone. shine: grass, so none.
export const SCENE3D={w:FL,h:FW,corner:0,boards:0,nets:[{x:0,y:CY,rot:0},{x:FL,y:CY,rot:180}],goal:{w:2*GOAL.net.h,h:2.44*MU,d:GOAL.net.d,color:'#ffffff'},scale:.52,shine:0};
