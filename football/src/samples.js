// Football's starting content: the sample plan, built-in plan templates and library tags.
import { newDrill, newPlan } from '../../shared/planner/data.js';
import { CY } from './sport.js';
import { uid } from '../../shared/planner/util.js';

/* ================= sample plan ================= */
// The offense attacks to the right. The line of scrimmage is the opponent's 30-yard line (x≈133.3).
export function samplePlan(){
  const p=newPlan('Sample practice'); p.sample=true; p.drills=[];
  const o=(type,x,y,extra={})=>({id:uid(),type,x,y,...extra});
  const P=(role,num,team,x,y)=>o('player',x,y,{role,num,team});
  const L=(kind,pts,color,step,extra={})=>({id:uid(),kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x,y})),...extra});
  const y=v=>Math.round(v*100)/100;

  const w=newDrill('Warm-up: ladder and cone weave'); w.minutes=10; w.view='half';
  w.notes='Quick feet through the ladder, one foot in each box.\nWeave the cones staying low, then sprint to the yard line.\nWalk back and repeat. Two times each.';
  w.objects=[P('WR',1,'A',108,22),o('ladder',122,22),P('RB',1,'A',108,62)];
  for(const x of [118,128,138,148]) w.objects.push(o('cone',x,62));
  w.objects.push(o('cone',158.3,22),o('cone',158.3,62),o('coach',165,42,{num:1}));
  w.lines=[L('skate',[[108,22],[115,22],[130,22],[158,22]],'#111827',1),
    L('skate',[[108,62],[118,56],[128,68],[138,56],[148,68],[158,62]],'#2563eb',1)];

  const r=newDrill('Slant-flat vs air'); r.minutes=15; r.view='half';
  r.notes='Shotgun snap; the QB takes a short drop with the ball. X runs a 3-step slant; the slot runs to the flat.\nQB reads the flat defender: throw the slant if he widens.\nCatch with the hands, tuck, and get upfield. Run it from both hashes.';
  const C=y(CY);
  r.objects=[P('C',1,'A',131.5,C),P('OL',1,'A',131.5,y(CY-5)),P('OL',2,'A',131.5,y(CY+5)),P('OL',3,'A',131.5,y(CY-10)),P('OL',4,'A',131.5,y(CY+10)),
    P('QB',1,'A',124,C),P('WR',1,'A',132,15),P('WR',2,'A',130,28),P('RB',1,'A',122,y(CY+5)),o('puck',133.5,C),o('cone',145,22),o('coach',115,80,{num:1})];
  r.lines=[
    L('pass',[[133.5,C],[125.6,C]],'#111827',1),
    L('skate',[[132,15],[138,15],[152,30]],'#111827',2),
    L('skate',[[130,28],[136,22],[141,9]],'#2563eb',2),
    L('carry',[[124,C],[121,C]],'#111827',2),
    L('block',[[122,y(CY+5)],[126,y(CY+8)]],'#9333ea',2),
    L('pass',[[119.5,C],[152,30]],'#111827',3),
    L('carry',[[152,30],[168,36]],'#111827',4)];

  const t=newDrill('Inside run: handoff'); t.minutes=15; t.view='half';
  t.notes='Under center. QB opens and hands off; the RB presses the A gap and cuts off the guard’s block.\nLinemen take one hard step and drive their man.\nTwo-hand ball security through the line.';
  t.objects=[P('C',1,'A',131.5,C),P('OL',1,'A',131.5,y(CY-5)),P('OL',2,'A',131.5,y(CY+5)),P('OL',3,'A',131.5,y(CY-10)),P('OL',4,'A',131.5,y(CY+10)),
    P('QB',1,'A',128,C),P('RB',1,'A',121,C),P('DL',1,'B',136,y(CY-7.5)),P('DL',2,'B',136,y(CY+7.5)),P('LB',1,'B',142,C),o('puck',133.5,C),o('dummy',140,y(CY+17)),o('dummy',140,y(CY-17))];
  t.lines=[
    L('pass',[[133.5,C],[129.6,C]],'#111827',1),
    L('skate',[[121,C],[126,y(CY+2.5)]],'#111827',2),
    L('back',[[128,C],[127,y(CY-1.5)]],'#111827',2),
    L('pass',[[127.6,y(CY-1)],[126.6,y(CY+2.5)]],'#111827',3),
    L('block',[[131.5,y(CY-5)],[134.5,y(CY-7)]],'#111827',3),
    L('block',[[131.5,y(CY+5)],[134.5,y(CY+7)]],'#111827',3),
    L('carry',[[126,y(CY+2.5)],[133,y(CY+2.5)],[140,y(CY+4)],[152,y(CY+6)]],'#111827',4)];
  p.drills=[w,r,t]; p.sample=p.updated; return p; // sample===updated means never edited
}

/* ================= plan templates and drill tags ================= */
export const BUILTIN_TPL=[
  {id:'b90',name:'90 min high school practice',drills:[['Dynamic warm-up and stretch',10,'Lines, high knees, carioca, form running.'],['Individual (position groups)',20,'QBs and receivers, backs, line, linebackers, DBs.'],['Group: inside run and 7-on-7',20,'Run game up front, pass game outside.'],['Special teams',10,'Punt, kickoff, field goal.'],['Team period',20,'Script of plays vs scout defense.'],['Conditioning',10,'Gassers or 10 × 40 yards.']]},
  {id:'b60',name:'60 min youth practice',drills:[['Warm-up and agility',10,'Ladder, cones, form running.'],['Fundamentals',15,'Stance, start, form tackling, ball security.'],['Position stations (rotate every 5 min)',15,'Throwing and catching, handoffs, blocking.'],['Team plays',15,'Walk through, then full speed vs air.'],['Wrap-up',5,'Water, talk, high fives.']]},
  {id:'b45',name:'45 min flag football',drills:[['Warm-up and fun',8,'Tag with flags, relay races.'],['Flag pulling',8,'Break down, eyes on the hips, pull.'],['Routes and catching',12,'Slant, out, go; catch with the hands.'],['Plays vs air',7,'Three plays, everyone gets a turn.'],['Scrimmage',10,'']]}];
export const TAG_PRESETS=['Warm-up','Agility','Conditioning','Tackling','Blocking','Ball security','Routes','Catching','Passing','Quarterbacks','Running backs','Receivers','Offensive line','Defensive line','Linebackers','Defensive backs','Run game','Pass game','7-on-7','Inside run','Team','Special teams','Kicking','Flag','Cool-down','Fun','U8','U10','U12','U14','High school'];

// No starter drill pack or drawn starter practices for this sport yet (hockey has both).
export const STARTER_PACK=[];
export const STARTER_PLANS=[];
