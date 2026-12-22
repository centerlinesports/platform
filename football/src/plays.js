// Football's play library for the Playbook (shared/planner/playbook.js): formations, the route
// tree, line blocking presets, the starter play pack and age-level playbooks.
// Everything here is original, drawn from standard football terms that nobody owns.
//
// The offense attacks to the right, so its right side is the bottom of the field (larger y).
// The ball sits on the line of scrimmage at x=133.5 (the opponent's 30), centered (y=CY).
// 1 yard = YD units (5/3). Pack plays are built once when the app starts and are never saved
// in the coach's data, so a new app version can improve them; adding one makes a copy.
import { newDrill, normDrill } from '../../shared/planner/data.js';
import { CY, FW, YD, fieldGeom } from './sport.js';
import { uid } from '../../shared/planner/util.js';

const fpR=v=>Math.round(v*100)/100, fpC=fpR(CY), fpW=FW, fpBX=133.5;
const fpO=(type,x,y,extra={})=>({id:uid(),type,x:fpR(x),y:fpR(y),...extra});
const fpP=(role,num,x,y,team='A')=>fpO('player',x,y,{role,num,team});
export const fpLn=(kind,pts,step,color='#111827',extra={})=>({id:uid(),kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x:fpR(x),y:fpR(y)})),...extra});
const fpOL=()=>[fpP('C',1,131.5,fpC),fpP('OL',1,131.5,fpC-5),fpP('OL',2,131.5,fpC+5),fpP('OL',3,131.5,fpC-10),fpP('OL',4,131.5,fpC+10)];
const fpBall=(x=fpBX,y=fpC)=>fpO('puck',x,y);
// The usual offense across from a defensive front: shotgun, a tight end right, a slot left.
const fpO11=()=>[...fpOL(),fpP('QB',1,124,fpC),fpP('RB',1,124,fpC-5),fpP('TE',1,131.5,fpC+15),fpP('WR',1,132,12),fpP('WR',2,130,24),fpP('WR',3,132,fpW-12),fpBall()];
// players: [role, num, x, y] (team A) or [role, num, x, y, 'B'].
const fpMk=list=>list.map(([r,n,x,y,t])=>fpP(r,n,x,y,t||'A'));
const fpF=(id,name,group,side,base,list,extra={})=>({id,name,group,side,...extra,objs:()=>[...base(),...fpMk(list)]});
const fpOff=()=>[...fpOL(),fpBall()];
const fpDef=fpO11, fpNone=()=>[];
const W=fpW, C=fpC;

