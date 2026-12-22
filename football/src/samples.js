// Football's starting content: the sample plan, built-in plan templates and library tags.
import { newDrill, newPlan } from '../../shared/planner/data.js';
import { CY, FW } from './sport.js';
import { clone, uid } from '../../shared/planner/util.js';
import { FD_DRILLS } from './drills.js';
import { FP_BOOKS, FP_FORMS, FP_PACK } from './plays.js';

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
export const TAG_PRESETS=['Warm-up','Agility','Conditioning','Tackling','Blocking','Ball security','Routes','Catching','Passing','Quarterbacks','Running backs','Receivers','Offensive line','Defensive line','Linebackers','Defensive backs','Run game','Pass game','7-on-7','Inside run','Team','Special teams','Kicking','Flag','Returns','Stations','Cool-down','Fun','U8','U10','U12','U14','High school'];

/* ================= playbook (shared/planner/playbook.js) ================= */
// The offense attacks to the right, so its right side is the bottom of the field (larger y).
// Formations line up the 11 players; sample plays are the starting Playbook on a new device.
const pbR=v=>Math.round(v*100)/100, pbC=pbR(CY), pbW=FW;
const pbL=(kind,pts,step,color='#111827',extra={})=>({id:uid(),kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x:pbR(x),y:pbR(y)})),...extra});
const pbSnap=qx=>pbL('pass',[[133.5,pbC],[qx+1.5,pbC]],1);
const PB_FORMS=FP_FORMS; // all formations live in plays.js
function samplePlay(name,form,tags,call,lines,notes){ const f=PB_FORMS.find(x=>x.id===form); const d=newDrill(name); d.view='half'; d.minutes=0; d.objects=f.objs(); d.lines=lines||[]; d.formation=f.name; d.tags=tags; d.call=call; d.notes=notes||''; return d; }
function samplePlays(){ const W=pbW, C=pbC; return [
  samplePlay('Trips Right 92 Slant','trips',['Pass','3rd down','Quick'],'92',[pbSnap(124),
    pbL('skate',[[132,W-8],[137,W-8],[150,W-24]],2,'#dc2626'),pbL('skate',[[130,W-18],[136,W-18],[162,W-19]],2,'#2563eb'),pbL('skate',[[130,W-27],[134,W-23],[138,W-4]],2,'#9333ea'),
    pbL('skate',[[132,12],[165,12]],2),pbL('block',[[124,C-5],[128,C-9]],2,'#9333ea'),pbL('carry',[[124,C],[121,C]],2),pbL('pass',[[121,C],[150,W-24]],3),pbL('carry',[[150,W-24],[172,W-30]],4)],
    'Z: 3-step slant, take the inside leverage.\nH: flat, get width fast. Y: seam, hold the safety.\nQB: read the flat defender. If he widens, throw the slant.'),
  samplePlay('Trips Right Bubble','trips',['Pass','RPO'],'B-Rt',[pbSnap(124),pbL('skate',[[130,W-27],[126,W-25],[128,W-14]],2,'#dc2626'),pbL('block',[[130,W-18],[136,W-16]],2,'#9333ea'),pbL('block',[[132,W-8],[138,W-6]],2,'#9333ea'),pbL('pass',[[124,C],[128,W-14]],3),pbL('carry',[[128,W-14],[150,W-6]],4)],
    'Bubble to the trips side. Y and Z block the two outside defenders. Throw it on the bubble\'s second step.'),
  samplePlay('Gun Mesh','gun',['Pass','3rd down'],'Mesh',[pbSnap(124),pbL('skate',[[130,24],[137,24],[138,W-20]],2,'#dc2626'),pbL('skate',[[130,W-24],[136,W-24],[137,22]],2,'#2563eb'),pbL('skate',[[132,12],[162,12]],2),pbL('skate',[[132,W-12],[162,W-12]],2)],
    'The two slots cross at 6 yards, close enough to slap hands. Throw to the one running away from man coverage.'),
  samplePlay('Gun Inside Zone Read','gun',['Run','RPO'],'IZ',[pbSnap(124),pbL('carry',[[124,C+5],[128,C-2],[140,C-8]],2,'#dc2626'),pbL('block',[[131.5,C-10],[134,C-13]],2,'#9333ea'),pbL('block',[[131.5,C+10],[134,C+13]],2,'#9333ea')],
    'Read the backside end. If he crashes, the QB keeps.'),
  samplePlay('I Right 26 Power','iform',['Run','Short yardage'],'26',[pbL('pass',[[133.5,C],[129.5,C]],1),pbL('pass',[[128,C],[124,C+3]],2),pbL('block',[[123,C],[131,C+12]],2,'#9333ea'),pbL('block',[[131.5,C-5],[129,C+2],[133,C+9]],2,'#9333ea'),pbL('carry',[[118,C],[124,C+3],[134,C+11],[150,C+16]],3,'#dc2626')],
    'Fullback kicks out the end, backside guard pulls and leads through the hole.'),
  samplePlay('I Right 34 Dive','iform',['Run','Goal line'],'34',[pbL('pass',[[133.5,C],[129.5,C]],1),pbL('carry',[[118,C],[125,C+2],[142,C+3]],2,'#dc2626'),pbL('block',[[123,C],[133,C+3]],2,'#9333ea')],
    'Quick hitter in the 4 hole. Low pads, two hands on the ball.'),
  samplePlay('Singleback Stick','ace',['Pass','Quick'],'Stick',[pbL('pass',[[133.5,C],[129.5,C]],1),pbL('skate',[[131.5,C+15],[140,C+15]],2,'#dc2626',{end:'pivot'}),pbL('skate',[[132,W-12],[160,W-12]],2),pbL('skate',[[121,C],[128,C+22]],2,'#2563eb')],
    'TE sits at 6 yards facing the QB. Flat first, stick second.'),
  samplePlay('Empty Stick','empty',['Pass','Red zone'],'E-Stick',[pbSnap(124),pbL('skate',[[130,W-22],[139,W-22]],2,'#dc2626',{end:'pivot'}),pbL('skate',[[132,W-10],[160,W-10]],2),pbL('skate',[[130,20],[138,20],[150,8]],2,'#2563eb')]),
  samplePlay('4-3 Cover 3','d43',['Defense'],'Cov 3',[pbL('back',[[141,12],[150,10],[170,10]],2,'#dc2626'),pbL('back',[[141,W-12],[150,W-10],[170,W-10]],2,'#dc2626'),pbL('back',[[152,C-14],[168,C]],2,'#2563eb'),pbL('skate',[[152,C+14],[146,C+24]],2,'#9333ea')],
    'Corners and the free safety split the deep field in thirds. Strong safety rolls down.'),
  samplePlay('Punt','punt',['Special teams'],'Punt',[pbL('pass',[[133.5,C],[112.5,C]],1),pbL('shot',[[111,C],[175,C]],2)])]; }
