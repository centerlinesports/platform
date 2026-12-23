// Sync between devices: this app's side of the shared Gist sync engine (gistsync.js).
// It says what to sync (plans, the drill library, templates), how to apply a merged
// result to the open editor, and draws Settings → Data & sync (sync part). Settings, roster and version
// history stay on each device.
import { G } from './g.js';
import { SYNC } from './constants.js';
import { normLib, normPlan, normTpl } from './data.js';
import { clearHistory, freshIds, resetEditor } from './files.js';
import { createGistSync, gsHash, gsParseSetup } from '../gist-sync.js';
import { renderNotice } from './menu.js';
import { pvAuto } from './parents.js';
import { renderAll } from './render.js';
import { saveNow, store } from './storage.js';
import { $, clone, esc, toast } from './util.js';

// The sync server for sync codes (workers/sync-code/README.md). Empty until Kurt deploys the Worker:
// then put its https://….workers.dev address here. While it is empty, the live site shows the sync
// code as "Coming soon" and previews (any other host) use 'demo', which keeps codes in this browser only.
// Advanced → Sync server can point one device at another copy (localStorage centerlineSyncApi, all planners).
export const SYNC_CODE_API='';
export const syncCodeApi=()=>{ let v=''; try{ v=localStorage.getItem('centerlineSyncApi')||''; }catch(e){}
  return v||SYNC_CODE_API||(location.hostname==='centerlinesports.app'?'':'demo'); };

const syncStrip=p=>{ const q=clone(p); delete q.rev; return q; };
const syncHash=p=>gsHash(normPlan(syncStrip(p))); // as the engine hashes it
// A pack can sync a list of its own (hockey's offprog.js): col as in the list below, get() the list, set(list) keeps the merged one.
const syncMore=[], syncCols=[
    {kind:'p',name:'plans',time:p=>+p.updated||0,norm:normPlan,conflict:loser=>{ const c=freshIds(clone(loser)); c.name=(c.name||'Practice')+' (other device)'; return c; }},
    {kind:'l',name:'library',time:x=>Math.max(+x.saved||0,+x.lastUsed||0),norm:normLib},
    {kind:'t',name:'templates',time:x=>+x.saved||0,norm:normTpl}];
export function syncAdd(col,get,set){ syncCols.push(col); syncMore.push({name:col.name,get,set}); }
export const sync=createGistSync({
  ...SYNC,
  collections:syncCols,
  local:()=>({plans:G.db.plans,library:G.db.library,templates:G.db.templates,...Object.fromEntries(syncMore.map(m=>[m.name,m.get()]))}),
  clean:syncStrip,
  // Never sync a page whose saved plans didn't load (storage.js store.down).
  ready:async()=>{ if(store.down||G.drag||G.drawing) return false; await saveNow(); return true; },
  joinDrop:d=>({...d,plans:d.plans.filter(p=>!(p.sample&&p.sample===p.updated))}), // a new device: drop its untouched sample plan
  apply:syncApply,
  status:m=>{ G.syncMsg=m; renderNotice(); },
  done:({conflicts,changedLocal,quiet})=>{
    setTimeout(pvAuto,1500); // 👪 team page (parents.js)
    if(conflicts.length) toast(`${conflicts.length===1?'A plan was':conflicts.length+' plans were'} changed on two devices. Both versions were kept.`);
    else if(!quiet) toast(changedLocal?'Synced: updated from your other devices':'Synced'); },
  toast,
  render:()=>renderSyncBox(),
  codeApi:syncCodeApi,
});
G.syncMsg='';
export const syncState=sync.state, syncOn=sync.on;
export const syncNow=q=>sync.now(q), scheduleSync=ms=>sync.schedule(ms), syncOff=()=>sync.off(), setupLink=()=>sync.link(), bootSync=()=>sync.boot();
export const syncSetup=(t,k)=>sync.setup(t,k), syncSetToken=t=>sync.setToken(t);
export const syncVia=()=>sync.via(), syncSetupCode=(c,fresh)=>sync.setupCode(c,fresh), syncWipe=()=>sync.wipe();
export async function syncUseLink(text){ const v=gsParseSetup(text); if(!v){ const e=new Error('That is not a setup link. Copy it again on your other device (Settings → Data & sync → Copy setup link).'); e.code='link'; throw e; } return sync.setup(v.t,v.k); }

