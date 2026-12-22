// Plan and drill shapes: sample plan, new drills, normalising old data.
import { G } from './g.js';
import { SSTORE } from './constants.js';
import { DEF_SETTINGS, KIND, OBJ_NAMES, SPORT, VIEWS } from 'sport/sport.js';
import { clone, toast, today, uid } from './util.js';

/* ================= data ================= */
// Surface sizes. A pack whose surface can change size (hockey: Settings → Look → Rink size, NHL
// or International) sets G.surf={key(), fit(d), base(d)}; d.surf then names the size a drill's
// x/y are drawn for (missing = the pack's standard size). surfFit moves a drill onto the size
// picked now (the core calls it before drawing a drill), surfTag marks a drill just made in the
// size picked now (AI drills), and surfBase gives a copy in the standard size for drills that
// leave the app (links, the exchange, parent pages). Packs without G.surf skip all three.
export const surfFit=d=>{ if(G.surf&&d) G.surf.fit(d); return d; };
export const surfTag=d=>{ if(G.surf&&d){ const k=G.surf.key(); if(k) d.surf=k; else delete d.surf; } return d; };
export const surfBase=d=>G.surf&&d?G.surf.base(d):d;
export function newDrill(name='New drill'){ return {id:uid(),name,minutes:10,notes:'',view:'full',nets:true,captions:{},stations:{n:0,every:5,names:[],coaches:[],focus:[]},objects:[],lines:[]}; }
// A new empty drill or play the coach starts from scratch (＋ Drill, a blank ＋ Play, the tour):
// the sport pack may set it up through G.initBlank (football: the field size in Settings).
export function blankDrill(name){ const d=newDrill(name); if(G.initBlank) G.initBlank(d); return d; }
// SPORT.drillKeys: extra drill keys a sport pack keeps on its drills (football: fieldSize), each
// with the values it may have. drillExtra reads them (null when unset, so undo can clear them);
// setDrillExtra writes them back, dropping unknown values.
export const DRILL_KEYS=SPORT.drillKeys||{};
export function drillExtra(d){ const o={}; for(const k in DRILL_KEYS) o[k]=d&&d[k]!=null?d[k]:null; return o; }
export function setDrillExtra(d,x){ for(const k in DRILL_KEYS){ const v=x?x[k]:null; if(v!=null&&DRILL_KEYS[k].includes(v)) d[k]=v; else delete d[k]; } return d; }
export function newPlan(name='New practice'){ return {id:uid(),name,date:today(),updated:Date.now(),drills:[newDrill('Drill 1')]}; }
export function normDrill(d){ d=d||{}; d.id=d.id||uid(); d.name=d.name||'Drill'; d.minutes=+d.minutes||0; d.notes=d.notes||''; if(!VIEWS[d.view]) d.view='full'; if(d.nets===undefined) d.nets=true; const cp={}; if(d.captions&&typeof d.captions==='object') for(const [k,v] of Object.entries(d.captions)) if(+k>=1&&String(v||'').trim()) cp[+k]=String(v).slice(0,140); d.captions=cp; const st=d.stations||{}; d.stations={n:[0,2,3,4].includes(+st.n)?+st.n:0,every:Math.min(60,Math.max(1,+st.every||5)),names:Array.isArray(st.names)?st.names.map(x=>String(x||'').slice(0,30)):[],coaches:Array.isArray(st.coaches)?st.coaches.map(x=>String(x||'').slice(0,30)):[],focus:Array.isArray(st.focus)?st.focus.map(x=>String(x||'').slice(0,80)):[]}; if(d.libId&&typeof d.libId!=='string') delete d.libId;
  if(d.video!=null&&!(typeof d.video==='string'&&/^https:\/\/\S+$/i.test(d.video))) delete d.video; if(d.useLines!=null){ const u={}; if(d.useLines&&typeof d.useLines==='object') for(const [k,v] of Object.entries(d.useLines)) if(+v>=1&&+v<=9) u[k]=+v; if(Object.keys(u).length) d.useLines=u; else delete d.useLines; }
  d.objects=(d.objects||[]).filter(o=>o&&typeof o==='object').map(o=>oldObj({...o,id:o.id||uid(),x:+o.x||0,y:+o.y||0}));
  // A line keeps every key it came with (a newer app's extras ride along untouched), then the known
  // keys are checked. snd: the 🔊 sound a coach picked for this line by hand (sound.js, 🟣 Pro).
  d.lines=(d.lines||[]).filter(l=>l&&Array.isArray(l.points)&&l.points.length>=2).map(l=>{ const {sn,...rest}=l; const snd=lineSnd(l.snd||sn);
    const q={...rest,id:l.id||uid(),kind:l.kind,color:l.color||'#111827',step:Math.max(1,+l.step||1),stop:!!l.stop,end:['pivot','screen'].includes(l.end)?l.end:'',actor:l.actor||null,width:+l.width||1,delay:Math.min(10,Math.max(0,+l.delay||0)),speed:Math.min(2,Math.max(.4,+l.speed||1)),points:l.points.map(q=>({x:+q.x||0,y:+q.y||0}))};
    if(q.solid) q.solid=true; else delete q.solid; if(+q.op) q.op=Math.min(.9,Math.max(.1,+q.op)); else delete q.op; if(snd) q.snd=snd; else delete q.snd;
    return oldLine(q); });
  return d; }