/* ================= formations ================= */
// side: offense (default), defense, special or flag; group: the heading in ＋ Play.
// The first eight keep the ids, names and spots they had in the first Playbook, because the
// sample plays (samples.js) are drawn on them.
export const FP_FORMS=[
  // Shotgun
  fpF('gun','Shotgun 2x2','Shotgun','offense',fpOff,[['QB',1,124,C],['RB',1,124,C+5],['WR',1,132,12],['WR',2,130,24],['WR',3,130,W-24],['WR',4,132,W-12]]),
  fpF('trips','Shotgun Trips','Shotgun','offense',fpOff,[['QB',1,124,C],['RB',1,124,C-5],['WR',1,132,12],['WR',2,130,W-27],['WR',3,130,W-18],['WR',4,132,W-8]]),
  fpF('gtrey','Shotgun Trey Right','Shotgun','offense',fpOff,[['QB',1,124,C],['RB',1,124,C-5],['TE',1,131.5,C+15],['WR',1,132,12],['WR',2,130,W-24],['WR',3,132,W-12]]),
  fpF('gbunch','Shotgun Bunch Right','Shotgun','offense',fpOff,[['QB',1,124,C],['RB',1,124,C-5],['WR',1,132,12],['WR',2,132,W-22],['WR',3,129.5,W-25],['WR',4,129.5,W-19]]),
  fpF('gtwins','Shotgun Twins Right','Shotgun','offense',fpOff,[['QB',1,124,C],['RB',1,124,C-5],['TE',1,131.5,C-15],['TE',2,129.5,C-19.5],['WR',1,130,W-24],['WR',2,132,W-12]]),
  fpF('gsplit','Shotgun Split Backs','Shotgun','offense',fpOff,[['QB',1,124,C],['RB',1,124,C-5],['RB',2,124,C+5],['WR',1,132,12],['WR',2,130,24],['WR',3,132,W-12]]),
  fpF('gwing','Shotgun Wing Right','Shotgun','offense',fpOff,[['QB',1,124,C],['RB',1,124,C-5],['TE',1,131.5,C+15],['TE',2,129.5,C+20],['WR',1,132,12],['WR',2,132,W-12]]),
  // Pistol
  fpF('pistol','Pistol','Pistol','offense',fpOff,[['QB',1,125,C],['RB',1,120,C],['TE',1,131.5,C+15],['WR',1,132,12],['WR',2,130,22],['WR',3,132,W-12]]),
  fpF('pdoubles','Pistol Doubles','Pistol','offense',fpOff,[['QB',1,125,C],['RB',1,120,C],['WR',1,132,12],['WR',2,130,24],['WR',3,130,W-24],['WR',4,132,W-12]]),
  fpF('ptrips','Pistol Trips Right','Pistol','offense',fpOff,[['QB',1,125,C],['RB',1,120,C],['WR',1,132,12],['WR',2,130,W-28],['WR',3,130,W-20],['WR',4,132,W-10]]),
  fpF('pwing','Pistol Wing Right','Pistol','offense',fpOff,[['QB',1,125,C],['RB',1,120,C],['TE',1,131.5,C+15],['TE',2,129.5,C+20],['WR',1,132,12],['WR',2,132,W-12]]),
  // Under center: I formations
  fpF('iform','I-Form','I formation','offense',fpOff,[['QB',1,128,C],['FB',1,123,C],['RB',1,118,C],['TE',1,131.5,C+15],['WR',1,132,12],['WR',2,132,W-12]]),
  fpF('ioffs','Offset I Strong Right','I formation','offense',fpOff,[['QB',1,128,C],['FB',1,123,C+4.5],['RB',1,118,C],['TE',1,131.5,C+15],['WR',1,132,12],['WR',2,132,W-12]]),
  fpF('ioffw','Offset I Weak','I formation','offense',fpOff,[['QB',1,128,C],['FB',1,123,C-4.5],['RB',1,118,C],['TE',1,131.5,C+15],['WR',1,132,12],['WR',2,132,W-12]]),
  fpF('itwins','I Twins Right','I formation','offense',fpOff,[['QB',1,128,C],['FB',1,123,C],['RB',1,118,C],['TE',1,131.5,C-15],['WR',1,130,W-24],['WR',2,132,W-12]]),
  fpF('itight','I Tight (2 TE)','I formation','offense',fpOff,[['QB',1,128,C],['FB',1,123,C],['RB',1,118,C],['TE',1,131.5,C-15],['TE',2,131.5,C+15],['WR',1,132,W-12]]),
  fpF('ipower','Power I','I formation','offense',fpOff,[['QB',1,128,C],['FB',1,123,C],['FB',2,123,C+5],['RB',1,118,C],['TE',1,131.5,C+15],['WR',1,132,12]]),
  // Singleback
  fpF('ace','Singleback','Singleback','offense',fpOff,[['QB',1,128,C],['RB',1,121,C],['TE',1,131.5,C-15],['TE',2,131.5,C+15],['WR',1,132,12],['WR',2,132,W-12]]),
  fpF('sdoubles','Singleback Doubles','Singleback','offense',fpOff,[['QB',1,128,C],['RB',1,121,C],['TE',1,131.5,C+15],['WR',1,132,12],['WR',2,130,24],['WR',3,132,W-12]]),
  fpF('strips','Singleback Trips Right','Singleback','offense',fpOff,[['QB',1,128,C],['RB',1,121,C],['TE',1,131.5,C+15],['WR',1,132,12],['WR',2,130,W-24],['WR',3,132,W-12]]),
  fpF('sbunch','Singleback Bunch Right','Singleback','offense',fpOff,[['QB',1,128,C],['RB',1,121,C],['WR',1,132,12],['WR',2,132,W-22],['WR',3,129.5,W-25],['WR',4,129.5,W-19]]),
  fpF('swing','Singleback Wing Right','Singleback','offense',fpOff,[['QB',1,128,C],['RB',1,121,C],['TE',1,131.5,C+15],['TE',2,129.5,C+20],['WR',1,132,12],['WR',2,132,W-12]]),
  // Empty
  fpF('empty','Empty','Empty','offense',fpOff,[['QB',1,124,C],['WR',1,132,10],['WR',2,130,20],['RB',1,130,28],['WR',3,130,W-22],['WR',4,132,W-10]]),
  fpF('equads','Empty Quads Right','Empty','offense',fpOff,[['QB',1,124,C],['WR',1,132,12],['RB',1,130,C+13.5],['WR',2,130,C+20.5],['WR',3,130,C+27.5],['WR',4,132,C+34.5]]),
  fpF('ebunch','Empty Bunch Right','Empty','offense',fpOff,[['QB',1,124,C],['WR',1,132,12],['RB',1,130,24],['WR',2,132,W-22],['WR',3,129.5,W-25],['WR',4,129.5,W-19]]),
  // Pro and youth sets
  fpF('pro','Pro Set (split backs)','Pro and youth','offense',fpOff,[['QB',1,128,C],['RB',1,122,C-5],['RB',2,122,C+5],['TE',1,131.5,C+15],['WR',1,132,12],['WR',2,132,W-12]]),
  fpF('wingt','Wing-T Right','Pro and youth','offense',fpOff,[['QB',1,128,C],['FB',1,122,C],['RB',1,122,C-8],['RB',2,129.5,C+20],['TE',1,131.5,C+15],['WR',1,132,C-26]]),
  fpF('flex','Flexbone','Pro and youth','offense',fpOff,[['QB',1,128,C],['FB',1,122.5,C],['RB',1,129,C-14],['RB',2,129,C+14],['WR',1,132,12],['WR',2,132,W-12]]),
  fpF('dwing','Double Wing','Pro and youth','offense',fpOff,[['QB',1,128,C],['FB',1,123,C],['TE',1,131.5,C-15],['TE',2,131.5,C+15],['RB',1,129.5,C-19.5],['RB',2,129.5,C+19.5]]),
  fpF('wbone','Wishbone','Pro and youth','offense',fpOff,[['QB',1,128,C],['FB',1,123,C],['RB',1,119,C-5],['RB',2,119,C+5],['TE',1,131.5,C+15],['WR',1,132,12]]),
  fpF('jumbo','Goal line (Jumbo)','Pro and youth','offense',fpOff,[['QB',1,128,C],['FB',1,123,C],['RB',1,118,C],['TE',1,131.5,C-15],['TE',2,131.5,C+15],['TE',3,129.5,C+19.5]]),
  // Defensive fronts, shown against a shotgun offense with a tight end right (the strong side).
  fpF('d43','4-3 defense','4-man fronts','defense',()=>[...fpOL(),fpP('QB',1,124,C),fpP('RB',1,124,C+5),fpP('WR',1,132,12),fpP('WR',2,132,W-12),fpP('TE',1,131.5,C+15),fpBall()],
    [['DL',1,136,C-12,'B'],['DL',2,136,C-3,'B'],['DL',3,136,C+7,'B'],['DL',4,136,C+17,'B'],['LB',1,142,C-12,'B'],['LB',2,142,C,'B'],['LB',3,142,C+14,'B'],['CB',1,141,12,'B'],['CB',2,141,W-12,'B'],['S',1,152,C-14,'B'],['S',2,152,C+14,'B']]),
  fpF('d43o','4-3 Over','4-man fronts','defense',fpDef,[['DL',1,136,C-13,'B'],['DL',2,136,C-2.5,'B'],['DL',3,136,C+7.5,'B'],['DL',4,136,C+12.5,'B'],['LB',1,142,C-8,'B'],['LB',2,142,C,'B'],['LB',3,140,C+17,'B'],['CB',1,140,12,'B'],['CB',2,140,W-12,'B'],['S',1,152,C-14,'B'],['S',2,152,C+14,'B']]),
  fpF('d43u','4-3 Under','4-man fronts','defense',fpDef,[['DL',1,136,C-17,'B'],['DL',2,136,C-7.5,'B'],['DL',3,136,C+2.5,'B'],['DL',4,136,C+12.5,'B'],['LB',1,142,C-6,'B'],['LB',2,142,C+4,'B'],['LB',3,137,C+19,'B'],['CB',1,140,12,'B'],['CB',2,140,W-12,'B'],['S',1,152,C-14,'B'],['S',2,152,C+14,'B']]),
  fpF('d425','4-2-5 Nickel','Nickel and dime','defense',fpDef,[['DL',1,136,C-12.5,'B'],['DL',2,136,C-2.5,'B'],['DL',3,136,C+7.5,'B'],['DL',4,136,C+12.5,'B'],['LB',1,142,C-5,'B'],['LB',2,142,C+5,'B'],['CB',1,140,12,'B'],['CB',3,140,24,'B'],['CB',2,140,W-12,'B'],['S',1,152,C-14,'B'],['S',2,152,C+14,'B']]),
  fpF('ddime','Dime (4-1-6)','Nickel and dime','defense',fpDef,[['DL',1,136,C-12.5,'B'],['DL',2,136,C-2.5,'B'],['DL',3,136,C+7.5,'B'],['DL',4,136,C+12.5,'B'],['LB',1,143,C,'B'],['CB',1,140,12,'B'],['CB',3,141,24,'B'],['CB',4,141,C+19,'B'],['CB',2,140,W-12,'B'],['S',1,154,C-14,'B'],['S',2,154,C+14,'B']]),
  fpF('d34','3-4','3-man fronts','defense',fpDef,[['DL',1,136,C-11,'B'],['DL',2,136,C,'B'],['DL',3,136,C+11,'B'],['LB',1,137,C-19,'B'],['LB',2,142,C-5,'B'],['LB',3,142,C+5,'B'],['LB',4,137,C+19,'B'],['CB',1,140,12,'B'],['CB',2,140,W-12,'B'],['S',1,152,C-14,'B'],['S',2,152,C+14,'B']]),
  fpF('d335','3-3-5 Stack','3-man fronts','defense',fpDef,[['DL',1,136,C-11,'B'],['DL',2,136,C,'B'],['DL',3,136,C+11,'B'],['LB',1,143,C-11,'B'],['LB',2,143,C,'B'],['LB',3,143,C+11,'B'],['S',1,141,24,'B'],['S',2,141,C+20,'B'],['S',3,155,C,'B'],['CB',1,140,12,'B'],['CB',2,140,W-12,'B']]),
  fpF('d44','4-4','Youth and goal line','defense',fpDef,[['DL',1,136,C-12.5,'B'],['DL',2,136,C-4,'B'],['DL',3,136,C+4,'B'],['DL',4,136,C+12.5,'B'],['LB',1,139,C-21,'B'],['LB',2,142,C-5,'B'],['LB',3,142,C+5,'B'],['LB',4,139,C+21,'B'],['CB',1,140,12,'B'],['CB',2,140,W-12,'B'],['S',1,154,C,'B']]),
  fpF('d53','5-3','Youth and goal line','defense',fpDef,[['DL',1,136,C-15.5,'B'],['DL',2,136,C-8,'B'],['DL',3,136,C,'B'],['DL',4,136,C+8,'B'],['DL',5,136,C+18,'B'],['LB',1,142,C-9,'B'],['LB',2,142,C,'B'],['LB',3,142,C+9,'B'],['CB',1,140,12,'B'],['CB',2,140,W-12,'B'],['S',1,154,C,'B']]),
  fpF('d52','5-2','Youth and goal line','defense',fpDef,[['DL',1,136,C-17.5,'B'],['DL',2,136,C-10,'B'],['DL',3,136,C,'B'],['DL',4,136,C+10,'B'],['DL',5,136,C+17.5,'B'],['LB',1,142,C-5,'B'],['LB',2,142,C+5,'B'],['CB',1,140,12,'B'],['CB',2,140,W-12,'B'],['S',1,152,C-12,'B'],['S',2,152,C+12,'B']]),
  fpF('d62','6-2','Youth and goal line','defense',fpDef,[['DL',1,136,C-17,'B'],['DL',2,136,C-8.5,'B'],['DL',3,136,C-2.5,'B'],['DL',4,136,C+2.5,'B'],['DL',5,136,C+8.5,'B'],['DL',6,136,C+18,'B'],['LB',1,142,C-6,'B'],['LB',2,142,C+6,'B'],['CB',1,140,12,'B'],['CB',2,140,W-12,'B'],['S',1,154,C,'B']]),
  fpF('dbear','46 Bear','4-man fronts','defense',fpDef,[['DL',1,136,C-15,'B'],['DL',2,136,C-7.5,'B'],['DL',3,136,C,'B'],['DL',4,136,C+7.5,'B'],['LB',1,137,C+19,'B'],['LB',2,142,C-6,'B'],['LB',3,142,C+6,'B'],['S',2,144,C+13,'B'],['S',1,155,C,'B'],['CB',1,140,12,'B'],['CB',2,140,W-12,'B']]),
  fpF('dgl','Goal line 6-3-2','Youth and goal line','defense',fpDef,[['DL',1,136,C-12.5,'B'],['DL',2,136,C-7.5,'B'],['DL',3,136,C-2.5,'B'],['DL',4,136,C+2.5,'B'],['DL',5,136,C+7.5,'B'],['DL',6,136,C+12.5,'B'],['LB',1,140,C-17,'B'],['LB',2,140,C,'B'],['LB',3,140,C+17,'B'],['CB',1,139,12,'B'],['CB',2,139,W-12,'B']]),
  // Special teams. Kickoffs and returns need the whole field.
  fpF('punt','Punt','Kicking','special',()=>[...fpOL(),fpP('P',1,111,C),fpP('RB',1,126,C-4),fpP('RB',2,126,C+4),fpP('WR',1,132,6),fpP('WR',2,132,W-6),fpP('FB',1,121,C),fpBall()],[]),
  fpF('fg','Field goal / PAT','Kicking','special',fpOff,[['TE',1,131.5,C-15],['TE',2,131.5,C+15],['RB',1,129.5,C-19.5],['RB',2,129.5,C+19.5],['QB',1,122,C],['K',1,117.5,C-3]]),
  fpF('kick','Kickoff','Kicking','special',()=>[fpO('puck',83.3,C)],[['K',1,78,C],...[6,14,22,30,38].map((y,i)=>['WR',i+1,82,y]),...[51,59,67,75,83].map((y,i)=>['LB',i+1,82,y])],{view:'full'}),
  fpF('kr','Kick return','Returns','special',()=>[fpO('puck',116.7,C)],[['K',1,120,C,'B'],...[12,28,C,W-28,W-12].map((y,i)=>['OL',i+1,100,y]),['TE',1,72,C-14],['TE',2,72,C+14],['FB',1,58,C],['RB',1,33,C-9],['RB',2,33,C+9]],{view:'full'}),
  fpF('pr','Punt return','Returns','special',()=>[fpO('puck',157,C)],[['P',1,158.5,C,'B'],...[C-16,C-9,C-3,C+3,C+9,C+16].map((y,i)=>['DL',i+1,136,y]),['CB',1,136,8],['CB',2,136,W-8],['LB',1,112,C-8],['LB',2,112,C+8],['RB',1,70,C]],{view:'full'}),
  // Flag football: 5v5 (center, QB and three) and 7v7 (center, QB and five). Rushers start 7 yards back.
  fpF('f5spread','5v5 Spread','Flag 5v5','flag',fpNone,[['C',1,131.5,C],['QB',1,127,C],['WR',1,132,15],['WR',2,130,W-25],['WR',3,132,W-15]],{ball:1}),
  fpF('f5trips','5v5 Trips Right','Flag 5v5','flag',fpNone,[['C',1,131.5,C],['QB',1,127,C],['WR',1,130,C+10],['WR',2,130,C+19],['WR',3,132,C+28]],{ball:1}),
  fpF('f5bunch','5v5 Bunch Right','Flag 5v5','flag',fpNone,[['C',1,131.5,C],['QB',1,127,C],['WR',1,129.5,C+13],['WR',2,132,C+16],['WR',3,129.5,C+19]],{ball:1}),
  fpF('f5stack','5v5 Stack','Flag 5v5','flag',fpNone,[['C',1,131.5,C],['QB',1,127,C],['WR',1,132,15],['WR',2,132,W-20],['WR',3,128.5,W-20]],{ball:1}),
  fpF('f5rb','5v5 Offset Back','Flag 5v5','flag',fpNone,[['C',1,131.5,C],['QB',1,127,C],['RB',1,127,C+4.5],['WR',1,132,15],['WR',2,132,W-15]],{ball:1}),
  fpF('f5i','5v5 I Back','Flag 5v5','flag',fpNone,[['C',1,131.5,C],['QB',1,127,C],['RB',1,119.5,C],['WR',1,132,15],['WR',2,132,W-15]],{ball:1}),
  fpF('f5tight','5v5 Tight (no-run zone)','Flag 5v5','flag',fpNone,[['C',1,131.5,C],['QB',1,126,C],['WR',1,132,C-17],['WR',2,130.5,C+11],['WR',3,132,C+22]],{ball:1}),
  fpF('f5d','5v5 Defense (1 rush)','Flag 5v5','flag',()=>[...fpMk([['C',1,131.5,C],['QB',1,127,C],['WR',1,132,15],['WR',2,130,W-25],['WR',3,132,W-15]]),fpBall()],[['DL',1,145.2,C,'B'],['CB',1,140,15,'B'],['CB',2,140,W-15,'B'],['LB',1,142,C+4,'B'],['S',1,153,C,'B']]),
  fpF('f5d2','5v5 Defense (2 rush)','Flag 5v5','flag',()=>[...fpMk([['C',1,131.5,C],['QB',1,127,C],['WR',1,132,15],['WR',2,130,W-25],['WR',3,132,W-15]]),fpBall()],[['DL',1,145.2,C-9,'B'],['DL',2,145.2,C+9,'B'],['CB',1,142,15,'B'],['CB',2,142,W-18,'B'],['S',1,152,C,'B']]),
  fpF('f5man','5v5 Defense (man)','Flag 5v5','flag',()=>[...fpMk([['C',1,131.5,C],['QB',1,127,C],['WR',1,132,15],['WR',2,130,W-25],['WR',3,132,W-15]]),fpBall()],[['DL',1,145.2,C-5,'B'],['CB',1,139,15,'B'],['CB',2,139,W-14,'B'],['LB',1,139,W-26,'B'],['S',1,147,C+2,'B']]),
  fpF('f7doubles','7v7 Doubles','Flag 7v7','flag',fpNone,[['C',1,131.5,C],['QB',1,126,C],['RB',1,126,C+5],['WR',1,132,12],['WR',2,130,24],['WR',3,130,W-24],['WR',4,132,W-12]],{ball:1}),
  fpF('f7trips','7v7 Trips Right','Flag 7v7','flag',fpNone,[['C',1,131.5,C],['QB',1,126,C],['RB',1,126,C-5],['WR',1,132,12],['WR',2,130,C+12],['WR',3,130,C+21],['WR',4,132,W-10]],{ball:1}),
  fpF('f7bunch','7v7 Bunch Right','Flag 7v7','flag',fpNone,[['C',1,131.5,C],['QB',1,126,C],['RB',1,126,C-5],['WR',1,132,12],['WR',2,132,W-22],['WR',3,129.5,W-25],['WR',4,129.5,W-19]],{ball:1}),
  fpF('f7empty','7v7 Empty','Flag 7v7','flag',fpNone,[['C',1,131.5,C],['QB',1,126,C],['WR',1,132,10],['WR',2,130,22],['RB',1,130,C+10],['WR',3,130,W-22],['WR',4,132,W-10]],{ball:1}),
  fpF('f7d','7v7 Defense (Cover 2)','Flag 7v7','flag',()=>[...fpMk([['C',1,131.5,C],['QB',1,126,C],['RB',1,126,C+5],['WR',1,132,12],['WR',2,130,24],['WR',3,130,W-24],['WR',4,132,W-12]]),fpBall()],[['DL',1,145.2,C,'B'],['CB',1,139,12,'B'],['CB',2,139,W-12,'B'],['LB',1,142,C-8,'B'],['LB',2,142,C+8,'B'],['S',1,154,C-15,'B'],['S',2,154,C+15,'B']]),
  fpF('f7man','7v7 Defense (man free)','Flag 7v7','flag',()=>[...fpMk([['C',1,131.5,C],['QB',1,126,C],['RB',1,126,C+5],['WR',1,132,12],['WR',2,130,24],['WR',3,130,W-24],['WR',4,132,W-12]]),fpBall()],[['DL',1,145.2,C-5,'B'],['CB',1,139,12,'B'],['CB',2,139,W-12,'B'],['LB',1,141,24,'B'],['LB',2,141,C+7,'B'],['S',2,141,W-24,'B'],['S',1,157,C,'B']])];
