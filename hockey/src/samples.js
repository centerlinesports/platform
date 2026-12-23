// Hockey's starting content: the sample plan, built-in plan templates and library tags.
import { newDrill, newPlan } from '../../shared/planner/data.js';
import { clone, uid } from '../../shared/planner/util.js';
import { STARTER_DRILLS } from './drills.js';
import { HY_BOOKS, HY_FORMATIONS, HY_PACK } from './plays.js';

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
// The drill library lists the pack (shared/planner/library.js). A copy, because 🦓 Hockey Officiating
// swaps in its own drills (officials.js).
export const STARTER_PACK=[...STARTER_DRILLS];
export const TAG_PRESETS=['Warm-up','Skating','Passing','Shooting','Puck control','Breakouts','Rushes','D-zone','Battles','Checking','Body checking','Small-area games','Goalies','Power play','Penalty kill','Conditioning','Fun','Full ice','Half ice','Stations','U8','U10','U12','U14','U16+'];

/* ================= Playbook (hockey) =================
   Set plays coaches draw once and reuse: power play, penalty kill, breakouts,
   faceoff plays, forechecks and pulled-goalie 6-on-5. The core Playbook engine
   (shared/planner/playbook.js) reads this. Rink: x 0-200 ft, y 0-85 ft. Plays attack
   the RIGHT net (goal line x=189) unless they start in the defending (left) end. */
