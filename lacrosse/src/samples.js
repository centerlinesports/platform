// Lacrosse's starting content: the sample plan, built-in plan templates, library tags, the
// Playbook (formations and starter plays from plays.js) and the drawn starter practices by age.
import { newPlan } from '../../shared/planner/data.js';
import { clone, uid } from '../../shared/planner/util.js';
import { STARTER_DRILLS } from './drills.js';
import { LX_BOOKS, LX_FORMS, LX_PACK } from './plays.js';

const lxPick=id=>{ const e=STARTER_DRILLS.find(x=>x.id===id); if(!e) throw new Error('no drill '+id); return e; };
// A fresh copy of a starter drill with new ids (lines keep pointing at no actor, so ids can change).
const lxCopy=(id,min)=>{ const d=clone(lxPick(id).drill); d.id=uid(); d.objects.forEach(o=>o.id=uid()); d.lines.forEach(l=>l.id=uid()); if(min) d.minutes=min; return d; };

/* ================= sample plan ================= */
// The offense attacks the right goal. Three drawn drills from the starter pack.
export function samplePlan(){
  const p=newPlan('Sample practice'); p.sample=true;
  p.drills=[lxCopy('lx-linedrill',10),lxCopy('lx-gbscoop',10),lxCopy('lx-2v1',15)];
  p.sample=p.updated; return p; // sample===updated means never edited
}

/* ================= plan templates and drill tags ================= */
export const BUILTIN_TPL=[
  {id:'b90',name:'90 min high school practice',drills:[['Dynamic warm-up',10,'Lines, high knees, carioca, form running.'],['Line drills and box passing',10,'Both hands, catch on the move.'],['Ground balls',8,'Man and ball, 2 v 1.'],['Individual (position groups)',15,'Attack feeding and finishing, middies dodging, D approach, goalies.'],['Fast breaks',12,'4 v 3, then 3 v 2.'],['Team offense and defense',20,'6 v 6: one set and the slides.'],['Clears and rides',8,'7 v 6.'],['Conditioning',7,'Box-to-box sprints.']]},
  {id:'b60',name:'60 min youth practice',drills:[['Warm-up and stick skills',10,'Partner passing, cradling.'],['Ground balls',10,'Scoop through, then 1 v 1.'],['Stations (rotate every 5 min)',15,'Shooting, dodging, passing.'],['2 v 1 and 3 v 2',10,'Draw and pass.'],['Small-sided game',15,'3 v 3 with pug goals.']]},
  {id:'b45',name:'45 min U8 fun practice',drills:[['Warm-up games',8,'Sharks and minnows.'],['Cradling and scooping',10,'Everyone with a ball.'],['Passing with a partner',8,'Soft hands, big target.'],['Shooting at a big goal',7,'No goalie.'],['Mini games',12,'3 v 3, short field.']]},
  {id:'b75g',name:'75 min girls practice',drills:[['Warm-up and stick skills',10,'Partner passing, both hands.'],['Draw controls',10,'Taking the draw and circle players.'],['Ground balls',8,''],['Shooting on the run',10,'Alleys and the 8-meter arc.'],['Fast breaks',12,'2 v 1, 3 v 2.'],['Team defense',15,'Slides and the 3-second rule.'],['Scrimmage',10,'']]}];
export const TAG_PRESETS=['Warm-up','Passing','Catching','Cradling','Stick skills','Ground balls','Shooting','Feeding','Dodging','1v1','Fast break','Defense','Slide','Goalies','Faceoffs','Draws','Clears','Rides','Man-up','Man-down','Attack','Midfield','Team','Small-sided games','Transition','Conditioning','Fun','Stations','Girls','U8','U10','U12','U14','High school'];

/* ================= Playbook (shared/planner/playbook.js) ================= */
// The starting Playbook on a new device: a few plays from the pack, as the coach's own copies.
function samplePlays(){ return ['lp-231split','lp-141pnr','lp-43','lp-dadj','lp-emo33','lp-clear','lp-fo'].map(id=>{ const e=LX_PACK.find(x=>x.id===id), d=clone(e.drill);
  d.id=uid(); d.objects.forEach(o=>o.id=uid()); d.lines.forEach(l=>l.id=uid()); return d; }); }
// Lacrosse keeps Plans (Practice) as the first tab: practice is what lacrosse coaches plan most.
export const PLAYBOOK={view:'zone',first:false,formations:LX_FORMS,samples:samplePlays,pack:LX_PACK,books:LX_BOOKS,
  sides:[['offense','Offense'],['defense','Defense'],['special','Man-up / down'],['flag','Rides, clears, faceoffs']],
  packFilters:['Offense','Defense','Transition','Man-up','Man-down','Clear','Ride','Faceoff','Draw'],
  hint:'Plays start from a set (2-3-1, 1-4-1, 3-3…). Tap ⇄ Flip to run it to the other side.',
  how:{air:'Walk-through',scout:'vs scout team'},
  tags:['Offense','Defense','Transition','Fast break','Dodge','Pick','Feed','Shot','Slide','Zone','Man-up','Man-down','Clear','Ride','Faceoff','Draw','Motion'],
  // How a play is flipped: top ↔ bottom of the field.
  flipWords:[['Right','Left'],['right','left'],['top','bottom']],
  sheetHint:'Offense, Man-up, Clear, Faceoff…'};

// The starter drill pack (drills.js) in the drill library, and drawn starter practices by age
// in ＋ New plan: [drill id, minutes] pairs; minutes add up to the length.
export const STARTER_PACK=STARTER_DRILLS;
const lxPlan=(id,age,name,list)=>({id,age,name,drills:list.map(([k,m])=>{ const d=clone(lxPick(k).drill); d.minutes=m; return d; })});
export const STARTER_PLANS=[
  lxPlan('sU8','U8','U8 · 45 min fun and stick skills',[['lx-sharks',7],['lx-partner',8],['lx-gbscoop',8],['lx-wall',7],['lx-3v3',15]]),
  lxPlan('sU10','U10','U10 · 60 min skills and small games',[['lx-partner',8],['lx-linedrill',8],['lx-gbscoop',8],['lx-shootrun',10],['lx-2v1',10],['lx-3v3',16]]),
  lxPlan('sU12','U12','U12 · 75 min skills and transition',[['lx-boxpass',8],['lx-gb1v1',8],['lx-split',8],['lx-shootrun',8],['lx-3v2',10],['lx-approach',8],['lx-clear',10],['lx-fowings',8],['lx-sprints',7]]),
  lxPlan('sU14','U14','U14 · 90 min team play',[['lx-linedrill',8],['lx-gb2v1',8],['lx-roll',8],['lx-catchshoot',8],['lx-43',12],['lx-slide',12],['lx-clear',10],['lx-ride',8],['lx-fowings',8],['lx-sprints',8]]),
  lxPlan('sHS','HS','High school · 120 min',[['lx-boxpass',8],['lx-gb2v1',8],['lx-split',8],['lx-face',8],['lx-crease',10],['lx-goalie',8],['lx-43',12],['lx-slide',14],['lx-clear',12],['lx-ride',10],['lx-fowings',10],['lx-sprints',12]]),
  lxPlan('sGirls','Girls','Girls · 75 min skills and the draw',[['lx-partner',8],['lx-boxpass',8],['lx-gbscoop',8],['lx-draw',10],['lx-shootrun',8],['lx-2v1',8],['lx-3v2',10],['lx-approach',7],['lx-clear',8]])];
