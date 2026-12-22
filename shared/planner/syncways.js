// 🔄 Sync between devices, Settings → Data & sync: the ways to keep plans the same on several
// devices, in two groups so a new coach isn't faced with GitHub tokens.
//   Simple:   🔢 Sync code (automatic, no account), ☁️ iCloud Drive (save the backup file to Files,
//             open it on the other device), 📁 Manual (export a file, AirDrop/email it, import it).
//   Advanced: 🐙 GitHub Gist (automatic, your own GitHub account; sync.js draws it) and
//             🛠 Sync server (point sync codes at your own copy of workers/sync-code).
// Only one automatic way (sync code or GitHub) can be on at a time: both use the one sync state.
import { G } from './g.js';
import { ACT } from './actions.js';
import { APP_NAME } from './constants.js';
import { FILE_VERSION, shareOrDownload } from './files.js';
import { renderDataBox } from './menu.js';
import { SPORT } from 'sport/sport.js';
import { saveNow } from './storage.js';
import { gistSyncHtml, renderSyncBox, syncAgo, syncCodeApi, syncOff, syncSetupCode, syncState, syncVia, syncWipe } from './sync.js';
import { gsNewCode } from '../gist-sync.js';
import { $, clone, esc, toast } from './util.js';

G.syncWays=box=>renderSyncWays(box); // called by renderSyncBox (sync.js)
G.syncTab=null; // 'simple' | 'adv'; first shown: Advanced when GitHub sync is on, else Simple
const SW_TOUCH=()=>matchMedia('(pointer:coarse)').matches;
const swCard=(cls,icon,title,tag,body)=>`<div class="swCard ${cls}"><div class="swHead"><span class="swIcon">${icon}</span><b>${title}</b><span class="swTag">${tag}</span></div>${body}</div>`;

export function renderSyncWays(box){
  const via=syncVia(); if(!G.syncTab) G.syncTab=via==='gist'?'adv':'simple';
  const tab=G.syncTab, on=via?`<p class="swOn">✅ ${via==='code'?'Sync code':'GitHub sync'} is on · last synced <b>${syncAgo((syncState()||{}).last)}</b></p>`:'';
  box.innerHTML=`${on}<div class="swSeg" role="tablist"><button role="tab" data-act="swTab" data-v="simple" class="${tab==='simple'?'on':''}" aria-selected="${tab==='simple'}">🟢 Simple</button><button role="tab" data-act="swTab" data-v="adv" class="${tab==='adv'?'on':''}" aria-selected="${tab==='adv'}">🛠 Advanced</button></div>
  <p class="note swLead">${tab==='simple'?'No accounts or tokens. Pick one.':'For coaches comfortable with GitHub or running their own server.'}</p>
  ${tab==='simple'?simpleHtml(via):advHtml(via)}`;
}

function simpleHtml(via){
  const api=syncCodeApi(), demo=api==='demo', soon=!api&&via!=='code', s=syncState();
  const code=via==='code'?`<p class="note">Type this code on your other iPhone, iPad or Mac: Settings → 💾 Data & sync → <b>Sync code</b> → <b>I have a code</b>. It works in every Center Line planner.</p>
    <div class="swCode" aria-label="Your sync code">${esc(s.code)}</div>${G.syncMsg?`<p class="note"><b style="color:#b91c1c">${esc(G.syncMsg)}</b></p>`:''}
    <div class="row swRow" style="justify-content:flex-start"><button class="btn pri" data-act="syncNow">Sync now</button><button class="btn" data-act="swCopyCode">Copy code</button><button class="btn danger" data-act="swCodeOff">Turn off on this device</button></div>
    <p class="note">Keep the code to yourself: anyone with it can see and change your synced plans.</p>`
   :via==='gist'?`<p class="note">GitHub sync is on (🛠 Advanced). Turn it off there to use a sync code instead.</p>`
   :soon?`<p class="note">One short code will link your devices, with no account. <b>Coming soon:</b> the sync server is being set up. Until then, use iCloud Drive or Manual below, or GitHub in 🛠 Advanced.</p>`
   :`<p class="note">One short code links your devices. Plans, the drill library and templates then stay the same on all of them, by themselves.</p>
    <div class="row swRow" style="justify-content:flex-start"><button class="btn pri" data-act="swCodeStart">Start a sync code</button><button class="btn" data-act="swCodeHave">I have a code</button></div>
    <div id="scExtra"></div><p class="note" id="scMsg" role="status"></p>`;
  const cloudAt=G.settings.cloudSaved;
  return swCard('swCodeCard','🔢','Sync code',soon?'Coming soon':'Automatic · Recommended',code
      +`<p class="note swFine">Locked on this device before it's sent (AES-256), so the sync server only stores scrambled data it can't read.${demo?'<br>🧪 <b>Preview:</b> the sync server isn’t live yet, so a code only works in this browser. You can try Start and Join, but it can’t reach your other devices until the server is live.':''}</p>`)
    +swCard('','☁️','iCloud Drive','Tap to save · Apple devices',`<p class="note">Save one sync file to iCloud Drive, then open it on your other device. Plans already there are kept; only new and changed ones come in.</p>
      <div class="row swRow" style="justify-content:flex-start"><button class="btn pri" data-act="swCloudSave">☁️ Save to iCloud Drive</button><button class="btn" data-act="importPlans">Open from iCloud Drive</button></div>
      <p class="note swFine">${SW_TOUCH()?'Save: tap <b>Save to Files</b> → <b>iCloud Drive</b>, and replace the old file. Open: pick it under <b>Recents</b> or <b>iCloud Drive</b>.':'Save: choose your <b>iCloud Drive</b> folder (in Finder’s sidebar) and replace the old file. Open: pick the same file.'}${cloudAt?` Last saved here: <b>${syncAgo(cloudAt)}</b>.`:''}</p>`)
    +swCard('','📁','Manual','Export & import a file',`<p class="note">Export a file, send it by AirDrop, Messages or email, and import it on the other device. Also your backup.</p>
      <div class="row swRow" style="justify-content:flex-start"><button class="btn" data-act="exportAll">⬆︎ Export all plans</button><button class="btn" data-act="importPlans">⬇︎ Import plans</button></div>`)
    +`<details class="swWhich"><summary>Which one should I use?</summary><table><tr><th></th><th>Automatic</th><th>Account</th></tr>
      <tr><td>🔢 Sync code</td><td>Yes</td><td>None</td></tr><tr><td>☁️ iCloud Drive</td><td>Tap to save</td><td>Apple ID</td></tr>
      <tr><td>📁 Manual</td><td>No</td><td>None</td></tr><tr><td>🐙 GitHub <small>(Advanced)</small></td><td>Yes</td><td>GitHub</td></tr></table></details>`;
}

