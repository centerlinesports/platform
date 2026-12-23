// Hockey's sport pack: the facts about hockey that the shared planner core
// (shared/planner/) asks for. Plain data only, no imports, so it can load first.
// The rink drawing is in markup.js and the hockey-only controls are in ui.js.

/* ================= sport pack: hockey ================= */
export const APP_VERSION='2026.12.22.27';
// id names the saved data (IndexedDB 'hockeyPlanner', localStorage 'hockeyPlanner.*', files,
// sync gist), so it must never change or coaches lose their plans.
export const SPORT={id:'hockey',name:'Hockey',emoji:'🏒',styleKey:'rinkStyle',styleDefault:'classic',centerSpot:{x:100,y:42.5,r:15},
  // 🟣 Pro only (level.js): toolbar tools 🟢 Rookie and 🔵 Coach leave out. Drills that have them still show them.
  proTools:['lane','onetimer','rebound','ref','linesman','drop']};
// Words the shared screens use for this sport.
export const TERM={surface:'rink',Surface:'Rink',area:'ice',ball:'puck',Ball:'Puck',center:'center ice',Center:'Center ice',centerTip:'double-tap center ice on the rink',moveLines:'Skating lines'};
export const KIND={skate:{label:'Skate',speed:14},carry:{label:'With puck',speed:12},back:{label:'Backward',speed:9},
  // ball: the skater takes the puck along, like With puck (anim.js, constants.js isCarry).
  backpuck:{label:'Back + puck',speed:8,ball:true},pass:{label:'Pass',speed:45},bank:{label:'Board pass',speed:40},shot:{label:'Shot',speed:75},
  // One-timer and rebound are two-part lines that bend at a middle point (bend: the toolbar icon bends too).
  onetimer:{label:'One-timer',speed:55,bend:true},rebound:{label:'Rebound',speed:50,bend:true},
  // A lane is a shaded wedge (shooting or passing lane), not a movement: still means nothing moves along it
  // and it keeps only its two ends; wide gives it a width handle and the Fade/Solid and strength options.
  lane:{label:'Lane',speed:30,still:true,wide:true},
  // 🏒 Faceoff: drawn from the referee (or linesman) holding the puck to the dot. It always takes dur
  // seconds: the puck waits in the official's hand for the first hold of it (the whistle and the
  // lean in), then drops in fall of it. The 3D view adds the official's lean, the centers' crouch and
  // draw, and a low camera on the dot (view3d.js v3Faceoff).
  drop:{label:'Faceoff',speed:30,dur:2.6,hold:.62,fall:.1}};
export const COLORS=['#111827','#dc2626','#2563eb','#16a34a','#ea580c','#9333ea'];
export const ROLES=['F','C','LW','RW','W','D','LD','RD','G'];
// 👥 Team (shared/planner/people.js): roster positions, and the lines a coach fills from the roster.
// A slot is [label, drill roles it fits]: Use lines puts the slot's player on a drill player with
// that role (exact label first). fill: roster positions that go in the set; open: players with no
// position can fill it too.
export const TEAM={positions:['F','C','LW','RW','D','G'],
  posTag:{F:'F',C:'F',LW:'F',RW:'F',W:'F',D:'D',LD:'D',RD:'D',G:'G'}, // 👥 "12F" / "4D" player labels
  lineSets:[
  {id:'f',label:'Forward lines',one:'Line',count:4,slots:[['LW',['LW','W','F']],['C',['C','F']],['RW',['RW','W','F']]],fill:['F','C','LW','RW','W'],open:true},
  {id:'d',label:'Defense pairs',one:'D pair',count:3,slots:[['LD',['LD','D']],['RD',['RD','D']]],fill:['D','LD','RD'],open:true},
  {id:'g',label:'Goalies',one:'Goalie',count:2,slots:[['G',['G']]],fill:['G']}]};
