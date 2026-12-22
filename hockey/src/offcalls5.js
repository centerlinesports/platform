// 🦓 Hockey Officiating: make-the-call plays, fifth batch: name the penalty. Stick fouls and body fouls, and a few legal
// plays that look like fouls. Written like offcalls.js, which has the helpers and the first of them (oc-pn1).
//
// Each foul ends with who did it: [team, role, num, jersey, what the referee calls it, PM_ minutes, the step it happened].
// occPen adds the referee's trip after the whistle: up to the offender, then backward to the penalty bench.
import { oBlu, oLn, oP, oPuck, oRed, oRef } from './offkit.js';
import { occ, occA, occB, occC, occP, occR, occS } from './offcalls.js';

const PM_2='Two minutes', PM_10='Two minutes and a ten-minute misconduct', PM_5='Five minutes and a game misconduct';
const pnEnd=(lines,o)=>{ const l=lines.filter(l=>(l.color===(o.type==='ref'?oRef:o.team==='A'?oBlu:oRed))&&l.k===o.num+o.role).pop(); return l?l.points[l.points.length-1]:o; };
// A player's line in these plays also names its player, so the referee knows where the offender ended up.
const pA=(who,step,pts,x)=>occA(step,pts,{k:who,...x}), pB=(who,step,pts,x)=>occB(step,pts,{k:who,...x}), pCA=(who,step,pts,x)=>occC(step,pts,'A',{k:who,...x}), pCB=(who,step,pts,x)=>occC(step,pts,'B',{k:who,...x});
// Where the referee stops near the offender and turns for the penalty bench: the first way that stays clear of everyone.
export function pnRoute(R,at,bench,others){ let best=null;
  for(const d of [13,16]) for(const deg of [0,20,-20,40,-40,60,-60,80,-80,110,-110,140,-140,180]){
    const a=Math.atan2(R.y-at.y,R.x-at.x)+deg*Math.PI/180, stop={x:at.x+Math.cos(a)*d,y:at.y+Math.sin(a)*d}, L=Math.hypot(bench.x-stop.x,bench.y-stop.y)||1, turn={x:stop.x+(bench.x-stop.x)/L*10,y:stop.y+(bench.y-stop.y)/L*10};
    if(stop.x<6||stop.x>187||stop.y<4||stop.y>81) continue; let room=99;
    for(const [p,q] of [[R,stop],[stop,turn],[turn,bench]]) for(let t=0;t<=1;t+=.05) for(const o of others) room=Math.min(room,Math.hypot(p.x+(q.x-p.x)*t-o.x,p.y+(q.y-p.y)*t-o.y));
    if(!best||room>best.room) best={stop,turn,room}; if(room>=5) return best; }
  return best; }
function occPen(k,name,tags,rows,from){ const pens=rows.map(r=>r[8]);
  rows=rows.map(r=>{ const [view,objs,lines,q,opts,ans,why,sig,pen]=r; let ls=lines;
    if(pen){ const [team,role,num,jersey]=pen, o=objs.find(o=>o.team===team&&o.role===role&&o.num===num), R=objs.find(o=>o.type==='ref'), n=Math.max(...lines.map(l=>l.step)); o.jersey=jersey;
      const at=pnEnd(lines,o), bench={x:team==='A'?97:103,y:74}, {stop,turn}=pnRoute(R,at,bench,objs.filter(o=>o!==R&&o.type!=='puck').map(o=>pnEnd(lines,o))), p=a=>a.map(v=>[v.x,v.y]);
      ls=[...lines,oLn('skate',n+1,p([R,stop]),oRef,{end:'stop',stop:true,speed:2}),oLn('skate',n+2,p([stop,turn]),oRef,{speed:1.6}),oLn('back',n+3,p([turn,bench]),oRef,{speed:2.6})]; }
    return [view,objs,ls.map(({k,...l})=>l),q,opts,ans,why,sig,pen]; });
  return occ(k,name,tags,rows,from).map((r,i)=>{ r[7].forEach(l=>{ if(l.step===1) l.delay=(l.delay||0)+.8; }); const pen=pens[i], c=r[9][0]; if(!pen) return r;
    const [team,role,num,,what,mins,at]=pen; c.after-=3; c.pen={team,role,num,at:at||c.after,name:what,mins}; return r; }); }

