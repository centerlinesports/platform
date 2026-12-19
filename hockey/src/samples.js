// Hockey's starting content: the sample plan, built-in plan templates and library tags.
import { newDrill, newPlan } from '../../shared/planner/data.js';
import { clone, uid } from '../../shared/planner/util.js';
import { STARTER_DRILLS } from './drills.js';

/* ================= sample plan ================= */
export function samplePlan(){
  const p=newPlan('Sample practice'); p.sample=true; p.drills=[];
  const o=(type,x,y,extra={})=>({id:uid(),type,x,y,...extra});
  const P=(role,num,team,x,y)=>o('player',x,y,{role,num,team});
  const L=(kind,pts,color,step,extra={})=>({id:uid(),kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x,y})),...extra});
  const w=newDrill('Warm-up: circle skate'); w.minutes=8; w.view='full';
  w.notes='Players follow the cones around the end-zone circles.\nKnees bent, full strides, heads up.';
  w.objects=[P('F',1,'A',60,30),P('F',2,'A',140,55),o('cone',31,4.5),o('cone',31,80.5),o('cone',5,42.5),o('cone',169,4.5),o('cone',169,80.5),o('cone',195,42.5)];
  w.lines=[L('skate',[[60,30],[31,10],[10,42.5],[31,75],[60,55]],'#2563eb',1),L('skate',[[140,55],[169,75],[190,42.5],[169,10],[140,30]],'#16a34a',1)];
  const r=newDrill('2-on-1 rush'); r.minutes=12; r.view='half';
  r.notes='F1 carries wide, F2 drives the middle lane.\nD1 skates backward and takes away the pass.\nF1 passes across, F2 shoots far side.';
  r.objects=[P('F',1,'A',128,24),P('F',2,'A',128,62),P('D',1,'B',150,42.5),P('G',1,'B',185.5,42.5),o('puck',130.5,25),o('pucks',104,42.5),o('cone',112,12),o('cone',112,73),o('coach',106,79,{num:1})];
  r.lines=[
    L('carry',[[128,24],[145,20],[162,27]],'#111827',1),
    L('skate',[[128,62],[148,67],[166,60]],'#2563eb',1),
    L('back',[[150,42.5],[171,44]],'#dc2626',1,{stop:true}),
    L('pass',[[162,27],[166,60]],'#111827',2),
    L('skate',[[162,27],[172,32],[180,36]],'#111827',2),
    L('shot',[[166,60],[188.5,44.5]],'#111827',3)];
  p.drills=[w,r]; p.sample=p.updated; return p; // sample===updated means never edited
}

/* ================= plan templates and drill tags ================= */
export const BUILTIN_TPL=[
  {id:'b60',name:'60 min team practice',drills:[['Warm-up skate',8,'Edges, crossovers, stops and starts.'],['Passing and receiving',10,'Tape-to-tape, give-and-go.'],['Skill station',12,'Shooting or puck control.'],['Rush drill',12,'2-on-1 or 3-on-2, both ends.'],['Small-area game',12,'Battles, quick decisions.'],['Scrimmage or cool-down',6,'']]},
  {id:'b45',name:'45 min Mite stations',drills:[['Warm-up and fun skate',7,'Tag, follow the leader.'],['Stations (rotate every 8 min)',24,'Three stations: skating, puck control, shooting.'],['Small-area game',10,'Cross-ice, 3-on-3.'],['Wrap-up',4,'Water, high fives.']]},
  {id:'b75',name:'75 min with goalies',drills:[['Warm-up with goalie shots',10,''],['Skating and edges',10,''],['Breakouts',15,'D to D, wing on the wall.'],['Rushes',15,''],['Special teams',13,'Power play / penalty kill.'],['Game situations',12,'']]}];
// Starter practices by age: whole plans made of the starter pack's drawn drills (drills.js),
// listed in ＋ New plan beside the outlines. [drill id, minutes] pairs; minutes add up to the length.
const pkPlan=(id,age,name,list)=>({id,age,name,drills:list.map(([k,m])=>{ const e=STARTER_DRILLS.find(x=>x.id===k), d=clone(e.drill); d.minutes=m; return d; })});
export const STARTER_PLANS=[
  pkPlan('sU8','U8','U8 · 45 min stations',[['pk-sharks',6],['pk-agility',10],['pk-weave',10],['pk-triangle',8],['pk-cross3v3',11]]),
  pkPlan('sU10','U10','U10 · 60 min skills',[['pk-fig8',8],['pk-partner',10],['pk-cornerslot',10],['pk-giveandgo',10],['pk-corner1on1',10],['pk-cross3v3',12]]),
  pkPlan('sU12','U12','U12 · 60 min breakouts and rushes',[['pk-2on0',8],['pk-partner',8],['pk-dtod',12],['pk-3on2',12],['pk-corner1on1',8],['pk-cross3v3',12]]),
  pkPlan('sU14','U14','U14 · 75 min team play',[['pk-backcircle',8],['pk-stopstart',6],['pk-dtod',12],['pk-wheel',10],['pk-3on2',12],['pk-netfront',8],['pk-ppumbrella',10],['pk-keepaway',9]]),
  pkPlan('sU16','U16','U16 / HS · 75 min game pace',[['pk-stopstart',6],['pk-2on0',8],['pk-wheel',12],['pk-3on2',12],['pk-pointscreen',10],['pk-netfront',8],['pk-ppumbrella',10],['pk-keepaway',9]]),
  pkPlan('sAdult','Adult','Adult · 60 min drop-in',[['pk-partner',10],['pk-2on0',10],['pk-cornerslot',10],['pk-3on2',12],['pk-pointscreen',8],['pk-goaliepost',10]])];
// The drill library lists the pack (shared/planner/library.js).
export const STARTER_PACK=STARTER_DRILLS;
export const TAG_PRESETS=['Warm-up','Skating','Passing','Shooting','Puck control','Breakouts','Rushes','D-zone','Battles','Small-area games','Goalies','Power play','Penalty kill','Conditioning','Fun','Full ice','Half ice','Stations','U8','U10','U12','U14','U16+'];