export const VIEWS={full:{x:-2.5,y:-2.5,w:205,h:90},half:{x:97,y:-2.5,w:105.5,h:90},zone:{x:121.5,y:-2.5,w:81,h:90},halfL:{x:-2.5,y:-2.5,w:105.5,h:90},zoneL:{x:-2.5,y:-2.5,w:81,h:90}};
export const OBJ_NAMES={player:'Player',coach:'Coach',ref:'Referee',linesman:'Linesman',puck:'Puck',pucks:'Pucks',cone:'Cone',net:'Net',resurfacer:'Resurfacer',text:'Text',number:'Number',tire:'Tire',stick:'Stick',bumper:'Bumper',gear:'Training gear'};
export const GEAR=[['tire','Tire'],['stick','Stick'],['bumper','Bumper']];
export const ORDER={ref:3,linesman:3,tire:.5,stick:.6,bumper:.5,number:4.5,text:5,net:0,resurfacer:1,cone:1,pucks:2,player:3,coach:3,puck:4};
export const RES_STYLES=[['classic','Classic'],['stripe','Team stripe'],['trail','Wet-ice trail']];
export const isMover=o=>o.type==='player'||o.type==='coach'||o.type==='ref'||o.type==='linesman'||o.type==='resurfacer';
// Things a line snaps to when it starts or ends on them.
export const SNAP_TYPES=['player','coach','ref','linesman','puck','resurfacer'];
// The place-an-object tools, between Select and the line tools.
export const PLACE_TOOLS=[{id:'player',label:'Player'},{id:'coach',label:'Coach'},{id:'ref',label:'Referee'},{id:'linesman',label:'Linesman'},{id:'puck',label:'Puck'},{id:'cone',label:'Cone'},{id:'gear',label:'Training'},{id:'net',label:'Net'},{id:'text',label:'Text'},{id:'number',label:'Number'}];
// The toolbar's groups (shared/planner/render.js): each is one button with a flyout menu that
// remembers the last tool used. Ids are PLACE_TOOLS ids and KIND keys.
export const TOOL_GROUPS=[{id:'people',label:'People',tools:['player','coach','ref','linesman','drop']},
  {id:'gear',label:'Gear',tools:['puck','net','cone','gear']},
  {id:'skating',label:'Skating',tools:['skate','carry','back','backpuck']},
  {id:'passing',label:'Pass & shoot',tools:['pass','bank','shot','onetimer','rebound','lane']},
  {id:'labels',label:'Labels',tools:['text','number']}];
