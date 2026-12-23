// Baseball's sport pack: the facts about the baseball diamond that the shared planner core
// (shared/planner/) asks for. Plain data only, no imports, so it can load first.
// The field drawing is in markup.js and the baseball-only controls are in ui.js.

/* ================= sport pack: baseball ================= */
export const APP_VERSION='2026.12.22.35';
// id names the saved data (IndexedDB 'baseballPlanner', localStorage 'baseballPlanner.*', files,
// sync gist), so it must never change or coaches lose their plans.
//
// The drawing is 200 units wide and FW tall, home plate near the bottom (HP), center field at the
// top. The infield is ALWAYS drawn the same size (BASE units from base to base), whatever the
// field size in Settings → Look → Field size: a Little League 60 ft diamond and a 90 ft diamond
// look alike, only the mound distance, the infield grass and the fences change. So every drill
// and play lines up at every level. Positions in drills are written in feet on a 90 ft diamond
// (U units per foot); on a smaller field they mean "the same spot, in proportion".
const R2=v=>Math.round(v*100)/100;
export const FL=200, FW=212, BASE=38, U=38/90, HP={x:100,y:180};
// Field sizes: base path, pitching distance, fence down the lines and to center, infield grass
// radius from the rubber, mound (or softball pitching circle) radius and the backstop, in feet.
export const DIAMONDS={
  hs:{label:'High school (90 ft)',base:90,mound:60.5,line:330,cf:400,grass:95,moundR:9,back:60,track:15},
  mid:{label:'13U 50/70 (70 ft)',base:70,mound:50,line:250,cf:300,grass:75,moundR:8,back:40,track:10},
  ll:{label:'Little League (60 ft)',base:60,mound:46,line:200,cf:215,grass:50,moundR:5,back:25,track:8},
  sb:{label:'Softball (60 ft)',base:60,mound:43,line:200,cf:220,grass:60,circle:8,back:25,track:8}};
export const SPORT={id:'baseball',name:'Baseball',title:'Baseball & Softball Plans',emoji:'⚾',styleKey:'field',styleDefault:'stripes',centerSpot:{x:100,y:95,r:15},since:'2026.12.19.23',
  // Names of the views in the drill library and the exchange (the core says Half field and Zone).
  viewNames:{full:'Full field',half:'Infield',zone:'Plate',halfL:'Infield',zoneL:'Plate'},
  // ⇄ Flip in the Playbook mirrors top and bottom, which a diamond does not have.
  noFlip:true,
  // 🟣 Pro only (level.js): line types 🟢 Rookie and 🔵 Coach leave out. Drills that have them still show them.
  proTools:['back','slide']};
// Words the shared screens use for this sport.
export const TERM={surface:'field',Surface:'Field',area:'field',ball:'ball',Ball:'Ball',center:'field logo',Center:'Field logo',centerTip:'double-tap shallow center field',moveLines:'Running lines'};
// skate/back/carry are the core's movement kinds. Slide moves only the runner (move:true); Pitch,
// Ground ball and Fly ball move the ball like a throw (the core's pass), each drawn its own way.
export const KIND={skate:{label:'Run',speed:11},back:{label:'Shuffle',speed:5},carry:{label:'Run with ball',speed:10},
  slide:{label:'Slide',speed:9,move:true},
  pass:{label:'Throw',speed:34},pitch:{label:'Pitch',speed:42},grounder:{label:'Ground ball',speed:24},fly:{label:'Fly ball',speed:22}};
export const COLORS=['#111827','#ffffff','#dc2626','#2563eb','#facc15','#9333ea'];
// The nine positions, IF and OF (any infielder or outfielder, for drills), B (batter) and R (base runner).
export const ROLES=['P','C','1B','2B','3B','SS','LF','CF','RF','IF','OF','B','R'];
const FIELD9=['P','C','1B','2B','3B','SS','LF','CF','RF'];
// 👥 Team (shared/planner/people.js): roster positions, and the lines a coach fills from the roster.
// A slot is [label, drill roles it fits]; Use lines puts the slot's player on a drill player with that role.
export const TEAM={positions:[...FIELD9,'IF','OF','UT','DH'],lineSets:[
  {id:'d',label:'Starting defense',one:'Defense',count:2,slots:FIELD9.map(r=>[r,[r]]),fill:FIELD9,open:true},
  {id:'p',label:'Pitching staff',one:'Pitcher',count:4,slots:[['P',['P']]],fill:['P']},
  {id:'c',label:'Catchers',one:'Catcher',count:2,slots:[['C',['C']]],fill:['C']}]};
