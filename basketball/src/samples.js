// Basketball's starting content: the sample plan, built-in plan templates, library tags,
// the Playbook (formations and starter plays) and the starter drill pack and practices.
import { newPlan } from '../../shared/planner/data.js';
import { clone, uid } from '../../shared/planner/util.js';
import { BD_DRILLS } from './drills.js';
import { BB_BOOKS, BB_FORMS, BB_PACK } from './plays.js';

// A copy of a starter drill or pack play with fresh ids (lines keep pointing at their players).
function fresh(d){ const c=clone(d), map={}; c.id=uid(); c.objects.forEach(o=>{ const n=uid(); map[o.id]=n; o.id=n; });
  c.lines.forEach(l=>{ l.id=uid(); if(l.actor) l.actor=map[l.actor]||null; }); return c; }
const drillOf=id=>{ const e=BD_DRILLS.find(x=>x.id===id); if(!e) throw new Error('no drill '+id); return e.drill; };

/* ================= sample plan ================= */
// The offense attacks the right basket.
export function samplePlan(){
  const p=newPlan('Sample practice'); p.sample=true;
  p.drills=[['bd-layups',8],['bd-passing',6],['bd-pnr2',10],['bd-shell',12]].map(([id,m])=>{ const d=fresh(drillOf(id)); d.minutes=m; return d; });
  p.sample=p.updated; return p; // sample===updated means never edited
}

/* ================= plan templates and drill tags ================= */
export const BUILTIN_TPL=[
  {id:'b90',name:'90 min high school practice',drills:[['Dynamic warm-up and layups',10,'Lines, high knees, carioca, two-line layups.'],['Ball handling and passing',10,'Two-ball, partner passing, outlet passes.'],['Shooting',15,'Form shooting, then spot shooting and free throws.'],['Defense: shell drill',15,'4 on 4, jump to the ball, help and recover.'],['Offense: sets and inbounds',20,'Walk through, then live vs the scout team.'],['Scrimmage',15,'Call the sets; stop and teach.'],['Free throws and conditioning',5,'Two free throws after each sprint.']]},
  {id:'b60',name:'60 min youth practice',drills:[['Warm-up and ball handling',10,'Stationary dribbling, cone weave.'],['Layups',10,'Two-line layups, both hands.'],['Passing and cutting',10,'Partner passing, V-cuts, give and go.'],['Shooting',10,'Form shooting close to the rim.'],['Defense',8,'Stance, slides, closeouts.'],['Games',12,'3 on 3 and knockout.']]},
  {id:'b45',name:'45 min skills session',drills:[['Ball handling',10,'Cone weave and stationary moves.'],['Finishing',10,'Mikan drill, layups off one and two feet.'],['Shooting',15,'Form, then five spots with a rebounder.'],['1 on 1',10,'Two dribbles to score.']]}];
export const TAG_PRESETS=['Warm-up','Ball handling','Passing','Shooting','Layups','Finishing','Free throws','Cutting','Screening','Pick and roll','Post play','Rebounding','Defense','Man-to-man','Zone','Press','Press break','Transition','Inbounds','Team','Conditioning','Fun','Stations','Cool-down','U8','U10','U12','U14','High school'];

/* ================= playbook (shared/planner/playbook.js) ================= */
// Plans stay the first tab; the Playbook sits beside it. A new device starts with these plays.
const SAMPLE_PLAYS=['bp-hornspnr','bp-gng','bp-highlow','bp-ucla','bp-blobbox','bp-slob','bp-press14','bp-23'];
function samplePlays(){ return SAMPLE_PLAYS.map(id=>{ const e=BB_PACK.find(x=>x.id===id); const d=fresh(e.drill); d.packId=id; return d; }); }
export const PLAYBOOK={view:'half',first:false,practiceLabel:'Plans',formations:BB_FORMS,samples:samplePlays,pack:BB_PACK,books:BB_BOOKS,
  mini:{bg:'#e8c08a',ink:'#111827'},
  how:{air:'Walk-through',scout:'vs scout team'},
  hint:'Cut, Dribble and Screen move players; Pass, Handoff and Shot move the ball. Give each action a step number so the play runs in order.',
  sides:[['offense','Sets'],['special','Inbounds'],['press','Press break'],['defense','Defense']],
  tags:['Sets','Quick hitter','Pick and roll','Handoff','Cutting','Post play','Shooting','Zone offense','Inbounds','BLOB','SLOB','Press break','Defense','Man-to-man','Zone','Press','Full court','Late clock','Youth'],
  // How a play is flipped: Right ↔ Left in its name, and the court mirrored top to bottom.
  flipWords:[['Right','Left'],['right','left'],['Rt','Lt']],
  sheetHint:'Sets, Inbounds, Press break, Defense…'};

// The starter drill pack (drills.js) in the drill library, and drawn starter practices by age
// in ＋ New plan: [drill id, minutes] pairs; minutes add up to the length.
export const STARTER_PACK=BD_DRILLS;
const bdPlan=(id,age,name,list)=>({id,age,name,drills:list.map(([k,m])=>{ const d=clone(drillOf(k)); d.minutes=m; return d; })});
export const STARTER_PLANS=[
  bdPlan('s8U','U8','U8 · 45 min fun and fundamentals',[['bd-handling',6],['bd-weave',8],['bd-passing',6],['bd-layups',8],['bd-form',8],['bd-knockout',9]]),
  bdPlan('s10U','U10','U10 · 60 min skills',[['bd-handling',6],['bd-layups',8],['bd-vcut',6],['bd-passing',6],['bd-form',8],['bd-closeout',6],['bd-zigzag',8],['bd-knockout',6],['bd-ft',6]]),
  bdPlan('s12U','U12','U12 · 75 min skills and team',[['bd-layups',8],['bd-weave',6],['bd-mikan',4],['bd-spots',10],['bd-pnr2',8],['bd-closeout',6],['bd-shell',10],['bd-3on2',10],['bd-ft',6],['bd-lines',7]]),
  bdPlan('s14U','U14','U14 / middle school · 90 min',[['bd-layups',8],['bd-weave3',8],['bd-mikan',4],['bd-chairs',8],['bd-spots',8],['bd-pnr2',8],['bd-zigzag',8],['bd-boxout',6],['bd-shell',10],['bd-3on2',10],['bd-ft',6],['bd-lines',6]]),
  bdPlan('sHS','HS','High school · 105 min',[['bd-layups',8],['bd-weave3',8],['bd-form',6],['bd-chairs',8],['bd-pnr2',8],['bd-1on1',8],['bd-closeout',6],['bd-boxout',6],['bd-outlet',6],['bd-shell',12],['bd-3on2',12],['bd-ft',6],['bd-lines',11]])];
