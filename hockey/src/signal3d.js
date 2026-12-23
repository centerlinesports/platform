// 🦓 The officials' signals on the 3D ice: the real referees and linesmen (official-real3d.js) give all 29 signals with their own
// arms, wrists and hands, standing or skating. "Show me the call" uses it (show3d.js); so can any code, with sgGive(id, signal).
//
// SG_POSE holds each signal as key frames over one second-ish clip (u 0 to 1): where each hand is, where its fingers (f) and
// palm (n) point, how closed it is (g: 1 fist, 0 relaxed, -1 flat) and where the elbow goes (pole). a: the side it is best
// seen from, in degrees from straight ahead. Chest space: x ahead,
// y up, z to the official's right. The clips in hockey/signals/ were filmed from the same poses (signals/make/sig3d.js).
// hockey/signals/hands.json is what the skin's hand points move by for a fist and a flat hand, for the man and the woman.
import { V3 } from '../../shared/planner/view3d.js';
import { foBlow } from '../../shared/planner/faceoff3d.js';

/* ---------------- the poses ---------------- */
export const SG_POSE=(()=>{ const mir=a=>[a[0],a[1],-a[2]];
const H=(h,f,n,g=0,pole=[-.5,-.6,.6])=>({h,f,n,g,pole}), ML=o=>({h:mir(o.h),f:mir(o.f),n:mir(o.n),g:o.g,pole:o.pole});
const both=(o,x={})=>({R:o,L:ML(o),...x}), pair=(R,L,x={})=>({R,L:ML(L),...x}); // L is written as if it were a right arm. The whistle is in the left hand; the right one signals.
const BY=H([.14,-.95,.74],[.12,-1,0],[0,0,-1],.1,[-.8,-.2,.35]);
const FI=(x,y,z,o={})=>H([x,y,z],o.f||[.25,.1,-1],o.n||[-1,0,-.2],1,o.pole||[-.2,-.6,.8]);
const chg=a=>{ const r=.2,c=[.92,.3]; const P=(q,s)=>FI(c[0]+Math.cos(q)*r,c[1]+Math.sin(q)*r,.36,{f:[.05,0,-1],n:[-1,0,-.05],pole:[-.1,-.5,1]}); return pair(P(a),P(a+Math.PI)); };
// tap: a pose held (from p0 at t0 to it at t1). rep: a to b, n times.
const tap=(p,o={})=>o.p0?[[0,both(BY)],[(o.t0-.05),o.p0],[o.t0,o.p0],[o.t1,p],[.8,p],[1,both(BY)]]:[[0,both(BY)],[.3,p],[.8,p],[1,both(BY)]];
const rep=(a,b,n)=>n===1?[[0,both(BY)],[.15,a],[.2,a],[.36,b],[.8,b],[1,both(BY)]]:[[0,both(BY)],[.15,a],[.17,a],[.28,b],[.33,b],[.44,a],[.46,a],[.57,b],[.8,b],[1,both(BY)]];
// RY: the whistle in the hand, ready in front of the chest. WH: at the mouth, to blow it.
const RY=H([.76,.22,.2],[-.1,.8,-.6],[-1,0,-.4],.8,[.1,-1,.7]), WH=H([.74,.8,.2],[-.2,.85,-.3],[-1,0,-.4],.8,[.1,-1,.7]), PALM=H([.86,.1,.3],[.45,.8,-.05],[0,0,-1],-1,[-.2,-.8,.7]), FORE=H([.84,.34,.02],[0,0,-1],[0,-1,0],-1,[0,-.2,1]), EL=FI(.62,1.3,.78,{f:[-.05,1,-.05],n:[-.3,0,-1],pole:[.6,-1,.1]}), RW=FI(.98,.38,.12,{f:[.15,.8,-.6],n:[-1,.2,-.3],pole:[-.2,-1,.7]}), SL=H([1.5,.3,.3],[1,.0,-.06],[0,-.3,-1],1,[-.3,-1,.3]), SP=(x,y)=>FI(x,y,.24,{f:[1,.08,-.1],n:[0,-.6,-1],pole:[-.6,-.8,.5]});
const K0={R:H([0,0,0],[.25,-1,-.1],[-1,-.25,0],-.6,[-.8,.1,.8]),L:ML(BY)}, KB={low:.5,lean:-.42};
// Hooking, like pulling a rope: one hand in front of the other, one pull to the stomach.
const RP=(x,y,z,pole)=>FI(x,y,z,{f:[1,.1,-.1],n:[0,.25,-1],pole}), RO=[pair(RP(1.12,.02,.12,[-.3,-1,.35]),RP(1.74,.1,.08,[-.3,-1,.35])),pair(RP(.5,-.46,.2,[-1,-.3,.35]),RP(1.04,-.38,.1,[-1,-.3,.35]))];
// Tripping: the flat hand comes in from the front, strikes the side of the knee and follows through once.
const TR=(()=>{ const k=(f,kn,pole,lean)=>({R:H([0,0,0],f,[0,0,-1],-1,pole),L:ML(BY),low:.34,lean,kn}), a=k([.5,-1,-.1],[.85,.5,.6],[-.5,.1,.9],-1), b=k([.1,-1,-.12],[.08,.05,.2],[-.6,.1,.9],-1.08), c=k([-.55,-1,0],[-.85,.3,.34],[-.7,.1,.8],-1); return [[0,both(BY)],[.22,a],[.28,a],[.4,b],[.54,c],[.8,c],[1,both(BY)]]; })();
const S={
 washout:{a:14,keys:[[0,both(BY)],[.16,both(H([.72,.05,-.16],[.35,-.25,-1],[-.2,-1,0],-1,[-.2,-.8,.8]))],[.24,both(H([.72,.05,-.16],[.35,-.25,-1],[-.2,-1,0],-1,[-.2,-.8,.8]))],[.42,both(H([.12,.93,2.5],[.0,0,1],[0,-1,0],-1,[-.6,-.7,0]))],[.8,both(H([.12,.93,2.5],[.0,0,1],[0,-1,0],-1,[-.6,-.7,0]))],[1,both(BY)]]},
 icing:{a:18,keys:[[0,both(BY)],[.32,pair(H([.76,.42,-.1],[-.3,.28,-1],[-1,0,.2],-.5,[.25,-.8,.7]),H([.6,.24,-.05],[-.35,.1,-1],[-1,0,.2],-.5,[.25,-.8,.7]))],[.82,pair(H([.76,.42,-.1],[-.3,.28,-1],[-1,0,.2],-.5,[.25,-.8,.7]),H([.6,.24,-.05],[-.35,.1,-1],[-1,0,.2],-.5,[.25,-.8,.7]))],[1,both(BY)]]},
 hooking:{a:56,keys:[[0,both(BY)],[.18,RO[0]],[.27,RO[0]],[.45,RO[1]],[.82,RO[1]],[1,both(BY)]]},
 charging:{a:32,keys:[[0,both(BY)],...Array.from({length:25},(_,i)=>[.16+i*.68/24,chg(1.57-i*Math.PI/4)]),[1,both(BY)]],lin:[.16,.84]},
 tripping:{a:62,keys:TR},
 highstick:{a:-14,keys:tap(pair(H([.6,1.2,-.72],[.2,.45,-1],[-1,0,-.2],1,[.7,-1,.3]),FI(.45,1.56,.86,{f:[.25,.35,-1],n:[-1,0,-.2],pole:[-.1,-.3,1]})))},
 offside:{a:16,keys:[[0,both(BY)],[.05,pair(BY,WH)],[.07,pair(BY,WH)],[.2,pair(H([.62,.42,2.3],[.28,-.06,1],[1,-.1,-.25],-1,[-.6,-.8,0]),WH)],[.46,pair(H([.62,.42,2.3],[.28,-.06,1],[1,-.1,-.25],-1,[-.6,-.8,0]),WH)],[.84,pair(H([.62,.42,2.3],[.28,-.06,1],[1,-.1,-.25],-1,[-.6,-.8,0]),BY)],[1,both(BY)]]},
 stopup:{a:12,keys:[[0,both(BY)],[.16,pair(H([.05,2.85,.68],[0,1,0],[1,0,0],-1,[-.4,0,1]),BY)],[.3,pair(H([.05,2.85,.68],[0,1,0],[1,0,0],-1,[-.4,0,1]),WH)],[.84,pair(H([.05,2.85,.68],[0,1,0],[1,0,0],-1,[-.4,0,1]),WH)],[1,both(BY)]]},
 delayed:{a:12,keys:tap(pair(H([.05,2.85,.68],[0,1,0],[1,0,0],-1,[-.4,0,1]),RY))},
 goal:{a:52,keys:tap(pair(H([1.5,-.3,.7],[.85,-.5,.1],[-.2,-.3,-1],-1,[-.5,-.8,.3]),WH),{p0:pair(H([.75,-.1,.6],[.6,-.3,-.2],[0,-.3,-1],0,[-.8,-.5,.5]),WH),t0:.22,t1:.36})},
 handpass:{a:50,keys:tap(pair(H([1.5,.3,.66],[1,.35,0],[-.35,1,0],-1,[-.6,-.8,.2]),BY),{p0:pair(H([-.35,-.8,.72],[-.35,-1,0],[1,-.3,0],-1,[-1,.1,.2]),BY),t0:.2,t1:.42})},
 boarding:{a:22,keys:rep(pair(H([.7,.32,.95],[.25,0,-1],[-1,0,-.2],1,[-.3,-.6,.8]),PALM),pair(H([.88,.32,.2],[.15,0,-1],[-1,0,-.2],1,[-.1,-.6,.9]),PALM),1)},
 bodycheck:{a:14,keys:tap(pair(H([.6,.62,-.12],[-.35,.35,-1],[-1,-.2,.3],-1,[.4,-1,.5]),BY))},
 butt:{a:18,keys:rep(pair(H([.62,.02,.85],[.15,0,-1],[0,-1,0],1,[-.4,-.3,1]),FORE),pair(H([.8,.04,.0],[.1,0,-1],[0,-1,0],1,[-.1,-.4,1]),FORE),1)},
 behind:{a:200,keys:tap(pair(H([-.62,-.42,-.02],[0,.05,-1],[-1,0,0],.2,[-.5,-.5,1]),BY))},
 cross:{a:48,keys:rep(both(FI(.62,.3,.42,{f:[1,.1,-.1],n:[0,-1,0],pole:[-.6,-.6,.8]})),both(FI(1.6,.32,.38,{f:[1,0,-.05],n:[0,-1,0],pole:[-.2,-.8,.8]})),1)},
 delay:{a:46,keys:tap(pair(H([1.8,.5,.35],[1,.05,-.05],[-.1,0,-1],-1,[-.2,-1,.3]),BY),{p0:pair(H([.66,.36,-.1],[-.1,.1,-1],[-1,0,0],-1,[.1,-.6,1]),BY),t0:.24,t1:.46})},
 elbowing:{a:-16,keys:rep(pair(H([.98,.12,-.02],[-.1,.2,-1],[-1,.1,-.2],-.6,[.3,-1,.4]),EL),pair(H([.78,.22,-.22],[-.25,.2,-1],[-1,.1,-.2],-.6,[.3,-1,.4]),EL),2)},
 roughing:{a:8,keys:tap(pair(FI(.08,.95,2.5,{f:[0,0,1],n:[0,-1,0],pole:[-.6,-.7,0]}),BY),{p0:pair(FI(.5,.6,.75,{f:[.2,.5,-.4],n:[-.6,0,-1],pole:[-.6,-.7,.5]}),BY),t0:.2,t1:.33})},
 head:{a:58,keys:tap(pair(H([-.3,1.62,.4],[-.05,.4,-1],[1,.1,-.1],-.6,[.2,.2,1]),BY))},
 holding:{a:-24,keys:tap(pair(H([1.0,.16,.36],[-.05,.35,-1],[-1,0,.1],.55,[.1,-.8,.7]),RW),{p0:pair(H([1.05,-.15,.75],[.2,.3,-1],[-1,0,.1],0,[-.2,-.8,.7]),RW),t0:.22,t1:.36})},
 facemask:{a:34,keys:tap(pair(FI(.88,.18,.2,{f:[.1,1,-.1],n:[-1,.1,0],pole:[-.4,-1,.6]}),BY),{p0:pair(FI(.98,1.25,.16,{f:[0,1,-.1],n:[-1,0,0],pole:[.3,-1,.6]}),BY),t0:.28,t1:.46})},
 interference:{a:14,keys:tap(pair(H([.78,.55,-.12],[-.1,.7,-.75],[-1,0,.1],1,[.1,-1,.6]),H([.62,.52,-.12],[-.1,.7,-.75],[-1,0,.1],1,[.1,-1,.6])))},
 kneeing:{a:34,keys:tap({...K0,kn:[.36,.36,.06],...KB},{p0:{...pair(H([1.0,-.5,.5],[.25,-1,-.1],[-1,-.25,0],-.6,[-.8,.1,.8]),BY),...KB},t0:.26,t1:.38,o:.7})},
 slashing:{a:34,keys:rep(pair(H([.9,1.1,.45],[.5,.5,-.8],[-.8,.2,-.6],-1,[-.4,-.7,.8]),SL),pair(H([1.08,.47,.27],[.3,-.05,-1],[-1,0,-.3],-1,[-.2,-.7,.8]),SL),1)},
 spearing:{a:48,keys:[[0,both(BY)],[.18,pair(SP(.5,-.2),SP(.8,-.12))],[.24,pair(SP(.5,-.2),SP(.8,-.12))],[.38,pair(SP(1.35,-.05),SP(1.7,.02))],[.5,pair(SP(1.35,-.05),SP(1.7,.02))],[.72,both(BY)],[1,both(BY)]]},
 unsport:{a:12,keys:tap(pair(H([.86,.17,.02],[0,1,-.04],[-.4,0,-1],-1,[-.1,-.7,.8]),H([.86,.84,.42],[0,0,-1],[0,-1,0],-1,[-.1,-.1,1])))},
 misconduct:{a:14,keys:tap(both(H([.08,-.6,.68],[.75,-.5,-.35],[-.3,-.2,-1],0,[-.5,-.1,1])))},
 match:{a:14,keys:rep(pair(H([.05,2.3,.6],[0,.15,-1],[0,-1,-.1],-1,[0,.1,1]),BY),pair(H([.05,1.96,.5],[0,.12,-1],[0,-1,-.1],-1,[0,.1,1]),BY),2)},
 penshot:{a:12,keys:tap(pair(H([.2,2.42,-.05],[0,.8,-.6],[1,0,0],1,[.1,.1,1]),H([.02,2.4,-.05],[0,.8,-.6],[1,0,0],1,[.1,.1,1])))}
};
// Offside in two parts, the hand-off, and the referee's names for three of them (the clips differ, not the move).
S.offspot={keys:[[0,both(BY)],[.12,both(BY)],[.3,pair(H([.62,.42,2.3],[.28,-.06,1],[1,-.1,-.25],-1,[-.6,-.8,0]),BY)],[.84,pair(H([.62,.42,2.3],[.28,-.06,1],[1,-.1,-.25],-1,[-.6,-.8,0]),BY)],[1,both(BY)]]};
S.give={keys:[[0,both(BY)],[.18,pair(H([1.62,-.12,.3],[1,-.05,-.1],[0,.2,-1],.35,[-.4,-1,.3]),BY)],[.84,pair(H([1.62,-.12,.3],[1,-.05,-.1],[0,.2,-1],.35,[-.4,-1,.3]),BY)],[1,both(BY)]]};
// The release: out to the side and diagonally down. It is given with the arm closest to center ice, so there is one for each arm (release.js).
S.release={keys:[[0,both(BY)],[.1,pair(H([.8,.22,.32],[.1,-.15,-1],[-.3,-1,0],-1,[-.2,-.8,.7]),BY)],[.13,pair(H([.8,.22,.32],[.1,-.15,-1],[-.3,-1,0],-1,[-.2,-.8,.7]),BY)],[.3,pair(H([.3,.02,2.2],[.12,-.5,.86],[.1,-.86,-.5],-1,[-.6,-.7,0]),BY)],[.8,pair(H([.3,.02,2.2],[.12,-.5,.86],[.1,-.86,-.5],-1,[-.6,-.7,0]),BY)],[1,both(BY)]]}; S.releaseL={keys:S.release.keys.map(([t,p])=>[t,{R:ML(p.L),L:ML(p.R)}])};
S.say={keys:[[0,both(BY)],[1,both(BY)]]}; // no signal: turn to someone and speak
S.armref=S.delayed; S.washref=S.washout; S.stopref=S.stopup;
return S; })();