function syncApply(d,{joined}){
  for(const m of syncMore) m.set(d[m.name]||[]);
  const curId=G.plan&&G.plan.id, did=G.drill&&G.drill.id, curBefore=G.plan&&syncHash(G.plan);
  const old=new Map(G.db.plans.map(p=>[p.id,p]));
  const plans=d.plans.map(p=>{ const o=old.get(p.id); if(o&&syncHash(o)===gsHash(p)) return o; const n=normPlan(clone(p)); if(o&&o.rev) n.rev=o.rev; return n; });
  if(!plans.length) return;
  G.db.plans=plans; G.db.library=d.library.map(x=>normLib(clone(x))).filter(Boolean); G.db.templates=d.templates.map(x=>normTpl(clone(x))).filter(Boolean);
  const np=G.db.plans.find(p=>p.id===curId);
  if(!np&&!old.has(curId)); // a plan that is never saved (hockey's mixed game): leave it open
  else if(!np){ G.plan=G.db.plans[0]; G.drill=G.plan.drills[0]; clearHistory(); resetEditor(); if(!joined) toast('The plan you had open was deleted on another device'); }
  else if(np!==G.plan||syncHash(np)!==curBefore){ G.plan=np; G.drill=np.drills.find(x=>x.id===did)||np.drills[0]; clearHistory(); resetEditor(); }
  saveNow(); renderAll();
}

/* ---- Settings → Data & sync: sync (the Simple/Advanced chooser is syncways.js; the GitHub part is here) ---- */
export const syncAgo=t=>{ if(!t) return 'never'; const s=Math.round((Date.now()-t)/1000); return s<60?'just now':s<3600?Math.round(s/60)+' min ago':s<86400?Math.round(s/3600)+' h ago':new Date(t).toLocaleDateString(); };
// syncways.js sets G.syncWays (it can't be imported here: it imports actions.js, which imports this file).
export function renderSyncBox(){ const box=$('#syncBox'); if(box&&G.syncWays) G.syncWays(box); }
export function gistSyncHtml(){
  const s=syncState();
  if(!syncOn()){ return `<p class="note" style="margin-top:0">Keep plans, the drill library and templates the same on your iPhone, iPad and Mac. They are stored, encrypted, in a secret gist on your own free GitHub account. Settings and the roster stay on each device.</p>
    <h4 class="syh">Already syncing on another device?</h4>
    <p class="note">On that device tap <b>Copy setup link</b> (Settings → 💾 Data & sync), send it to yourself (Notes, Messages, AirDrop), copy it here and paste it below. On iPhone and iPad this is the way to set up the Home Screen app, because it doesn't open links.</p>
    <label class="fld">Setup link<input id="syLink" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://…#sync=…"></label>
    <div class="row" style="justify-content:flex-start"><button class="btn pri" data-act="syncUseLink">Use setup link</button></div>
    <h4 class="syh">First device</h4>
    <ol class="note"><li>On GitHub, create a token: Settings → Developer settings → Fine-grained tokens → <b>Generate new token</b>, with <b>Account permissions → Gists: Read and write</b> (nothing else). A classic token with only the <b>gist</b> scope works too.</li><li>Paste it below and tap <b>Turn on sync</b>.</li></ol>
    <label class="fld">GitHub token<input id="syTok" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></label>
    <label class="fld" id="syKeyRow" hidden>Sync key (from your other device)<input id="syKey" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    <div class="row" style="justify-content:flex-start"><button class="btn pri" data-act="syncOn">Turn on sync</button></div><p class="note" id="syMsg" role="status"></p>`; }
  return `<p class="note" style="margin-top:0">✅ GitHub sync is on. Last synced <b>${syncAgo(s.last)}</b>.${G.syncMsg?`<br><b style="color:#b91c1c">${esc(G.syncMsg)}</b>`:''}</p>
   <div class="row" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn pri" data-act="syncNow">Sync now</button><button class="btn" data-act="syncLink">Copy setup link</button><button class="btn" data-act="syncKey">Show sync key</button><button class="btn" data-act="syncToken">Change token</button><button class="btn danger" data-act="syncOff">Turn off on this device</button></div>
   <p class="note">To add a device, tap <b>Copy setup link</b>, send it to yourself (AirDrop, Notes, Messages), then open the app on the other device and paste it in Settings → 💾 Data & sync → <b>Setup link</b>. The link holds your token and sync key, so keep it to yourself. Plans sync when the app opens, a few seconds after a change, when you leave the app, and every 2 minutes while it's open.</p><div id="syExtra"></div>`;
}