for(const f of FP_FORMS) if(f.ball){ const o=f.objs; f.objs=()=>[...o(),fpBall()]; delete f.ball; }
// Moving a play from one field size to another (from, to: 'full', 'eight', 'flag'): the ball keeps
// its distance to the goal line it attacks (the right one) and everyone keeps their place across
// the field, squeezed or stretched to the new width. Depth stays in real yards.
export function fpMap(from,to){ const a=fieldGeom(from), b=fieldGeom(to), ky=b.h/a.h, dx=b.gr-a.gr;
  const f=p=>({x:fpR(p.x+dx),y:fpR(CY+(p.y-CY)*ky)}); f.ky=ky; f.dx=dx; return f; }
// Flag formations are written for the full field above and drawn on the flag field (FIELD_SIZES.flag):
// the ball ends up 40 yards from the goal line (15 short of midfield and
// 10 short of the no-run zone, so runs are legal), the receivers inside the narrow sidelines.
// New plays from them start on the flag field, on the Full field view (the whole flag field).
for(const f of FP_FORMS) if(f.side==='flag'){ const o=f.objs, m=fpMap('full','flag'); f.objs=()=>o().map(q=>{ const p=m(q); return {...q,x:fpR(p.x-10*YD),y:p.y}; }); f.view='full'; f.drill={fieldSize:'flag'}; }
const fpForm=id=>FP_FORMS.find(f=>f.id===id);

/* ================= route tree ================= */
// Each route is points in yards from where the receiver lines up: [forward, outside], where
// outside is toward the near sideline (away from the ball). 0–9 is the classic route tree;
// the rest are common extras. kind 'block' draws a block instead of a route.
export const FP_ROUTES=[
  ['0','Hitch',[[5,0],[4,-.7]]],
  ['1','Flat',[[1.5,.5],[3,6]]],
  ['2','Slant',[[2.5,0],[8,-6]]],
  ['3','Comeback',[[14,0],[12,2.5]]],
  ['4','Curl',[[12,0],[10.5,-1.5]]],
  ['5','Out',[[10,0],[10,7]]],
  ['6','Dig (in)',[[12,0],[12,-12]]],
  ['7','Corner',[[11,0],[20,8]]],
  ['8','Post',[[11,0],[22,-9]]],
  ['9','Go',[[6,.8],[28,.8]]],
  ['qout','Quick out',[[5,0],[5.5,5]]],
  ['drag','Drag',[[2,-1],[4,-14]]],
  ['stick','Stick (sit)',[[5.5,0]],{end:'pivot'}],
  ['seam','Seam',[[5,-.5],[25,-.5]]],
  ['fade','Fade',[[6,1.5],[26,2.5]]],
  ['wheel','Wheel',[[1,3],[4,6],[24,6.5]]],
  ['swing','Swing',[[-1,2],[0,6],[2,9]]],
  ['bubble','Bubble',[[-1,1.5],[-.5,4],[.5,6]]],
  ['block','Stalk block',[[3,0]],{kind:'block'}],
  ['pro','Pass protect',[[.8,-2]],{kind:'block'}]];
// The points (field units) of a route for a player at p, with the ball at y=by. yb: the
// [top, bottom] a route stays inside (2 units in from the sidelines of the field it's on).
export function fpRoutePts(p,code,by,side,yb=[2,fpW-2]){
  const r=Array.isArray(code)?['','',code]:FP_ROUTES.find(x=>x[0]===code); if(!r) return null; // code: a route tree id, or a route's own points
  const o=side||(Math.abs(p.y-by)<1?1:Math.sign(p.y-by)), clampY=y=>Math.max(yb[0],Math.min(yb[1],y));
  return {kind:(r[3]&&r[3].kind)||'skate',end:(r[3]&&r[3].end)||'',pts:[[p.x,p.y],...r[2].map(([f,s])=>[p.x+f*YD,clampY(p.y+s*o*YD)])]}; }

/* ================= line blocking presets ================= */
// Every lineman's block for one call, toward dir (+1 right, -1 left). Linemen are the center,
// the OL and any tight end on the line, sorted by where they stand from the ball.
export const FP_BLOCKS=[
  ['pass','Pass protection','Everyone kicks back into a pocket around the QB.',0],
  ['slide','Slide protection','The whole line slides one gap to the call side.',1],
  ['zone','Inside zone','Step to the call side and climb to the second level.',1],
  ['outside','Outside zone (stretch)','Reach to the call side; the back reads the edge.',1],
  ['drive','Man / drive','Everyone drives the man in front of them.',1],
  ['power','Power (gap)','Down blocks to the call side; the backside guard pulls through the hole.',1],
  ['counter','Counter','Down blocks; the backside guard kicks out and the tackle wraps up.',1],
  ['trap','Trap','The backside guard traps the first defender past the center.',1],
  ['sweep','Buck sweep','Both guards pull to the call side and lead the back around the end.',1],
  ['screen','Screen','Set for a count, then the call side releases to lead the screen.',1]];
export function fpLinemen(objs){
  const ball=objs.find(o=>o.type==='puck'), bx=ball?ball.x:fpBX, by=ball?ball.y:fpC;
  const line=objs.filter(o=>o.type==='player'&&o.team!=='B'&&(o.role==='C'||o.role==='OL'||(o.role==='TE'&&Math.abs(o.x-bx)<3.2))&&Math.abs(o.x-bx)<6);
  return {line,by}; }
// [{o, pts, extra}] for each lineman.
export function fpBlockPlan(objs,scheme,dir){
  const {line,by}=fpLinemen(objs), d=dir||1, out=[];
  for(const o of line){ const x=o.x, y=o.y, r=(y-by)*d, sg=Math.sign(y-by), at=Math.abs(y-by);
    const C0=at<1, G=!C0&&at<7.5, T=at>=7.5&&at<12.5, play=r>0, back=r<0;
    const down=[[x,y],[x+3,y-d*4]], hinge=[[x,y],[x-1.5,y-d*2]], fast={speed:2};
    let pts=null, ex={};
    if(scheme==='pass') pts=[[x,y],[x-3,y+sg*(o.role==='TE'?1.6:1.1)]];
    else if(scheme==='slide') pts=[[x,y],[x-2.5,y+d*2.8]];
    else if(scheme==='zone') pts=[[x,y],[x+3.2,y+d*3.5]];
    else if(scheme==='outside') pts=[[x,y],[x+2.5,y+d*6]];
    else if(scheme==='drive') pts=[[x,y],[x+3.5,y]];
    else if(scheme==='power'){ if(G&&back){ pts=[[x,y],[x-2.5,y],[x-2.5,by+d*9],[x+3.5,by+d*13]]; ex=fast; } else if(back&&!G) pts=hinge; else pts=down; }
    else if(scheme==='counter'){ if(G&&back){ pts=[[x,y],[x-2.5,y],[x-2.5,by+d*14],[x+3,by+d*19]]; ex=fast; } else if(T&&back){ pts=[[x,y],[x-3.5,y],[x-3.5,by+d*9],[x+5,by+d*12]]; ex=fast; } else if(back) pts=hinge; else pts=down; }
    else if(scheme==='trap'){ if(G&&back){ pts=[[x,y],[x-2,y],[x-2,by+d*6],[x+3,by+d*8.5]]; ex=fast; } else if(C0) pts=[[x,y],[x+3,y-d*3.5]]; else if(G&&play) pts=[[x,y],[x+7,y-d*1]]; else if(play) pts=down; else pts=hinge; }
    else if(scheme==='sweep'){ if(G&&play){ pts=[[x,y],[x-2.5,y],[x-2.5,by+d*22],[x+4,by+d*27]]; ex=fast; } else if(G&&back){ pts=[[x,y],[x-3.5,y],[x-3.5,by+d*18],[x+6,by+d*23]]; ex=fast; } else pts=down; }
    else if(scheme==='screen'){ if(r>=-1&&at<12.5){ pts=[[x,y],[x-2.5,y],[x-1.5,y+d*12]]; ex={speed:1.4}; } else pts=[[x,y],[x-3,y+sg*1.1]]; }
    if(pts) out.push({o,pts,ex}); }
  return out; }

