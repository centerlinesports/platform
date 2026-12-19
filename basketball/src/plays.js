// Basketball's Playbook content: formations (sets, inbounds, press breaks, defenses) and the
// starter play pack. All plays are original diagrams of common basketball ideas, written for
// this app. The Playbook engine (shared/planner/playbook.js) reads them through samples.js.
//
// Plays attack the RIGHT basket. Spots are written in feet: [distance from the right baseline,
// distance from the middle of the court (− toward the top sideline, + toward the bottom)].
// bbS() turns them into drawing units. A line's first point always starts on the player (or the
// ball) it moves; tests/smoke.mjs checks that every line in the pack finds one.
import { newDrill, normDrill } from '../../shared/planner/data.js';
import { BX, CY, FL, FT } from './sport.js';

const bbR=v=>Math.round(v*100)/100;
export const bbS=([ft,lat])=>[bbR(FL-ft*FT),bbR(CY+lat*FT)];
export const BB_RIM=[bbR(FL-BX),bbR(CY)];
// Spots on the right half (feet).
export const BB_SPOT={top:[30,0],slotL:[28,-10],slotR:[28,10],wingL:[19,-20],wingR:[19,20],cornerL:[3,-22.5],cornerR:[3,22.5],
  blockL:[8,-8],blockR:[8,8],elbowL:[19,-7],elbowR:[19,7],high:[17,0],shortL:[6,-14],shortR:[6,14]};
const bbSp=k=>typeof k==='string'?BB_SPOT[k]:k;
// A player: [role, team, spot] → object; roles PG SG SF PF C (num 0 shows the bare role), G1/F2 style
// for zones. key: what the play builder calls it ('PG', or 'xPG' for a defender).
function bbObj(role,team,spot){ const m=/^([A-Z]+)(\d*)$/.exec(role), [x,y]=bbS(bbSp(spot)); return {type:'player',role:m[1],num:+(m[2]||0),team,x,y}; }
const bbKey=o=>(o.team==='B'?'x':'')+o.role+(o.num||'');
// The ball sits just in front of the player who has it.
function bbBall(spot){ const [x,y]=bbS(bbSp(spot)); return {type:'puck',x:bbR(x-1.9),y:bbR(y+1.2)}; }