export const DEF_SETTINGS={teams:{A:{name:'Team A',color:'#1d4ed8'},B:{name:'Team B',color:'#dc2626'}},size:1,orient:'auto',showSteps:true,pwHash:null,rinkStyle:'classic',printStyle:'same',center:{type:'none',text:'',initials:'',image:null},roster:{A:[],B:[]},labelMode:'role',animLines:'all'};
// The net seen from above, as in every sport's pack: 6 ft wide (h is half), 3.4 ft deep. sound.js uses it.
export const GOAL={net:{h:3,d:3.4}};
// 🧊 3D view (shared/planner/view3d.js): the rink's shape and gear in feet. Boards 3.5 ft high with
// glass above, rounded corners (radius 28), and the two nets on the goal lines (rot 0 = opening faces right).
export const SCENE3D={backward:tr=>tr.l.kind==='backpuck',w:200,h:85,corner:28,boards:3.5,glass:5,kick:'#f2c94c',goal:{w:6,h:4,d:3.4,color:'#c8102e'},nets:[{x:11,y:42.5,rot:0},{x:189,y:42.5,rot:180}]};
// ✨ Describe a drill (shared/planner/ai.js): the rink facts the AI needs to place players
// and lines. w × h is the drawing area in the same units the drill uses (feet here).
// skip: object types the AI never adds (the resurfacer left the toolbar; saved drills still show theirs).
export const AI_PACK={w:200,h:85,unit:'feet',skip:['resurfacer'],guide:`The rink is an NHL rink seen from above: x runs 0 to 200 feet from the left boards to the right boards, y runs 0 to 85 feet from the top boards to the bottom boards. Corners are rounded (radius 28), so keep players at least 6 feet from the corner curve and 3 feet from the boards.
Landmarks: center ice and the center faceoff dot (100,42.5); red center line x=100; blue lines x=75 (left) and x=125 (right); goal lines x=11 and x=189.
Nets are drawn automatically on the goal lines at (11,42.5) (left net, opening faces right) and (189,42.5) (right net, opening faces left). Do NOT add "net" objects unless the coach asks for extra or mini nets. To shoot at the right net, end the shot at about (188.5,42.5); at the left net, (11.5,42.5).
A goalie stands in the crease just in front of the net: (185.5,42.5) for the right net, (14.5,42.5) for the left net.
End-zone faceoff dots: (31,20.5), (31,64.5), (169,20.5), (169,64.5). Corners for lining players up: top-left (12,12), bottom-left (12,73), top-right (188,12), bottom-right (188,73). Benches are along the top boards near center.
"Down the rink" or "down the ice" means skating the length of the rink toward the far net.`,
  // Photo of a whiteboard sketch: how coaches usually draw this sport.
  sketch:`X, O or letters (F, D, LW, RW) mark skaters and G the goalie; a small triangle is usually a cone, and C or CO is a coach; R or REF is the referee. A shaded wedge from a player to the net or to a teammate is a shooting or passing lane. A solid line is skating, a wavy (squiggly) line is skating with the puck, a dashed line is a pass, a chain of short C-shaped arcs (C-cuts) or a zigzag is skating backward (with dots along it, backward with the puck), and a line ending in two short bars or a double arrow into the net is a shot. Faceoff circles, the blue lines and the red line show which part of the rink is drawn.`,
  // Age-group presets for ✨ Plan a practice (shared/planner/ai.js AI_PLAN_AGES): hockey's own rules,
  // in the spirit of USA Hockey's American Development Model (small areas and stations for the young ages).
  ages:{U8:`Ages 8 and under (Mites). Cross-ice and station-based: split the rink into 3 or 4 stations (each end zone cut in half, or cross-ice thirds), groups rotate every 6 to 8 minutes, nobody waits in a long line. Lots of puck touches, edges and balance, agility through cones, tag and races, shooting at an open net. End with a cross-ice 3-on-3 game with small nets. No full-ice rushes, no systems, no long skating without pucks. Practices are usually 45 to 50 minutes.`,
    U10:`Ages 9 and 10 (Squirts). Mostly stations and small areas (half ice or cross-ice), with one or two simple full-ice flow drills. Puck control under pressure, passing and receiving on the move, shooting in stride, 1-on-1 battles, simple 2-on-1 reads, small-area games with small nets. Drills of 6 to 10 minutes. No systems beyond basic positions.`,
    U12:`Ages 11 and 12 (Peewees). Skill at game speed plus first team play: give and go, 2-on-1 and 3-on-2 rushes, simple D-to-D and wall breakouts, regroups, angling. Half stations, half full-ice flow drills, then a small-area game. Body contact skills only as angling and stick position.`,
    U14:`Ages 13 and 14 (Bantams). Game-speed drills with pressure and reads: breakouts under a forecheck, rushes with a backchecker, net-front and corner battles, D-zone coverage, a first look at power play and penalty kill. Compete in most drills, one team system per practice, finish with a game situation.`,
    U16:`Ages 15 to 18, high school and midget. High tempo with short, intense drills and quick transitions. Full-ice breakouts, neutral-zone regroups, forecheck and D-zone systems, special teams, net-front battles and one-timers. Conditioning comes through the pace of the drills.`,
    Adult:`Adult (beer league) players. A short warm-up, flowing passing and shooting drills with goalies, 2-on-1s and 3-on-2s, then a long scrimmage. Mixed skill levels, so keep patterns simple and avoid heavy conditioning.`}};
