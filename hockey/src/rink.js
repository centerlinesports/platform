// Rink size (Settings → Look → Rink size): NHL (200 × 85 ft, the standard) or International
// (the IIHF's 60 × 30 m). It is a setting on each device, like the rink style.
//
// Drawing units: NHL rinks are drawn in feet, 200 × 85. The International rink is drawn
// 200 × 100 in units of 30 cm (60 m long = 200 units, 30 m wide = 100 units), so x still runs
// 0 to 200 and one unit is about a foot.
//
// Drills stretch to the rink picked. A drill's x/y are for the rink named in d.surf (missing =
// NHL). Before the core draws a drill it calls surfFit (shared/planner/data.js), which moves the
// drill onto the rink picked now: x and y are mapped piece by piece so the landmarks line up
// (boards, goal lines, faceoff dots, blue lines, center line, center ice), so a player on a
// faceoff dot stays on it and a shot at the net still ends at the net. NHL → International →
// NHL gives back the same drill. Drills leave the app (links, the exchange, parent pages) in NHL
// units (surfBase), so the other person's app fits them to their own rink.
import { G } from '../../shared/planner/g.js';
import { AI_PACK, SCENE3D, SPORT, VIEWS } from './sport.js';

const RK_M=1/0.3; // International units per metre
// Where things are on each rink, in its own drawing units.
//  H width (top to bottom boards), cy center ice; corner radius; goal/blue: the left goal line and
//  blue line (the right ones mirror at 200-x); dotX/dotDY: end-zone faceoff dots (x of the left
//  ones, distance above and below center); nX/nDY: neutral-zone dots; hashDX: half the gap
//  between the hash marks on an end-zone circle; trapG/trapB: half the goalie trapezoid along the
//  goal line and along the end boards; crease: 'nhl' (flat sides and a top arc) or a half circle
//  of this radius.
export const RINKS={
  nhl:{label:'NHL',long:'NHL · 200 × 85 ft',H:85,cy:42.5,corner:28,goal:11,blue:75,dotX:31,dotDY:22,nX:80,nDY:22,hashDX:2.875,trapG:11,trapB:14,crease:'nhl'},
  // IIHF rule book: 60 × 30 m, corners 8.5 m, goal lines 4 m from the end boards, blue lines
  // 22.86 m from the end boards, end-zone dots 6 m out from the goal line and 7 m either side of
  // center (14 m apart), neutral-zone dots 1.5 m from the blue line, circles 4.5 m, hash marks
  // 1.70 m apart, a 1.83 m half-circle crease, trapezoid 6.8 m on the goal line and 8.6 m on the boards.
  intl:{label:'International',long:'International (IIHF) · 60 × 30 m',H:30*RK_M,cy:15*RK_M,corner:8.5*RK_M,goal:4*RK_M,blue:22.86*RK_M,dotX:10*RK_M,dotDY:7*RK_M,nX:22.86*RK_M+.5+1.5*RK_M,nDY:7*RK_M,hashDX:.85*RK_M,trapG:3.4*RK_M,trapB:4.3*RK_M,crease:1.83*RK_M}
};
export const rinkKey=()=>RINKS[G.settings&&G.settings.rink]?G.settings.rink:'nhl';
export const RG=()=>RINKS[rinkKey()];

// The pieces x and y are mapped by: landmarks on each rink, in order.
const rkKnotsX=r=>[0,r.goal,r.dotX,r.blue,r.nX,100,200-r.nX,200-r.blue,200-r.dotX,200-r.goal,200];
const rkKnotsY=r=>[0,r.cy-r.dotDY,r.cy,r.cy+r.dotDY,r.H];
function rkPw(v,a,b){ // v on knots a → the same place on knots b (straight on past the ends)
  let i=1; while(i<a.length-1&&v>a[i]) i++;
  const t=(v-a[i-1])/(a[i]-a[i-1]); return Math.round((b[i-1]+t*(b[i]-b[i-1]))*100)/100; }
