// ⚙︎ Quality for the 🧊 3D view (settings.q3d auto/high/medium/low), for every sport: pixel ratio,
// shadow map, floor mirror, uniform texture size, cloth texture, and hockey's skate marks and spray.
// Auto picks Medium on phones, and in hockey goes lighter by itself when a drill plays slowly (v3QWatch). v3QApply() puts it on the renderer, after rig3d.js v3FxApply().
import { G } from './g.js';
import { SCENE3D } from 'sport/sport.js';
import { v3Fx } from './rig3d.js';
import { V3 } from './view3d.js';

export const Q3D=['auto','high','medium','low'], Q3D_NAMES={auto:'Auto',high:'High',medium:'Medium',low:'Low'};
const QV={high:{dpr:2,shadow:4096,mirror:.5,tex:1024,gear:1024,marks:8,every:2,spray:1,weave:true},
  medium:{dpr:1.5,shadow:2048,mirror:.35,tex:1024,gear:512,marks:5,every:4,spray:.7,weave:false},
  low:{dpr:1,shadow:1024,mirror:0,tex:512,gear:512,marks:0,every:0,spray:.4,weave:false,lite:true}};
export function v3Q(){ const q=G.settings.q3d; if(QV[q]) return q; if(V3.slow) return 'low'; return Math.min(screen.width||innerWidth,screen.height||innerHeight)<600?'medium':'high'; }
export const v3QV=()=>QV[v3Q()];
// Apply the quality to the renderer, the sun's shadow map and the ice mirror (after v3FxApply).
export function v3QApply(){ if(!V3.R) return; const q=v3QV(), fx=v3Fx();
  V3.R.setPixelRatio(Math.min(q.dpr,window.devicePixelRatio||1));
  const sh=V3.sun.shadow, w=innerWidth>900?q.shadow:Math.min(q.shadow,2048); if(sh.mapSize.x!==w){ sh.mapSize.set(w,w/2); if(sh.map){ sh.map.dispose(); sh.map=null; } }
  if(V3.mirror){ if(q.mirror){ const rs=Math.min(2,devicePixelRatio||1)*q.mirror; V3.mirror.getRenderTarget().setSize(Math.round(innerWidth*rs),Math.round(innerHeight*rs)); }
    V3.mirror.visible=fx&&!!q.mirror&&(SCENE3D.mirror?SCENE3D.mirror():true); const m=V3.ice.material, see=V3.mirror.visible; if(m.transparent!==see){ m.transparent=see; m.opacity=see?.86:1; m.needsUpdate=true; } }
  if(V3.marks) V3.marks.mesh.visible=!!q.marks;
  V3.dirty=true; }
export const v3QAuto=()=>!QV[G.settings.q3d];
// Hockey has no lighter look to pick, so Auto watches how fast a playing drill is drawn. Under about 20 pictures a second
// for 45 in a row: first Low, then a plain arena too. It lasts until the page is closed and changes no setting.
// Not while recording or when a test steps the clock; automated browsers draw without a graphics chip, so they ask for it (V3.autoQ).
export function v3QWatch(drew){ if(SCENE3D.figure||V3.slow>1||!v3QAuto()||V3.manual||V3.rec||navigator.webdriver&&!V3.autoQ) return;
  const now=performance.now(), gap=now-(V3.qLast||now); V3.qLast=now; if(!drew||!G.A||gap>1000||!gap){ V3.qGaps=[]; return; }
  const a=V3.qGaps=V3.qGaps||[]; a.push(gap); if(a.length<45) return; V3.qGaps=[]; if(a.sort((x,y)=>x-y)[22]<50) return;
  V3.slow=(V3.slow||(v3Q()==='low'?1:0))+1; V3.sig=''; V3.fxApply(); }