/* ================= formations ================= */
// {id, name, side, group, view, objs()}: side picks the ＋ Play tab (offense = Sets, special =
// Inbounds, press = Press break, defense = Defense).
const bbOff=(ps,ball)=>()=>[...ps.map(([r,s])=>bbObj(r,'A',s)),bbBall(ball)];
const bbBoth=(ps,ds,ball)=>()=>[...ps.map(([r,s])=>bbObj(r,'A',s)),...ds.map(([r,s])=>bbObj(r,'B',s)),bbBall(ball)];
const BB_FIVE=[['PG','top'],['SG','wingR'],['SF','wingL'],['PF','cornerR'],['C','cornerL']];
const bbF=(id,name,side,group,objs,view)=>({id,name,side,group,objs,...(view?{view}:{})});
export const BB_FORMS=[
  bbF('5out','5-Out','offense','Half court',bbOff(BB_FIVE,'top')),
  bbF('4out','4-Out 1-In','offense','Half court',bbOff([['PG','slotL'],['SG','slotR'],['SF',[16,-21]],['PF',[16,21]],['C','blockR']],'slotL')),
  bbF('horns','Horns','offense','Half court',bbOff([['PG','top'],['PF','elbowL'],['C','elbowR'],['SG','cornerR'],['SF','cornerL']],'top')),
  bbF('14high','1-4 High','offense','Half court',bbOff([['PG','top'],['SG',[19,21]],['SF',[19,-21]],['PF','elbowL'],['C','elbowR']],'top')),
  bbF('32','3-Out 2-In','offense','Half court',bbOff([['PG','top'],['SG','wingR'],['SF','wingL'],['PF','blockL'],['C','blockR']],'top')),
  bbF('131','1-3-1','offense','Half court',bbOff([['PG','top'],['SG','wingR'],['SF','wingL'],['PF','high'],['C',[4,10]]],'top')),
  bbF('box','Box','offense','Half court',bbOff([['PG','top'],['SG','elbowR'],['SF','elbowL'],['PF','blockL'],['C','blockR']],'top')),
  bbF('blobBox','BLOB box','special','Baseline out of bounds',bbOff([['SG',[-1,10]],['PF','blockL'],['C','blockR'],['PG','elbowL'],['SF','elbowR']],[-1,10])),
  bbF('blobStack','BLOB stack','special','Baseline out of bounds',bbOff([['SG',[-1,10]],['C',[8,-7.5]],['PF',[11,-7.5]],['SF',[14,-7.5]],['PG',[17,-7.5]]],[-1,10])),
  bbF('slob','SLOB','special','Sideline out of bounds',bbOff([['SG',[28,-26.6]],['PG',[36,4]],['SF','blockL'],['PF','elbowL'],['C','elbowR']],[28,-26.6])),
  bbF('press14','Press break 1-4','press','Press break',bbBoth([['PF',[94.6,-6]],['PG',[80,-13]],['SG',[80,13]],['SF',[60,-19]],['C',[52,2]]],
    [['G1',[86,-9]],['G2',[86,9]],['F1',[64,-13]],['F2',[64,13]],['C',[40,0]]],[94.6,-6]),'full'),
  bbF('man','Man-to-man','defense','Half court',bbBoth(BB_FIVE,[['PG',[27,0]],['SG',[17,15]],['SF',[13,-8]],['PF',[8,15]],['C',[7,-11]]],'top')),
  bbF('z23','2-3 zone','defense','Half court',bbBoth(BB_FIVE,[['G1',[22,-7]],['G2',[22,7]],['F1',[10,-13]],['F2',[10,13]],['C',[6,0]]],'top')),
  bbF('z131','1-3-1 zone','defense','Half court',bbBoth(BB_FIVE,[['G1',[26,0]],['F1',[17,-14]],['C',[15,0]],['F2',[17,14]],['G2',[5,0]]],'top')),
  bbF('press221','2-2-1 press','defense','Full court',bbBoth([['PF',[94.6,-6]],['PG',[80,-13]],['SG',[80,13]],['SF',[60,-19]],['C',[52,2]]],
    [['G1',[86,-9]],['G2',[86,9]],['F1',[64,-13]],['F2',[64,13]],['C',[40,0]]],[94.6,-6]),'full'),
  bbF('press1211','1-2-1-1 press','defense','Full court',bbBoth([['PF',[94.6,-6]],['PG',[80,-13]],['SG',[80,13]],['SF',[60,-19]],['C',[52,2]]],
    [['G1',[91,-2]],['G2',[78,-14]],['F2',[78,14]],['F1',[60,0]],['C',[38,0]]],[94.6,-6]),'full')];

/* ================= play builder ================= */
export const bbLn=(kind,pts,step,color='#111827',extra={})=>({kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x:bbR(x),y:bbR(y)})),...extra});
const BB_K='#111827', BB_SCR='#9333ea', BB_DEF='#dc2626';
// acts: ['cut'|'drib'|'scr'|'slide', who, [spots…], step] moves a player (who = 'PG', 'xG1'…);
// ['pass'|'ho', from, to, step] moves the ball to a teammate where they are at that moment;
// ['shot', who, step] shoots at the right rim. Spots are feet; arrays of two numbers.
export function bbBuild(id,name,form,call,tags,notes,acts){
  const f=BB_FORMS.find(x=>x.id===form); if(!f) throw new Error('no formation '+form);
  const d=newDrill(name); d.view=f.view||'half'; d.minutes=0; d.objects=f.objs(); d.lines=[];
  d.formation=f.name; d.tags=tags; d.call=call||''; d.notes=notes||'';
  const pos={}; for(const o of d.objects) if(o.type==='player') pos[bbKey(o)]=[o.x,o.y];
  const b0=d.objects.find(o=>o.type==='puck'); let ball=[b0.x,b0.y];
  const P=k=>{ if(!pos[k]) throw new Error(`${id}: no player ${k}`); return pos[k]; };
  for(const [act,who,a,b] of acts){
    if(act==='pass'||act==='ho'){ const to=P(a), st=b; P(who); d.lines.push(bbLn(act==='ho'?'handoff':'pass',[ball,to],st)); ball=[...to]; continue; }
    if(act==='shot'){ P(who); d.lines.push(bbLn('shot',[ball,BB_RIM],a)); ball=[...BB_RIM]; continue; }
    const kind={cut:'skate',drib:'carry',scr:'screen',slide:'back'}[act]; if(!kind) throw new Error(id+': '+act);
    const from=P(who), pts=[from,...a.map(s=>bbS(s))], col=who[0]==='x'?BB_DEF:act==='scr'?BB_SCR:BB_K;
    d.lines.push(bbLn(kind,pts,b,col));
    pos[who]=pts[pts.length-1];
    if(act==='drib'){ const [x1,y1]=pts[pts.length-2], [x2,y2]=pts[pts.length-1], L=Math.hypot(x2-x1,y2-y1)||1; ball=[x2+(x2-x1)/L*2,y2+(y2-y1)/L*2]; }
  }
  return d; }

