// Soccer's starting content: the sample plan, built-in plan templates, library tags, the
// Playbook (formations and starter plays from plays.js) and the drawn starter practices by age.
import { newDrill, newPlan } from '../../shared/planner/data.js';
import { CY } from './sport.js';
import { clone, uid } from '../../shared/planner/util.js';
import { STARTER_DRILLS } from './drills.js';
import { SC_BOOKS, SC_FORMS, SC_PACK } from './plays.js';

const scPick=id=>{ const e=STARTER_DRILLS.find(x=>x.id===id); if(!e) throw new Error('no drill '+id); return e; };

/* ================= sample plan ================= */
export function samplePlan(){
  const p=newPlan('Sample practice'); p.sample=true; p.drills=[];
  const o=(type,x,y,extra={})=>({id:uid(),type,x,y,...extra});
  const P=(role,num,team,x,y)=>o('player',x,y,{role,num,team});
  const L=(kind,pts,color,step,extra={})=>({id:uid(),kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x,y})),...extra});
  const w=newDrill('Warm-up: dribble slalom'); w.minutes=10; w.view='half';
  w.notes='Dribble in and out of the cones using both feet.\nSmall touches, head up between cones. Jog back and repeat.';
  w.objects=[P('M',1,'A',112,35),o('puck',114.5,35),P('M',2,'A',112,95),o('puck',114.5,95)];
  for(const x of [128,143,158,173]){ w.objects.push(o('cone',x,35),o('cone',x,95)); }
  w.lines=[L('carry',[[112,35],[128,26],[143,44],[158,26],[173,44],[188,35]],'#111827',1),L('carry',[[112,95],[128,86],[143,104],[158,86],[173,104],[188,95]],'#2563eb',1)];
  const r=newDrill('2v1 to goal'); r.minutes=15; r.view='half';
  r.notes='F1 dribbles wide, F2 makes a run through the middle.\nD1 backpedals and delays.\nF1 passes across, F2 finishes first time.';
  r.objects=[P('F',1,'A',130,40),P('F',2,'A',130,90),P('D',1,'B',160,64),P('G',1,'B',196,CY),o('puck',132.5,40),o('pucks',104,CY),o('cone',118,20),o('cone',118,110),o('coach',108,122,{num:1})];
  r.lines=[
    L('carry',[[130,40],[148,38],[163,45]],'#111827',1),
    L('skate',[[130,90],[150,92],[168,84]],'#2563eb',1),
    L('back',[[160,64],[176,66]],'#dc2626',1,{stop:true}),
    L('pass',[[165,46],[168,84]],'#111827',2),
    L('skate',[[163,45],[176,50],[185,56]],'#111827',2),
    L('shot',[[168,84],[199,58]],'#111827',3)];
  p.drills=[w,r]; p.sample=p.updated; return p; // sample===updated means never edited
}

/* ================= plan templates and drill tags ================= */
export const BUILTIN_TPL=[
  {id:'b60',name:'60 min team practice',drills:[['Warm-up with the ball',10,'Dribbling, dynamic stretches.'],['Passing and receiving',10,'Two-touch, first touch away from pressure.'],['Rondo',10,'4v1 or 5v2, quick passing.'],['Finishing',12,'Shots after a pass or a dribble.'],['Small-sided game',13,'4v4 with goals, quick decisions.'],['Cool-down',5,'']]},
  {id:'b45',name:'45 min U8 stations',drills:[['Warm-up and fun',7,'Tag with a ball, red light green light.'],['Stations (rotate every 8 min)',24,'Three stations: dribbling, passing, shooting.'],['Small-sided game',10,'3v3, no goalkeepers.'],['Wrap-up',4,'Water, high fives.']]},
  {id:'b75',name:'75 min with goalkeepers',drills:[['Warm-up and keeper handling',10,''],['Possession',15,'Rondos into positional play.'],['Build-up from the back',15,'Keeper and back line, play through the thirds.'],['Attacking patterns',15,'Overlaps, crosses and finishing.'],['Set pieces',8,'Corners and free kicks.'],['Scrimmage',12,'']]}];