// Full field, Infield, and Plate (home plate and the mound). The diamond has no other end, so the
// left-end views (halfL, zoneL) are the same as the right ones and the ⇄ end button is hidden.
const V_IN={x:46,y:104,w:108,h:108}, V_PL={x:66,y:138,w:68,h:74};
export const VIEWS={full:{x:-4,y:2,w:208,h:FW-2},half:V_IN,zone:V_PL,halfL:V_IN,zoneL:V_PL};
export const OBJ_NAMES={player:'Player',coach:'Coach',puck:'Ball',pucks:'Bucket of balls',cone:'Cone',disc:'Marker',net:'L-screen',minigoal:'Hitting net',base:'Base',tee:'Batting tee',text:'Text',number:'Number',rebounder:'Pitchback',ladder:'Ladder',hurdle:'Hurdle',gear:'Training gear'};
export const GEAR=[['tee','Batting tee'],['base','Base'],['rebounder','Pitchback'],['ladder','Ladder'],['hurdle','Hurdle']];
// An L-screen (protects the pitcher in batting practice) and a hitting net, seen from above.
// h is half the width and d the depth, in units. rot 0 = the screen faces +x (right).
export const GOAL={net:{h:3.2,d:2.4},minigoal:{h:3,d:1.2}};
export const isGoal=t=>t==='net'||t==='minigoal';
export const ORDER={base:.2,rebounder:.5,ladder:.4,hurdle:.5,tee:.6,number:4.5,text:5,net:.7,minigoal:.7,disc:1,cone:1,pucks:2,player:3,coach:3,puck:4};
export const isMover=o=>o.type==='player'||o.type==='coach';
// Things a line snaps to when it starts or ends on them.
export const SNAP_TYPES=['player','coach','puck'];
// The place-an-object tools, between Select and the line tools.
export const PLACE_TOOLS=[{id:'player',label:'Player'},{id:'coach',label:'Coach'},{id:'puck',label:'Ball'},{id:'cone',label:'Cone'},{id:'disc',label:'Marker'},{id:'gear',label:'Training'},{id:'net',label:'Screen'},{id:'text',label:'Text'},{id:'number',label:'Number'}];
// The toolbar's groups (shared/planner/render.js): each is one button with a flyout menu that
// remembers the last tool used. Ids are PLACE_TOOLS ids and KIND keys. The tour needs 'people'
// and 'passing'.
export const TOOL_GROUPS=[{id:'people',label:'People',tools:['player','coach']},
  {id:'gear',label:'Gear',tools:['puck','gear','net','cone','disc']},
  {id:'running',label:'Running',tools:['skate','carry','slide','back']},
  {id:'passing',label:'Throw & hit',tools:['pass','pitch','grounder','fly']},
  {id:'labels',label:'Labels',tools:['text','number']}];
export const DEF_SETTINGS={teams:{A:{name:'Defense',color:'#1d4ed8'},B:{name:'Offense',color:'#dc2626'}},size:1.3,orient:'h',showSteps:true,pwHash:null,field:'stripes',diamond:'ll',printStyle:'same',center:{type:'none',text:'',initials:'',image:null},roster:{A:[],B:[]},labelMode:'role',animLines:'all'};
// Field styles (Settings → Look). dirt: the infield and warning track colour (none on the
// whiteboard looks: only their outlines). st: mowing stripes. lo: line opacity; chalk: rough chalk
// lines; grid: a faint grid; dark + ink: black lines and text are drawn in ink instead.
export const FIELDS={stripes:{label:'Striped grass',bg:'#3f8f3f',st:{c:'#4b9c4a'},out:'#2f6f34',dirt:'#c98a5a',ln:'#fff'},
  turf:{label:'Turf',bg:'#2f8f46',st:null,out:'#24703a',dirt:'#a4553a',ln:'#fff'},
  white:{label:'Whiteboard (white with green lines)',bg:'#ffffff',st:null,ln:'#16a34a'},
  scout:{label:'Scout card (black and white, prints clean)',bg:'#ffffff',st:null,ln:'#64748b'},
  chalk:{label:'Chalkboard (dark board, chalk lines)',bg:'#27332e',st:null,ln:'#e8ece4',lo:.75,dark:true,ice:'#27332e',ink:'#f8fafc',chalk:true},
  blue:{label:'Blueprint (dark navy, bright lines)',bg:'#0b2545',st:null,ln:'#7dd3fc',lo:.75,dark:true,ice:'#0b2545',ink:'#f8fafc',grid:true}};
