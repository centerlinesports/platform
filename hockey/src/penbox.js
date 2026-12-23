// 🦓 Hockey Officiating: the penalty box, worked out second by second. The penalty clock trainer (penclock.js) draws what this
// says, and the tests check every answer against it. No page, no drawing: events in, who sits and who skates out.
//
// Rules 402 to 409 of the 2025-29 USA Hockey rulebook, for 20-minute periods (a minor is 2:00, a major 5:00).
//   At one stoppage, equal numbers of minors (and of majors) cancel out and never reach the scoreboard: 402(f), 403(c).
//   A player's own penalties run one after the other, a major before a minor: 401, 402(e).
//   Two run at a time. A third waits for the first to end, with a substitute on the ice: 408(a).
//   With three in the box, nobody comes back before a whistle unless the team is owed a skater: 408(b).
//   A goal ends the minor with the least time left, if the team scored on had fewer skaters: 402(c), 409(b).
//
// Events, in order; t is the time left on the game clock:
//   {t:'15:00', p:[['A8',2],['B5',2,2]]}   a whistle, and what is called at it. Side, number, then minutes: 2, 5, 'M' (ten-minute
//                                          misconduct) or 'G' (out of the game). A * after the number: this one cancels first.
//   {t, sig:[['A14',2]]}                   the arm is up; play goes on
//   {t, goal:'B'}  {t, shot:'B'}           a goal, a goal on a penalty shot
//   {t, w:1}  {t, now:1}                   a whistle; just a moment to stop at
export const pbSec=t=>{ const [m,s]=String(t).split(':'); return m*60+ +s; };
export const pbClock=s=>{ s=Math.max(0,Math.round(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
const pbNew=()=>({A:{run:[],off:[],wait:[],ice:5},B:{run:[],off:[],wait:[],ice:5},sig:[],log:[]});
const pbShort=s=>Math.min(2,s.run.length); // how many skaters a team is down
export const pbSkaters=s=>5-pbShort(s);
const pbMinor=x=>x.len===2, pbMajor=x=>x.len===5;

// Everybody whose time is up leaves at a whistle.
function pbStop(S){ for(const k of 'AB'){ const s=S[k]; s.wait=[]; s.off=s.off.filter(o=>o.left>0||o.after); s.ice=pbSkaters(s); } }
function pbCall(S,list){
  const ps=list.map(([who,...what])=>({side:who[0],no:who.slice(1).replace('*',''),first:who.endsWith('*'),pens:what.filter(n=>n>0).map(len=>({len,left:len*60})),mis:what.includes('M'),gone:what.includes('G')}));
  for(const is of [pbMajor,pbMinor]){ const of=k=>ps.filter(p=>p.side===k).sort((a,b)=>b.first-a.first).flatMap(p=>p.pens.filter(is)), a=of('A'), b=of('B'); for(let i=0;i<Math.min(a.length,b.length);i++) a[i].even=b[i].even=true; }
  for(const p of ps){ const s=S[p.side], q=p.pens.filter(x=>!x.even).sort((a,b)=>b.len-a.len), own=p.pens.filter(x=>x.even).reduce((n,x)=>n+x.len,0)+(p.mis?10:0);
    // Somebody else sits for a goalkeeper, a bench minor or a player who is out; an extra player sits when the one penalized has more to serve after it.
    const run=q.length&&{no:p.no,q,sub:!/^\d/.test(p.no)||p.gone?'sub':own?'extra':''}; if(run) s.run.push(run);
    if(own&&!p.gone) s.off.push({no:p.no,left:own*60,after:run||null}); }
  pbStop(S); }
const pbEnd=(s,r)=>{ s.run=s.run.filter(x=>x!==r); s.off.forEach(o=>{ if(o.after===r) o.after=null; }); };
function pbGoal(S,by){ const k=by==='A'?'B':'A', s=S[k], out={goal:by,end:null,tie:false,wiped:null};
  if(pbSkaters(s)<pbSkaters(S[by])){ const c=s.run.slice(0,2).filter(r=>pbMinor(r.q[0])).sort((a,b)=>a.q[0].left-b.q[0].left);
    if(c.length){ const r=c[0]; out.end=r.no; out.tie=!!c[1]&&c[1].q[0].left===r.q[0].left; r.q.shift(); if(!r.q.length) pbEnd(s,r); } }
  let sig=S.sig.map(p=>[...p]); S.sig=[];
  if(!out.end){ const p=sig.find(p=>p[0][0]===k&&p.includes(2)); if(p){ p.splice(p.indexOf(2),1); out.wiped=p[0].slice(1); sig=sig.filter(p=>p.length>1); } }
  if(sig.length) pbCall(S,sig); S.log.push(out); pbStop(S); }
function pbTick(S){ for(const k of 'AB'){ const s=S[k]; s.off.forEach(o=>{ if(!o.after&&o.left>0) o.left--; });
  for(const r of s.run.slice(0,2)){ if(--r.q[0].left>0) continue; r.q.shift(); if(!r.q.length){ pbEnd(s,r); s.wait.push(r); } }
  while(s.ice<pbSkaters(s)&&s.wait.length){ s.wait.shift(); s.ice++; } if(!s.wait.length) s.ice=pbSkaters(s); } }
// Where things stand with the first n events behind us and the clock at t (seconds left).
export function pbAt(ev,n,t){ let S=pbNew(), at=pbSec(ev[0].t), was=null; // was: before the last call, for one more call at the same stoppage
  const to=x=>{ while(at>x){ pbTick(S); at--; } };
  for(const e of ev.slice(0,n)){ to(pbSec(e.t)); const same=was&&e.p&&was.t===e.t; if(e.p){ was=same?{...was,p:[...was.p,...e.p]}:{t:e.t,S:structuredClone(S),p:e.p}; if(same) S=structuredClone(was.S); pbCall(S,was.p); continue; } was=null; if(e.goal) pbGoal(S,e.goal); else if(e.shot||e.w) pbStop(S); else if(e.sig) S.sig.push(...e.sig); }
  to(t); return S; }
// The chairs of one team: everybody in its box, first the scoreboard's own two, then those waiting for a clock, then the rest.
export const pbBox=s=>[...s.run.map((r,i)=>({no:r.no,sub:r.sub,st:i<2?'on':'stack',left:r.q[0].left,len:r.q[0].len,more:r.q.slice(1).map(x=>x.len)})),
  ...s.wait.map(r=>({no:r.no,sub:r.sub,st:'done',left:0,len:2,more:[]})),...s.off.map(o=>({no:o.no,sub:'',st:o.left>0?'off':'done',left:o.left,len:0,more:[]}))];
