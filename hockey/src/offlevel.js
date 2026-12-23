// 🦓 Hockey Officiating: which USA Hockey officials manual a drill or play comes from. The library shows it as a tag, so
// one tap lists everything at that level. The word "manual" keeps it apart from the planner's own Rookie, Coach and Pro.
//
// The first manual that teaches it counts. "Rulebook" means none of the four manuals covers the situation: it comes from
// the 2025-29 rulebook or casebook. Manuals: Basic, Intermediate and Advanced (2025), Four-Official System (2011).
export const OF_LEVELS=['Basic manual','Intermediate manual','Advanced manual','Four-official manual','Rulebook'];
const n=(k,...r)=>r.flatMap(x=>Array.isArray(x)?Array.from({length:x[1]-x[0]+1},(_,i)=>`oc-${k}${x[0]+i}`):`oc-${k}${x}`), n0=(...r)=>n('',...r).map(x=>x.replace('oc-','oe-')), d=s=>s.split(' ').map(x=>'of-'+x);
const LV={
  'Basic manual':[...d('warmup goalline offside faceoff icing noicing penalty handoff tagup relay count 2tagup stride stops injured endgame'),
    ...n('of',[1,6],8,13,17),...n('ic',[1,4],6,[9,11],13),...n('fo',1,3,5,6,15,16),...n('dp',[1,3]),...n('go',1,2,4,6,8),...n('ps',[1,4]),...n('lc',[1,3],5,8),...n('fa',6),...n('hu',[1,4]),...n('ga',[1,4]),...n0([1,6],[12,16])],
  'Intermediate manual':[...d('change boards cover eject 2intent pivots starts goalcover fights'),'os3-pshot',
    ...n('of',7,[9,12],14,15,[18,21]),...n('ic',12,[15,18]),...n('fo',2,[7,13]),...n('go',7),...n('hp',[1,3],7,8),...n('hs',1,2,7),...n('cv',4,6,7,8),...n('op',1,2,8),...n('ps',7,11),...n('in',[1,3]),...n('lc',4,6),...n('fz',[1,5]),...n('pn',[1,40]),...n('pb',[1,12],[16,40]),...n('fa',1,2,3,5),...n('pe',[1,6]),...n0([7,11],17,[19,29])],
  'Advanced manual':[...d('scramble backstarts turns intervals stayorgo leaveline'),...n('fa',7,8)],
  'Four-official manual':d('trade linechange bothup')};
const LVM=new Map(Object.entries(LV).flatMap(([k,ids])=>ids.map(id=>[id,k])));
export function ofLevel(id){ const s=/^o[fs]-?(\d)/.exec(id); // a drill for a crew of 2, 3 or 4
  return LVM.get(id)||(s?s[1]==='4'?'Four-official manual':'Basic manual':'Rulebook'); }