// ✨ Describe a drill (shared/planner/ai.js): the field facts the AI needs to place players
// and lines. w × h is the drawing area in the same units the drill uses.
const ft=(x,y)=>`(${R2(HP.x+x*U)},${R2(HP.y-y*U)})`;
export const AI_PACK={w:FL,h:FW,unit:'units (on a 90 ft diamond, 1 foot = 0.42 units)',
  views:'"full" for the whole field, "half" for the infield and "zone" for home plate and the mound',
  guide:`The field is a baseball diamond seen from above, home plate at the bottom and center field at the top: x runs 0 to 200 from left to right, y runs 0 to ${FW} from the top (the center field fence) to the bottom (behind home plate). On a 90 ft diamond 1 foot = 0.42 units; on smaller fields the infield is drawn the same size.
Landmarks: home plate ${ft(0,0)}, first base ${ft(63.64,63.64)}, second base ${ft(0,127.28)}, third base ${ft(-63.64,63.64)}, the pitcher's rubber ${ft(0,60.5)}. The first-base foul line runs from home up and to the right, the third-base line up and to the left, both at 45°, out to the foul poles (on a 90 ft field near (2,82) and (198,82)). Fair territory is between the foul lines. The center field fence is near (100,12).
Usual spots: P ${ft(0,58)}, C ${ft(0,-10)}, 1B ${ft(58,82)}, 2B ${ft(32,135)}, SS ${ft(-32,135)}, 3B ${ft(-58,82)}, LF ${ft(-150,240)}, CF ${ft(0,300)}, RF ${ft(150,240)}. A right-handed batter (B) stands at ${ft(-6,1)}, a left-handed one at ${ft(6,1)}. Base runners (R) lead off toward the next base: a runner on first at ${ft(52,76)}, on second at ${ft(-8.5,118.8)}, on third at ${ft(-58.7,55.9)}. Base coaches stand in the coach's boxes at ${ft(84,52)} (first) and ${ft(-84,52)} (third).
Team A is the defense (the fielders, roles P, C, 1B, 2B, 3B, SS, LF, CF, RF) and team B the offense (B batter, R runners). A coach hitting fungoes stands at home plate with a "pucks" bucket of balls beside him.
A "pass" line is a throw, "pitch" is a pitch to the catcher, "grounder" is a ground ball (a batted or fungo ball on the ground), "fly" is a fly ball or pop-up, "skate" is a run (a fielder or a runner), "carry" is a fielder running with the ball (to tag a runner or a base), "slide" is a runner sliding into a base, and "back" is a shuffle (a lead-off, a shuffle step). The "puck" object type is the ball, "pucks" is a bucket of balls, "net" is an L-screen in front of the pitcher, "minigoal" is a hitting net, and "tee", "base" (a loose base for drills) are training gear.`,
  // Photo of a whiteboard sketch: how coaches usually draw this sport.
  sketch:`The diamond is drawn as a square standing on one corner (home plate at the bottom) with the foul lines going out. Fielders are written as circles or position numbers (1 pitcher, 2 catcher, 3 first base, 4 second base, 5 third base, 6 shortstop, 7 left field, 8 center field, 9 right field) or letters (P, C, 1B, SS…); runners are often R or a filled circle. A solid arrow is a run, a dashed line a throw, a wavy or bouncing line a ground ball, and a curved dashed arc a fly ball.`,
  // Examples in the ✨ windows (shared/planner/ai.js AI_PACK.examples).
  examples:{drill:'Coach hits ground balls to the shortstop from home plate. The shortstop fields, throws to first base, and the first baseman throws home to the catcher.',
    change:'For example: add a runner on first and make it a double play, or hit it to the second baseman instead',
    plan:'90 minutes, 11U baseball, work on throwing, ground balls and base running. 12 players and 3 coaches, one field and a batting cage.'},
  // Age-group presets for ✨ Plan a practice, in the spirit of USA Baseball's long-term athlete development plan.
  ages:{U8:`Ages 8 and under (tee ball and coach pitch). Mostly fun and lots of touches: throwing and catching with a partner, fielding rollers, hitting off a tee and soft toss, running the bases, and small games. Stations that rotate every 8 to 10 minutes, no standing in long lines. Practices are about 60 minutes.`,
    U10:`Ages 9 and 10. Throwing mechanics, catching fly balls, fielding ground balls and throwing to first, hitting (tee, soft toss, front toss), base running (run through first, round the bag), and simple game situations. Drills of 8 to 12 minutes, lots of stations.`,
    U12:`Ages 11 and 12. Skills plus team defense: cutoffs and relays, covering bases, double plays, bunt defense, rundowns, pitchers' fielding practice, catchers blocking and throwing, leads and steals, and live batting practice. Half stations, half team defense, then a situations scrimmage.`,
    U14:`Ages 13 and 14 (50/70 and big field). Game-speed defense with runners: first-and-third defense, pickoffs, double plays, cutoffs and relays to every base, bunt plays, rundowns, and live situations. Bullpens on a pitch count, and batting practice with a plan.`,
    U16:`High school. Efficient, high-tempo practice: team defense (bunt coverages, first-and-third, pickoffs, relays), position work, bullpens on a pitch count, batting practice in rounds with stations, base running reads, and live situations.`,
    Adult:`Adult or college club players. A throwing program, infield and outfield practice, batting practice, then live situations or a scrimmage. Mixed skill levels, so keep patterns simple.`},
  // ✨ Plan a practice age chips: baseball says HS for the 15 to 18 group.
  ageLabels:{U16:'HS'}};
// 🧊 3D view (shared/planner/view3d.js, baseball's ballpark in scene3d.js): the drawing's size in
// units, no boards or goals, and scale .48 (units per foot of the shared figure × 1/1.25), so
// players read from the stands at every field size. shine 0: grass is not glossy.
export const SCENE3D={w:FL,h:FW,corner:0,boards:0,nets:[],scale:.48,shine:0};
