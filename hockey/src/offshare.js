// 🙋 Make-the-call questions in shared links (share.js asks each time whether they go along).
// One of the app's own plays sends only its id: the opened link takes the question, and how the officials show the call,
// from the app itself. A question someone wrote goes as text, and is cleaned here when the link is opened.
import { G } from '../../shared/planner/g.js';
import { CALL_DRILLS } from './offdrills.js';
import { callsOf } from './officials.js';
import { signalById } from './signals.js';

const osSame=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Who is on the ice, so a play's own way of showing the call is only used on that play.
const osCrew=d=>d.objects.map(o=>[o.type,o.team||'',o.role||'',o.num||'',o.tag||''].join()).sort();
const osKeep=c=>({after:+c.after,q:c.q,opts:c.opts,ans:+c.ans,why:c.why,sig:c.sig||'',stop:c.stop?1:0,...(Array.isArray(c.spot)?{spot:c.spot}:{})});
const osText=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f]/g,' ').replace(/'/g,'’').replace(/[<>"`\\]/g,'').slice(0,n);
const osXY=(v,m)=>Math.min(m,Math.max(0,+v||0));
G.hooks.packCalls=d=>{ const cs=callsOf(d); if(!cs.length) return null; const e=CALL_DRILLS.find(e=>osSame(e.drill.calls,d.calls)&&osSame(osCrew(e.drill),osCrew(d))); return e?{id:e.id}:cs.slice(0,8).map(osKeep); };
G.hooks.unpackCalls=(q,d)=>{ if(q&&typeof q.id==='string'){ const e=CALL_DRILLS.find(e=>e.id===q.id); if(!e) return []; const cs=JSON.parse(JSON.stringify(e.drill.calls)); return osSame(osCrew(e.drill),osCrew(d))?cs:cs.map(osKeep); }
  if(!Array.isArray(q)) return []; return q.slice(0,8).filter(c=>c&&typeof c==='object'&&Array.isArray(c.opts)).map(c=>{ const opts=c.opts.slice(0,4).map(o=>osText(o,80)), spot=Array.isArray(c.spot)?c.spot.slice(0,4).filter(Array.isArray).map(p=>[osXY(p[0],200),osXY(p[1],85)]):null;
    return {after:Math.min(60,Math.max(1,Math.round(+c.after)||1)),q:osText(c.q,240),opts,ans:Math.round(+c.ans)||0,why:osText(c.why,400),sig:signalById(c.sig)?c.sig:'',stop:!!c.stop,...(spot&&spot.length?{spot}:{})}; }).filter(c=>c.opts.length>1&&c.opts[c.ans]!=null); };