const PBO=(type,x,y,extra={})=>({id:uid(),type,x,y,...extra});
const PBP=(role,num,team,x,y)=>PBO('player',x,y,{role,num,team});
const PBL=(kind,pts,color,step,extra={})=>({id:uid(),kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x,y})),...extra});
const GOALIE_R=()=>PBP('G',1,'B',185.5,42.5), GOALIE_L=()=>PBP('G',1,'A',14.5,42.5);
const BOX_PK=()=>[PBP('F',1,'B',152,30),PBP('F',2,'B',152,55),PBP('D',1,'B',175,33),PBP('D',2,'B',175,52),GOALIE_R()];
const PP131=()=>[PBP('D',1,'A',138,42.5),PBP('LW',2,'A',160,10),PBP('C',3,'A',163,42.5),PBP('RW',4,'A',160,75),PBP('F',5,'A',183,49)];
const FORMATIONS=[
  {id:'pp131',group:'5 on 4',side:'special',name:'PP 1-3-1',objs:()=>[...PP131(),PBO('puck',161.5,12),...BOX_PK()]},
  {id:'ppUmb',group:'5 on 4',side:'special',name:'PP umbrella',objs:()=>[PBP('D',1,'A',137,42.5),PBP('LW',2,'A',148,13),PBP('RW',3,'A',148,72),PBP('C',4,'A',177,27),PBP('F',5,'A',181,53),PBO('puck',149.5,15),...BOX_PK()]},
  {id:'ppOver',group:'5 on 4',side:'special',name:'PP overload',objs:()=>[PBP('D',1,'A',137,18),PBP('LW',2,'A',158,7),PBP('C',3,'A',184,11),PBP('F',4,'A',170,40),PBP('D',5,'A',137,64),PBO('puck',159.5,9),PBP('F',1,'B',150,22),PBP('F',2,'B',152,50),PBP('D',1,'B',176,24),PBP('D',2,'B',177,49),GOALIE_R()]},
  {id:'pkBox',group:'4 on 5',side:'defense',name:'PK box',objs:()=>[...PP131(),PBO('puck',161.5,12),...BOX_PK()]},
  {id:'pkDia',group:'4 on 5',side:'defense',name:'PK diamond',objs:()=>[...PP131(),PBO('puck',161.5,12),PBP('F',1,'B',147,42.5),PBP('F',2,'B',162,22),PBP('D',1,'B',162,63),PBP('D',2,'B',178,42.5),GOALIE_R()]},
  {id:'brk',group:'Breakouts',view:'full',name:'Breakout',objs:()=>[GOALIE_L(),PBP('D',1,'A',13,10),PBP('D',2,'A',22,62),PBP('LW',3,'A',62,7),PBP('C',4,'A',34,42.5),PBP('RW',5,'A',62,78),PBO('puck',15,11.5),PBP('F',1,'B',36,18),PBP('F',2,'B',58,48)]},
  {id:'foO',group:'Faceoffs',name:'Faceoff, offensive zone',objs:()=>[PBP('C',1,'A',166.5,64.5),PBP('LW',2,'A',168,53),PBP('RW',3,'A',164,76),PBP('D',4,'A',135,62),PBP('D',5,'A',131,28),PBO('puck',169,64.5),PBP('C',1,'B',171.5,64.5),PBP('W',2,'B',172,53),PBP('W',3,'B',175,76),PBP('D',4,'B',178,40),PBP('D',5,'B',162,35),GOALIE_R()]},
  {id:'foD',group:'Faceoffs',view:'full',name:'Faceoff, defensive zone',objs:()=>[GOALIE_L(),PBP('C',1,'A',33.5,64.5),PBP('LW',2,'A',32,53),PBP('RW',3,'A',36,77),PBP('D',4,'A',25,74),PBP('D',5,'A',22,46),PBO('puck',31,64.5),PBP('C',1,'B',28.5,64.5),PBP('W',2,'B',28,53),PBP('W',3,'B',45,70),PBP('D',4,'B',68,60),PBP('D',5,'B',68,25)]},
  {id:'foN',group:'Faceoffs',view:'full',name:'Faceoff, center ice',objs:()=>[PBP('C',1,'A',97.7,42.5),PBP('LW',2,'A',95,22),PBP('RW',3,'A',95,63),PBP('D',4,'A',78,30),PBP('D',5,'A',78,55),PBO('puck',100,42.5),PBP('C',1,'B',102.5,42.5),PBP('W',2,'B',105,22),PBP('W',3,'B',105,63),PBP('D',4,'B',122,30),PBP('D',5,'B',122,55)]},
  {id:'fc122',group:'Forechecks',name:'Forecheck 1-2-2',objs:()=>[PBP('F',1,'A',168,26),PBP('F',2,'A',147,16),PBP('F',3,'A',147,68),PBP('D',4,'A',128,25),PBP('D',5,'A',128,60),PBP('D',1,'B',184,14),PBP('D',2,'B',180,64),PBO('puck',186,16),GOALIE_R()]},
  {id:'regroup',group:'Neutral zone',view:'full',name:'Neutral zone regroup',objs:()=>[PBP('D',1,'A',62,30),PBP('D',2,'A',62,56),PBP('LW',3,'A',84,10),PBP('C',4,'A',72,42.5),PBP('RW',5,'A',84,75),PBO('puck',64,31.5)]},
  {id:'sixFive',group:'5 on 3 and 6 on 5',side:'special',name:'6 on 5, goalie pulled',objs:()=>[...PP131(),PBP('F',6,'A',176,30),PBO('puck',161.5,12),PBP('F',1,'B',155,27),PBP('F',2,'B',150,60),PBP('C',3,'B',168.5,40),PBP('D',4,'B',176,36),PBP('D',5,'B',176,55),GOALIE_R()]}];
