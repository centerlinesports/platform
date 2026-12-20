// Baseball's starting content: the sample plan, built-in plan templates, library tags, the
// Playbook (setups and starter plays from plays.js) and the drawn starter practices by age.
import { newPlan } from '../../shared/planner/data.js';
import { clone, uid } from '../../shared/planner/util.js';
import { STARTER_DRILLS } from './drills.js';
import { BS_BOOKS, BS_FORMS, BS_PACK } from './plays.js';

const bsPick=id=>{ const e=STARTER_DRILLS.find(x=>x.id===id); if(!e) throw new Error('no drill '+id); return e; };
// A fresh copy of a starter drill with new ids (lines keep pointing at no actor, so ids can change).
const bsCopy=(id,min)=>{ const d=clone(bsPick(id).drill); d.id=uid(); d.objects.forEach(o=>o.id=uid()); d.lines.forEach(l=>l.id=uid()); if(min) d.minutes=min; return d; };

/* ================= sample plan ================= */
// Three drawn drills from the starter pack.
export function samplePlan(){
  const p=newPlan('Sample practice'); p.sample=true;
  p.drills=[bsCopy('bd-partner',10),bsCopy('bd-fungo',12),bsCopy('bd-pickle',10)];
  p.sample=p.updated; return p; // sample===updated means never edited
}

/* ================= plan templates and drill tags ================= */
export const BUILTIN_TPL=[
  {id:'b120',name:'2 hour high school practice',drills:[['Dynamic warm-up and throwing program',15,'Arm circles, bands, partner throwing to long toss.'],['Infield and outfield',15,'Around the horn, fungoes to every position, throws to the cutoff.'],['Team defense',20,'Bunt defenses, first and third, pickoffs.'],['Bullpens and catchers',15,'Pitch count in the notes. Catchers block and throw.'],['Batting practice in rounds',35,'L-screen, stations: tee, soft toss, bunting.'],['Base running',10,'Leads, reads, tag ups.'],['Situations',10,'Live with runners.']]},
  {id:'b90',name:'90 min youth practice',drills:[['Warm-up and throwing',12,'Partner throwing, then a throwing game.'],['Ground balls',15,'Fungoes, throw to first.'],['Fly balls',10,'Drop step, catch with two hands.'],['Hitting stations',25,'Tee, soft toss, live with a coach.'],['Base running',10,'Run through first, round the bag.'],['Pickle or a scrimmage',18,'']]},
  {id:'b60',name:'60 min tee ball / coach pitch',drills:[['Warm-up games',8,'Follow the leader around the bases.'],['Throwing and catching',10,'Partners, soft balls for the youngest.'],['Ground balls',10,'Alligator hands, throw to first.'],['Hitting off the tee',15,'Stations, everyone swings a lot.'],['Base running relay',7,'Home to first, round the bag.'],['Mini game',10,'Everyone hits, everyone runs.']]},
  {id:'b90s',name:'90 min softball practice',drills:[['Warm-up and throwing',12,'Partner throwing, wrist flips, long toss.'],['Infield and outfield',15,'Fungoes, slap-bunt defense.'],['Pitching and catching',15,'Spins, then to spots.'],['Hitting stations',25,'Tee, soft toss, front toss, slap and bunt.'],['Base running',10,'Leaving on release, tags.'],['Situations',13,'Live with runners.']]}];
export const TAG_PRESETS=['Warm-up','Throwing','Catching','Ground balls','Fly balls','Infield','Outfield','Double play','Cutoff','Relay','Bunt defense','Pickoff','Rundown','Pitchers','Catchers','Hitting','Bunting','Base running','Steal','Communication','Team','Defense','Stations','Conditioning','Fun','Softball','U8','U10','U12','U14','High school'];

/* ================= Playbook (shared/planner/playbook.js) ================= */
// The starting Playbook on a new device: a few plays from the pack, as the coach's own copies.
function samplePlays(){ return ['bp-63','bp-bunt1','bp-cutCF2','bp-pick1','bp-steal','bp-sac'].map(id=>{ const e=BS_PACK.find(x=>x.id===id), d=clone(e.drill);
  d.id=uid(); d.objects.forEach(o=>o.id=uid()); d.lines.forEach(l=>l.id=uid()); return d; }); }
// Baseball keeps Plans (Practice) as the first tab: practice is what baseball coaches plan most;
// the Playbook holds team defense and the offense's plays.
export const PLAYBOOK={view:'half',first:false,formations:BS_FORMS,samples:samplePlays,pack:BS_PACK,books:BS_BOOKS,
  sides:[['offense','Offense'],['defense','Defense'],['special','Bunts & 1st-and-3rd'],['flag','Cutoffs & relays']],
  packFilters:['Defense','Offense','Double play','Bunt defense','Pickoff','First and third','Cutoff','Relay','Rundown','Steal','Bunting','Base running'],
  hint:'Plays start from a setup: bases empty, runner on 1st, first and third… Draw what each player does.',
  how:{air:'Walk-through',scout:'Live with runners'},
  tags:['Defense','Offense','Double play','Bunt defense','Pickoff','First and third','Cutoff','Relay','Rundown','Fly balls','Communication','Steal','Bunting','Hitting','Base running','Pitchers','Squeeze'],
  sheetHint:'Bunt D, Pickoff, 1st & 3rd, Steal…'};

// The starter drill pack (drills.js) in the drill library, and drawn starter practices by age
// in ＋ New plan: [drill id, minutes] pairs; minutes add up to the length.
export const STARTER_PACK=STARTER_DRILLS;
const bsPlan=(id,age,name,list)=>({id,age,name,drills:list.map(([k,m])=>{ const d=clone(bsPick(k).drill); d.minutes=m; return d; })});
export const STARTER_PLANS=[
  bsPlan('sU8','U8','U8 · 60 min tee ball and coach pitch',[['bd-partner',8],['bd-runthrough',7],['bd-fungo',10],['bd-tee',15],['bd-teeball',12],['bd-relayrace',8]]),
  bsPlan('sU10','U10','U10 · 75 min skills and base running',[['bd-partner',10],['bd-fungo',10],['bd-dropstep',10],['bd-tee',12],['bd-softtoss',8],['bd-round',8],['bd-pickle',10],['bd-relayrace',7]]),
  bsPlan('sU12','U12','U12 · 90 min skills and team defense',[['bd-partner',10],['bd-infield',12],['bd-crowhop',10],['bd-pfp',8],['bd-bunt',10],['bd-bp',20],['bd-leads',10],['bd-pickle',10]]),
  bsPlan('sU14','U14','13U–14U · 105 min team defense and live BP',[['bd-partner',10],['bd-horn',8],['bd-dpfeed',10],['bd-throwdown',8],['bd-gap',10],['bd-pfp',8],['bd-bp',25],['bd-leads',8],['bd-situations',18]]),
  bsPlan('sHS','HS','High school · 2 hours',[['bd-partner',12],['bd-horn',8],['bd-infield',15],['bd-dpfeed',8],['bd-crowhop',10],['bd-bullpen',12],['bd-block',8],['bd-bp',25],['bd-tagup',7],['bd-situations',15]])];
