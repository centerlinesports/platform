// 🎲 Vary: a skater's drawn line is the base pattern, and each run of the drill bends it a little,
// so the skater curls a bit wider or cuts a bit earlier and is a touch faster or slower, the way
// real players never skate a drill the same way twice. The drill still looks like the drill.
//
// Per line, in the selected line's ⋯ More (G.hooks.lineCtx):
//   Vary  Off | Subtle | Lots      saved as l.vary = 'sub' | 'lots' (no key = Off)
//   🎲 New look                     plays the drill again with new paths
//   📌 Keep this look               saves the look you just saw as l.seed, so every run repeats it
//                                   (🎲 on a kept line rolls a new kept look; ✕ lets it vary again)
//
// How: the saved points never change, so plans, imports, links and the editor are untouched.
// anim.js asks G.hooks.vary(l) for each line while it builds the timeline. For a varied line we
// take the drawn curve (densePts), and push every point sideways along the curve's normal by
// d(s) = A·(c1·sin πs + c2·sin 2πs + c3·sin 3πs), s = share of the length gone. Every term is 0 at
// s=0 and s=1, so the start and the end stay exactly where they were drawn: the skater still
// starts at the player and still arrives where the pass goes. c1..c3 and a speed factor come from
// a seeded random generator (mulberry32), so a seed always gives the same look. The seed for a
// run is the line's kept l.seed, or the line's id mixed with G.varyRun, which anim.js asks us to
// change (G.hooks.newRun) when a run starts from the top: Play from the start, ⟲ Loop going
// round, ⏭ past the last step. G.varyUsed remembers each line's last seed for 📌 Keep.
// A = Subtle up to 3.5 ft (7% of the line), Lots up to 8 ft (14%); speed ±5% or ±12%.
//
// While a drill plays, a varied line's path for this run is drawn as a thin dotted line next to
// the drawn one (G.hooks.frame). With the line selected (not playing), the widest and narrowest
// bends are shown faintly so you can see the range (G.hooks.ui).
//
// A pack opts in by importing this module after actions.js (before level.js) in main.js and dev.js;
// every planner does.
import { G } from './g.js';
import { ACT } from './actions.js';
import { commit, pushUndo } from './edit.js';
import { getSel, linesLayer } from './state.js';
import { isSkate } from './constants.js';
import { densePts, resample } from './geometry.js';
import { animPlay, animReset } from './anim.js';
import { renderCtx } from './render.js';
import { VIEWS } from 'sport/sport.js';
import { esc, toast } from './util.js';

export const VARY_LV={sub:{label:'Subtle',amp:3.5,share:.07,speed:.05},lots:{label:'Lots',amp:8,share:.14,speed:.12}};
export const canVary=l=>!!l&&isSkate(l.kind)&&l.points&&l.points.length>=2;
const vrRand=a=>()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const vrHash=s=>{ let h=2166136261>>>0; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; };
export const vrNewSeed=()=>(Math.random()*1e9|0)+1;
G.varyRun=G.varyRun||vrNewSeed(); G.varyUsed={};
const vrSeed=l=>l.seed?+l.seed:(vrHash(l.id)^G.varyRun)>>>0||1;

// The path for one look: the drawn curve pushed sideways, ends fixed. Returns {pts, tm}.
export function varyPath(l,seed,force){
  const lv=VARY_LV[l.vary]; const base=densePts(l.points); if(!lv||base.length<3) return null;
  const n=base.length, cum=[0]; for(let i=1;i<n;i++) cum.push(cum[i-1]+Math.hypot(base[i].x-base[i-1].x,base[i].y-base[i-1].y));
  const len=cum[n-1]; if(len<2) return null;
  const r=vrRand(seed); let c1=r()*2-1, c2=(r()*2-1)*.6, c3=(r()*2-1)*.3; const tm=1+(r()*2-1)*lv.speed;
  if(force) ({c1,c2,c3}=force); // the selected line's preview: the widest and narrowest bends
  const A=Math.min(lv.amp,lv.share*len)/1.3;
  // Normals from a tangent averaged over ±2 ft of the curve, so a tight turn doesn't flip them.
  const vb=VIEWS.full, x0=vb.x+4.5, x1=vb.x+vb.w-4.5, y0=vb.y+4.5, y1=vb.y+vb.h-4.5;
  let j0=0, j1=0; const out=[];
  for(let i=0;i<n;i++){
    while(cum[i]-cum[j0]>2) j0++; while(j1<n-1&&cum[j1]-cum[i]<2) j1++;
    let tx=base[j1].x-base[j0].x, ty=base[j1].y-base[j0].y; const tl=Math.hypot(tx,ty)||1; tx/=tl; ty/=tl;
    const s=cum[i]/len, d=Math.max(-1.3,Math.min(1.3,c1*Math.sin(Math.PI*s)+c2*Math.sin(2*Math.PI*s)+c3*Math.sin(3*Math.PI*s)))*A;
    const p=i===0||i===n-1?base[i]:{x:base[i].x-ty*d,y:base[i].y+tx*d};
    // Stay on the ice: a point pushed past the boards stops short of them (unless it was drawn there).
    out.push(i===0||i===n-1?p:{x:Math.min(Math.max(p.x,Math.min(x0,base[i].x)),Math.max(x1,base[i].x)),y:Math.min(Math.max(p.y,Math.min(y0,base[i].y)),Math.max(y1,base[i].y))});
  }
  // A light smoothing pass takes out the kinks a tight inside turn can leave.
  for(let k=0;k<2;k++) for(let i=1;i<n-1;i++) out[i]={x:(out[i-1].x+2*out[i].x+out[i+1].x)/4,y:(out[i-1].y+2*out[i].y+out[i+1].y)/4};
  return {pts:out,tm};
}