/* ================= the play pack ================= */
// [id, name, formation, call, tags, notes, acts]
const BP_LIST=[
  // ---- half-court sets ----
  ['bp-hornspnr','Horns: pick and roll','horns','Horns',['Sets','Pick and roll','Quick hitter'],
    'C sets the ball screen at the top; PG comes bbOff it shoulder to shoulder.\nC rolls hard to the rim, PF pops to the wing for spacing.\nRead the help: if it comes to the roller, kick it to the popper.',
    [['scr','C',[[27,3]],1],['drib','PG',[[24,9],[16,9]],2],['cut','C',[[8,2]],2],['cut','PF',[[22,-16]],2],['pass','PG','C',3],['shot','C',4]]],
  ['bp-hornspop','Horns: pick and pop','horns','Horns Pop',['Sets','Pick and roll','Shooting'],
    'PF screens from the left elbow; PG uses it going left.\nPF pops back to the top for the shot while C dives to the rim.\nIf the big switches, PG attacks the mismatch.',
    [['scr','PF',[[27,-3]],1],['drib','PG',[[24,-9],[15,-12]],2],['cut','PF',[[29,-1]],2],['cut','C',[[7,5]],2],['pass','PG','PF',3],['shot','PF',4]]],
  ['bp-gng','5-Out: give and go','5out','Give & Go',['Sets','Motion','Youth'],
    'PG passes to the wing and cuts hard to the basket, hand up for the ball.\nThe wing hits the cutter for the layup.\nSF fills the top so the floor stays balanced.',
    [['pass','PG','SG',1],['cut','PG',[[20,5],[7,2]],2],['cut','SF',[[29,-3]],2],['pass','SG','PG',3],['shot','PG',4]]],
  ['bp-dho','5-Out: dribble handoff','5out','DHO',['Sets','Handoff','Motion'],
    'PG dribbles at the wing; SG steps up and takes the handoff going downhill.\nPG fills back to the wing. SG drives the gap and kicks to the corner.\nCorner shooters stay wide and ready.',
    [['drib','PG',[[23,12]],1],['cut','SG',[[25,17]],1],['ho','PG','SG',2],['drib','SG',[[22,9],[14,4]],3],['cut','PG',[[19,20]],3],['pass','SG','PF',4],['shot','PF',5]]],
  ['bp-backdoor','4-Out: backdoor cut','4out','Back',['Sets','Cutting','Youth'],
    'SF is overplayed on the wing: walk the defender up, then plant and go backdoor.\nPG throws a bounce pass ahead of the cutter.\nC clears the lane by stepping to the short corner.',
    [['cut','SF',[[23,-23]],1],['cut','C',[[6,14]],1],['cut','SF',[[10,-9],[5,-3]],2],['pass','PG','SF',3],['shot','SF',4]]],
  ['bp-highlow','3-Out 2-In: high-low','32','Hi-Lo',['Sets','Post play'],
    'PF flashes from the block to the high post; C seals his man on the other block.\nPG feeds the high post, who looks right away to the low post.\nC holds the seal with a wide base and a target hand.',
    [['cut','PF',[[13,-6],[18,-4]],1],['cut','C',[[7,4]],1],['pass','PG','PF',2],['pass','PF','C',3],['shot','C',4]]],
  ['bp-ucla','1-4 High: UCLA cut','14high','UCLA',['Sets','Cutting','Post play'],
    'PG passes to SG on the wing, then cuts bbOff C\'s screen at the high post to the block.\nC pops to the top after screening.\nSG looks for PG posting up first, then C at the top.',
    [['pass','PG','SG',1],['scr','C',[[20,5]],2],['cut','PG',[[22,3],[16,8],[8,8]],2],['pass','SG','PG',3],['cut','C',[[29,0]],3],['shot','PG',4]]],
  ['bp-boxlob','Box: back screen lob','box','Box Lob',['Sets','Quick hitter','Screening'],
    'PG dribbles to the left wing. PF steps up and back screens for SF at the left elbow.\nSF cuts hard to the rim for the lob; PF pops out after the screen.\nC clears to the right short corner.',
    [['drib','PG',[[24,-14]],1],['cut','C',[[6,14]],1],['scr','PF',[[16,-8]],2],['cut','SF',[[13,-5],[6,-1]],3],['cut','PF',[[19,-17]],3],['pass','PG','SF',4],['shot','SF',5]]],
  ['bp-131','1-3-1: short corner','131','Short',['Sets','Zone offense'],
    'Against a zone. PG passes to SG on the wing; C runs the baseline to the short corner.\nPF ducks into the middle as the zone shifts.\nSG hits C in the short corner, who looks for PF in the lane or shoots.',
    [['pass','PG','SG',1],['cut','C',[[4,4],[6,14]],2],['pass','SG','C',3],['cut','PF',[[10,2]],3],['pass','C','PF',4],['shot','PF',5]]],
  // ---- inbounds ----
  ['bp-blobbox','BLOB box: cross screen','blobBox','Box 1',['Inbounds','BLOB'],
    'Baseline out of bounds. C screens across the lane for PF; SF cuts to the right corner.\nPF comes bbOff the screen to the rim. PG steps to the top as the safety.\nIf PF is covered, the pass goes to SF in the corner or C sealing after the screen.',
    [['scr','C',[[8,-4]],1],['cut','SF',[[3,22]],1],['cut','PF',[[10,-2],[5,4]],2],['cut','PG',[[28,-2]],2],['pass','SG','PF',3],['shot','PF',4]]],
  ['bp-blobstack','BLOB stack: split','blobStack','Stack',['Inbounds','BLOB','Youth'],
    'Four in a line beside the lane. On the slap: PG pops to the top, SF fades to the left corner.\nPF cuts across the lane to the rim while C steps up to screen.\nInbound to PF for a layup, or SF for the corner shot.',
    [['cut','PG',[[28,0]],1],['cut','SF',[[3,-22]],1],['scr','C',[[12,-4]],1],['cut','PF',[[9,0],[5,5]],2],['pass','SG','PF',3],['shot','PF',4]]],
  ['bp-slob','SLOB: pin-down for the shooter','slob','Side 1',['Inbounds','SLOB','Shooting'],
    'Sideline out of bounds. PF sets a down screen for SF on the left block.\nSF curls up to the wing for the catch and shoot. PG is the safety at the top.\nC holds the right elbow and dives if his man helps.',
    [['scr','PF',[[11,-10]],1],['cut','SF',[[12,-13],[20,-19]],2],['pass','SG','SF',3],['shot','SF',4]]],
  // ---- press break ----
  ['bp-press14','Press break: 1-4 flash','press14','Break',['Press break','Full court'],
    'Inbound vs a full-court press. PG breaks to the ball side; C flashes to the middle.\nInbound to PG, who hits C in the middle right away.\nC turns and pushes; the wings run the sidelines for the outlet. Attack, don\'t hold.',
    [['cut','PG',[[86,-16]],1],['cut','C',[[66,1]],1],['pass','PF','PG',2],['pass','PG','C',3],['cut','SG',[[60,20],[34,18]],3],['cut','SF',[[56,-20],[34,-18]],3],['drib','C',[[50,0]],4],['pass','C','SG',5],['drib','SG',[[12,12]],6],['shot','SG',7]]],
  // ---- defense ----
  ['bp-manhelp','Man-to-man: help and recover','man','Man',['Defense','Man-to-man','Youth'],
    'Ball moves to the wing: everyone jumps to the ball.\nOn-ball defender pressures; the help side sinks into the lane.\nOn a baseline drive the big helps at the rim, and the rest rotate down. Talk the whole time.',
    [['pass','PG','SG',1],['slide','xSG',[[19,18]],1],['slide','xPG',[[23,8]],1],['slide','xSF',[[11,-3]],1],['slide','xC',[[8,-4]],1],
     ['drib','SG',[[8,20]],2],['slide','xSG',[[9,18]],2],['slide','xPF',[[5,11]],2],['slide','xC',[[6,2]],2]]],
  ['bp-23','2-3 zone: shift with the ball','z23','2-3',['Defense','Zone'],
    'Every pass, the zone moves while the ball is in the air.\nBall to the wing: the guard takes it, the forward shades the corner, the center steps to the ball-side block.\nBall to the corner: the forward closes out and the guard drops to the elbow.',
    [['pass','PG','SG',1],['slide','xG2',[[19,15]],1],['slide','xG1',[[22,0]],1],['slide','xF2',[[8,17]],1],['slide','xC',[[6,5]],1],['slide','xF1',[[9,-6]],1],
     ['pass','SG','PF',2],['slide','xF2',[[5,20]],2],['slide','xC',[[7,9]],2],['slide','xG2',[[14,13]],2],['slide','xG1',[[16,2]],2]]],
  ['bp-131z','1-3-1 zone: trap the wing','z131','Trap',['Defense','Zone','Trap'],
    'The top guard pushes the ball to a wing, then the wing defender and the top guard trap.\nThe middle steps to the ball-side elbow; the baseline guard runs to the corner.\nThe weak-side wing protects the rim.',
    [['pass','PG','SG',1],['slide','xF2',[[17,18]],1],['slide','xG1',[[21,13]],2],['slide','xC',[[15,7]],2],['slide','xG2',[[4,15]],2],['slide','xF1',[[9,-3]],2]]],
  ['bp-press221','2-2-1 press: trap the sideline','press221','Fist',['Defense','Press','Full court'],
    'Let the inbound go to the side, then trap it before half court.\nThe front two trap the ball; the second line takes away the sideline and the middle.\nThe last player stays deep and protects the rim.',
    [['pass','PF','PG',1],['slide','xG1',[[82,-12]],2],['slide','xG2',[[76,-6]],2],['slide','xF1',[[68,-19]],2],['slide','xF2',[[64,-2]],2],['slide','xC',[[46,-4]],2]]]];

// Each entry looks like a library entry ({id, tags, drill}); pack plays are never saved until a coach adds one.
export const BB_PACK=BP_LIST.map(([id,name,form,call,tags,notes,acts])=>({id,tags,drill:normDrill(bbBuild(id,name,form,call,tags,notes,acts))}));
// Playbooks by age (＋ Play → 📚 Play pack): plays:null means the whole pack.
export const BB_BOOKS=[
  {id:'youth',name:'Youth (U8–U10)',note:'Simple cuts and passes, one inbound and a press break, and man-to-man help.',plays:['bp-gng','bp-backdoor','bp-blobstack','bp-press14','bp-manhelp']},
  {id:'u12',name:'U12 / middle school',note:'Adds ball screens, the handoff, post play, two inbounds and a zone.',plays:['bp-gng','bp-backdoor','bp-hornspnr','bp-dho','bp-highlow','bp-blobbox','bp-blobstack','bp-slob','bp-press14','bp-manhelp','bp-23']},
  {id:'hs',name:'High school',note:'The whole pack: every set, inbound, press break, zone and press.',plays:null}];
for(const b of BB_BOOKS) if(!b.plays) b.plays=BB_PACK.map(e=>e.id);