function advHtml(via){
  let mine=''; try{ mine=localStorage.getItem('centerlineSyncApi')||''; }catch(e){}
  return swCard('','🐙','GitHub Gist','Automatic · your GitHub',via==='code'?'<p class="note">A sync code is on (🟢 Simple). Turn it off there to use GitHub instead.</p>':gistSyncHtml())
    +swCard('','🛠','Sync server','For sync codes',`<p class="note">Sync codes use the Center Line sync server. To keep your data on your own Cloudflare account, deploy a copy of <b>workers/sync-code</b> and put its address here (this device, all planners).</p>
      <label class="fld">Server address<input id="scApi" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://sync-code.example.workers.dev" value="${esc(mine)}"></label>
      <div class="row swRow" style="justify-content:flex-start"><button class="btn" data-act="swApiSave">Save address</button>${mine?'<button class="btn" data-act="swApiReset">Use Center Line’s</button>':''}</div>
      ${via==='code'?'<p class="note">Change it with the sync code turned off.</p><div class="row swRow" style="justify-content:flex-start"><button class="btn danger" data-act="swWipe">Delete my synced data from the server</button></div>':''}`);
}

function swFileBlob(){ // the same file as ⬆︎ Export all plans (files.js exportPlans)
  const data={app:APP_NAME,version:FILE_VERSION,exported:new Date().toISOString(),plans:G.db.plans.map(p=>{ const q=clone(p); delete q.rev; return q; }),
    templates:clone(G.db.templates||[]),library:clone(G.db.library||[]),roster:clone(G.settings.roster||{A:[],B:[]})};
  if(G.settings.lines) data.lines=clone(G.settings.lines);
  return new Blob([JSON.stringify(data,null,1)],{type:'application/json'});
}
const swCodeErr=e=>e.code==='nocode'||e.code==='badcode'?e.message:e.code==='rate'?'The sync server is busy. Try again in a minute.':e.code==='key'?'That code does not match the synced plans.':navigator.onLine===false?'You are offline. Try again when you have a connection.':'Could not turn on the sync code: '+(e.message||e);

