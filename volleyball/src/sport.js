// Volleyball's sport pack: the facts about volleyball that the shared planner core
// (shared/planner/) asks for. Plain data only, no imports, so it can load first.
// The court drawing is in markup.js and the volleyball-only controls are in ui.js.

/* ================= sport pack: volleyball ================= */
export const APP_VERSION='2026.12.22.22';
// id names the saved data (IndexedDB 'volleyballPlanner', localStorage 'volleyballPlanner.*', files,
// sync gist), so it must never change or coaches lose their plans.
// The drawing is 24 × 13 meters, 200 units long (the length every planner uses), so M units per
// meter: the 18 × 9 m indoor court with a 3 m free zone behind each end line (room to serve)
// and 2 m beside each sideline. The net is x=100. Our team plays the RIGHT half.
const vbR2=v=>Math.round(v*100)/100;
export const FL=200, M=200/24, FW=vbR2(13*M), CY=vbR2(FW/2);
// Court lines (Settings → Look → Court): indoor 18 × 9 m with attack lines 3 m from the net;
// beach 16 × 8 m with no attack line. len and wid are the half-length and half-width, in meters.
export const COURT_LINES={indoor:{label:'Indoor',len:9,wid:4.5,attack:3},beach:{label:'Beach',len:8,wid:4,attack:0}};
export const SPORT={id:'volleyball',name:'Volleyball',title:'Volleyball Plans',emoji:'🏐',styleKey:'court',styleDefault:'sport',centerSpot:{x:vbR2(100+4.5*M),y:CY,r:12},since:'2026.12.20.1',
  // 🟣 Pro only (level.js): line types 🟢 Rookie and 🔵 Coach leave out. Drills that have them still show them.
  proTools:['block']};
// Words the shared screens use for this sport.
export const TERM={surface:'court',Surface:'Court',area:'court',ball:'ball',Ball:'Ball',center:'court logo',Center:'Court logo',centerTip:'double-tap the middle of our half of the court',moveLines:'Moving lines'};
// skate and back are the core's movement kinds (Move, Shuffle); move:true makes Approach and
// Block move a player too. Serve, Pass, Set and Attack (the core's shot) move the ball.
export const KIND={skate:{label:'Move',speed:24},back:{label:'Shuffle',speed:14},
  approach:{label:'Approach',speed:30,move:true},block:{label:'Block',speed:16,move:true},
  serve:{label:'Serve',speed:70},pass:{label:'Pass',speed:45},set:{label:'Set',speed:36},shot:{label:'Attack',speed:95}};
export const COLORS=['#111827','#ffffff','#dc2626','#2563eb','#facc15','#9333ea'];
// S setter, OH outside hitter, MB middle blocker, OPP opposite, L libero, DS defensive specialist.
export const ROLES=['S','OH','MB','OPP','L','DS'];
// 👥 Team (shared/planner/people.js): roster positions, and the lineups a coach fills from the roster.
// A slot is [label, drill roles it fits]; Use lines puts the slot's player on a drill player with that role.
export const TEAM={positions:ROLES,lineSets:[
  {id:'six',label:'Starting lineups',one:'Lineup',count:2,slots:[['S',['S']],['OH',['OH']],['MB',['MB']],['OPP',['OPP']],['OH',['OH']],['MB',['MB']],['L',['L','DS']]],fill:['S','OH','MB','OPP','L'],open:true},
  {id:'sub',label:'Back-row subs',one:'DS',count:1,slots:[['DS',['DS','L']],['DS',['DS','L']]],fill:['DS']}]};
// Full court, our half (the right side of the net) and Net (the front of our side, with a
// little of theirs). The L views are the same on the other side.
export const VIEWS={full:{x:-3,y:-3,w:206,h:vbR2(FW+6)},half:{x:92,y:-3,w:111,h:vbR2(FW+6)},zone:{x:84,y:-3,w:70,h:vbR2(FW+6)},halfL:{x:-3,y:-3,w:111,h:vbR2(FW+6)},zoneL:{x:46,y:-3,w:70,h:vbR2(FW+6)}};
export const OBJ_NAMES={player:'Player',coach:'Coach',puck:'Ball',pucks:'Ball cart',cone:'Cone',disc:'Spot marker',pole:'Pole',net:'Net',text:'Text',number:'Number',box:'Coach box',mat:'Target mat',pad:'Block pad',ladder:'Ladder',hurdle:'Hurdle',gear:'Training gear'};
export const GEAR=[['box','Coach box'],['mat','Target mat'],['pad','Block pad'],['ladder','Ladder'],['hurdle','Hurdle']];
// A portable net seen from above (for side games): h is half its length, with a post at each end.
export const GOAL={net:{h:vbR2(3*M),d:0}};
export const isGoal=t=>t==='net';
export const ORDER={mat:.3,box:.6,pad:2.5,ladder:.4,hurdle:.5,number:4.5,text:5,net:.2,disc:1,cone:1,pole:1,pucks:2,player:3,coach:3,puck:4};
export const isMover=o=>o.type==='player'||o.type==='coach';
// Things a line snaps to when it starts or ends on them.
export const SNAP_TYPES=['player','coach','puck'];
// The place-an-object tools, between Select and the line tools.
export const PLACE_TOOLS=[{id:'player',label:'Player'},{id:'coach',label:'Coach'},{id:'puck',label:'Ball'},{id:'cone',label:'Cone'},{id:'disc',label:'Spot'},{id:'gear',label:'Training'},{id:'net',label:'Net'},{id:'text',label:'Text'},{id:'number',label:'Number'}];
// The toolbar's groups (shared/planner/render.js): each is one button with a flyout menu that
// remembers the last tool used. Ids are PLACE_TOOLS ids and KIND keys.
export const TOOL_GROUPS=[{id:'people',label:'People',tools:['player','coach']},
  {id:'gear',label:'Gear',tools:['puck','cone','disc','gear','net']},
  {id:'moving',label:'Moving',tools:['skate','back','approach','block']},
  {id:'passing',label:'Ball',tools:['serve','pass','set','shot']},
  {id:'labels',label:'Labels',tools:['text','number']}];