export const TAG_PRESETS=['Warm-up','Dribbling','Passing','Shooting','Finishing','Crossing','Combination','Possession','Rondos','Pressing','Defending','1v1','Transitions','Build-out','Small-sided games','Goalkeepers','Set pieces','Conditioning','Cool-down','Fun','Full field','Half field','Stations','U8','U10','U12','U14','U16+'];

/* ================= Playbook (shared/planner/playbook.js) ================= */
// The starting Playbook on a new device: a few plays from the pack, as the coach's own copies.
function samplePlays(){ return ['sp-overlap','sp-wall','sp-counter','sp-press','sp-cknear','sp-fk','sp-gk'].map(id=>{ const e=SC_PACK.find(x=>x.id===id), d=clone(e.drill);
  d.id=uid(); d.objects.forEach(o=>o.id=uid()); d.lines.forEach(l=>l.id=uid()); return d; }); }
// Soccer keeps Plans (Practice) as the first tab: practice is what soccer coaches plan most.
export const PLAYBOOK={view:'half',first:false,formations:SC_FORMS,samples:samplePlays,pack:SC_PACK,books:SC_BOOKS,
  sides:[['offense','Formations'],['defense','Pressing'],['special','Set pieces'],['flag','Build-out']],
  packFilters:['Attack','Defense','Press','Set piece','Corner','Free kick','Build-out','7 v 7','9 v 9'],
  hint:'Plays start from a formation (4-3-3, 4-4-2, 3-2-3, 2-3-1…) or a set piece. Tap ⇄ Flip to run it down the other side.',
  how:{air:'Walk-through',scout:'vs scout team'},
  tags:['Attack','Defense','Wide','Cross','Combination','Switch','Run in behind','Transition','Press','Shape','Set piece','Corner','Free kick','Throw-in','Penalty','Build-out','Goal kick','Kickoff','7 v 7','9 v 9'],
  // How a play is flipped: top ↔ bottom of the field (left wing ↔ right wing).
  flipWords:[['Right','Left'],['right','left'],['top','bottom']],
  sheetHint:'Attack, Corner, Free kick, Press…'};

// The starter drill pack (drills.js) in the drill library, and drawn starter practices by age
// in ＋ New plan: [drill id, minutes] pairs; minutes add up to the length.
export const STARTER_PACK=STARTER_DRILLS;
const scPlan=(id,age,name,list)=>({id,age,name,drills:list.map(([k,m])=>{ const d=clone(scPick(k).drill); d.minutes=m; return d; })});
export const STARTER_PLANS=[
  scPlan('sU8','U8','U8 · 45 min fun and dribbling',[['sd-redlight',6],['sd-gates',8],['sd-sharks',7],['sd-pairs',7],['sd-3v3',17]]),
  scPlan('sU10','U10','U10 · 60 min skills and small games',[['sd-slalom',8],['sd-turns',8],['sd-pairs',8],['sd-wallpass',10],['sd-2v1',10],['sd-3v3',16]]),
  scPlan('sU12','U12','U12 · 75 min passing, 1 v 1 and building out',[['sd-triangle',8],['sd-rondo41',8],['sd-1v1gate',8],['sd-layoff',10],['sd-2v1',10],['sd-buildout',10],['sd-4v4',21]]),
  scPlan('sU14','U14','U14 · 90 min combinations, crossing and pressing',[['sd-ladder',6],['sd-rondo52',10],['sd-third',10],['sd-1v1def',8],['sd-crossing',12],['sd-3v2',12],['sd-press2',10],['sd-scrimmage',22]]),
  scPlan('sHS','HS','High school · 100 min possession and transition',[['sd-ladder',6],['sd-rondo52',10],['sd-keepaway',10],['sd-turnshoot',10],['sd-cutback',10],['sd-transition',14],['sd-switch',12],['sd-corners',8],['sd-scrimmage',20]]),
  scPlan('sGK','GK','Goalkeepers · 45 min keeper session',[['sd-gkhands',10],['sd-gkdive',10],['sd-buildout',10],['sd-freekick',8],['sd-corners',7]])];