export const OC_STICKF=occPen('pn','Name the penalty',['Penalties','Signals'],[
  ['half',[...occR(),oP('F',1,'A',138,64),oPuck(140,64),oP('D',5,'B',156,54),oP('F',2,'A',146,34)],
    [pCA('1F',1,[[138,64],[160,64]]),pB('5D',1,[[156,54],[163.5,60.5]]),occP(2,[[162,64],[170,72]],{speed:.7}),pB('5D',2,[[163.5,60.5],[169,69.5]])],
    'Red 5 brings the stick down hard across Blue 1’s gloves. The puck comes loose. What is it?',['Slashing','Hooking','Cross-checking','No penalty'],0,'A forceful chop with the stick on or near the hands is slashing (Rule 634). The least it can be is a minor.','slashing',['B','D',5,'5','slashing',PM_2]],
  ['zone',[...occR(),oP('F',2,'A',179,42),oP('D',4,'B',183.4,38),oP('D',3,'A',134,60),oPuck(136,60),oP('F',3,'B',148,52),oP('F',1,'A',160,20)],
    [pB('4D',1,[[183.4,38],[181.6,40]]),pA('2F',1,[[179,42],[174.5,46]],{delay:.35}),pCA('3D',1,[[134,60],[136,52]]),occP(2,[[138,52],[149,50]]),pB('3F',2,[[148,52],[150.5,50.5]])],
    'In front of the net Red 27 has both hands on the stick, blade in the air, and pushes the arms out into Blue 2’s back. What is it?',['Interference','Cross-checking','Checking from behind','Roughing'],1,'The shaft between the two hands, arms extended and no part of the stick on the ice: cross-checking (Rule 609, casebook 609 situation 2).','cross',['B','D',4,'27','cross-checking',PM_2,1]],
  ['half',[...occR(),oP('F',1,'A',140,30),oPuck(142,30),oP('F',3,'B',152,40),oP('F',2,'A',134,60)],
    [pCA('1F',1,[[140,30],[156,33]]),pB('3F',1,[[152,40],[157.5,36.5]]),pB('3F',2,[[157.5,36.5],[163,40]]),pCA('1F',2,[[156,33],[162,30]]),occP(3,[[164,30],[166,39]],{speed:.7}),pB('3F',3,[[163,40],[165.4,40.6]])],
    'Red 11 spins off Blue 1. The stick comes up and catches Blue 1 across the face. No check was being thrown. What is it?',['Head contact','Slashing','High-sticking','No penalty, it was an accident'],2,'Players answer for their sticks at all times. A stick to the face with no check is high-sticking; during a check it would be head contact (Rule 621, casebook 621 situation 1).','highstick',['B','F',3,'11','high-sticking',PM_2,1]],
  ['half',[...occR(),oP('F',1,'A',140,62),oPuck(142,62),oP('D',4,'B',158,52),oP('F',2,'A',150,30)],
    [pCA('1F',1,[[140,62],[160,60]]),pB('4D',1,[[158,52],[162.6,56.8]]),occP(2,[[162,60],[172,66]],{speed:.7}),pB('4D',2,[[162.6,56.8],[170.6,64]])],
    'Red 4 checks Blue 1, and as the check lands the stick rides up into Blue 1’s face. What is it?',['Head contact','High-sticking','Cross-checking','Roughing'],0,'When the stick gets to the head while a check is being made, it goes under the head contact rule, which costs more (Rule 620, casebook 621 situation 1).','head',['B','D',4,'4','head contact',PM_10]],
  ['half',[...occR(),oP('F',1,'A',134,40),oPuck(136,40),oP('D',4,'B',128,46),oP('D',5,'B',166,34),oP('F',2,'A',144,62)],
    [pCA('1F',1,[[134,40],[156,40]]),pB('4D',1,[[128,46],[151.5,43]]),occP(2,[[158,40],[165,34.6]],{speed:.7}),pB('5D',2,[[166,34],[166.6,34.2]])],
    'Red 8 reaches in from behind and puts the stick in front of Blue 1’s skates. Blue 1 goes down. The stick never touched the puck. What is it?',['Tripping','Hooking','Slashing','No penalty'],0,'A stick placed so that the opponent loses balance or falls is tripping (Rule 639, Note 1). Red 5 has the puck, so you blow it now.','tripping',['B','D',4,'8','tripping',PM_2]],
  ['half',[...occR(),oP('F',1,'A',134,46),oPuck(136,46),oP('D',4,'B',160,42),oP('F',2,'A',142,66)],
    [pCA('1F',1,[[134,46],[154,45]]),oLn('back',1,[[160,42],[163,44]],oRed),occP(2,[[156,45],[150,28]],{speed:.8}),pA('1F',2,[[154,45],[158.5,46.5]]),pB('4D',2,[[163,44],[158,40]])],
    'Red 4 reaches out and pokes the puck cleanly away. Blue 1 then stumbles over the stick. What is it?',['Tripping','Hooking','Slashing','No penalty'],3,'The stick went for the puck and got it. A fall after a clean poke check is not a penalty (Rule 639(a) note, casebook 639 situation 2).','washout'],
  ['half',[...occR(),oP('F',1,'A',146,70),oPuck(148,70),oP('D',5,'B',168,62),oP('F',2,'A',150,40)],
    [pCA('1F',1,[[146,70],[162,68]]),pB('5D',1,[[168,62],[166.5,65]]),pB('5D',2,[[166.5,65],[168,71]]),occP(2,[[164,68],[172,78]],{speed:.7}),pB('5D',3,[[168,71],[171,76]]),pA('1F',3,[[162,68],[167,74]])],
    'Red 6 jabs the blade of the stick at Blue 1’s stomach like a poker, and misses. What is it?',['Slashing','Spearing','Butt-ending','No penalty, it missed'],1,'A stab with the tip of the blade is spearing, and trying is enough. The least it can be is a major plus a game misconduct (Rule 635, casebook 635 situation 1).','spearing',['B','D',5,'6','spearing',PM_5]],
  ['half',[...occR(),oP('F',1,'A',152,76),oPuck(154,77.5),oP('D',4,'B',164,70),oP('F',2,'A',156,48)],
    [pCA('1F',1,[[152,76],[163,78]]),pB('4D',1,[[164,70],[164.5,74.4]]),occP(2,[[165,78.5],[176,76]],{speed:.7}),pB('4D',2,[[164.5,74.4],[174,74.5]])],
    'They battle along the boards. Red 4 slides the top hand down and drives the top end of the stick into Blue 1’s ribs. What is it?',['Cross-checking','Elbowing','Butt-ending','Spearing'],2,'Using the part of the shaft above the upper hand is butt-ending. The least it can be is a major plus a game misconduct, contact or not (Rule 606).','butt',['B','D',4,'4','butt-ending',PM_5]],
  ['half',[...occR(),oP('F',1,'A',136,24),oPuck(138,24),oP('D',5,'B',150,34),oP('F',2,'A',144,56),oP('F',3,'B',166,46)],
    [pCA('1F',1,[[136,24],[158,24]]),pB('5D',1,[[150,34],[156,29]]),pCA('1F',2,[[158,24],[168,32]]),pB('5D',2,[[156,29],[162,34]]),occP(3,[[170,32],[167,45]],{speed:.8}),pB('3F',3,[[166,46],[166.6,46.6]])],
    'Beaten wide, Red 5 takes a wild swing of the stick at Blue 1’s legs. It misses by a foot, and Blue keeps the puck. What is it?',['Slashing','Tripping','High-sticking','No penalty, no contact'],0,'Swinging the stick at an opponent is slashing whether or not it lands (Rule 634, casebook 634 situation 2). The arm goes up while Blue has the puck.','slashing',['B','D',5,'5','slashing',PM_2,1]],
  ['half',[...occR(),oP('F',1,'A',150,50),oPuck(152,50),oP('D',4,'B',166,46),oP('F',2,'A',160,24)],
    [pCA('1F',1,[[150,50],[158,48]]),pB('4D',1,[[166,46],[162.4,46]]),occP(2,[[160,48],[168,54]],{speed:.6}),pB('4D',2,[[162.4,46],[167,51.6]])],
    'Red 4 swings down on Blue 1’s stick and knocks it out of the hands. The stick never touched Blue 1. What is it?',['No penalty, stick on stick','Slashing','Hooking','Interference'],1,'The stick counts as part of the player, so a chop that knocks it away is slashing (Rule 634(a), casebook 634 situation 1).','slashing',['B','D',4,'4','slashing',PM_2]],
  ['half',[...occR(),oP('D',4,'B',178,68),oPuck(176,68),oP('F',1,'A',186,64),oP('F',2,'A',150,44),oP('F',2,'B',146,70)],
    [pCB('4D',1,[[178,68],[160,64]]),pA('1F',1,[[186,64],[164.4,62]]),occP(2,[[158,64],[151,46]],{speed:.7}),pA('2F',2,[[150,44],[150.6,44.6]])],
    'Red 4 is skating out. Blue 19 lays the stick across Red 4’s arm from behind and keeps it there, so Red 4 cannot get a good pass away. What is it?',['Holding','Hooking','No penalty','Slashing'],1,'A stick on the hand or arm that takes away a normal pass or shot is hooking (Rule 623). Blue goes short, so the face-off goes all the way to Blue’s end (Rule 612(b)).','hooking',['A','F',1,'19','hooking',PM_2]],
  ['half',[...occR(),oP('F',1,'A',138,56),oPuck(140,56),oP('F',3,'B',132,62),oP('F',2,'A',150,30)],
    [pCA('1F',1,[[138,56],[156,52]]),pB('3F',1,[[132,62],[152,55.8]]),occP(2,[[158,52],[154,59]],{speed:.6}),pB('3F',2,[[152,55.8],[153,59.4]]),pCB('3F',3,[[153,59.4],[138,64]])],
    'Red 3 comes from behind, lifts Blue 1’s stick and skates off with the puck. What is it?',['Hooking','Slashing','Holding','No penalty'],3,'A stick lift that goes for the puck is good defense (casebook 623 situation 1). It is hooking when the stick tugs or slows the player.','washout'],
  ['zone',[...occR(),oP('F',2,'A',178,44),oP('D',4,'B',181,40.6),oP('D',3,'A',134,52),oPuck(136,52),oP('F',1,'A',156,66)],
    [occS(1,[[136,52],[172,47]]),pB('4D',1,[[181,40.6],[178,43]]),pA('2F',1,[[178,44],[174.6,47.4]])],
    'Red 4 and Blue 2 battle for position as the puck arrives. Red 4 leans in with the stick across Blue 2 and never pushes the arms out. What is it?',['Cross-checking','Interference','No penalty','Roughing'],2,'Steering with bent arms, both of them working for position at the puck, is not a cross-check. The moment the arms go out, it is (casebook 609 situation 2).','washout']],2);