/* ================= building a play ================= */
// spec: {form, at:['goal',5]|['mid',5] starts the ball that many yards before the goal line or midfield (flag
//   no-run zones), r:{WR1:'9', …} routes (or a route's own points), b:'pass' or ['zone',1] blocking, qb:'3'|'5'|'g'|'g5'|
//   'roll-r'|'roll-l'|'boot-r'|'boot-l'|'pa', t:'WR1' who catches it, run:{c,m,q,p,keep,fake},
//   lead:{k,p}, mo:{k,to}, def:[[key,kind,pts]], ln:[extra lines]}
// Points in run/lead/mo/def are [dx,dy] from the ball (dy>0 is the offense's right).
// Steps: (1 motion,) snap, then everyone moves, then the ball is thrown or handed off, then
// the ball carrier runs.
const FP_PAL=['#dc2626','#2563eb','#9333ea','#111827','#111827','#111827'];
function fpBuild(id,name,form,call,tags,spec,notes){
  const f=fpForm(form); if(!f) throw new Error('no formation '+form);
  const d=newDrill(name); d.view=spec.view||f.view||'half'; d.minutes=0; d.objects=f.objs(); d.lines=[];
  d.formation=f.name; d.tags=tags; d.call=call||''; d.notes=notes||'';
  // A flag play is on the flag field: spots across the field ([dx,dy] below) squeeze to its width
  // like the formation did; routes keep their real yards inside its sidelines.
  if(f.drill) Object.assign(d,f.drill); const fg=fieldGeom(d.fieldSize||'full'), ky=fg.h/fieldGeom('full').h, yb=[fg.y0+2,fg.y1-2];
  if(spec.at){ const b=d.objects.find(o=>o.type==='puck'), dx=(spec.at[0]==='goal'?fg.gr:fg.mid)-spec.at[1]*YD-b.x; for(const o of d.objects) o.x=fpR(o.x+dx); }
  const ball=d.objects.find(o=>o.type==='puck'), bx=ball?ball.x:fpBX, by=ball?ball.y:fpC, B=([dx,dy])=>[bx+dx,by+dy*ky];
  const pos={}, key=o=>o.role+o.num+(o.team==='B'&&d.objects.some(q=>q!==o&&q.team!=='B'&&q.role===o.role&&q.num===o.num)?'d':'');
  for(const o of d.objects) if(o.type==='player') pos[key(o)]=[o.x,o.y];
  const objOf=k=>d.objects.find(o=>o.type==='player'&&key(o)===k);
  const add=(kind,k,pts,step,color,ex={})=>{ if(k&&!pos[k]) throw new Error(`${id}: no player ${k}`); const all=k?[pos[k],...pts]:pts; d.lines.push(fpLn(kind,all,step,color,ex)); if(k) pos[k]=all[all.length-1]; };
  const m=spec.mo?1:0, sSnap=1+m, sAct=2+m, sBall=3+m, sRun=4+m;
  if(spec.mo) add('motion',spec.mo.k,[B(spec.mo.to)],1,'#111827');
  const qb=pos.QB1;
  if(qb&&spec.snap!==false) d.lines.push(fpLn('pass',[[bx,by],[qb[0]+1.5,qb[1]]],sSnap));
  if(spec.def) for(const [k,kind,pts,col] of spec.def) add(kind,k,pts.map(B),sAct,col||'#111827');
  // blocking
  if(spec.b){ const [sc,dir]=Array.isArray(spec.b)?spec.b:[spec.b,1];
    for(const {o,pts,ex} of fpBlockPlan(d.objects,sc,dir)){ if(spec.r&&spec.r[key(o)]) continue; add('block',key(o),pts.slice(1),sAct,'#111827',ex); } }
  // routes
  let ci=0; const routeEnd={};
  for(const [k,code] of Object.entries(spec.r||{})){ const p=pos[k]; if(!p) throw new Error(`${id}: no player ${k}`);
    const rt=fpRoutePts({x:p[0],y:p[1]},code,by,undefined,yb); if(!rt) throw new Error(`${id}: no route ${code}`);
    const col=rt.kind==='block'?'#111827':(k===spec.t?FP_PAL[0]:FP_PAL[1+(ci++%5)]);
    add(rt.kind,k,rt.pts.slice(1),sAct,col,rt.end?{end:rt.end}:{}); routeEnd[k]=pos[k]; }
  if(spec.lead) add('block',spec.lead.k,spec.lead.p.map(B),sAct,'#9333ea');
  // the quarterback
  const run=spec.run;
  if(qb&&!(run&&run.keep)){ const [qx,qy]=pos.QB1; let path=null;
    const q=spec.qb;
    if(q==='3') path=[[qx-5,qy]]; else if(q==='5') path=[[qx-8,qy]]; else if(q==='g') path=[[qx-1.8,qy]]; else if(q==='g5') path=[[qx-4.5,qy]];
    else if(q&&q.startsWith('roll')){ const s=q.endsWith('r')?1:-1; path=[[qx-3,qy+s*4],[qx-2,qy+s*11]]; }
    else if(q&&q.startsWith('boot')){ const s=q.endsWith('r')?1:-1; path=[[qx-1.5,qy-s*3],[qx-5,qy+s*4],[qx-3.5,qy+s*13]]; }
    else if(q==='pa'&&run) path=[B(run.m).map((v,i)=>v+(i?0:-1.5)),[qx-7,qy]];
    else if(run&&!run.fake) path=[B(run.q)];
    if(path) add('carry','QB1',path,sAct,'#111827'); }
  if(run){
    if(run.keep){ add('carry','QB1',run.p.map(B),sAct,'#dc2626'); }
    else if(run.fake){ add('skate',run.c,[B(run.m),...run.p.map(B)],sAct,'#2563eb'); }
    else { add('skate',run.c,[B(run.m)],sAct,'#2563eb'); d.lines.push(fpLn('pass',[pos.QB1,B(run.m)],sBall)); add('carry',run.c,run.p.map(B),sRun,'#dc2626'); } }
  // the throw and the run after the catch
  if(spec.t&&routeEnd[spec.t]){ const e=routeEnd[spec.t]; d.lines.push(fpLn('pass',[pos.QB1,e],sBall)); const ln=d.lines.filter(l=>l.step===sAct&&l.kind==='skate').find(l=>{ const q=l.points[l.points.length-1]; return Math.abs(q.x-e[0])<.01&&Math.abs(q.y-e[1])<.01; });
    const q=ln&&ln.points[ln.points.length-2]||{x:e[0]-1,y:e[1]}, vy=Math.sign(e[1]-q.y)*(Math.abs(e[1]-q.y)>Math.abs(e[0]-q.x)?.6:.25);
    if(e[0]<fg.gr-2) add('carry',spec.t,[[e[0]+9,Math.max(fg.y0+3,Math.min(fg.y1-3,e[1]+vy*9))]],sBall+1,'#dc2626'); }
  for(const l of spec.ln||[]) d.lines.push(l(B,sAct));
  return {id,tags,starter:true,drill:normDrill(Object.assign(d,{formation:f.name,tags,call:call||''}))}; }