Object.assign(ACT,{
  swTab:b=>{ G.syncTab=b.dataset.v; renderSyncBox(); },
  swCodeStart:async b=>{ const msg=$('#scMsg'); b.disabled=true; msg.textContent='Starting…';
    try{ await syncSetupCode(gsNewCode(),true); toast('Sync code is on'); }catch(e){ b.disabled=false; msg.textContent=swCodeErr(e); } },
  swCodeHave:()=>{ $('#scExtra').innerHTML=`<label class="fld">Sync code from your other device<input id="scIn" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" maxlength="24"></label><div class="row swRow" style="justify-content:flex-start"><button class="btn pri" data-act="swCodeJoin">Join</button></div>`; $('#scIn').focus(); },
  swCodeJoin:async b=>{ const msg=$('#scMsg'); b.disabled=true; msg.textContent='Checking the code…';
    try{ await syncSetupCode($('#scIn').value,false); toast('Sync code is on'); }catch(e){ b.disabled=false; msg.textContent=swCodeErr(e); } },
  swCopyCode:async()=>{ const c=(syncState()||{}).code||''; try{ await navigator.clipboard.writeText(c); toast('Code copied'); }catch(e){ toast(c); } },
  swCodeOff:()=>{ if(confirm('Turn off the sync code on this device? Plans here stay as they are, and your other devices keep syncing.')) syncOff(); },
  swWipe:async()=>{ if(!confirm('Delete your synced plans from the sync server? Plans on your devices stay, but they stop syncing until you start a new code.')) return;
    try{ await syncWipe(); toast('Deleted from the sync server'); }catch(e){ toast('Could not delete: '+(e.message||e)); } },
  swApiSave:()=>{ const v=$('#scApi').value.trim(); if(syncVia()==='code'){ toast('Turn the sync code off first'); return; }
    if(v&&!/^https:\/\/[\w.-]+(:\d+)?(\/[\w./-]*)?$/.test(v)){ toast('That should be an https:// address'); return; }
    try{ v?localStorage.setItem('centerlineSyncApi',v.replace(/\/+$/,'')):localStorage.removeItem('centerlineSyncApi'); }catch(e){} renderSyncBox(); toast(v?'Sync server saved':'Using the Center Line sync server'); },
  swApiReset:()=>{ if(syncVia()==='code'){ toast('Turn the sync code off first'); return; } try{ localStorage.removeItem('centerlineSyncApi'); }catch(e){} renderSyncBox(); toast('Using the Center Line sync server'); },
  // ☁️ Save to iCloud Drive: one fixed file name, so each save replaces the last one.
  // iPhone/iPad: the Share sheet (Save to Files). Mac: a Save dialog where the browser has one
  // (Chrome, Edge), otherwise a download (Safari asks where to save if set to).
  swCloudSave:async()=>{ const name=`${SPORT.id}-planner-sync.json`, blob=swFileBlob(); let ok=false;
    if(!SW_TOUCH()&&window.showSaveFilePicker){
      try{ const h=await showSaveFilePicker({suggestedName:name,types:[{description:'Plans file',accept:{'application/json':['.json']}}]}); const w=await h.createWritable(); await w.write(blob); await w.close(); ok=true; }
      catch(e){ if(e&&e.name==='AbortError') return; ok=await shareOrDownload(blob,name,'application/json'); } }
    else ok=await shareOrDownload(blob,name,'application/json');
    if(!ok) return; G.settings.cloudSaved=G.db.lastBackup=Date.now(); G.db.snooze=0; saveNow(); renderDataBox(); renderSyncBox(); toast('Saved. Open it on your other device with “Open from iCloud Drive”.'); },
});

(()=>{ const st=document.createElement('style'); st.id='swCss'; st.textContent=`
.swOn{margin:0 0 8px;font-size:13px;color:#166534;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:6px 9px}
.swSeg{display:flex;background:#e2e8f0;border-radius:10px;padding:3px;gap:3px}
.swSeg button{flex:1 1 0;border:0;background:none;border-radius:8px;height:34px;font-weight:700;font-size:14px;color:#475569}
.swSeg button.on{background:#fff;color:#0f172a;box-shadow:0 1px 3px rgba(15,23,42,.15)}
.swLead{margin:6px 2px 8px}
.swCard{border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin:0 0 10px;background:#fff}
.swCodeCard{border-color:#93c5fd;background:#f8fbff}
.swHead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.swHead b{font-size:15px}
.swIcon{font-size:18px}.swTag{margin-left:auto;font-size:11px;font-weight:700;color:#475569;background:#f1f5f9;border-radius:99px;padding:2px 8px}
.swCodeCard .swTag{color:#1d4ed8;background:#dbeafe}
.swCard .note{margin:6px 0}.swFine{font-size:12px;color:#64748b}
.swRow{justify-content:flex-start;flex-wrap:wrap;gap:6px;margin:6px 0}
.swCode{font:700 22px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.06em;text-align:center;background:#fff;border:2px dashed #93c5fd;border-radius:10px;padding:10px 4px;margin:8px 0;user-select:all;-webkit-user-select:all}
.swWhich{font-size:13px;color:#475569;margin:2px 2px 6px}.swWhich summary{cursor:pointer;font-weight:600}
.swWhich table{border-collapse:collapse;margin-top:6px;width:100%}.swWhich td,.swWhich th{border-bottom:1px solid #e2e8f0;padding:4px 6px;text-align:left;font-size:12px}
@media (max-width:380px){.swCode{font-size:16px;letter-spacing:0}.swTag{margin-left:0}}`; document.head.appendChild(st); })();
