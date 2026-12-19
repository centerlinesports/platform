// Game-style player highlights while a drill plays (flat and tilted views, and 🎬 Video).
// Settings → "Highlight the player with the puck" (G.settings.hlStyle):
//   off      nothing
//   glow     the yellow glow behind the carrier (drawn by the pack's objMarkup, hl:true)
//   ring     broadcast ring + marker on the carrier; dashed pass lane + target on the receiver
//   pressure the nearest opponent's pressure on the carrier (arc, line, meter), receiver open/covered
//   focus    spotlight and name tag on the carrier and receiver; everyone else and the lines fade
// Settings saved before this had only hlPuck (true/false), so that still picks glow or off.
import { G } from './g.js';
import { isSkate } from './constants.js';
import { teamColor } from './state.js';
import { R1, clone } from './util.js';

export const HL_STYLES=[['off','Off'],['glow','Glow'],['ring','Ring and pass target'],['pressure','Pressure'],['focus','Spotlight']];
export const hlStyle=()=>G.settings.hlStyle||(G.settings.hlPuck===false?'off':'glow');
const hlIsPerson=o=>o.type==='player'||o.type==='coach';
const hlColor=o=>o.type==='coach'?(o.color||'#334155'):(o.color||teamColor(o.team));

// Where each skater ends the step (for finding who a pass is going to).
function hlEndPos(st){ const p=clone(st.startPos); for(const tr of st.tracks) if(tr.actor){ const q=tr.S.pts[tr.S.pts.length-1]; p[tr.actor]={x:q.x,y:q.y}; } return p; }
// The teammate a pass is headed for: a pass in this step (or, while carrying, the next one)
// whose far end is next to a player.
export function hlReceivers(carriers,A){
  const  out=new Set(); if(!A) return out; const R=6*Math.max(1,G.settings.size);
  for(const si of [A.si,A.si+1]){ const st=A.steps[si]; if(!st) continue; const ep=hlEndPos(st);
    for(const tr of st.tracks){ const k=tr.l.kind; if(isSkate(k)||k==='carry'||k==='shot') continue;
      if(si===A.si){ const f=(A.t-(tr.delay||0))/(tr.move||tr.dur); if(f>=1) continue; }
      const e=tr.S.pts[tr.S.pts.length-1]; let best=null, bd=R;
      for(const o of G.drill.objects){ if(o.type!=='player'||carriers.has(o.id)) continue; const q=ep[o.id]||o, d=Math.hypot(q.x-e.x,q.y-e.y); if(d<bd){ bd=d; best=o.id; } }
      if(best) out.add(best); }
    if(out.size) break; }
  return out;
}
// The closest player on the other team (goalies left out) to each carrier.
export function hlPressers(pos,carriers){
  const out=[]; for(const id of carriers){ const c=G.drill.objects.find(o=>o.id===id); if(!c||c.type!=='player') continue; const p=pos[id]; let best=null, bd=40;
    for(const o of G.drill.objects){ if(o.type!=='player'||o.team===c.team||o.role==='G') continue; const q=pos[o.id]||o, d=Math.hypot(q.x-p.x,q.y-p.y); if(d<bd){ bd=d; best=o; } }
    if(best) out.push({c,d:best,dist:bd}); }
  return out;
}