export const OC_BODYF=occPen('pb','Name the penalty: body',['Penalties','Signals'],[
  ['half',[...occR(),oP('F',1,'A',148,72),oPuck(150,72),oP('D',4,'B',166,56),oP('F',2,'A',152,40)],
    [pCA('1F',1,[[148,72],[164,76]]),pB('4D',1,[[166,56],[165.4,71.6]]),pA('1F',2,[[164,76],[165.4,81]]),occP(2,[[166,76],[176,79]],{speed:.7}),pB('4D',2,[[165.4,71.6],[173.6,76.8]])],
    'Blue 1 is a few feet from the boards, looking down at the puck. Red 4 speeds up through the check and drives Blue 1 hard into the boards. What is it?',['Charging','Boarding','Roughing','No penalty, a hard check'],1,'Driving a player who is open to injury dangerously into the boards is boarding. The least it can be is a minor plus a misconduct (Rule 603).','boarding',['B','D',4,'4','boarding',PM_10]],
  ['half',[...occR(),oP('F',1,'A',152,62),oPuck(154,62),oP('D',5,'B',146,56),oP('F',2,'A',160,36),oP('D',4,'B',178,60)],
    [pCA('1F',1,[[152,62],[176,69]]),pB('5D',1,[[146,56],[172.4,65.6]]),pA('1F',2,[[176,69],[193,75]]),occP(2,[[178,69],[180,62]],{speed:.7}),pB('4D',2,[[178,60],[179.4,60.6]])],
    'Racing for the end boards, Red 5 trips Blue 1 from behind. Blue 1 slides out of control and crashes into the boards. What is it?',['Tripping','Boarding','Charging','Checking from behind'],1,'It is a trip too, but any foul that sends a player dangerously into the boards is boarding, and that is the call to make (Rule 603, casebook 603 situation 3).','boarding',['B','D',5,'5','boarding',PM_10]],
  ['half',[...occR(),oP('F',1,'A',140,79),oPuck(142,79),oP('D',4,'B',162,70),oP('F',2,'A',146,46)],
    [pCA('1F',1,[[140,79],[161,80.5]]),pB('4D',1,[[162,70],[163.5,77]]),pA('1F',2,[[161,80.5],[166,81]]),pB('4D',2,[[163.5,77],[169,77.4]]),occP(2,[[163,80.5],[176,79]],{speed:.7})],
    'Blue 1 tries to squeeze through a gap that is too small. Red 4 keeps skating the line and rolls Blue 1 along the boards. What is it?',['No penalty','Boarding','Holding','Interference'],0,'Rolling a player who is trying to go through too small an opening is not boarding (Rule 603(a)).','washout'],
  ['half',[...occR(),oP('F',1,'A',136,40),oPuck(138,40),oP('D',4,'B',164,46),oP('F',2,'A',142,64)],
    [pCA('1F',1,[[136,40],[152,42]]),pB('4D',1,[[164,46],[155.6,43.4]]),occP(2,[[154,42],[160,52]],{speed:.7}),pB('4D',2,[[155.6,43.4],[159.4,49.6]])],
    'Red 4 lines Blue 1 up and leaves the ice at the last second, jumping into the check. The contact is shoulder to chest. What is it?',['Head contact','Roughing','Charging','No penalty, clean contact'],2,'Jumping into a check is charging, even when it is body to body (Rule 607, casebook 607 situation 1). The least it can be is a minor plus a misconduct.','charging',['B','D',4,'4','charging',PM_10]],
  ['zone',[...occR().slice(0,3),oP('G',1,'B',185.5,42.5),oPuck(178,60),oP('F',1,'A',150,50),oP('D',4,'B',158,68)],
    [pB('1G',1,[[185.5,42.5],[180,57]]),pA('1F',1,[[150,50],[176.8,54.6]]),occP(2,[[178,60],[160,68]],{speed:.8}),pB('4D',2,[[158,68],[159,68.4]])],
    'The goalkeeper comes out to play the puck. Blue 1 keeps coming and drives a shoulder into the goalkeeper on purpose. What is it?',['No penalty, outside the crease','Interference','Charging','Roughing'],2,'A goalkeeper is never fair game. Accidental contact is interference, and a deliberate check is charging (Rule 607(d), Note 1).','charging',['A','F',1,'19','charging',PM_10]],
  ['half',[...occR(),oP('F',1,'A',132,36),oPuck(134,36),oP('F',3,'B',126,40),oP('D',5,'B',166,44),oP('F',2,'A',140,60)],
    [pCA('1F',1,[[132,36],[154,38]]),pB('3F',1,[[126,40],[149.8,39.4]]),pA('1F',2,[[154,38],[159,38.6]]),occP(2,[[156,38],[165,43]],{speed:.7}),pB('5D',2,[[166,44],[166.6,44.4]])],
    'Red 16 is chasing, cannot catch up, and shoves Blue 1 in the back with both gloves. Blue 1 goes down in open ice. What is it?',['Roughing','Interference','Tripping','Checking from behind'],3,'A push from behind counts in open ice as well as at the boards. This is the minor plus a misconduct; headfirst into the boards or the net is a major plus a game misconduct (Rule 608, casebook 608 situation 1).','behind',['B','F',3,'16','checking from behind',PM_10]],
  ['half',[...occR(),oP('D',4,'B',178,24),oPuck(176,24),oP('F',1,'A',160,34),oP('F',2,'A',150,58)],
    [pCB('4D',1,[[178,24],[166,30]]),pA('1F',1,[[160,34],[163,33.4]]),pCB('4D',2,[[166,30],[154,24]]),pA('1F',2,[[163,33.4],[164,35.4]],{delay:.2})],
    'Red 4 has the puck and swings an elbow back into Blue 1’s chest to make room. What is it?',['Elbowing','Roughing','Holding','No penalty, protecting the puck'],0,'Using the elbow to make space is elbowing, and so is a miss (Rule 611). Red has the puck, so you blow it at once.','elbowing',['B','D',4,'4','elbowing',PM_2]],
  ['half',[...occR(),oP('F',1,'A',136,56),oPuck(138,56),oP('D',5,'B',160,46),oP('F',2,'A',150,28),oP('D',4,'B',172,60)],
    [pCA('1F',1,[[136,56],[157,57]]),pB('5D',1,[[160,46],[157.6,53]]),pA('1F',2,[[157,57],[163,59]]),occP(2,[[159,57],[171,60]],{speed:.7}),pB('4D',2,[[172,60],[172.6,60.4]])],
    'Blue 1 is about to get past. Red 5 sticks a leg out, and Blue 1 is caught on the knee by Red 5’s knee. What is it?',['Tripping','Kneeing','Clipping','No penalty'],1,'Leading with the knee is kneeing. The least it can be is a minor plus a misconduct, and knee on knee calls for the major plus a game misconduct (Rule 628, casebook 628 situation 1).','kneeing',['B','D',5,'5','kneeing',PM_5]],
  ['half',[...occR(),oP('F',1,'A',138,44),oPuck(140,44),oP('D',4,'B',132,50),oP('F',2,'A',152,66),oP('D',5,'B',168,40)],
    [pCA('1F',1,[[138,44],[156,43]]),pB('4D',1,[[132,50],[152.4,46]]),pCA('1F',2,[[156,43],[164,46]],{speed:.7}),pB('4D',2,[[152.4,46],[160.4,48.6]],{speed:.7}),occP(3,[[166,46],[168,41.6]],{speed:.8}),pB('5D',3,[[168,40],[168.4,40.4]])],
    'Red 22 grabs a handful of Blue 1’s jersey. Blue 1 keeps the puck and drags Red 22 along. What is it?',['Hooking','Holding','Interference','No penalty, Blue 1 got away'],1,'A free hand that grabs the jersey or the body is holding (Rule 622). With the stick it would be hooking. The arm goes up until Red has the puck.','holding',['B','D',4,'22','holding',PM_2,2]],
  ['zone',[...occR(),oP('F',2,'A',176,46),oP('D',4,'B',180,43),oP('F',1,'A',160,68),oPuck(162,68),oP('D',5,'B',170,54)],
    [occP(1,[[162,68],[177.4,50]],{speed:.9}),pB('4D',1,[[180,43],[178.8,44.6]]),occP(2,[[177.4,50],[172,54]],{speed:.7}),pB('5D',2,[[170,54],[171,54.4]])],
    'The pass comes across to Blue 2, alone at the post. Red 4 takes hold of Blue 2’s stick with a glove until the puck has gone by. What is it?',['Holding','Hooking','Interference','No penalty'],0,'Holding the stick is holding: it kept Blue 2 from playing the puck (Rule 622(a), casebook 622 situation 1).','holding',['B','D',4,'4','holding',PM_2]],
  ['zone',[...occR(),oP('F',2,'A',176,38),oP('D',4,'B',180.6,37),oP('D',3,'A',134,56),oPuck(136,56),oP('F',3,'B',150,50)],
    [pB('4D',1,[[180.6,37],[179.4,37.4]]),pA('2F',1,[[176,38],[175,40.4]],{delay:.4,speed:.6}),pCA('3D',1,[[134,56],[138,50]]),occP(2,[[140,50],[149,50]],{speed:.8}),pB('3F',2,[[150,50],[150.6,50.4]])],
    'In front of the net, away from the puck, Red 4 takes hold of the cage on Blue 2’s helmet and pulls. What is it?',['Holding, two minutes','Holding the facemask, five and a game','Roughing, two minutes','Head contact, two and ten'],1,'Grabbing or holding the facemask is always at least a major plus a game misconduct (Rule 622(b)). Fingers inside and a twist is a match penalty.','facemask',['B','D',4,'4','holding the facemask',PM_5,1]],
  ['half',[...occR(),oP('F',1,'A',138,60),oPuck(140,60),oP('D',4,'B',160,56),oP('F',2,'A',160,28),oP('D',5,'B',174,34)],
    [pCA('1F',1,[[138,60],[150,60]]),pB('4D',1,[[160,56],[157,57.4]]),occP(2,[[152,60],[161,31]]),pB('4D',2,[[157,57.4],[153.6,59.4]],{delay:.8}),pCA('2F',3,[[160,28],[168,31]],{speed:.7}),occP(4,[[170,31],[174,33]],{speed:.7}),pB('5D',4,[[174,34],[174.6,34.4]])],
    'Blue 1 passes. A full second later Red 4 finishes the check. There was time to pull up. What is it?',['No penalty, finishing the check','Charging','Roughing','Boarding'],2,'Once the puck is gone the passer may not be checked. An avoidable late hit is roughing (Rule 640(b), casebook 640 situation 3).','roughing',['B','D',4,'4','roughing',PM_2,2]],
  ['half',[...occR(),oP('F',1,'A',152,66),oPuck(154,66),oP('D',4,'B',166,60),oP('F',2,'A',158,36)],
    [pCA('1F',1,[[152,66],[162,68]]),pB('4D',1,[[166,60],[165.4,64.6]]),occP(2,[[164,68],[172,70]],{speed:.6}),pB('4D',2,[[165.4,64.6],[170.6,67.4]])],
    'They bump shoulders. Red 4 drops the stick and throws a punch at Blue 1. It misses. What is it?',['Roughing, two minutes','No penalty, it missed','Fighting, five and a game','Unsportsmanlike conduct'],2,'A punch thrown at an opponent is fighting, whether or not it lands: a major plus a game misconduct (Rule 615). The signal is the same as roughing.','roughing',['B','D',4,'4','fighting',PM_5]],
  ['half',[...occR(),oP('F',1,'A',140,38),oPuck(142,38),oP('D',5,'B',146,46),oP('F',2,'A',156,62),oP('D',4,'B',172,44)],
    [pCA('1F',1,[[140,38],[160,39]]),pB('5D',1,[[146,46],[157,42]]),pA('1F',2,[[160,39],[163,39.6]],{speed:.5}),occP(2,[[162,39],[171,43]],{speed:.7}),pB('4D',2,[[172,44],[172.6,44.4]])],
    'Side by side, Red 5 pushes back on Blue 1’s chest with an arm and sweeps the skates out from behind with a leg. What is the least you can call?',['Two minutes for tripping','Two and ten','Five and a game misconduct','Match penalty'],2,'That is slew footing. A minor is never an option (Rule 639(b), casebook 639 situation 5).','tripping',['B','D',5,'5','slew footing',PM_5]],
  ['half',[...occR(),oP('F',1,'A',134,52),oPuck(136,52),oP('D',4,'B',160,48),oP('F',2,'A',146,30),oP('D',5,'B',172,58)],
    [pCA('1F',1,[[134,52],[154,52]]),pB('4D',1,[[160,48],[157,50.2]]),pA('1F',2,[[154,52],[161,54.4]]),occP(2,[[156,52],[171,57]],{speed:.7}),pB('5D',2,[[172,58],[172.6,58.4]])],
    'Red 4 ducks down low and takes Blue 1 out at the knees with the body. What is it?',['Clipping','Kneeing','Charging','No penalty, a hip check'],0,'Lowering the body to hit an opponent at or below the knees is clipping. It is called and signaled under the tripping rule (Rule 639, Note 2).','tripping',['B','D',4,'4','clipping',PM_2]],
  ['half',[...occR(),oP('F',1,'A',136,34),oPuck(138,34),oP('D',5,'B',160,38),oP('F',2,'A',146,60),oP('D',4,'B',172,30)],
    [pCA('1F',1,[[136,34],[153,35]]),pB('5D',1,[[160,38],[156.4,36]]),occP(2,[[155,35],[171,31]],{speed:.7}),pB('4D',2,[[172,30],[172.6,30.4]])],
    'A 12 & under game. Red 5 steps up and puts a shoulder into Blue 1 without playing the puck. It would be a clean check in an older game. What is it?',['No penalty','Body checking','Charging','Roughing'],1,'Body checking is not allowed at 12 & under and below, or in girls’ and women’s hockey. It is a minor (Rule 604). Angling and battling for the puck are fine.','bodycheck',['B','D',5,'5','body checking',PM_2]]]);

export const OF_CALLS5=[...OC_STICKF,...OC_BODYF];
// [plan id, name, drill id prefix]. oc-pn1, the first stick foul, is in offcalls.js.
export const OF_CALL_PLANS5=[['ofPens','Make the call: stick fouls','oc-pn'],['ofBody','Make the call: body fouls','oc-pb']];
// How "Show me the call" acts them out (see offshow.js): the face-off goes to the end of the team that goes short.
export const OF_SHOWN5=Object.fromEntries(OF_CALLS5.filter(r=>r[9][0].pen).map(r=>[r[0],['pen',(r[9][0].pen.team==='A'?[31]:[169]).flatMap(x=>[[x,20.5],[x,64.5]])]]));
