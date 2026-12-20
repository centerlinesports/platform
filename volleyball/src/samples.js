// Volleyball's starting content: the sample plan, built-in plan templates, library tags,
// the Playbook (formations and starter plays) and the starter drill pack and practices.
import { newPlan } from '../../shared/planner/data.js';
import { clone, uid } from '../../shared/planner/util.js';
import { VD_DRILLS } from './drills.js';
import { VB_BOOKS, VB_FORMS, VB_PACK } from './plays.js';

// A copy of a starter drill or pack play with fresh ids (lines keep pointing at their players).
function fresh(d){ const c=clone(d), map={}; c.id=uid(); c.objects.forEach(o=>{ const n=uid(); map[o.id]=n; o.id=n; });
  c.lines.forEach(l=>{ l.id=uid(); if(l.actor) l.actor=map[l.actor]||null; }); return c; }
const drillOf=id=>{ const e=VD_DRILLS.find(x=>x.id===id); if(!e) throw new Error('no drill '+id); return e.drill; };

/* ================= sample plan ================= */
// Our team plays the right side of the net.
export function samplePlan(){
  const p=newPlan('Sample practice'); p.sample=true;
  p.drills=[['vd-pepper',8],['vd-butterfly',10],['vd-hitlines',12],['vd-wash',15]].map(([id,m])=>{ const d=fresh(drillOf(id)); d.minutes=m; return d; });
  p.sample=p.updated; return p; // sample===updated means never edited
}

/* ================= plan templates and drill tags ================= */
export const BUILTIN_TPL=[
  {id:'v120',name:'2 hour high school practice',drills:[['Dynamic warm-up and pepper',12,'Jog, lunges, arm circles; partner pepper.'],['Serving',10,'Serve to zones, then serve under pressure.'],['Serve receive',15,'Three passers, score every pass.'],['Hitting lines',15,'Outside, then the quick and the back set.'],['Blocking and defense',15,'Block footwork, then dig from a coach on a box.'],['Rotations',20,'Walk all six 5-1 rotations, then run them live.'],['Wash drill',25,'6 v 6, big points.'],['Serving and cool-down',8,'Ten serves each, stretch.']]},
  {id:'v90',name:'90 min club practice',drills:[['Warm-up and pepper',10,'Partner pepper, then 3-person pepper.'],['Passing',15,'Butterfly, then three-passer serve receive.'],['Setting and hitting',20,'Hitting lines from a coach toss.'],['Defense',15,'Perimeter base and digging.'],['Team play',25,'Free ball to attack, then wash drill.'],['Serving',5,'Serve to zones.']]},
  {id:'v60',name:'60 min youth practice',drills:[['Warm-up games',8,'Ready position, quick feet, shuttle passing.'],['Passing to a target',10,'Coach toss, then partner passing.'],['Setting',8,'Partner setting.'],['Serving',10,'Serving ladder.'],['Approach footwork',6,'No ball, then a toss.'],['Small-sided games',18,'Triples, then queen of the court.']]}];
export const TAG_PRESETS=['Warm-up','Ball control','Passing','Serve receive','Setting','Serving','Hitting','Quick','Back row','Blocking','Defense','Digging','Hustle','Footwork','Transition','Free ball','Coverage','Team','Game-like','Small-sided games','Rotations','Beach','Conditioning','Fun','Stations','Cool-down','Youth','U8','U10','U12','U14','High school','Adult'];

/* ================= playbook (shared/planner/playbook.js) ================= */
// Plans stay the first tab; the Playbook sits beside it. A new device starts with these plays.
const SAMPLE_PLAYS=['vp-s1','vp-s6','vp-s5','vp-s4','vp-s3','vp-s2','vp-free','vp-perimL'];
function samplePlays(){ return SAMPLE_PLAYS.map(id=>{ const e=VB_PACK.find(x=>x.id===id); const d=fresh(e.drill); d.packId=id; return d; }); }
export const PLAYBOOK={view:'full',first:false,practiceLabel:'Plans',formations:VB_FORMS,samples:samplePlays,pack:VB_PACK,books:VB_BOOKS,
  mini:{bg:'#e07a3a',ink:'#111827'},
  how:{air:'Walk-through',scout:'vs scout team'},
  hint:'Move, Shuffle, Approach and Block move players; Serve, Pass, Set and Attack move the ball. Give each action a step number so the play runs in order.',
  sides:[['offense','Serve receive'],['special','Offense & serving'],['defense','Defense']],
  packFilters:['Serve receive','5-1','Youth','Offense','Quick','Transition','Serving','Defense'],
  tags:['Serve receive','5-1','4-2','Youth','Offense','Outside','Right side','Quick','Back row','Transition','Free ball','Coverage','Serving','Defense','Perimeter','Rotational','Block'],
  // How a play is flipped: Right ↔ Left in its name, and the court mirrored top to bottom.
  flipWords:[['Right','Left'],['right','left']],
  sheetHint:'Serve receive, Offense, Defense…'};

// The starter drill pack (drills.js) in the drill library, and drawn starter practices by age
// in ＋ New plan: [drill id, minutes] pairs; minutes add up to the length.
export const STARTER_PACK=VD_DRILLS;
const vdPlan=(id,age,name,list)=>({id,age,name,drills:list.map(([k,m])=>{ const d=clone(drillOf(k)); d.minutes=m; return d; })});
export const STARTER_PLANS=[
  vdPlan('s10U','U10','10U · 45 min fun and basics',[['vd-ready',6],['vd-shuttle',7],['vd-toss',8],['vd-setpartner',6],['vd-serveyouth',8],['vd-newcomb',10]]),
  vdPlan('s12U','U12','12U · 60 min skills and small games',[['vd-ready',5],['vd-shuttle',7],['vd-toss',8],['vd-setpartner',6],['vd-serveyouth',8],['vd-approach',6],['vd-free',8],['vd-triples',12]]),
  vdPlan('s14U','U14','14U club · 90 min',[['vd-pepper',8],['vd-butterfly',10],['vd-servezones',8],['vd-3pass',10],['vd-approach',5],['vd-hitlines',12],['vd-blockfeet',7],['vd-digbox',8],['vd-free',8],['vd-wash',14]]),
  vdPlan('sHS','HS','High school · 120 min',[['vd-pepper',8],['vd-butterfly',10],['vd-servezones',10],['vd-3pass',12],['vd-setter',6],['vd-hitlines',12],['vd-quick',8],['vd-blockread',10],['vd-digbox',8],['vd-tips',6],['vd-free',8],['vd-wash',16],['vd-lines',6]]),
  vdPlan('sBeach','Beach','Beach doubles · 60 min',[['vd-pepper',10],['vd-setpartner',6],['vd-servezones',10],['vd-scramble',8],['vd-queen',26]])];
