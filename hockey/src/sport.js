// Hockey's sport pack: the facts about hockey that the shared planner core
// (shared/planner/) asks for. Plain data only, no imports, so it can load first.
// The rink drawing is in markup.js and the hockey-only controls are in ui.js.

/* ================= sport pack: hockey ================= */
export const APP_VERSION='2026.12.17';
// id names the saved data (IndexedDB 'hockeyPlanner', localStorage 'hockeyPlanner.*', files,
// sync gist), so it must never change or coaches lose their plans.
export const SPORT={id:'hockey',name:'Hockey',emoji:'🏒',styleKey:'rinkStyle',styleDefault:'classic',centerSpot:{x:100,y:42.5,r:15}};
// Words the shared screens use for this sport.
export const TERM={surface:'rink',Surface:'Rink',area:'ice',ball:'puck',Ball:'Puck',center:'center ice',Center:'Center ice',centerTip:'double-tap center ice on the rink',moveLines:'Skating lines'};
export const KIND={skate:{label:'Skate',speed:14},back:{label:'Backward',speed:9},carry:{label:'With puck',speed:12},pass:{label:'Pass',speed:45},bank:{label:'Board pass',speed:40},shot:{label:'Shot',speed:75}};
export const COLORS=['#111827','#dc2626','#2563eb','#16a34a','#ea580c','#9333ea'];
export const ROLES=['F','C','LW','RW','W','D','LD','RD','G'];
export const VIEWS={full:{x:-2.5,y:-2.5,w:205,h:90},half:{x:97,y:-2.5,w:105.5,h:90},zone:{x:121.5,y:-2.5,w:81,h:90},halfL:{x:-2.5,y:-2.5,w:105.5,h:90},zoneL:{x:-2.5,y:-2.5,w:81,h:90}};
export const OBJ_NAMES={player:'Player',coach:'Coach',puck:'Puck',pucks:'Pucks',cone:'Cone',net:'Net',resurfacer:'Resurfacer',text:'Text',number:'Number',tire:'Tire',stick:'Stick',bumper:'Bumper',gear:'Gear'};
export const GEAR=[['tire','Tire'],['stick','Stick'],['bumper','Bumper']];
export const ORDER={tire:.5,stick:.6,bumper:.5,number:4.5,text:5,net:0,resurfacer:1,cone:1,pucks:2,player:3,coach:3,puck:4};
export const RES_STYLES=[['classic','Classic'],['stripe','Team stripe'],['trail','Wet-ice trail']];
export const isMover=o=>o.type==='player'||o.type==='coach'||o.type==='resurfacer';
// Things a line snaps to when it starts or ends on them.
export const SNAP_TYPES=['player','coach','puck','resurfacer'];
// The place-an-object tools, between Select and the line tools.
export const PLACE_TOOLS=[{id:'player',label:'Player'},{id:'coach',label:'Coach'},{id:'puck',label:'Puck'},{id:'cone',label:'Cone'},{id:'gear',label:'Gear'},{id:'net',label:'Net'},{id:'resurfacer',label:'Resurfacer'},{id:'text',label:'Text'},{id:'number',label:'Number'}];
export const DEF_SETTINGS={teams:{A:{name:'Team A',color:'#1d4ed8'},B:{name:'Team B',color:'#dc2626'}},size:1,orient:'auto',showSteps:true,pwHash:null,rinkStyle:'classic',printStyle:'same',center:{type:'none',text:'',initials:'',image:null},roster:{A:[],B:[]},labelMode:'role',animLines:'all',hlPuck:true};