export const DEF_SETTINGS={teams:{A:{name:'Our team',color:'#1d4ed8'},B:{name:'Opponent',color:'#dc2626'}},size:1,orient:'auto',showSteps:true,pwHash:null,court:'sport',lines:'indoor',printStyle:'same',center:{type:'none',text:'',initials:'',image:null},roster:{A:[],B:[]},labelMode:'role',animLines:'all'};
// Court styles (Settings → Look). bg: the floor around the court; fz: the free zone; fl: the court;
// pl: plank stripes (wood); ln: lines; lo: line opacity; dark + ink: black lines and text are
// drawn in ink instead; sand: a speckled sand look; grid: a faint 1-meter drafting grid.
export const COURTS={sport:{label:'Sport court (orange court, blue free zone)',bg:'#1e3a5f',fz:'#2b6cb0',fl:'#e07a3a',ln:'#ffffff'},
  wood:{label:'Hardwood',bg:'#4a3020',fz:'#d9ab72',fl:'#e8c08a',pl:'#e1b67c',ln:'#ffffff'},
  team:{label:'Arena (free zone in team colors)',bg:'#1f2937',fz:'team',fl:'#e8c08a',pl:'#e1b67c',ln:'#ffffff'},
  sand:{label:'Beach sand (blue lines)',bg:'#d8bf86',fz:'#e6cf98',fl:'#ead7a6',ln:'#1d4ed8',sand:true},
  white:{label:'Whiteboard (white with teal lines)',bg:'#ffffff',fz:'#ffffff',fl:'#ffffff',ln:'#0d9488'},
  scout:{label:'Clipboard (black and white, prints clean)',bg:'#ffffff',fz:'#ffffff',fl:'#f8fafc',ln:'#64748b'},
  chalk:{label:'Chalkboard (dark board, chalk lines)',bg:'#27332e',fz:'#27332e',fl:'#2c3a34',ln:'#e8ece4',lo:.7,dark:true,ice:'#27332e',ink:'#f8fafc',chalk:true},
  blue:{label:'Blueprint (dark navy, bright lines)',bg:'#0b2545',fz:'#0b2545',fl:'#0e2d52',ln:'#7dd3fc',lo:.75,dark:true,ice:'#0b2545',ink:'#f8fafc',grid:true}};