function rkMove(d,from,to){ if(from===to) return;
  const ax=rkKnotsX(RINKS[from]), bx=rkKnotsX(RINKS[to]), ay=rkKnotsY(RINKS[from]), by=rkKnotsY(RINKS[to]);
  const mv=p=>{ p.x=rkPw(+p.x||0,ax,bx); p.y=rkPw(+p.y||0,ay,by); };
  for(const o of d.objects||[]) mv(o);
  for(const l of d.lines||[]) for(const p of l.points||[]) mv(p); }
const rkSurfOf=d=>RINKS[d.surf]?d.surf:'nhl';
G.surf={
  key:()=>rinkKey()==='nhl'?'':rinkKey(),
  fit(d){ const to=rinkKey(), from=rkSurfOf(d); if(from===to) return; rkMove(d,from,to); if(to==='nhl') delete d.surf; else d.surf=to; },
  base(d){ if(rkSurfOf(d)==='nhl') return d; const c=JSON.parse(JSON.stringify(d)); rkMove(c,rkSurfOf(d),'nhl'); delete c.surf; return c; }
};

// The rink-shaped facts other files read (sport.js objects), set for the rink picked.
const RK_NHL_GUIDE=AI_PACK.guide, RK_NHL_UNIT=AI_PACK.unit;
const rkR1=v=>Math.round(v*10)/10;
function rkIntlGuide(r){ const g=rkR1(r.goal), G2=rkR1(200-r.goal), b=rkR1(r.blue), B2=rkR1(200-r.blue), c=rkR1(r.cy), up=rkR1(r.cy-r.dotDY), dn=rkR1(r.cy+r.dotDY), dx=rkR1(r.dotX), DX=rkR1(200-r.dotX);
  return `The rink is an International (IIHF) rink, 60 × 30 meters, seen from above: x runs 0 to 200 from the left boards to the right boards, y runs 0 to ${rkR1(r.H)} from the top boards to the bottom boards (1 unit = 30 cm, about a foot). It is wider than an NHL rink. Corners are rounded (radius ${rkR1(r.corner)}), so keep players at least 6 units from the corner curve and 3 units from the boards.
Landmarks: center ice and the center faceoff dot (100,${c}); red center line x=100; blue lines x=${b} (left) and x=${B2} (right); goal lines x=${g} and x=${G2}.
Nets are drawn automatically on the goal lines at (${g},${c}) (left net, opening faces right) and (${G2},${c}) (right net, opening faces left). Do NOT add "net" objects unless the coach asks for extra or mini nets. To shoot at the right net, end the shot at about (${rkR1(200-r.goal-.5)},${c}); at the left net, (${rkR1(r.goal+.5)},${c}).
A goalie stands in the crease just in front of the net: (${rkR1(200-r.goal-3.5)},${c}) for the right net, (${rkR1(r.goal+3.5)},${c}) for the left net.
End-zone faceoff dots: (${dx},${up}), (${dx},${dn}), (${DX},${up}), (${DX},${dn}). Corners for lining players up: top-left (14,12), bottom-left (14,${rkR1(r.H-12)}), top-right (186,12), bottom-right (186,${rkR1(r.H-12)}). Benches are along the top boards near center.
"Down the rink" or "down the ice" means skating the length of the rink toward the far net.`; }
export function applyRink(){ const r=RG(), H=r.H;
  for(const v of Object.values(VIEWS)){ v.y=-2.5; v.h=H+5; }
  SCENE3D.h=H; SCENE3D.corner=r.corner; SCENE3D.nets[0].x=r.goal; SCENE3D.nets[1].x=200-r.goal; for(const n of SCENE3D.nets) n.y=r.cy;
  SPORT.centerSpot.y=r.cy;
  AI_PACK.h=H; AI_PACK.unit=rinkKey()==='nhl'?RK_NHL_UNIT:'units (1 unit = 30 cm, about a foot)'; AI_PACK.guide=rinkKey()==='nhl'?RK_NHL_GUIDE:rkIntlGuide(r); }