/* ---------------- hands ---------------- */
const SGH={d:null,on:false};
function sgHandsLoad(){ if(SGH.on) return; SGH.on=true; const dec=(s,C)=>new C(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
  fetch(new URL(/\/src\/app\.html$/.test(location.pathname)?'../signals/hands.json':'signals/hands.json',location.href)).then(r=>r.json()).then(j=>{ const d={}; for(const s of ['m','w']) d[s]={i:dec(j[s].i,Uint16Array),fist:dec(j[s].fist,Int16Array),fistN:dec(j[s].fistN,Int8Array),flat:dec(j[s].flat,Int16Array),flatN:dec(j[s].flatN,Int8Array)}; SGH.d=d; V3.dirty=V3.moving=true; }).catch(()=>{ SGH.on=false; }); }
// Close a hand (g up to 1) or flatten it (down to -1). Side 0 is the left hand.
function sgCurl(e,side,g){ if(!SGH.d||Math.abs(e.sgC[side]-g)<.004) return; e.sgC[side]=g; const D=SGH.d[e.who.g], q=e.sgSkin.geometry.attributes, P=q.position, N=q.normal, B=e.sgBase, a=Math.abs(g), A=g<0?D.flat:D.fist, M=g<0?D.flatN:D.fistN;
  for(let k=0;k<D.i.length;k++){ if((D.i[k]&1)!==side) continue; const v=D.i[k]>>1, j=k*3, x=v*3; P.setXYZ(v,B.p[x]+a*A[j]/32767,B.p[x+1]+a*A[j+1]/32767,B.p[x+2]+a*A[j+2]/32767); N.setXYZ(v,B.n[x]*(1-a)+a*M[j]/127,B.n[x+1]*(1-a)+a*M[j+1]/127,B.n[x+2]*(1-a)+a*M[j+2]/127); }
  P.needsUpdate=N.needsUpdate=true; }
function sgSetup(e){ if(e.sgBase) return; sgHandsLoad(); let skin=null; e.g.traverse(m=>{ if(m.isSkinnedMesh&&m.name==='skin') skin=m; });
  const at=skin.geometry.attributes, c=at.position.count, p=new Float32Array(c*3), n=new Float32Array(c*3); for(let i=0;i<c;i++){ p[i*3]=at.position.getX(i); p[i*3+1]=at.position.getY(i); p[i*3+2]=at.position.getZ(i); n[i*3]=at.normal.getX(i); n[i*3+1]=at.normal.getY(i); n[i*3+2]=at.normal.getZ(i); }
  const T=V3.T; e.sgSkin=skin; e.sgBase={p,n}; e.sgC=[0,0]; skin.geometry.setAttribute('position',new T.BufferAttribute(p.slice(),3)); skin.geometry.setAttribute('normal',new T.BufferAttribute(n.slice(),3)); }

/* ---------------- posing ---------------- */
const sgMix=(a,b,t)=>a+(b-a)*t, sgM3=(a,b,t)=>a.map((v,i)=>sgMix(v,b[i],t)), sgEz=t=>t*t*(3-2*t), sgV=a=>new V3.T.Vector3(...a);
const sgBasis=(f,n)=>{ const F=sgV(f).normalize(), N=sgV(n); N.addScaledVector(F,-N.dot(F)).normalize(); return new V3.T.Matrix4().makeBasis(F,N,F.clone().cross(N)); };
// One arm: shoulder and elbow from where the hand is, the wrist from where fingers and palm point, half the twist in the forearm.
function sgArm(e,i,o){ const T=V3.T, a=e.arms[i], s=a.s, L1=1.05, L2=.9, t=sgV(o.h).sub(a.sh.position), D=Math.min(L1+L2-.01,Math.max(.4,t.length())); t.normalize(); const po=sgV([o.pole[0],o.pole[1],o.pole[2]*s]); po.addScaledVector(t,-po.dot(t)).normalize();
  const ca=Math.max(-1,Math.min(1,(L1*L1+D*D-L2*L2)/(2*L1*D))), sa=Math.sqrt(1-ca*ca), el=t.clone().multiplyScalar(ca*L1).addScaledVector(po,sa*L1), fo=t.clone().multiplyScalar(D).sub(el).normalize(), dn=sgV([0,-1,0]);
  const q1=new T.Quaternion().setFromUnitVectors(dn,el.normalize()), q2=new T.Quaternion().setFromUnitVectors(dn,fo), qh=new T.Quaternion().setFromRotationMatrix(sgBasis(o.f,o.n).multiply(sgBasis([0,-1,0],[-.34,0,-s]).invert()));
  const r=q2.clone().invert().multiply(qh); let an=2*Math.atan2(r.y,r.w); an=((an+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; const Y=k=>new T.Quaternion().setFromAxisAngle(sgV([0,1,0]),k); q2.multiply(Y(an*.6)); q1.multiply(Y(an*.12));
  a.sh.quaternion.copy(q1); a.el.quaternion.copy(q1.clone().invert().multiply(q2)); a.hand.quaternion.copy(q2.clone().invert().multiply(qh)); return o.g; }
function sgLeg(L,low,fx,fz,toe){ const u=L.userData, dy=2.9-low, b=Math.atan2(fz,dy), l=Math.hypot(dy,fz), D=Math.min(2.895,Math.hypot(l,fx)), al=Math.atan2(fx,l), ga=Math.acos(Math.max(-1,Math.min(1,D/2.9))); L.rotation.set(-u.side*b,-u.side*toe,al+ga); u.knee.rotation.z=-2*ga; u.ankle.rotation.set(u.side*b*.7,0,ga-al); }
const sgLerp=(a,b,t)=>({h:sgM3(a.h,b.h,t),f:sgM3(a.f,b.f,t),n:sgM3(a.n,b.n,t),pole:sgM3(a.pole,b.pole,t),g:sgMix(a.g,b.g,t)});
// The whole figure at moment u of a signal; legs and back too unless the official is skating. Returns how closed the hands are.
function sgPose(e,sg,u,body){ const K=sg.keys; let i=0; while(i<K.length-2&&u>K[i+1][0]) i++; const A=K[i], B=K[i+1]; let t=Math.max(0,Math.min(1,(u-A[0])/(B[0]-A[0]))); if(!(sg.lin&&A[0]>=sg.lin[0]-1e-6&&B[0]<=sg.lin[1]+1e-6)) t=sgEz(t); const a=A[1], b=B[1], low=sgMix(a.low||.1,b.low||.1,t), lean=sgMix(a.lean??-.06,b.lean??-.06,t);
  if(body){ e.legs.forEach((L,i)=>sgLeg(L,low,i?.1:-.05,.12,.22)); e.body.position.set(0,.26-low,0); e.body.rotation.x=0; e.up.rotation.set(0,0,lean*.6); e.chest.rotation.set(0,0,lean*.4); e.neck.rotation.set(0,0,-lean*.42); e.head.rotation.set(0,0,-lean*.42); }
  const kn=a.kn||b.kn; if(kn){ e.g.updateMatrixWorld(true); const c=e.chest, dir=v=>{ const o=sgV([0,0,0]).applyQuaternion(e.g.quaternion), w=sgV(v).applyQuaternion(e.g.quaternion); return c.worldToLocal(c.localToWorld(sgV([0,0,0])).add(w)).toArray(); }, S=e.g.scale.x;
    const fix=q=>{ if(!q.kn) return q.R; const w=e.legs[1].userData.knee.localToWorld(sgV([.05,.05,0])); w.add(sgV(q.kn).multiplyScalar(S).applyQuaternion(e.g.quaternion)); return {...q.R,h:c.worldToLocal(w).toArray(),f:dir(q.R.f),n:dir(q.R.n)}; };
    return [sgArm(e,0,sgLerp(a.L,b.L,t)),sgArm(e,1,sgLerp(fix(a),fix(b),t))]; }
  return [sgArm(e,0,sgLerp(a.L,b.L,t)),sgArm(e,1,sgLerp(a.R,b.R,t))]; }

/* ---------------- giving a signal ---------------- */
// SGL: object id -> {k: signal id, t0, loop, head: the way to face (drill angle), w: how far into it}.
export const SGL=new Map(); window.SGL=SGL; // test hook
const SG_SEC=3.17; // one time through a signal
export const sgNow=()=>V3.manual?V3.clock:performance.now()/1000;
// The signal is held at its last position, or repeats with {loop}. sgGive(id,null) brings the arms down.
export function sgGive(id,k,o={}){ const was=SGL.get(id); if(!k){ if(was) was.out=true; } else if(SG_POSE[k]) SGL.set(id,{k,t0:sgNow(),w:was?was.w:0,x:was&&was.q?0:1,q:was&&was.q,...(was&&/delayed|armref/.test(was.k)&&/^stop/.test(k)?{t0:sgNow()-.16*SG_SEC}:{}),...o}); V3.moving=V3.dirty=true; }
export const sgSide=k=>(SG_POSE[k]&&SG_POSE[k].a||0)*Math.PI/180;
export function sgStop(){ for(const s of SGL.values()) s.out=true; V3.moving=V3.dirty=true; }
const sgBones=(e,body)=>[...e.arms.flatMap(a=>[a.sh,a.el,a.hand]),...(body?[e.up,e.chest,e.neck,e.head,...e.legs.flatMap(L=>[L,L.userData.knee,L.userData.ankle])]:[])];
{ const make=V3.official; V3.official=o=>{ const e=make(o); if(!e||!e.real) return e; const pose=e.pose;
    e.pose=(e,a)=>{ const s=SGL.get(e.o.id), bl=!s&&e.fo&&e.fo.off?foBlow(e.fo):0; if(s||bl) sgSetup(e); // bl: the whistle before a puck drop, in a closed left hand
      if(s&&s.head!==undefined){ const h=-e.g.rotation.y; let d=((s.head-h+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; e.g.rotation.y=-(h+d*sgEz(s.w)*(1-Math.min(1,a.mv||0))); }
      const mv=pose(e,a); if(!s){ if(e.sgC){ sgCurl(e,0,bl*.8); sgCurl(e,1,0); } return mv; }
      const now=sgNow(), dt=Math.min(.1,Math.max(0,now-(s.tk??now))); s.tk=now; s.w=Math.max(0,Math.min(1,s.w+(s.out?-dt/.35:dt/.25)));
      if(s.out&&!s.w){ SGL.delete(e.o.id); return true; }
      const body=(a.mv||0)<.25, bs=sgBones(e,body), was=bs.map(b=>b.quaternion.clone()), py=e.body.position.clone(), rx=e.body.rotation.x; let u=(now-s.t0)/SG_SEC; u=s.loop?u%1:Math.min(.78,u);
      const g=sgPose(e,SG_POSE[s.k],u,body), w=sgEz(s.w), hold=!s.loop&&u>=.78;
      if(w<1){ bs.forEach((b,i)=>b.quaternion.copy(was[i].slerp(b.quaternion.clone(),w))); if(body){ e.body.position.lerpVectors(py,e.body.position.clone(),w); e.body.rotation.x=rx*(1-w); } }
      // From one signal straight to the next, the arms go from where they are.
      const arms=bs.slice(0,6); if(s.x<1){ s.x=Math.min(1,s.x+dt/.3); arms.forEach((b,i)=>b.quaternion.copy(s.q[i].clone().slerp(b.quaternion.clone(),sgEz(s.x)))); } if(s.x>=1) s.q=arms.map(b=>b.quaternion.clone());
      sgCurl(e,0,g[0]*w); sgCurl(e,1,g[1]*w); return mv||!(hold&&w===1&&s.x===1); };
    return e; }; }