/* ================= starter play pack ================= */
const P=fpBuild;
// Defense helpers: rush the QB, drop to a spot, or run with a receiver.
const fpRush=(k,dy=0)=>[k,'skate',[[-6,dy]],'#dc2626'];
const fpDrop=(k,to,col='#2563eb')=>[k,'back',[to],col];
const fpMan=(k,to)=>[k,'skate',[to],'#9333ea'];
// Zone landmarks [dx,dy] from the ball.
const Z={dL:[35,12-C],dM:[38,0],dR:[35,W-12-C],hL:[33,22-C],hR:[33,W-22-C],fL:[9,10-C],fR:[9,W-10-C],cL:[14,24-C],cR:[14,W-24-C],hk:[12,0],q1:[30,12-C],q2:[29,36-C],q3:[29,53-C],q4:[30,W-12-C]};
const fpQB=(b,s)=>fpLn('carry',[b([-9.5,0]),b([-13,0])],s);
export const FP_PACK=[
  // ---- runs ----
  P('pp-izl','Gun Inside Zone Left','gun','IZ Lt',['Run','1st & 10'],{b:['zone',-1],r:{WR1:'block',WR2:'block',WR3:'block',WR4:'block'},run:{c:'RB1',m:[-8,-1.5],q:[-9.2,-1.6],p:[[-2,-5],[5,-8],[16,-10]]}},
    'The line steps left together and climbs to the linebackers.\nThe back aims at the left guard, then reads the first down lineman past the center: bang it, bend it back or bounce it.\nReceivers stalk the man over them.'),
  P('pp-izr','Trips Inside Zone Right','trips','IZ Rt',['Run'],{b:['zone',1],r:{WR1:'block',WR2:'block',WR3:'block',WR4:'block'},run:{c:'RB1',m:[-8,1.5],q:[-9.2,1.6],p:[[-2,5],[5,8],[16,10]]}},
    'Mirror of IZ Left from trips. The back starts away from the play and takes the ball across the QB.\nPress the line, then cut where the hole opens.'),
  P('pp-iso','I-Form Iso Right','iform','32 Iso',['Run','Short yardage'],{b:'drive',r:{WR1:'block',WR2:'block'},lead:{k:'FB1',p:[[2.5,6]]},run:{c:'RB1',m:[-9.5,3],q:[-7,2],p:[[-3,6],[6,7],[16,8]]}},
    'Fullback leads straight up into the playside linebacker (the iso).\nEveryone on the line drives the man in front of him.\nTailback follows the fullback’s hip and cuts off his block.'),
  P('pp-power','I-Form Power Right','iform','26 Power',['Run','Short yardage','Red zone'],{b:['power',1],r:{WR1:'block',WR2:'block'},lead:{k:'FB1',p:[[-2,10],[1.5,17]]},run:{c:'RB1',m:[-10,3],q:[-7.5,2.5],p:[[-5,9],[1,14],[16,18]]}},
    'Playside blocks down. The fullback kicks out the end man on the line.\nThe backside guard pulls and turns up through the hole for the linebacker.\nTailback stays tight to the pulling guard.'),
  P('pp-counter','Singleback Counter Left','ace','Ctr Lt',['Run'],{b:['counter',-1],r:{WR1:'block',WR2:'block'},run:{c:'RB1',m:[-9,-1.5],q:[-6.5,-1],p:[[-4,-6],[2,-12],[14,-17]]}},
    'The back jab-steps right to freeze the linebackers, then comes back left.\nRight guard pulls to kick out the end; right tackle wraps through for the linebacker.\nEveryone on the left blocks down.'),
  P('pp-oz','Singleback Outside Zone Right','ace','Stretch Rt',['Run','1st & 10'],{b:['outside',1],r:{WR1:'block',WR2:'block'},run:{c:'RB1',m:[-8,4],q:[-6,2],p:[[-4,14],[2,22],[14,26]]}},
    'Everyone reaches to the right. The back aims for the tight end’s outside hip.\nRead the edge: bounce it if it’s open, otherwise cut up behind the first good block.'),
  P('pp-toss','I-Form Toss Right','iform','28 Toss',['Run','Edge'],{b:['outside',1],r:{WR1:'block',WR2:'block'},lead:{k:'FB1',p:[[-4,13],[2,22]]},run:{c:'RB1',m:[-12,9],q:[-7,3],p:[[-8,22],[2,30],[16,32]]}},
    'QB reverse-pivots and pitches to the tailback heading for the sideline.\nFullback leads and kicks out the first defender outside.\nRun to daylight, then turn it up.'),
  P('pp-dive','I-Form Dive Right','iform','30 Dive',['Run','Short yardage','Quick'],{b:'drive',r:{WR1:'block',WR2:'block'},run:{c:'FB1',m:[-7,2.5],q:[-5,1.2],p:[[4,3],[14,3]]}},
    'The fastest-hitting run in football: the fullback takes it straight up the A gap.\nLow pads, two hands on the ball through the line.'),
  P('pp-sneak','Goal Line QB Sneak','jumbo','Sneak',['Run','Goal line','Short yardage'],{b:'drive',run:{keep:true,p:[[-3,1],[4,1.5]]},snap:true},
    'Center and guards fire straight ahead and low.\nQB follows the center’s hip and pushes the pile forward. Two hands on the ball.'),
  P('pp-draw','Gun QB Draw','gun','Draw',['Run','3rd down'],{b:'pass',r:{WR1:'9',WR4:'9',WR2:'4',WR3:'4'},run:{keep:true,p:[[-12,0],[-8,1],[2,0],[16,-2]]}},
    'Looks like a pass: the line sets, receivers clear out deep.\nQB shows pass for a count, then runs up the middle behind the guards.'),
  P('pp-jet','Gun Jet Sweep Right','gun','Jet Rt',['Run','Edge','Motion'],{mo:{k:'WR2',to:[-6,-10]},b:['outside',1],r:{WR4:'block',WR3:'block'},run:{c:'WR2',m:[-7,3],q:[-9,1.5],p:[[-4,18],[4,30],[18,34]]}},
    'Jet motion: the left slot sprints across before the snap. Snap it as he passes the guard.\nHand it off on the run; he takes it around the right edge.'),
  P('pp-buck','Wing-T Buck Sweep Right','wingt','Buck 19',['Run','Edge'],{b:['sweep',1],run:{c:'RB1',m:[-8,2],q:[-6,1],p:[[-6,18],[2,26],[16,30]]},ln:[(B,s)=>fpLn('skate',[B([-11.5,0]),B([-4,-6])],s,'#2563eb')]},
    'Both guards pull and lead around the right end; everyone else blocks down.\nFullback fakes up the middle.\nThe halfback follows the guards and turns up inside the kick-out.'),
  P('pp-trap','Wing-T Trap Left','wingt','Trap',['Run'],{b:['trap',-1],run:{c:'FB1',m:[-8.5,-1],q:[-6,1],p:[[-2,-5],[6,-7],[16,-7]]}},
    'Let the defensive tackle come free, then the backside guard traps him.\nCenter blocks back; the left guard goes up to the linebacker.\nFullback hits it fast, right off the trap block.'),
  P('pp-dwpower','Double Wing Power Right','dwing','DW Power',['Run','Short yardage'],{b:['power',1],r:{RB2:'block'},run:{c:'RB1',m:[-7.5,-6],q:[-6,-1],p:[[-6,6],[0,14],[14,18]]},lead:{k:'FB1',p:[[-2,10],[2,15]]}},
    'The left wing comes across behind the QB for the ball.\nRight wing and tight end block down; the backside guard pulls and leads.\nFullback kicks out the end.'),
  P('pp-rocket','Flexbone Rocket Toss Left','flex','Rocket Lt',['Run','Edge','Motion'],{mo:{k:'RB2',to:[-8,6]},b:['outside',-1],r:{WR1:'block',WR2:'block'},run:{c:'RB2',m:[-9,-18],q:[-7,-3],p:[[-4,-25],[6,-31],[18,-34]]}},
    'The right slotback goes in fast motion. QB pitches it to him as he crosses behind the line.\nThe fullback fakes the dive to hold the linebackers.'),
  P('pp-qcounter','Pistol Inside Zone Left','pistol','IZ Lt',['Run'],{b:['zone',-1],r:{WR1:'block',WR2:'block',WR3:'block'},run:{c:'RB1',m:[-7.5,-1.5],q:[-8,1.5],p:[[-2,-5],[5,-8],[16,-10]]}},
    'Pistol keeps the back behind the QB so the defense can’t tell which way the run is going.\nSame rules as inside zone: press, read, cut.'),
  // ---- passes ----
  P('pp-verts','Gun Four Verticals','gun','4 Verts',['Pass','2-minute','3rd down'],{b:'pass',qb:'g5',t:'WR2',r:{WR1:'9',WR2:'seam',WR3:'seam',WR4:'9',RB1:'pro'}},
    'Outside receivers run go routes, the slots run up the seams.\nQB reads the safeties: throw away from the safety who turns his hips.'),
  P('pp-smash','Gun Smash','gun','Smash',['Pass','Red zone','1st & 10'],{b:'pass',qb:'g',t:'WR3',r:{WR1:'0',WR2:'7',WR3:'7',WR4:'0',RB1:'pro'}},
    'The outside receivers sit on hitches, the slots break to the corner at 11 yards.\nRead the corner: if he sits on the hitch, throw the corner over him.'),
  P('pp-slantflat','Gun Slant-Flat','gun','Sl-Fl',['Pass','Quick','3rd down'],{b:'pass',qb:'g',t:'WR4',r:{WR1:'2',WR2:'1',WR3:'1',WR4:'2',RB1:'pro'}},
    'Quick game on both sides. Outside receivers slant, slots run to the flat.\nRead the flat defender: if he widens with the flat, throw the slant behind him.'),
  P('pp-curlflat','Gun Curl-Flat','gun','Curl Fl',['Pass','1st & 10'],{b:'pass',qb:'g5',t:'WR1',r:{WR1:'4',WR2:'1',WR3:'1',WR4:'4',RB1:'pro'}},
    'Outside receivers curl at 12 and find the window; slots run to the flat.\nThrow the curl if the flat defender jumps the flat route.'),
  P('pp-mesh','Gun Mesh Sit','gun','Mesh',['Pass','3rd down'],{b:'pass',qb:'g5',t:'WR3',r:{WR1:'9',WR2:'drag',WR3:'drag',WR4:'9',RB1:'swing'}},
    'Both slots run shallow crossers and pass close enough to slap hands.\nAgainst man, throw to the one running away from his defender. Against zone, sit down in the hole.'),
  P('pp-stick','Trips Stick','trips','Stick',['Pass','Quick','3rd down'],{b:'pass',qb:'g',t:'WR2',r:{WR4:'9',WR3:'stick',WR2:'1',WR1:'2',RB1:'pro'}},
    'Outside man clears deep. Middle receiver sits at 5 yards facing the QB.\nThe inside man runs to the flat. Flat first, stick second.'),
  P('pp-flood','Trips Flood Right','trips','Flood',['Pass','1st & 10'],{b:'pass',qb:'roll-r',t:'WR3',r:{WR4:'9',WR3:'7',WR2:'1',WR1:'8',RB1:'pro'}},
    'Three levels to one side: go, corner, flat.\nQB rolls right and reads high to low: corner, then flat. Throw it or run it.'),
  P('pp-levels','Gun Levels','gun','Levels',['Pass','3rd down'],{b:'pass',qb:'g5',t:'WR3',r:{WR1:'9',WR2:'6',WR3:'drag',WR4:'6',RB1:'pro'}},
    'Two in-breaking routes at different depths: a dig at 12 and a drag at 5.\nRead the linebacker: if he drops, throw the drag; if he jumps it, throw the dig.'),
  P('pp-dagger','Gun Dagger','gun','Dagger',['Pass','Shot'],{b:'pass',qb:'g5',t:'WR4',r:{WR1:'9',WR2:'4',WR3:'seam',WR4:'6',RB1:'pro'}},
    'The slot runs up the seam to pull the safety. The outside receiver runs a dig behind him into the space the safety left.'),
  P('pp-drive','Gun Drive','gun','Drive',['Pass'],{b:'pass',qb:'g5',t:'WR2',r:{WR1:'drag',WR2:'6',WR3:'9',WR4:'9',RB1:'pro'}},
    'Shallow crosser underneath, dig over the top of it.\nRead the hook defender: throw behind him if he chases the shallow.'),
  P('pp-ycross','Singleback Trips Y-Cross','strips','Y-Cross',['Pass','Shot','1st & 10'],{b:'pass',qb:'5',t:'TE1',r:{TE1:'6',WR1:'8',WR2:'9',WR3:'5',RB1:'pro'}},
    'The tight end runs a deep crosser all the way across the field at 12 yards.\nThe post and go clear the safeties; the out holds the corner.'),
  P('pp-bunch','Bunch Right Triangle','gbunch','Tri',['Pass','Red zone','3rd down'],{b:'pass',qb:'g',t:'WR4',r:{WR2:'7',WR3:'drag',WR4:'1',WR1:'2',RB1:'pro'}},
    'Bunch makes it hard to press: the point runs a corner, the outside man runs to the flat, the inside man crosses underneath.\nThrow to whoever comes open first.'),
  P('pp-hitches','Empty Quick Hitches','empty','Hitches',['Pass','Quick','2-minute'],{b:'pass',qb:'g',t:'WR4',r:{WR1:'0',WR2:'0',RB1:'0',WR3:'0',WR4:'0'}},
    'Five receivers, five hitches at 5 yards. Pick the side with the most room before the snap and throw on the third step.'),
  P('pp-quads','Empty Quads Flood','equads','Quads',['Pass','Red zone'],{b:'pass',qb:'g',t:'WR2',r:{WR1:'2',RB1:'drag',WR2:'1',WR3:'7',WR4:'9'}},
    'Four receivers to the right flood one side of the field.\nThe backside slant is the hot throw if they blitz.'),
  P('pp-paboot','Singleback Play Action Boot Right','ace','PA Boot',['Pass','Play action','Red zone'],{b:['outside',-1],qb:'boot-r',t:'TE1',r:{TE1:'drag',TE2:'1',WR1:'8',WR2:'7'},run:{c:'RB1',m:[-8,-3],p:[[-2,-10]],fake:true}},
    'Everyone fakes outside zone left; the back sells it.\nQB boots right with the ball hidden. Read flat to drag: the left tight end comes all the way across.'),
  P('pp-papost','I-Form Play Action Post','iform','PA Post',['Pass','Play action','Shot'],{b:'pass',qb:'pa',t:'WR1',r:{WR1:'8',WR2:'6',TE1:'1'},run:{c:'RB1',m:[-8,2],p:[[-4,5]],fake:true},lead:{k:'FB1',p:[[-4,4]]}},
    'Fake the iso, then take the shot: the post behind the safety who stepped up for the run.\nThe dig is the second read; the tight end in the flat is the outlet.'),
  P('pp-sbsmash','Singleback Doubles Smash','sdoubles','Smash',['Pass','Red zone'],{b:'pass',qb:'3',t:'WR2',r:{WR1:'0',WR2:'7',TE1:'7',WR3:'0',RB1:'pro'}},
    'Smash from under center. Hitch outside, corner inside, on both sides.\nRead the cornerback on the side you like before the snap.'),
  P('pp-pistolstick','Pistol Trips Stick-Out','ptrips','Stick Out',['Pass','Quick'],{b:'pass',qb:'g',t:'WR2',r:{WR4:'qout',WR3:'9',WR2:'stick',WR1:'2',RB1:'pro'}},
    'Trips quick game: quick out outside, seam in the middle, stick inside.\nThe backside slant is the answer to a blitz.'),
  P('pp-rollout','Shotgun Trey Sprint Out Right','gtrey','Sprint Rt',['Pass','Short yardage'],{b:['slide',1],qb:'roll-r',t:'WR2',r:{TE1:'1',WR2:'5',WR3:'9',WR1:'6',RB1:'pro'}},
    'The QB sprints right behind a slide protection: out, flat and go all on that side.\nPass or run: if the corner sits, throw it; if he bails, run for the sticks.'),
  // ---- screens and RPOs ----
  P('pp-rbscreen','Gun RB Screen Right','gsplit','RB Scr Rt',['Pass','Screen'],{b:['screen',1],qb:'g5',t:'RB2',r:{WR1:'9',WR2:'6',WR3:'9',RB2:'swing',RB1:'pro'}},
    'Linemen pass-set for a count, then the center, right guard and right tackle release to the right.\nRB slips out late. QB drifts back, then dumps it over the rush.'),
  P('pp-tunnel','Gun WR Tunnel Screen','gun','Tunnel',['Pass','Screen','Quick'],{b:['screen',1],qb:'g',t:'WR4',r:{WR4:'bubble',WR3:'block',WR1:'9',WR2:'4',RB1:'pro'}},
    'The outside receiver steps up then comes back inside behind the line.\nThe slot blocks the corner; the linemen release and lead him up the tunnel.'),
  P('pp-treybubble','Shotgun Trey Bubble','gtrey','Bubble',['Pass','Screen','RPO'],{b:'zone',qb:'g',t:'WR2',r:{WR2:'bubble',WR3:'block',TE1:'block',WR1:'2'}},
    'A long handoff: the slot bubbles back and out, the outside receiver and tight end block.\nGood answer when the defense is light outside.'),
  P('pp-rpobubble','Gun Zone Bubble RPO','trips','RPO 1',['Run','RPO'],{b:['zone',1],r:{WR2:'bubble',WR3:'block',WR4:'block',WR1:'2'},run:{c:'RB1',m:[-8,1.5],q:[-9.2,1.6],p:[[-2,5],[5,8],[16,10]]}},
    'Run-pass option: zone run left to right with a bubble to the trips.\nQB counts the box. Too many in the box: throw the bubble. Otherwise hand it off.'),
  P('pp-glance','Gun Zone Glance RPO','gun','Glance',['Run','RPO'],{b:['zone',-1],r:{WR1:'block',WR2:'block',WR3:'block',WR4:'8'},run:{c:'RB1',m:[-8,-1.5],q:[-9.2,-1.6],p:[[-2,-5],[5,-8],[16,-10]]}},
    'Inside zone left with a quick post (glance) from the right.\nQB reads the safety or overhang: if he runs to the line for the run, throw the glance behind him.'),
  P('pp-wingdrag','Singleback Wing Drag Right','swing','Drag',['Pass','Play action'],{b:'pass',qb:'pa',t:'TE2',r:{TE2:'drag',TE1:'7',WR1:'8',WR2:'9'},run:{c:'RB1',m:[-8,2],p:[[-3,7]],fake:true}},
    'Fake the run right; the wing runs the drag the other way underneath.\nTight end runs the corner to stretch the zone.'),
  // ---- defense ----
  P('pp-c0','4-3 Over Cover 0 Blitz','d43o','Zero',['Defense','Blitz','Short yardage'],{def:[fpRush('DL1',-3),fpRush('DL2',-1),fpRush('DL3',1),fpRush('DL4',3),fpRush('LB2',0),fpRush('LB1',-2),fpMan('CB1',[22,12-C]),fpMan('CB2',[22,W-12-C]),fpMan('S1',[14,24-C]),fpMan('S2',[14,15]),fpMan('LB3',[8,-5])]},
    'Everybody rushes or plays man; nobody is deep.\nCorners press their man and stay on his hip. Use it when you must stop a short gain.'),
  P('pp-c1','4-3 Over Cover 1','d43o','Cov 1',['Defense','Man'],{def:[fpRush('DL1',-3),fpRush('DL2',-1),fpRush('DL3',1),fpRush('DL4',3),fpMan('CB1',[22,12-C]),fpMan('CB2',[22,W-12-C]),fpMan('S2',[12,15]),fpMan('LB1',[10,24-C]),fpDrop('LB2',Z.hk),fpMan('LB3',[6,-5]),fpDrop('S1',Z.dM,'#dc2626')]},
    'Man coverage with one deep safety in the middle of the field.\nThe Mike is a robber in the hole; the free safety helps on anything deep.'),
  P('pp-c2','4-3 Cover 2','d43','Cov 2',['Defense','Zone'],{def:[fpRush('DL1',-3),fpRush('DL2',-1),fpRush('DL3',1),fpRush('DL4',3),fpDrop('CB1',Z.fL),fpDrop('CB2',Z.fR),fpDrop('LB1',Z.cL),fpDrop('LB2',Z.hk),fpDrop('LB3',Z.cR),fpDrop('S1',Z.hL,'#dc2626'),fpDrop('S2',Z.hR,'#dc2626')]},
    'Two safeties split the deep field in halves. Corners squat in the flats and jam the outside receiver.\nLinebackers drop to the hook and curl zones.'),
  P('pp-tampa','4-3 Tampa 2','d43','Tampa',['Defense','Zone'],{def:[fpRush('DL1',-3),fpRush('DL2',-1),fpRush('DL3',1),fpRush('DL4',3),fpDrop('CB1',Z.fL),fpDrop('CB2',Z.fR),fpDrop('LB1',Z.cL),fpDrop('LB2',[26,0],'#dc2626'),fpDrop('LB3',Z.cR),fpDrop('S1',Z.hL,'#dc2626'),fpDrop('S2',Z.hR,'#dc2626')]},
    'Cover 2 with the middle linebacker running deep down the middle to take away the seam.\nNeeds a fast Mike who can turn and run.'),
  P('pp-c3','4-3 Over Cover 3','d43o','Cov 3',['Defense','Zone'],{def:[fpRush('DL1',-3),fpRush('DL2',-1),fpRush('DL3',1),fpRush('DL4',3),fpDrop('CB1',Z.dL,'#dc2626'),fpDrop('CB2',Z.dR,'#dc2626'),fpDrop('S1',Z.dM,'#dc2626'),fpDrop('S2',Z.cR),fpDrop('LB3',Z.fR),fpDrop('LB2',Z.hk),fpDrop('LB1',Z.cL)]},
    'Three deep (both corners and the free safety), four underneath.\nThe strong safety rolls down to the curl; Sam takes the flat.'),
  P('pp-c4','4-2-5 Cover 4 (Quarters)','d425','Cov 4',['Defense','Zone'],{def:[fpRush('DL1',-3),fpRush('DL2',-1),fpRush('DL3',1),fpRush('DL4',3),fpDrop('CB1',Z.q1,'#dc2626'),fpDrop('S1',Z.q2,'#dc2626'),fpDrop('S2',Z.q3,'#dc2626'),fpDrop('CB2',Z.q4,'#dc2626'),fpDrop('CB3',Z.cL),fpDrop('LB1',Z.hk),fpDrop('LB2',Z.cR)]},
    'Four deep, each with a quarter of the field. Safeties read the slot and jump the run.\nGreat against four verticals and the run from spread sets.'),
  P('pp-34fire','3-4 Fire Zone','d34','Fire',['Defense','Blitz','Zone'],{def:[fpRush('LB1',-4),fpRush('LB2',-1),fpRush('DL1',-2),fpRush('DL3',2),fpDrop('DL2',Z.hk),fpDrop('LB3',Z.cR),fpDrop('LB4',Z.fR),fpDrop('CB1',Z.dL,'#dc2626'),fpDrop('CB2',Z.dR,'#dc2626'),fpDrop('S1',Z.dM,'#dc2626'),fpDrop('S2',Z.cL)]},
    'Five rushers, six in coverage: three deep, three under.\nThe nose tackle drops into the middle hook. The quarterback sees a blitz he can’t read.'),
  P('pp-335','3-3-5 Stack Cover 3','d335','Stack 3',['Defense','Zone'],{def:[fpRush('DL1',-3),fpRush('DL2',0),fpRush('DL3',3),fpRush('LB3',2),fpDrop('LB1',Z.cL),fpDrop('LB2',Z.hk),fpDrop('S1',Z.fL),fpDrop('S2',Z.fR),fpDrop('CB1',Z.dL,'#dc2626'),fpDrop('CB2',Z.dR,'#dc2626'),fpDrop('S3',Z.dM,'#dc2626')]},
    'Linebackers hide behind the down linemen, so the offense can’t tell who is coming.\nHere the right stack linebacker blitzes; everyone else plays three deep.'),
  P('pp-52','5-2 Run Stop','d52','5-2',['Defense','Youth','Zone'],{def:[fpRush('DL1',-6),fpRush('DL2',-2),fpRush('DL3',0),fpRush('DL4',2),fpRush('DL5',6),fpDrop('LB1',[5,-6]),fpDrop('LB2',[5,6]),fpDrop('CB1',Z.dL,'#dc2626'),fpDrop('CB2',Z.dR,'#dc2626'),fpDrop('S1',[18,-12]),fpDrop('S2',[18,12])]},
    'A simple youth defense: five on the line attack their gap, two linebackers fill.\nEnds keep contain: never let the ball get outside you.'),
  P('pp-62','6-2 Goal Line','d62','6-2',['Defense','Goal line','Youth'],{def:[fpRush('DL1',-6),fpRush('DL2',-3),fpRush('DL3',-1),fpRush('DL4',1),fpRush('DL5',3),fpRush('DL6',6),fpDrop('LB1',[4,-6]),fpDrop('LB2',[4,6]),fpMan('CB1',[10,12-C]),fpMan('CB2',[10,W-12-C]),fpDrop('S1',[15,0],'#dc2626')]},
    'Six linemen get low and penetrate their gaps. Linebackers fill wherever the ball goes.\nCorners play the receivers man to man.'),
  // ---- special teams ----
  P('pp-punt','Spread Punt','punt','Punt',['Special teams'],{snap:false,ln:[(B,s)=>fpLn('pass',[B([0,0]),B([-21,0])],s-1),(B,s)=>fpLn('shot',[B([-22.5,0]),B([42,0])],s),(B,s)=>fpLn('skate',[B([-1.5,-38.4]),B([32,-30])],s,'#2563eb'),(B,s)=>fpLn('skate',[B([-1.5,38.4]),B([32,30])],s,'#2563eb'),
    (B,s)=>fpLn('skate',[B([-2,-10]),B([30,-14])],s+1,'#9333ea'),(B,s)=>fpLn('skate',[B([-2,-5]),B([30,-6])],s+1,'#9333ea'),(B,s)=>fpLn('skate',[B([-2,0]),B([30,0])],s+1,'#9333ea'),(B,s)=>fpLn('skate',[B([-2,5]),B([30,6])],s+1,'#9333ea'),(B,s)=>fpLn('skate',[B([-2,10]),B([30,14])],s+1,'#9333ea')]},
    'Long snap to the punter, who kicks it in two steps.\nGunners on the outside sprint first; the line protects, then covers in lanes.'),
  P('pp-kick','Kickoff Deep Middle','kick','KO',['Special teams'],{view:'full',snap:false,ln:[(B,s)=>fpLn('skate',[B([-5.3,0]),B([-1,0])],s-1),(B,s)=>fpLn('shot',[B([0,0]),B([96,0])],s),
    ...[6,14,22,30,38,51,59,67,75,83].map(y=>(B,s)=>fpLn('skate',[B([-1.3,y-C]),B([60,y-C+(y<C?4:-4)])],s,'#2563eb'))]},
    'Kick it deep down the middle. Ten cover players run in lanes and stay spread out.\nThe two outside players keep contain; never let the returner get outside.'),
  P('pp-kr','Kick Return Middle Wall','kr','KR',['Special teams','Returns'],{view:'full',snap:false,ln:[(B,s)=>fpLn('shot',[B([0,0]),B([-83,-9])],s-1),...[12,28,C,W-28,W-12].map(y=>(B,s)=>fpLn('back',[B([-16.7,y-C]),B([-34,(y-C)*.35])],s,'#9333ea')),
    (B,s)=>fpLn('back',[B([-44.7,-14]),B([-52,-5])],s,'#2563eb'),(B,s)=>fpLn('back',[B([-44.7,14]),B([-52,5])],s,'#2563eb'),(B,s)=>fpLn('skate',[B([-58.7,0]),B([-64,-4])],s,'#2563eb'),(B,s)=>fpLn('skate',[B([-83.7,9]),B([-82,-6])],s,'#2563eb'),
    (B,s)=>fpLn('carry',[B([-83,-9]),B([-70,-4]),B([-50,0]),B([-20,2])],s+1,'#dc2626')]},
    'Front five drop back and form a wall in the middle. The middle three double the biggest threats.\nThe returner catches it and hits the wall going straight up the field.'),
  P('pp-fg','Field Goal / PAT','fg','FG',['Special teams','Red zone'],{snap:false,b:'pass',ln:[(B,s)=>fpLn('pass',[B([0,0]),B([-10,0])],s-1),(B,s)=>fpLn('skate',[B([-16,-3]),B([-12.5,-.8])],s,'#111827'),(B,s)=>fpLn('shot',[B([-10,0]),B([66,0])],s+1)]},
    'The holder is 7 yards deep. Snap, hold, kick in about 1.3 seconds.\nThe line steps inside and holds its gaps: nobody gets through the middle.'),
  P('pp-pr','Punt Return Right','pr','PR Rt',['Special teams','Returns'],{view:'full',snap:false,ln:[(B,s)=>fpLn('shot',[B([0,0]),B([-86.5,0])],s-1),...[-16,-9,-3,3,9,16].map(dy=>(B,s)=>fpLn('back',[B([-21,dy]),B([-44,dy*.5+12])],s,'#9333ea')),
    (B,s)=>fpLn('skate',[B([-45,-8]),B([-64,8])],s,'#2563eb'),(B,s)=>fpLn('skate',[B([-45,8]),B([-62,18])],s,'#2563eb'),(B,s)=>fpLn('carry',[B([-86.5,0]),B([-78,16]),B([-58,30]),B([-23,34])],s+1,'#dc2626')]},
    'The front six hold up the coverage for a count, then peel to the right sideline and set a wall.\nReturner catches it, starts up the middle, then breaks right behind the wall.'),
  // ---- flag ----
  P('pf-slantgo','5v5 Slant-Go','f5spread','Sl-Go',['Flag','Flag 5v5','Pass','Quick'],{qb:'g',t:'WR3',r:{WR1:'9',WR2:'2',WR3:'2',C1:'stick'}},
    'The right side runs two slants; the left receiver goes deep.\nCenter snaps and sits at 5 yards as the safety valve.'),
  P('pf-flood','5v5 Trips Flood','f5trips','Flood',['Flag','Flag 5v5','Pass'],{qb:'roll-r',t:'WR2',r:{WR3:'9',WR2:'5',WR1:'1',C1:'drag'}},
    'Three receivers to the right at three depths: deep, out, flat.\nQB rolls right and throws to the open level.'),
  P('pf-bunch','5v5 Bunch Corner-Flat','f5bunch','Bunch',['Flag','Flag 5v5','Pass','Red zone'],{qb:'g',t:'WR3',r:{WR2:'7',WR3:'1',WR1:'drag',C1:'9'}},
    'Bunched receivers are hard to cover. The point runs a corner, the outside runs to the flat, the inside man crosses.'),
  P('pf-stack','5v5 Stack Switch','f5stack','Switch',['Flag','Flag 5v5','Pass'],{qb:'g',t:'WR3',r:{WR2:'2',WR3:'5',WR1:'9',C1:'stick'}},
    'Stacked receivers switch: the front man slants in, the back man breaks out.\nDefenders bump into each other when they play man.'),
  P('pf-sweep','5v5 Handoff Sweep Right','f5rb','Sweep',['Flag','Flag 5v5','Run'],{r:{WR1:'9',WR2:'9',C1:'9'},run:{c:'RB1',m:[-6,1.5],q:[-7.5,.5],p:[[-5,14],[4,24],[16,26]]}},
    'QB hands off right away; the back runs wide.\nReceivers run deep to pull the defenders away. Check your league’s no-run zones before using it.'),
  P('pf-center','5v5 Center Seam','f5spread','Seam',['Flag','Flag 5v5','Pass','Red zone'],{qb:'g',t:'C1',r:{C1:'seam',WR1:'5',WR2:'6',WR3:'5'}},
    'The center is a receiver too: he snaps and runs straight up the middle.\nOuts on both sides pull the corners wide.'),
  P('pf7-smash','7v7 Doubles Smash','f7doubles','Smash',['Flag','Flag 7v7','Pass'],{qb:'g',t:'WR2',r:{WR1:'0',WR2:'7',WR3:'7',WR4:'0',RB1:'swing',C1:'stick'}},
    'Smash on both sides: hitch outside, corner inside. Read the cornerback.'),
  P('pf7-mesh','7v7 Trips Mesh','f7trips','Mesh',['Flag','Flag 7v7','Pass','3rd down'],{qb:'g',t:'WR2',r:{WR1:'drag',WR2:'drag',WR3:'9',WR4:'9',RB1:'swing',C1:'stick'}},
    'Two shallow crossers meet in the middle. Throw to the one running away from his defender.'),
  P('pf7-verts','7v7 Empty Four Verticals','f7empty','Verts',['Flag','Flag 7v7','Pass','2-minute'],{qb:'g5',t:'WR3',r:{WR1:'9',WR2:'seam',RB1:'stick',WR3:'seam',WR4:'9',C1:'drag'}},
    'Four go routes stretch the deep zones; the back sits in the middle and the center runs a drag.'),
  P('pf7-bunch','7v7 Bunch Snag','f7bunch','Snag',['Flag','Flag 7v7','Pass','Red zone'],{qb:'g',t:'WR3',r:{WR2:'7',WR3:'stick',WR4:'1',WR1:'2',RB1:'swing',C1:'drag'}},
    'Corner, sit and flat from the bunch: a triangle the defense can’t cover with two players.'),
  // Flag 5v5: more passes
  P('pf-hitch','5v5 All Hitches','f5spread','Hitch',['Flag','Flag 5v5','Pass','Quick'],{qb:'g',t:'WR1',r:{WR1:'0',WR2:'0',WR3:'0',C1:'drag'}},
    'Everyone runs 5 yards, stops and turns around. The easiest pass play in the book, and a good first one to teach.\nQB picks the receiver with the most room before the snap.'),
  P('pf-mesh','5v5 Mesh','f5spread','Mesh',['Flag','Flag 5v5','Pass','3rd down'],{qb:'g',t:'WR1',r:{WR1:[[2.5,1],[5,-9],[5,-17]],WR2:[[2,1],[3.5,-6],[3.5,-14]],WR3:'9',C1:[[3,-.5],[13,-1.5]]}},
    'Two receivers cross in the middle at different depths, 3 and 5 yards. They run past each other: a crosser who stops to block or bump a defender is a penalty in most flag leagues.\nThrow to the one who gets away from their defender.'),
  P('pf-slantflat','5v5 Slant-Flat','f5stack','Sl-Flat',['Flag','Flag 5v5','Pass','Quick'],{qb:'g',t:'WR2',r:{WR2:'2',WR3:'1',WR1:'6',C1:'9'}},
    'Read one defender: the one over the stack. If they chase the flat, throw the slant. If they sit inside, throw the flat.'),
  P('pf-smash','5v5 Smash','f5spread','Smash',['Flag','Flag 5v5','Pass'],{qb:'g',t:'WR2',r:{WR3:'0',WR2:[[9,0],[16,6]],WR1:'6',C1:'stick'}},
    'Outside receiver stops at 5 yards, the slot runs a corner behind.\nIf the cornerback drops, throw the hitch. If the cornerback stays, throw the corner over the top.'),
  P('pf-levels','5v5 Trips Levels','f5trips','Levels',['Flag','Flag 5v5','Pass','3rd down'],{qb:'g',t:'WR2',r:{WR3:'9',WR2:[[10,0],[10,-13]],WR1:'drag',C1:'swing'}},
    'Two receivers cross at 4 and 10 yards while the outside receiver clears the deep zone.\nQB looks high to low: the 10-yard in, then the drag.'),
  P('pf-verts','5v5 Go Deep','f5spread','Deep',['Flag','Flag 5v5','Pass','2-minute'],{qb:'g5',t:'WR2',r:{WR1:'9',WR2:'seam',WR3:'9',C1:'stick'}},
    'Three receivers run deep. One safety can’t cover the middle and both sidelines.\nThe center sits at 5 yards if the rusher gets there first.'),
  P('pf-wheel','5v5 Post-Wheel','f5rb','Wheel',['Flag','Flag 5v5','Pass'],{qb:'g5',t:'RB1',r:{RB1:'wheel',WR2:'8',WR1:'6',C1:'drag'}},
    'The right receiver’s post pulls the corner inside. The back runs to the flat, then turns up the empty sideline.'),
  P('pf-swing','5v5 Swing Pass','f5rb','Swing',['Flag','Flag 5v5','Pass','Quick'],{qb:'g',t:'RB1',r:{RB1:'swing',WR2:'9',WR1:'6',C1:'seam'}},
    'A short, safe throw to the back in space. Everyone else runs deep and takes the defenders along.'),
  P('pf-pafake','5v5 Fake Handoff, Go','f5i','Fake',['Flag','Flag 5v5','Pass','Play action'],{qb:'pa',t:'WR2',r:{WR1:'6',WR2:'9',C1:'drag'},run:{c:'RB1',m:[-8,1.5],fake:true,p:[[-3,7],[3,12]]}},
    'Looks just like Handoff Middle. The back runs as if carrying the ball; the QB hides it on the hip, then throws deep.\nCall it after two or three runs have worked.'),
  // Flag 5v5: runs (handoffs behind the line; no blocking, so speed and fakes make the room)
  P('pf-dive','5v5 Handoff Middle','f5i','Middle',['Flag','Flag 5v5','Run'],{r:{WR1:'9',WR2:'9',C1:[[4,-3],[12,-6]]},run:{c:'RB1',m:[-8,1.5],q:[-7.2,-1.2],p:[[-2,5],[6,3],[18,6]]}},
    'The back takes the ball at full speed and runs straight at the open space past the center.\nNobody blocks: receivers run their defenders out of the way, and the center leaves the middle empty.'),
  P('pf-jet','5v5 Jet Handoff Left','f5spread','Jet Lt',['Flag','Flag 5v5','Run','Motion'],{mo:{k:'WR2',to:[-5.5,9]},r:{WR1:'8',WR3:'9',C1:'seam'},run:{c:'WR2',m:[-5,1],q:[-7,-.6],p:[[-4.5,-14],[2,-34],[18,-38]]}},
    'The slot runs in motion toward the QB, takes the ball at full speed and wins the race to the sideline.\nSnap it when the runner is two steps from the QB. Only one player may be moving at the snap.'),
  P('pf-reverse','5v5 Reverse Right','f5rb','Rev Rt',['Flag','Flag 5v5','Run','Trick play'],{r:{WR2:'8',C1:[[4,-3],[12,-6]]},run:{c:'RB1',m:[-8.5,-1.5],q:[-7,.6],p:[[-9.5,-15]]},
    ln:[(B,s)=>fpLn('skate',[B([-1.5,15-C]),B([-8,-26]),B([-11,-18])],s+2,'#2563eb'),(B,s)=>fpLn('pass',[B([-9.5,-15]),B([-11,-18])],s+3),(B,s)=>fpLn('carry',[B([-11,-18]),B([-12,0]),B([-5,24]),B([16,36])],s+4,'#dc2626')]},
    'The back starts left with the ball, then hands it to the left receiver coming the other way.\nBoth handoffs happen behind the line. The defense chases left; the ball goes right.'),
  // Flag 5v5: no-run zones (inside 5 yards of midfield or the goal line, every play has to be a pass)
  P('pf-nrslant','5v5 Goal Line Slants','f5tight','G-Slant',['Flag','Flag 5v5','Pass','No-run zone','Red zone'],{at:['goal',5],qb:'g',t:'WR1',r:{WR1:[[2,.5],[7,-4]],WR2:[[2,1],[4,6]],WR3:[[2.5,0],[7.5,-4]],C1:[[7,0]]}},
    'Ball on the 5: the no-run zone, so this has to be a pass.\nSlants from both sides cross the goal line at 5 yards; the inside receiver clears out to the flat. Throw it as the receiver breaks, low and in front.'),
  P('pf-nrcorner','5v5 Goal Line Corner','f5tight','G-Corner',['Flag','Flag 5v5','Pass','No-run zone','Red zone'],{at:['goal',5],qb:'roll-r',t:'WR3',r:{WR1:[[8,0],[8,-12]],WR2:[[2,0],[4,5]],WR3:[[6,-1.5],[11,3]],C1:[[6,0]]}},
    'Roll right. The outside receiver fakes inside, then breaks to the back corner of the end zone. The slot is short in front.\nThrow it high to the corner: catch it or it goes out of bounds.'),
  P('pf-nrcenter','5v5 Center Pop','f5tight','Pop',['Flag','Flag 5v5','Pass','No-run zone','Red zone','Quick'],{at:['goal',5],qb:'g',t:'C1',r:{WR1:[[7,1]],WR2:[[7,2]],WR3:[[6,1.5]],C1:[[1,1],[6.5,0]]}},
    'Defenders forget the center. Snap, count one, then turn around just over the goal line.\nReceivers run outside to open the middle. Good for a 1-point try from the 5.'),
  P('pf-nrmid','5v5 First Down at Midfield','f5trips','Sticks',['Flag','Flag 5v5','Pass','No-run zone','3rd down'],{at:['mid',5],qb:'g',t:'WR2',r:{WR1:[[3,-1],[4,-9]],WR2:[[7,0],[6.2,-.8]],WR3:'9',C1:[[7,-4]]}},
    'Ball 5 yards short of midfield: no runs allowed, and crossing midfield is a first down.\nEvery short route goes past midfield. The slot turns at 7 yards, just past the line, and faces the QB.'),
  P('pf-d5','5v5 Rush and Zone','f5d','5v5 D',['Flag','Flag 5v5','Defense'],{def:[['DL1','skate',[[-6,0]],'#dc2626'],fpDrop('CB1',[18,15-C]),fpDrop('CB2',[18,W-15-C]),fpDrop('LB1',[10,0]),fpDrop('S1',[30,0],'#dc2626')]},
    'One rusher from 7 yards. Two corners take the deep outside, one linebacker the middle, one safety deep.\nEyes on the flags at the hips, not the ball.'),
  P('pf-d5man','5v5 Man and Rush','f5man','Man',['Flag','Flag 5v5','Defense'],{r:{WR1:'9',WR2:'6',WR3:'5',C1:'stick'},def:[['DL1','skate',[[-3,-4],[-7.5,-.5]],'#dc2626'],fpMan('CB1',[42,15-C]),fpMan('CB2',[16,W-7-C]),fpMan('LB1',[19,2]),fpDrop('S1',[14,1])]},
    'Everyone has one player to follow. Rusher comes from 7 yards at an angle, so the QB can’t step away.\nStay a step behind the receiver’s hip and watch the hips, not the head. The safety helps in the middle and takes the center.'),
  P('pf-d5two','5v5 Two Rushers','f5d2','Two',['Flag','Flag 5v5','Defense'],{def:[['DL1','skate',[[-4,-6],[-8,-2]],'#dc2626'],['DL2','skate',[[-4,6],[-8,2]],'#dc2626'],fpDrop('CB1',[16,16-C]),fpDrop('CB2',[16,W-16-C]),fpDrop('S1',[27,0])]},
    'Two rushers, both from 7 yards, squeeze the QB from each side. Keep outside shoulders free so nobody rolls out.\nOnly three are left to cover: call it on third down, and check how many rushers your league allows.'),
  P('pf-d5goal','5v5 No-Run Zone Defense','f5d','Goal D',['Flag','Flag 5v5','Defense','No-run zone','Red zone'],{at:['goal',5],def:[['DL1','skate',[[-3,3],[-7,.5]],'#dc2626'],fpDrop('CB1',[13,17-C]),fpDrop('CB2',[13,W-17-C]),fpDrop('LB1',[9,1]),fpDrop('S1',[18,0],'#dc2626')]},
    'The offense can’t run from here, so nobody has to guard against a handoff.\nStand on the goal line and make every catch happen in front of you. Rusher keeps the hands up to block the short throw.'),
  // Flag 7v7: more plays
  P('pf7-slantflat','7v7 Double Slant-Flat','f7doubles','Sl-Flat',['Flag','Flag 7v7','Pass','Quick'],{qb:'g',t:'WR4',r:{WR1:'2',WR2:'1',WR3:'1',WR4:'2',RB1:'swing',C1:'stick'}},
    'The same quick read on both sides: slant behind, flat in front. Pick the side with fewer defenders before the snap.'),
  P('pf7-flood','7v7 Trips Flood','f7trips','Flood',['Flag','Flag 7v7','Pass'],{qb:'roll-r',t:'WR3',r:{WR4:'9',WR3:[[10,0],[10,5]],WR2:'1',WR1:'6',C1:'drag'}},
    'Roll to three receivers at three depths: deep, 10 yards, flat. The left receiver crosses behind for the throw back.'),
  P('pf7-levels','7v7 Empty Levels','f7empty','Levels',['Flag','Flag 7v7','Pass','3rd down'],{qb:'g',t:'WR3',r:{WR4:'9',WR3:[[10,0],[10,-14]],RB1:'drag',WR2:'seam',WR1:'5',C1:'swing'}},
    'Two crossers at 4 and 10 yards. The seam holds the safety; read the middle linebacker and throw behind or in front.'),
  P('pf7-sweep','7v7 Sweep Right','f7doubles','Sweep',['Flag','Flag 7v7','Run'],{r:{WR1:'8',WR2:'9',WR3:'8',WR4:'9',C1:'seam'},run:{c:'RB1',m:[-8,5],q:[-8,1.5],p:[[-5,18],[4,33],[18,36]]}},
    'Fast handoff, then a race to the sideline. The receivers’ deep routes take their defenders along.\nNo blocking is drawn. If your league allows screen blocks (no contact), add a Block line for the outside receiver.'),
  P('pf7-draw','7v7 Draw','f7empty','Draw',['Flag','Flag 7v7','Run'],{mo:{k:'RB1',to:[-8,4]},r:{WR1:'9',WR2:'seam',WR3:'seam',WR4:'9',C1:[[4,-4],[12,-8]]},run:{c:'RB1',m:[-8.5,1.5],q:[-9,-.5],p:[[-1,3],[8,4],[20,2]]}},
    'Looks like four verticals. The back comes in from the slot, waits a beat, then takes the handoff up the empty middle.'),
  P('pf7-goal','7v7 Goal Line Rush-Out','f7bunch','G-Out',['Flag','Flag 7v7','Pass','No-run zone','Red zone'],{at:['goal',5],qb:'roll-r',t:'WR4',r:{WR1:[[7,0],[7,-10]],WR2:[[6,-1],[11,1]],WR3:[[6,0],[7,-5]],WR4:[[4,.5],[6,5]],RB1:'swing',C1:[[6.5,0]]}},
    'Ball on the 5 in the no-run zone. The bunch splits three ways: corner, in and out. Throw the out as it crosses the goal line.'),
  P('pf-d7man','7v7 Man Free','f7man','Man',['Flag','Flag 7v7','Defense'],{r:{WR1:'9',WR2:'6',WR3:'5',WR4:'9',RB1:'swing',C1:'stick'},def:[['DL1','skate',[[-3,-4],[-8,-.5]],'#dc2626'],fpMan('CB1',[42,13-C]),fpMan('CB2',[42,W-13-C]),fpMan('LB1',[20,-2]),fpMan('LB2',[4,20]),fpMan('S2',[17,W-11-C]),fpDrop('S1',[40,0])]},
    'Five follow one player each, one rushes from 7 yards, one stays deep in the middle and helps on every long throw.'),
  P('pf-d7','7v7 Cover 2 Zone','f7d','Cov 2',['Flag','Flag 7v7','Defense'],{def:[['DL1','skate',[[-7,0]],'#dc2626'],fpDrop('CB1',Z.fL),fpDrop('CB2',Z.fR),fpDrop('LB1',[12,-10]),fpDrop('LB2',[12,10]),fpDrop('S1',Z.hL,'#dc2626'),fpDrop('S2',Z.hR,'#dc2626')]},
    'Rusher from 7 yards, two corners in the flats, two linebackers underneath, two safeties deep in halves.')];