// ✨ Describe a drill (shared/planner/ai.js): the court facts the AI needs to place players
// and lines. w × h is the drawing area in the same units the drill uses (1 meter = 8.33 units).
const X=d=>vbR2(100+d*M), Y=l=>vbR2(CY+l*M);
export const AI_PACK={w:FL,h:FW,unit:'units (1 meter = 8.33 units)',guide:`The court is an indoor volleyball court seen from above, drawn in units: x runs 0 to 200 and y runs 0 to ${FW} (1 meter = 8.33 units). The 18 × 9 m court runs from the left end line x=${X(-9)} to the right end line x=${X(9)}, between the sidelines y=${Y(-4.5)} (top) and y=${Y(4.5)} (bottom); outside it is the free zone (3 m behind each end line for serving, 2 m beside the sidelines).
The net is drawn automatically across the court at x=100 (posts just outside the sidelines); do NOT add "net" objects (a net object is a portable net for side games) unless the coach asks for one. The attack lines are 3 m from the net: x=${X(-3)} and x=${X(3)}. The front row plays between the net and the attack line; the back row behind it.
Unless the coach says otherwise, OUR team (team A) is on the RIGHT side of the net (x 100 to ${X(9)}) facing left toward the net, and the opponent (team B) is on the left side. Our six zones (facing the net, the top sideline is on our right): zone 2 right front (${X(1.5)},${Y(-3)}), zone 3 middle front (${X(1.5)},${CY}), zone 4 left front (${X(1.5)},${Y(3)}), zone 1 right back (${X(7)},${Y(-3)}), zone 6 middle back (${X(7)},${CY}), zone 5 left back (${X(7)},${Y(3)}). The setter's target is at the net just right of the middle, about (${X(.8)},${Y(-1.5)}). Our server stands behind our end line at about (${X(10)},${Y(-3)}); the opponent's server at about (${X(-10)},${Y(3)}). The opponent's zones mirror ours: their zone 4 (left front) is at (${X(-1.5)},${Y(-3)}) and their zone 2 at (${X(-1.5)},${Y(3)}).
Line kinds: "skate" is a player moving (run, cover, transition), "back" is a shuffle or backpedal (defenders getting to base), "approach" is a hitter's attack approach to the net (ends where they jump), "block" is a blocker moving along the net to block, "serve" is a serve from behind the end line over the net, "pass" is a forearm pass or dig, "set" is a set (usually from the setter at the target to a hitter at the net), and "shot" is an attack (spike, tip or roll shot) over the net into the other court.
A rally usually goes serve → pass → set → attack, with each line starting where the ball is. "Down the line" means along the sideline; "cross-court" is diagonal. The "puck" object type is the volleyball and "pucks" is a ball cart.`,
  // Photo of a whiteboard sketch: how coaches usually draw this sport.
  sketch:`Players are usually written as letters for their positions (S, OH, MB, OPP, L, DS) or as numbers 1 to 6 for the rotation zones, sometimes in circles; the other team may be X. The net is a line across the middle, and a dashed line near it is the attack line. A solid arrow is a player moving, a curved dashed arrow is a pass or set (a high arc is a set), a straight sharp or double arrow into the other court is an attack, a long arrow from behind the end line is a serve, and a short line along the net (or a T) is a blocker moving to block. Small triangles are cones, rectangles are targets or boxes.`,
  // Examples in the ✨ windows (shared/planner/ai.js AI_PACK.examples).
  examples:{drill:'Serve receive with three passers: a coach serves from the other side; the outside hitters and the libero pass to the setter at the target, who sets the outside hitter. The hitter approaches and attacks cross-court.',
    change:'For example: add a middle blocker who runs a quick, or have the coach serve from a box',
    plan:'90 minutes, 14U girls club, work on serve receive, the 5-1 rotations and blocking. 12 players, one court.'},
  // Age-group presets for ✨ Plan a practice, in the spirit of USA Volleyball's youth guidelines.
  ages:{U8:`Ages 8 and under. Mostly fun ball games with a light or oversized ball and a low net: catch and throw (Newcomb), self-toss and bump, partner tossing, and tiny 1v1 or 2v2 games on a small court. Lots of touches, no lines of waiting, no rotations. About 45 minutes.`,
    U10:`Ages 9 and 10. Basic skills with a light ball and a low net: ready position, forearm passing to a target, overhead passing (setting) to a partner, underhand serving from inside the court, and small-sided 2v2 and 3v3 games. Short drills (5 to 8 minutes), games every practice.`,
    U12:`Ages 11 and 12. Skills under some pressure plus first team play: passing a served ball to a target, setting to the outside, serving from the end line (underhand or overhand float), the approach and arm swing, the W or 3-passer serve receive, a 4-2 or 6-2, base defense and covering the hitter. Lots of game-like reps, then 6v6 or 4v4 games.`,
    U14:`Ages 13 and 14. Game-speed drills with reads: serve receive with 3 passers, a 5-1 or 6-2 with all six rotations, quick sets to the middle, blocking footwork and the double block, perimeter defense, transition off the net, and serving to zones. Finish with wash drills or 6v6.`,
    U16:`High school. High tempo with competitive drills: serve and pass, all six rotations of a 5-1, a quick, a slide and a back-row attack, read blocking, perimeter or rotational defense, free-ball and down-ball transition, and wash drills scored by rally. Serving under pressure every practice.`,
    Adult:`Adult or college club players. A short dynamic warm-up and pepper, serving and passing, hitting lines with blockers, team defense, then 6v6 or queen of the court. Mixed skill levels, so keep systems simple.`},
  // ✨ Plan a practice age chips: volleyball says HS for the 15 to 18 group.
  ageLabels:{U16:'HS'}};
// 🧊 3D view (shared/planner/view3d.js, volleyball's scene in scene3d.js): the drawing's size in
// units, no boards or goals, and scale 2 (units per foot of the shared figure, so players stand
// about 1.85 m tall; 1 m is 8.33 units). shine: how glossy the floor looks.
export const SCENE3D={w:FL,h:FW,corner:0,boards:0,nets:[],scale:2,shine:40};