// Tags the Playbook offers first; the call sheet groups plays by them in this order.
// pack: the starter play pack and books: age-level sets of it (plays.js), listed in ＋ Play → 📚 Play pack.
export const PLAYBOOK={view:'half',first:true,practiceLabel:'Practice',formations:PB_FORMS,samples:samplePlays,pack:FP_PACK,books:FP_BOOKS,
  hint:'Tap a player: ↗ Route gives receivers a route from the route tree; 🧱 Blocking on a lineman draws a blocking call for the whole line.',
  packFilters:['Run','Pass','Screen','RPO','Play action','Defense','Special teams','Flag','Flag 5v5','Flag 7v7','No-run zone'],
  sides:[['offense','Offense'],['defense','Defense'],['special','Special teams'],['flag','Flag']],
  tags:['Run','Pass','RPO','Quick','Play action','Screen','1st & 10','3rd down','Short yardage','Red zone','Goal line','2-minute','No-run zone','Defense','Special teams','Flag'],
  // How a play is flipped: Right ↔ Left in its name, and the field mirrored top to bottom.
  flipWords:[['Right','Left'],['Rt','Lt']]};

// The starter drill pack (drills.js) in the drill library, and drawn starter practices by age
// in ＋ New plan: [drill id, minutes] pairs; minutes add up to the length.
export const STARTER_PACK=FD_DRILLS;
const fdPlan=(id,age,name,list)=>({id,age,name,drills:list.map(([k,m])=>{ const e=FD_DRILLS.find(x=>x.id===k); if(!e) throw new Error('no drill '+k); const d=clone(e.drill); d.minutes=m; return d; })});
export const STARTER_PLANS=[
  fdPlan('sFlag','Flag','🚩 Flag, ages 5–8 · 45 min fun and fundamentals',[['fd-sharks',7],['fd-flagpull',8],['ff-jet',8],['ff-center',10],['ff-tag',12]]),
  fdPlan('sFlag12','Flag','🚩 Flag, ages 9–12 · 60 min skills and a drive',[['ff-tag',6],['ff-mirror',8],['ff-jet',8],['ff-1v1',10],['ff-rush',8],['ff-norun',8],['ff-script',12]]),
  fdPlan('sFlagHS','Flag','🚩 Flag, 13 and up · 90 min girls or boys',[['ff-mirror',8],['ff-gauntlet',8],['ff-angle',8],['ff-1v1',12],['ff-zone',10],['ff-rush',10],['ff-norun',14],['ff-script',20]]),
  fdPlan('s8U','8U','8U tackle · 60 min fundamentals',[['fd-olstance',8],['fd-rbmesh',8],['fd-tkfit',10],['fd-rbgauntlet',8],['fd-tkangle',8],['fd-wrtree',8],['fd-qbdrops',5],['fd-gassers',5]]),
  fdPlan('s10U','10U','10U · 75 min positions and tackling',[['fd-olstance',6],['fd-qbdrops',8],['fd-rbmesh',8],['fd-wrrelease',8],['fd-tkfit',10],['fd-tkangle',8],['fd-olsled',8],['fd-dbw',8],['fd-stko',6],['fd-gassers',5]]),
  fdPlan('s12U','12U','12U · 90 min individual and special teams',[['fd-tkcircuit',12],['fd-qbgun',8],['fd-wrtree',10],['fd-rbcut',8],['fd-olkick',8],['fd-dlgetoff',8],['fd-lbshuffle',8],['fd-dbpress',8],['fd-stsnap',8],['fd-stfg',7],['fd-gassers',5]]),
  fdPlan('s14U','14U','14U / middle school · 90 min',[['fd-qbroll',8],['fd-wrrelease',8],['fd-rbprotect',8],['fd-olpull',8],['fd-dlswim',8],['fd-lbread',8],['fd-dbhigh',8],['fd-tkangle',10],['fd-stko',8],['fd-stcatch',8],['fd-gassers',8]]),
  fdPlan('sHS','HS','High school · 120 min',[['fd-qbpa',10],['fd-wrstalk',8],['fd-rbprotect',8],['fd-olpull',10],['fd-olkick',10],['fd-dlshed',10],['fd-lbdrops',10],['fd-dbpress',10],['fd-tkcircuit',12],['fd-stsnap',8],['fd-stfg',8],['fd-stcatch',8],['fd-gassers',8]])];