// anim.js: the geometry and time factor for a line in this run (null = as drawn).
G.hooks.vary=l=>{ if(!l.vary||!canVary(l)) return null; const seed=vrSeed(l), v=varyPath(l,seed); if(!v) return null;
  G.varyUsed[l.id]=seed; return {S:resample(v.pts,0.4),tm:v.tm}; };
// anim.js: a run starts from the top. True = rebuild the timeline (some line varies).
G.hooks.newRun=()=>{ if(!G.drill.lines.some(l=>l.vary&&!l.seed)) return false; G.varyRun=vrNewSeed(); return true; };

// ---- drawing ----
const vrD=pts=>'M'+pts.filter((q,i)=>i%3===0||i===pts.length-1).map(q=>q.x.toFixed(1)+' '+q.y.toFixed(1)).join('L');
// While playing: this run's path for the varied lines of the current step, dotted.
G.hooks.frame.push(()=>{ const A=G.A; if(!A) return; const st=A.steps[A.si]; if(!st) return;
  const key=A.si+':'+G.varyRun; let g=linesLayer.querySelector('#varyRun'); if(g&&g.dataset.k===key) return;
  const s=st.tracks.filter(t=>t.l.vary&&t.vary).map(t=>`<path d="${vrD(t.S.pts)}" fill="none" stroke="${esc(t.l.color||'#111827')}" stroke-width=".55" stroke-dasharray=".2 1.3" stroke-linecap="round" opacity=".85"/>`).join('');
  if(!g){ g=document.createElementNS('http://www.w3.org/2000/svg','g'); g.id='varyRun'; g.setAttribute('pointer-events','none'); linesLayer.append(g); }
  g.dataset.k=key; g.innerHTML=s; });
// Selected (not playing): the widest and narrowest it can bend, faint, to show the range
// (a kept line shows its kept look instead).
G.hooks.ui.push(sel=>{ if(!G.A){ const g=linesLayer.querySelector('#varyRun'); if(g) g.remove(); } const l=sel&&sel.kind==='line'?sel.l:null; if(!l||G.A||!l.vary||!canVary(l)) return '';
  const looks=l.seed?[[+l.seed]]:[[1,{c1:1,c2:0,c3:0}],[1,{c1:-1,c2:0,c3:0}]];
  return looks.map(([sd,f])=>{ const v=varyPath(l,sd,f); return v?`<path d="${vrD(v.pts)}" fill="none" stroke="${esc(l.color||'#111827')}" stroke-width=".45" stroke-dasharray=".2 1.2" stroke-linecap="round" opacity=".55" pointer-events="none"/>`:''; }).join(''); });

// ---- the controls in the line's ⋯ More ----
G.hooks.lineCtx.push(l=>{ if(!canVary(l)) return '';
  const cur=l.vary||'off', seg=[['off','Off'],['sub','Subtle'],['lots','Lots']].map(([v,t])=>`<button class="${v===cur?'on':''}" data-act="varySet" data-v="${v}" aria-pressed="${v===cur}">${t}</button>`).join('');
  const on=!!l.vary, kept=!!l.seed;
  return `<span data-feat="vary" class="vryln"><b title="Each run bends this skater’s path a little. Start and end stay put.">🎲 Vary</b><span class="cseg">${seg}</span>`+
    (on?`<button class="btn" data-act="varyNew" title="${kept?'Pick a new look and keep it':'Play the drill again with new paths'}">🎲 New look</button>`+
      (kept?`<button class="btn on" data-act="varyKeep" data-v="0" title="This look repeats every run. Tap to let it vary again.">📌 Kept · #${String(l.seed).slice(-4)} ✕</button>`
           :`<button class="btn" data-act="varyKeep" data-v="1" title="Keep the look you just saw, every run"${G.varyUsed[l.id]?'':' disabled'}>📌 Keep this look</button>`):'')+`</span>`; });
const vrLine=()=>{ const s=getSel(); return s&&s.kind==='line'&&canVary(s.l)?s.l:null; };
ACT.varySet=b=>{ const l=vrLine(); if(!l) return; pushUndo(); const v=b.dataset.v; if(v==='off'){ delete l.vary; delete l.seed; } else l.vary=v; commit(); };
ACT.varyNew=()=>{ const l=vrLine(); if(!l) return;
  if(l.seed){ pushUndo(); l.seed=vrNewSeed(); commit(); renderCtx(); return; }
  G.varyRun=vrNewSeed(); animReset(true); animPlay(); };
ACT.varyKeep=b=>{ const l=vrLine(); if(!l) return; pushUndo();
  if(b.dataset.v==='1'){ const s=G.varyUsed[l.id]; if(!s){ toast('Play the drill first, then keep the look you like'); return; } l.seed=s; toast('📌 Kept. This path repeats every run.'); }
  else delete l.seed;
  commit(); };

const vrCss=document.createElement('style'); vrCss.id='varyCss';
vrCss.textContent=`.vryln{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.vryln>b{margin-right:2px}.vryln .btn{min-height:34px;padding:4px 10px;font-size:13px}.vryln .btn.on{background:#eff6ff;border-color:#2563eb;color:#1e3a8a}`;
document.head.append(vrCss);