// The penalty-kill pair is drawn at the right net above and then turned to our own end, so blue is
// us in every play (the play pack, plays.js, is drawn that way too).
const pbOurEnd=(objs,lines=[])=>{ for(const o of objs){ o.x=200-o.x; if(o.team) o.team=o.team==='A'?'B':'A'; } for(const l of lines){ l.color='#2563eb'; for(const p of l.points) p.x=200-p.x; } return objs; };
for(const f of FORMATIONS) if(f.side==='defense'){ const at=f.objs; f.view='halfL'; f.objs=()=>pbOurEnd(at()); f.turned=at; }
const pbPlay=(name,formation,call,tags,notes,lines,view='half')=>{ const f=FORMATIONS.find(x=>x.id===formation); const d=newDrill(name); d.objects=f.turned?pbOurEnd(f.turned(),lines):f.objs(); d.lines=lines; d.view=f.turned?f.view:view; d.minutes=0; d.notes=notes; d.formation=f.name; d.call=call; d.tags=tags; return d; };
// 🏒 A center-ice faceoff with the referee: step 1 is the puck drop (the Faceoff line from the ref
// holding the puck to the dot), then C wins it back to D4 and the D stretch it up to RW.
function pbFaceoff(){ const K='#111827',R='#dc2626',B='#2563eb',O='#64748b';
  const d=pbPlay('Center ice: win back to D','foN','F3',['Faceoff'],'Ref drops the puck. C wins it straight back to D4.\nD4 hits RW with a stretch pass up the far wall; RW drives wide and shoots.\nWingers jump up ice on the drop; the ref backs out of the way.',
    [PBL('drop',[[100,33.5],[100,42.5]],K,1),
     PBL('pass',[[100,42.5],[79,31]],K,2),PBL('skate',[[95,22],[116,16]],B,2),PBL('skate',[[95,63],[118,70]],B,2),PBL('skate',[[102.5,42.5],[90,37]],R,2),PBL('skate',[[100,33.5],[106,22]],O,2),
     PBL('pass',[[78,30],[118,70]],K,3),PBL('carry',[[118,70],[160,58]],K,4),PBL('shot',[[160,58],[188.5,42]],K,5)],'full');
  d.objects=d.objects.filter(o=>o.type!=='puck').concat([PBO('ref',100,33.5),PBO('puck',100,33.5),GOALIE_R()]); d.newIn='2026.12.20.10'; return d; }