/* ================= age-level playbooks ================= */
// One tap adds a whole set of pack plays to the Playbook, sized for the age group.
export const FP_BOOKS=[
  {id:'flag',name:'🚩 Flag 5v5, ages 5–8',note:'No blocking, no contact. Short, simple routes, two handoffs, a goal line pass and one defense.',plays:['pf-hitch','pf-slantgo','pf-swing','pf-center','pf-sweep','pf-dive','pf-nrcenter','pf-d5']},
  {id:'flag12',name:'🚩 Flag 5v5, ages 9–12',note:'Adds the jet, a fake handoff, crossing routes, plays for both no-run zones and a goal line defense.',plays:['pf-hitch','pf-slantgo','pf-slantflat','pf-flood','pf-bunch','pf-stack','pf-swing','pf-center','pf-verts','pf-sweep','pf-dive','pf-jet','pf-pafake','pf-nrslant','pf-nrcenter','pf-nrmid','pf-d5','pf-d5goal']},
  {id:'flag5',name:'🚩 Flag 5v5, all plays',note:'Every 5v5 flag play and defense in the pack, for ages 13 and up.',plays:'Flag 5v5'},
  {id:'8u',name:'8U tackle',note:'Under center, a few runs everyone learns, one play-action pass, a simple defense.',plays:['pp-dive','pp-iso','pp-toss','pp-buck','pp-trap','pp-papost','pp-52','pp-62','pp-kick']},
  {id:'10u',name:'10U',note:'Runs from the I and Wing-T, a quick passing game, a base defense and the kicking game.',plays:['pp-dive','pp-iso','pp-power','pp-toss','pp-buck','pp-trap','pp-sbsmash','pp-slantflat','pp-papost','pp-52','pp-c3','pp-kick','pp-punt','pp-fg']},
  {id:'12u',name:'12U',note:'Adds shotgun, zone runs, screens and two coverages.',plays:['pp-izl','pp-iso','pp-power','pp-toss','pp-buck','pp-counter','pp-sneak','pp-slantflat','pp-smash','pp-curlflat','pp-stick','pp-rbscreen','pp-papost','pp-paboot','pp-52','pp-c3','pp-c2','pp-kick','pp-kr','pp-punt','pp-fg']},
  {id:'14u',name:'14U / middle school',note:'A full spread and under-center set with RPOs, play action and four coverages.',plays:['pp-izl','pp-izr','pp-oz','pp-power','pp-counter','pp-jet','pp-sneak','pp-draw','pp-slantflat','pp-smash','pp-curlflat','pp-stick','pp-flood','pp-mesh','pp-levels','pp-verts','pp-rbscreen','pp-tunnel','pp-rpobubble','pp-paboot','pp-papost','pp-c1','pp-c2','pp-c3','pp-c4','pp-kick','pp-kr','pp-punt','pp-fg','pp-pr']},
  {id:'hs',name:'High school',note:'The whole 11-player pack: every run, pass, screen, RPO, coverage and kick.',plays:null},
  {id:'7v7',name:'🚩 Flag 7v7, girls and boys',note:'Every 7v7 play: passes, a sweep, a draw, a goal line pass, Cover 2 and man. Also works for 7-on-7 passing leagues.',plays:'Flag 7v7'}];
for(const b of FP_BOOKS) if(typeof b.plays==='string'){ const t=b.plays; b.plays=FP_PACK.filter(e=>e.tags.includes(t)).map(e=>e.id); }
for(const b of FP_BOOKS) if(!b.plays) b.plays=FP_PACK.filter(e=>!e.id.startsWith('pf')).map(e=>e.id);