// Everything the chosen style needs for one frame (fr from computeFrame, A the timeline at that
// moment, rot the board's turn): SVG to go under the players, SVG over them, and who to dim.
// null for off and glow, or when nobody has the puck.
export function hlLayers(fr,A,rot=0){
  const st=hlStyle(); if(st==='off'||st==='glow'||!fr||!fr.hl||!fr.hl.size||!A) return null;
  const k=G.settings.size, rr=3*k, pos=fr.pos, t=Math.max(0,A.t), carriers=fr.hl, rec=hlReceivers(carriers,A);
  const P=id=>pos[id]||G.drill.objects.find(o=>o.id===id), O=id=>G.drill.objects.find(o=>o.id===id);
  const up=`rotate(${R1(-(rot||0))})`; // keep markers pointing up the screen when the rink is turned
  let under='', over='', dim=null;
  const pulse=(.5+.5*Math.sin(t*6));
  if(st==='ring'){
    for(const id of carriers){ const o=O(id), p=P(id), c=hlColor(o), R=rr+2.3*k, spin=R1((t*80)%360);
      under+=`<g transform="translate(${R1(p.x)} ${R1(p.y)})"><circle r="${R1(R+1.4*k+pulse*1.2*k)}" fill="none" stroke="${c}" stroke-opacity="${R1(.35-.25*pulse)}" stroke-width="${R1(.5*k)}"/><circle r="${R1(R)}" fill="#fff" fill-opacity=".55"/>`+
        `<g transform="rotate(${spin})"><circle r="${R1(R)}" fill="none" stroke="${c}" stroke-width="${R1(.85*k)}" stroke-dasharray="${R1(R*1.6)} ${R1(R*.494)}"/></g><circle r="${R1(R+.55*k)}" fill="none" stroke="#fff" stroke-width="${R1(.25*k)}"/></g>`;
      over+=`<g transform="translate(${R1(p.x)} ${R1(p.y)}) ${up}"><path transform="translate(0 ${R1(-rr-3.3*k-pulse*.5*k)})" d="M${R1(-1.5*k)} ${R1(-1.4*k)}H${R1(1.5*k)}L0 ${R1(.6*k)}Z" fill="${c}" stroke="#fff" stroke-width="${R1(.3*k)}" stroke-linejoin="round"/></g>`; }
    for(const id of rec){ const p=P(id), o=O(id), c=hlColor(o);
      for(const cid of carriers){ const q=P(cid); under+=`<path d="M${R1(q.x)} ${R1(q.y)}L${R1(p.x)} ${R1(p.y)}" stroke="${c}" stroke-opacity=".75" stroke-width="${R1(.5*k)}" stroke-dasharray="${R1(1.2*k)} ${R1(.9*k)}" stroke-dashoffset="${R1(-t*6)}" stroke-linecap="round"/>`; }
      under+=`<g transform="translate(${R1(p.x)} ${R1(p.y)})"><circle r="${R1(rr+1.8*k)}" fill="${c}" fill-opacity=".18" stroke="${c}" stroke-width="${R1(.45*k)}" stroke-dasharray="${R1(1*k)} ${R1(.7*k)}"/></g>`;
      over+=`<g transform="translate(${R1(p.x)} ${R1(p.y)}) ${up}"><g transform="translate(${R1(rr+1.6*k)} ${R1(-rr-1.2*k)})"><circle r="${R1(1.45*k)}" fill="#fff" stroke="${c}" stroke-width="${R1(.35*k)}"/><circle r="${R1(.6*k)}" fill="${c}"/></g></g>`; }
  } else if(st==='pressure'){
    for(const id of carriers){ const o=O(id), p=P(id), c=hlColor(o);
      under+=`<g transform="translate(${R1(p.x)} ${R1(p.y)})"><circle r="${R1(rr+2*k)}" fill="#fff" fill-opacity=".6" stroke="${c}" stroke-width="${R1(.7*k)}"/></g>`; }
    for(const {c,d,dist} of hlPressers(pos,carriers)){ const p=P(c.id), q=P(d.id), I=Math.max(0,Math.min(1,1-(dist-5)/35)), col=I>.66?'#dc2626':I>.33?'#f97316':'#facc15';
      const ang=Math.atan2(q.y-p.y,q.x-p.x), R=rr+3.4*k, sw=.6+I*1.4, a0=ang-sw/2, a1=ang+sw/2;
      const arc=(r,w,op)=>`<path d="M${R1(p.x+r*Math.cos(a0))} ${R1(p.y+r*Math.sin(a0))}A${R1(r)} ${R1(r)} 0 0 1 ${R1(p.x+r*Math.cos(a1))} ${R1(p.y+r*Math.sin(a1))}" fill="none" stroke="${col}" stroke-opacity="${op}" stroke-width="${R1(w)}" stroke-linecap="round"/>`;
      under+=`<circle cx="${R1(p.x)}" cy="${R1(p.y)}" r="${R1(rr+6*k+I*4*k)}" fill="${col}" fill-opacity="${R1(.08+.14*I)}"/>`;
      under+=`<path d="M${R1(q.x)} ${R1(q.y)}L${R1(p.x+R*Math.cos(ang))} ${R1(p.y+R*Math.sin(ang))}" stroke="${col}" stroke-opacity=".7" stroke-width="${R1(.45*k)}" stroke-dasharray="${R1(.9*k)} ${R1(.7*k)}"/>`;
      under+=`<circle cx="${R1(q.x)}" cy="${R1(q.y)}" r="${R1(rr+1.6*k)}" fill="none" stroke="${col}" stroke-width="${R1(.6*k)}"/>`;
      over+=arc(R,1.1*k,1)+arc(R+1.3*k,.5*k,R1(.4+.4*pulse));
      // the meter: how much pressure, as a small bar over the carrier
      over+=`<g transform="translate(${R1(p.x)} ${R1(p.y)}) ${up}"><g transform="translate(0 ${R1(-rr-3.6*k)})"><rect x="${R1(-3.2*k)}" y="${R1(-.55*k)}" width="${R1(6.4*k)}" height="${R1(1.1*k)}" rx="${R1(.55*k)}" fill="#0f172a" fill-opacity=".55"/><rect x="${R1(-3.2*k)}" y="${R1(-.55*k)}" width="${R1(6.4*k*Math.max(.08,I))}" height="${R1(1.1*k)}" rx="${R1(.55*k)}" fill="${col}"/></g></g>`; }
    for(const id of rec){ const p=P(id); let open=true; const r=O(id);
      for(const o of G.drill.objects) if(o.type==='player'&&o.team!==r.team&&o.role!=='G'){ const q=pos[o.id]||o; if(Math.hypot(q.x-p.x,q.y-p.y)<12) open=false; }
      const col=open?'#22c55e':'#f97316';
      under+=`<circle cx="${R1(p.x)}" cy="${R1(p.y)}" r="${R1(rr+1.8*k+pulse*.6*k)}" fill="${col}" fill-opacity=".22" stroke="${col}" stroke-width="${R1(.55*k)}"/>`; }
  } else if(st==='focus'){
    dim=new Set(G.drill.objects.filter(o=>(hlIsPerson(o)||o.type==='ref'||o.type==='linesman')&&!carriers.has(o.id)&&!rec.has(o.id)).map(o=>o.id));
    under+=`<defs><radialGradient id="hlSpot"><stop offset="0" stop-color="#facc15" stop-opacity=".55"/><stop offset=".5" stop-color="#facc15" stop-opacity=".25"/><stop offset="1" stop-color="#facc15" stop-opacity="0"/></radialGradient></defs>`;
    for(const id of carriers){ const o=O(id), p=P(id), c=hlColor(o), lab=o.type==='player'?((o.role||'')+(o.num??'')):'Coach';
      under+=`<circle cx="${R1(p.x)}" cy="${R1(p.y)}" r="${R1(rr+9*k)}" fill="url(#hlSpot)"/><circle cx="${R1(p.x)}" cy="${R1(p.y)}" r="${R1(rr+1.6*k)}" fill="none" stroke="${c}" stroke-width="${R1(.6*k)}"/>`;
      const w=(lab.length*1.5+3.6)*k;
      over+=`<g transform="translate(${R1(p.x)} ${R1(p.y)}) ${up}"><g transform="translate(0 ${R1(-rr-4*k)})"><rect x="${R1(-w/2)}" y="${R1(-1.5*k)}" width="${R1(w)}" height="${R1(3*k)}" rx="${R1(.8*k)}" fill="#0f172a" fill-opacity=".85"/><rect x="${R1(-w/2)}" y="${R1(-1.5*k)}" width="${R1(1*k)}" height="${R1(3*k)}" rx="${R1(.4*k)}" fill="${c}"/><text x="${R1(.4*k)}" y="${R1(.05*k)}" text-anchor="middle" dominant-baseline="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="800" font-size="${R1(2*k)}" fill="#fff">${lab}</text></g><path d="M${R1(-.8*k)} ${R1(-rr-2.5*k)}H${R1(.8*k)}L0 ${R1(-rr-1.5*k)}Z" fill="#0f172a" fill-opacity=".85"/></g>`; }
    for(const id of rec){ const p=P(id), c=hlColor(O(id));
      under+=`<circle cx="${R1(p.x)}" cy="${R1(p.y)}" r="${R1(rr+5*k)}" fill="url(#hlSpot)" opacity=".7"/><circle cx="${R1(p.x)}" cy="${R1(p.y)}" r="${R1(rr+1.6*k)}" fill="none" stroke="${c}" stroke-width="${R1(.45*k)}" stroke-dasharray="${R1(1*k)} ${R1(.7*k)}"/>`; }
  }
  return {under:`<g class="hlx" data-hl="${st}">${under}</g>`,over:`<g class="hlx">${over}</g>`,dim};
}
