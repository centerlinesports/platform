// Cleans a packed drill (the short-key form in drill links and the drill exchange) that came
// from someone else, before the app draws it. The drawing code puts colors, labels and numbers
// straight into SVG, so anything that isn't a plain number, a short label or a #hex color is
// dropped here. Used by share.js (drill links) and exchange.js (the drill exchange), and the
// same text is copied into workers/drill-exchange/worker.js (a test checks the copy matches),
// so the exchange list on GitHub only ever holds drills that pass it.
// BEGIN drillclean
const DC_HEX=/^#[0-9a-fA-F]{3,8}$/;
const dcNum=(v,lo,hi,dflt)=>{ const n=+v; return Number.isFinite(n)?Math.min(hi,Math.max(lo,Math.round(n*100)/100)):dflt; };
const dcStr=(v,max)=>String(v==null?'':v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f<>"'`\\]/g,'').replace(/&/g,'and').slice(0,max);
const dcWord=v=>typeof v==='string'&&/^[a-zA-Z][a-zA-Z0-9]{0,15}$/.test(v)?v:null;
export function cleanPacked(p){
  if(!p||typeof p!=='object'||Array.isArray(p)) return null;
  const d={n:dcStr(p.n,60).trim()||'Drill',m:dcNum(p.m,0,180,0),t:dcStr(p.t,1500),v:dcWord(p.v)||'full',k:p.k===0?0:1};
  if(p.cp&&typeof p.cp==='object'){ const cp={}; let c=0; for(const [k,v] of Object.entries(p.cp)){ const s=+k; if(s>=1&&s<=60&&Number.isInteger(s)&&c<40){ const t=dcStr(v,140).trim(); if(t){ cp[s]=t; c++; } } } if(c) d.cp=cp; }
  if(p.st&&typeof p.st==='object'&&[2,3,4].includes(+p.st.n)) d.st={n:+p.st.n,every:dcNum(p.st.every,1,60,5),names:Array.isArray(p.st.names)?p.st.names.slice(0,4).map(x=>dcStr(x,30)):[]};
  d.o=(Array.isArray(p.o)?p.o:[]).slice(0,150).map(o=>{
    if(!o||typeof o!=='object'||!dcWord(o.type)) return null;
    const q={};
    for(const [k,v] of Object.entries(o)){
      if(!/^[a-zA-Z]{1,16}$/.test(k)) continue;
      if(typeof v==='number'){ if(Number.isFinite(v)) q[k]=Math.round(v*100)/100; }
      else if(typeof v==='boolean') q[k]=v;
      else if(typeof v==='string'){ if(/color|fill|stroke/i.test(k)||v[0]==='#'){ if(DC_HEX.test(v)) q[k]=v; } else q[k]=dcStr(v,60); }
    }
    q.x=dcNum(o.x,-50,300,0); q.y=dcNum(o.y,-50,300,0); return q; }).filter(Boolean);
  // x: the sport's own drill keys (football: fieldSize), short words only; the app checks the values.
  if(p.x&&typeof p.x==='object'&&!Array.isArray(p.x)){ const x={}; let c=0; for(const [k,v] of Object.entries(p.x)) if(c<8&&/^[a-zA-Z]{1,16}$/.test(k)&&dcWord(v)){ x[k]=v; c++; } if(c) d.x=x; }
  const nObj=d.o.length;
  d.l=(Array.isArray(p.l)?p.l:[]).slice(0,250).map(l=>{
    if(!l||typeof l!=='object'||!dcWord(l.k)||!Array.isArray(l.p)) return null;
    const pts=l.p.slice(0,80).filter(a=>Array.isArray(a)&&a.length>=2).map(([x,y])=>[dcNum(x,-50,300,0),dcNum(y,-50,300,0)]);
    if(pts.length<2) return null;
    const q={k:l.k,c:DC_HEX.test(l.c)?l.c:'#111827',s:Math.round(dcNum(l.s,1,60,1)),p:pts};
    if(l.x) q.x=1; if(l.e==='pivot'||l.e==='screen') q.e=l.e;
    if(+l.dl) q.dl=dcNum(l.dl,0,10,0); if(l.sp!=null) q.sp=dcNum(l.sp,.4,2,1); if(l.w!=null) q.w=dcNum(l.w,.2,20,1);
    if(l.a!=null&&Number.isInteger(+l.a)&&+l.a>=0&&+l.a<nObj) q.a=+l.a;
    if(l.sn&&typeof l.sn==='object'){ const sn={}; for(const k of ['0','1']) if(l.sn[k]==='-'||dcWord(l.sn[k])) sn[k]=l.sn[k]; if(Object.keys(sn).length) q.sn=sn; } // 🔊 the line's own sound (sound.js)
    if(l.solid) q.solid=true; if(l.op!=null) q.op=dcNum(l.op,.1,.9,.5);
    return q; }).filter(Boolean);
  return d; }
// END drillclean