// ---- Old plans keep working ----
// Plans live for years (on devices, in export files, in links texted to parents), so a plan made by
// any older (or newer) version must always open. Adding a feature is safe: missing keys get
// defaults above. Removing or renaming one is where plans break, so it goes through here:
//  · SPORT.renamed = {kinds:{old:'new'}, objects:{old:'new'}}: a pack that renames a line kind
//    or an object type lists the old name, and old plans move to the new one.
//  · A line kind the app doesn't know (removed, from a newer app, or from another sport's file)
//    draws as the sport's plain line, 'skate', and keeps its old kind in l.was.
//  · An object type the app doesn't know becomes a Text label with its old name, keeping the old
//    type in o.was. Nothing is dropped, so the drill still shows where everything was.
//  · If the app knows the kind or type again (it came back, or the plan went home to the app it
//    came from), l.was / o.was put it back.
// shared/planner/tests/old-plans.mjs imports frozen plan files from every sport and checks all of this.
const RENAMED=SPORT.renamed||{};
const oldName=(map,v)=>{ for(let i=0;i<5&&map&&map[v]!=null&&map[v]!==v;i++) v=map[v]; return v; };
function oldLine(l){ if(l.was&&KIND[oldName(RENAMED.kinds,l.was)]){ l.kind=oldName(RENAMED.kinds,l.was); delete l.was; }
  const k=oldName(RENAMED.kinds,l.kind); if(KIND[k]){ l.kind=k; return l; }
  if(l.kind!=null&&!l.was) l.was=String(l.kind).slice(0,24); l.kind='skate'; return l; }
function oldObj(o){ if(o.was&&OBJ_NAMES[oldName(RENAMED.objects,o.was)]){ o.type=oldName(RENAMED.objects,o.was); if(o.wasText){ delete o.text; delete o.wasText; } delete o.was; }
  const t=oldName(RENAMED.objects,o.type); if(OBJ_NAMES[t]){ o.type=t; return o; }
  if(!o.was) o.was=String(o.type||'item').slice(0,24);
  if(!o.text){ o.text=(o.label||o.name||o.was).toString().replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase()).slice(0,40); o.wasText=1; }
  o.type='text'; return o; }
function lineSnd(v){ if(!v||typeof v!=='object') return null; const o={}; for(const k of ['0','1']){ const x=v[k]; if(x==='-'||(typeof x==='string'&&/^@?[a-zA-Z][a-zA-Z0-9]{0,23}$/.test(x))) o[k]=x; } return Object.keys(o).length?o:null; }
export function normLib(x){ if(!x||!x.drill) return null; return {id:x.id||uid(),tags:Array.isArray(x.tags)?x.tags.map(String).filter(Boolean):[],saved:+x.saved||Date.now(),lastUsed:+x.lastUsed||0,uses:+x.uses||0,...(+x.up?{up:+x.up}:{}),...(+x.down?{down:+x.down}:{}),...(+x.rated?{rated:+x.rated}:{}),drill:normDrill(x.drill)}; }
export function normTpl(x){ if(!x||!Array.isArray(x.drills)) return null; return {id:x.id||uid(),name:String(x.name||'Template'),saved:+x.saved||Date.now(),drills:x.drills.map(normDrill)}; }
export function normPlan(p){ p=p||{}; p.id=p.id||uid(); p.name=p.name||'Practice'; p.date=p.date==null?today():String(p.date); p.startTime=/^\d{1,2}:\d{2}$/.test(p.startTime||'')?p.startTime:''; p.ranAt=+p.ranAt||0; p.absent=Array.isArray(p.absent)?p.absent.map(String):[]; p.groups=Array.isArray(p.groups)?p.groups.filter(Array.isArray).map(g=>g.map(String)):[]; p.updated=p.updated||Date.now(); if(p.review){ p.review=normReview(p.review); if(!p.review) delete p.review; } p.drills=(p.drills||[]).map(normDrill); if(!p.drills.length) p.drills=[newDrill('Drill 1')]; return p; }
// 📝 Practice review (review.js): {at, edited, overall great|ok|rough|'', drills:{[drillId]:{r up|down|'', lvl easy|hard|''}}, note, next}.
export function normReview(r){ if(!r||typeof r!=='object') return null; const dr={};
  if(r.drills&&typeof r.drills==='object') for(const [k,v] of Object.entries(r.drills)){ if(!v||typeof v!=='object') continue; const x={r:['up','down'].includes(v.r)?v.r:'',lvl:['easy','hard'].includes(v.lvl)?v.lvl:''}; if(x.r||x.lvl) dr[String(k).slice(0,40)]=x; }
  return {at:+r.at||0,edited:+r.edited||0,overall:['great','ok','rough'].includes(r.overall)?r.overall:'',drills:dr,note:String(r.note||'').slice(0,600),next:String(r.next||'').slice(0,200)}; }
export function loadSettings(){ try{ const s=JSON.parse(localStorage.getItem(SSTORE)); if(s) return {...clone(DEF_SETTINGS),...s,roster:{A:[],B:[],...(s.roster||{})},teams:{A:{...DEF_SETTINGS.teams.A,...(s.teams&&s.teams.A)},B:{...DEF_SETTINGS.teams.B,...(s.teams&&s.teams.B)}}}; }catch(e){} return clone(DEF_SETTINGS); }
export function saveSettings(){ try{ localStorage.setItem(SSTORE,JSON.stringify(G.settings)); return true; }catch(e){ toast('Could not save settings — storage may be full'); return false; } }