function playbookSamples(){
  const K='#111827',R='#dc2626',B='#2563eb';
  return [
    pbPlay('1-3-1 bumper one-timer','pp131','PP1',['Power play'],'LW walks the half-wall and hits the bumper (C) in the middle.\nC one-times it, F screens the goalie and hunts the rebound.',
      [PBL('carry',[[160,10],[165,16]],K,1),PBL('pass',[[165,16],[163,42.5]],K,2),PBL('shot',[[163,42.5],[188.5,41]],K,3),PBL('skate',[[183,49],[184,44]],B,3)]),
    pbPlay('Umbrella point shot','ppUmb','PP2',['Power play'],'Flanks move it up top. D walks the line and shoots low for tips and rebounds.\nC and F net-front: one screens, one takes the rebound.',
      [PBL('pass',[[148,13],[137,42.5]],K,1),PBL('carry',[[137,42.5],[140,37]],K,2),PBL('shot',[[140,37],[188.5,42]],K,3),PBL('skate',[[177,27],[182,36]],B,3)]),
    pbPlay('Overload low play','ppOver','PP3',['Power play'],'Half-wall, goal line and slot form a triangle on the strong side.\nGoal-line player feeds the slot for a quick shot.',
      [PBL('pass',[[158,7],[184,11]],K,1),PBL('pass',[[184,11],[170,40]],K,2),PBL('shot',[[170,40],[188.5,43]],K,3)]),
    pbPlay('Box: pressure the half-wall','pkBox','PK1',['Penalty kill'],'Strong-side forward pressures the puck on the wall, the box shifts with it.\nWeak-side D takes the net front; sticks in lanes.',
      [PBL('skate',[[152,30],[158,17]],R,1),PBL('skate',[[175,33],[171,26]],R,1),PBL('skate',[[152,55],[155,42]],R,1),PBL('skate',[[175,52],[180,46]],R,1)]),
    pbPlay('Diamond: take away the bumper','pkDia','PK2',['Penalty kill'],'Top forward plays the point, bottom D owns the net front.\nSide players squeeze the bumper and the flank.',
      [PBL('skate',[[147,42.5],[142,42.5]],R,1),PBL('skate',[[162,22],[160,15]],R,1),PBL('skate',[[178,42.5],[181,47]],R,1)]),
    pbPlay('Standard breakout','brk','B1',['Breakout'],'D1 gets the puck in the corner and moves it to the LW on the wall.\nLW chips to C swinging through the middle; RW stretches the far side.',
      [PBL('carry',[[13,10],[20,14]],K,1),PBL('pass',[[20,14],[62,7]],K,2),PBL('skate',[[34,42.5],[50,30],[70,22]],B,2),PBL('pass',[[62,7],[70,22]],K,3),PBL('skate',[[62,78],[95,72]],B,3),PBL('carry',[[70,22],[100,26]],K,4)],'full'),
    pbPlay('Reverse breakout','brk','B2',['Breakout'],'Forechecker takes the strong side, so D1 reverses the puck behind the net to D2.\nD2 moves it up the far wall to the RW.',
      [PBL('carry',[[13,10],[7,30]],K,1),PBL('pass',[[7,30],[22,62]],K,2),PBL('skate',[[62,78],[55,76]],B,2),PBL('pass',[[22,62],[55,76]],K,3),PBL('carry',[[55,76],[95,72]],K,4)],'full'),
    pbPlay('O-zone win back, point shot','foO','F1',['Faceoff'],'C wins it straight back to D4.\nD4 shoots through the screen; LW drives the net.',
      [PBL('pass',[[169,64.5],[135,62]],K,1),PBL('skate',[[168,53],[183,47]],B,1),PBL('shot',[[135,62],[188.5,43]],K,2)]),
    pbPlay('D-zone win to the D','foD','F2',['Faceoff'],'C wins it back to D4 in the corner; D4 moves it up the wall to RW.\nLW and C cover their points if it is lost.',
      [PBL('pass',[[31,64.5],[25,74]],K,1),PBL('skate',[[36,77],[60,80]],B,1),PBL('pass',[[25,74],[60,80]],K,2),PBL('carry',[[60,80],[90,74]],K,3)],'full'),
    pbFaceoff(),
    pbPlay('1-2-2 forecheck','fc122','FC1',['Forecheck'],'F1 angles the puck carrier to the wall.\nF2 and F3 take away the walls, D hold the blue line.',
      [PBL('skate',[[168,26],[182,18]],R,1),PBL('skate',[[147,16],[160,12]],B,1),PBL('skate',[[147,68],[158,66]],B,1)]),
    pbPlay('6 on 5 net-front overload','sixFive','6V5',['6 on 5'],'Goalie pulled. Two at the net front, puck to the bumper or the point.\nShoot through traffic, everyone crashes.',
      [PBL('pass',[[160,10],[138,42.5]],K,1),PBL('shot',[[138,42.5],[188.5,42]],K,2),PBL('skate',[[176,30],[184,38]],B,2)])];
}
// Hockey keeps Plans as the first tab. The New play window groups formations by side.
export const PLAYBOOK={view:'half',first:false,
  mini:{bg:'#e8f1f8',ink:'#111827'},pack:HY_PACK,books:HY_BOOKS,
  packFilters:['Breakout','Neutral zone','Zone entry','Forecheck','Defensive zone','Offensive zone','Power play','Penalty kill','Faceoff','6 on 5'],
  how:{air:'Walk-through',scout:'vs scout unit'},
  sides:[['offense','5 on 5'],['special','Power play'],['defense','Penalty kill']],formations:[...FORMATIONS,...HY_FORMATIONS],samples:playbookSamples,
  tags:['Power play','Penalty kill','Breakout','Faceoff','Forecheck','Regroup','Neutral zone','Zone entry','Dump-in','Rush','Defensive zone','Offensive zone','Defense','5 on 4','5 on 3','4 on 5','3 on 5','6 on 5','5 on 6'],
  flipWords:[['Right','Left'],['right','left'],['LW','RW']],
  sheetHint:'Power play, Penalty kill, Breakout, Faceoff…'};
