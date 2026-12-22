// Gist sync engine for the Center Line Sports apps.
//
// Keeps an app's records (plans, drills, rounds...) the same on every device
// through one secret GitHub Gist in the user's own account. Each device keeps
// its own local copy and works offline; a sync pulls the gist, merges it with
// the local records item by item, and pushes the result if anything changed.
// The gist only ever holds ciphertext: AES-GCM under a random 256-bit "sync
// key" that stays on the user's devices (and in the setup link they send to
// themselves). The token and sync state live in this device's localStorage.
//
// This file is the one copy to edit. The practice planners (hockey, soccer)
// import it straight from here through shared/planner/sync.js and their builds
// inline it. golf/gistsync.js must be a byte-for-byte copy (node golf/build.mjs
// writes it; its --check fails otherwise). It has no imports and every top-level
// name starts with gs/GS, so it fits in one shared script scope.
//
// Two ways to store the encrypted file, chosen when sync is turned on (state.via):
//   GitHub Gist (Advanced): a secret gist in the coach's own GitHub account, with their token.
//   Sync code   (Simple):   a short code typed on each device; the file sits on the Center Line
//                           sync server (workers/sync-code, a Cloudflare Worker) under a box id
//                           derived from the code. No account. Same encryption, same merge.
//
// Usage: const sync = createGistSync({ ...see GS_DOC below... }); sync.boot();

const GS_API='https://api.github.com';
const GS_TOMB_DAYS=180;
/* GS_DOC: createGistSync(cfg)
   cfg.key        localStorage key for this app's sync state
   cfg.file       gist file name, one per app (e.g. hockey-planner-sync.json)
   cfg.desc       gist description shown on GitHub
   cfg.app        app id written into the file
   cfg.collections [{kind:'p', name:'plans', time:x=>ms, norm:x=>x|null (fills defaults, must be idempotent), conflict?:loser=>copy}]
   cfg.local()    current local data, {plans:[...], ...} (one array per collection)
   cfg.clean(x)   optional: drop device-only fields from an item (gets a copy; it is hashed and uploaded)
   cfg.ready()    optional async: save pending edits; return false to try again in a moment
   cfg.apply(data,{joined}) replace the local collections with the merged ones
   cfg.joinDrop(data) optional: on a device that joins existing sync, drop throwaway items (untouched sample)
   cfg.status(msg) show a lasting problem ('' clears it)
   cfg.done({conflicts,changedLocal,quiet}) after a good sync (toasts)
   cfg.render()   redraw the Sync settings box
   cfg.codeApi()  optional: the sync server's address for sync codes ('demo' = this browser only, for previews) */

/* ---- bytes, hashing, encryption ---- */
export const gsB64={ enc:u8=>{ let s=''; for(let i=0;i<u8.length;i+=0x8000) s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000)); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); },
  dec:t=>{ const s=atob(String(t).replace(/-/g,'+').replace(/_/g,'/')); const u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return u; } };
async function gsPipe(u8,stream){ return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer()); }
// Canonical JSON (sorted keys, no "rev") so the same content always hashes the same.
function gsCanon(v){ if(Array.isArray(v)) return '['+v.map(gsCanon).join(',')+']'; if(v&&typeof v==='object') return '{'+Object.keys(v).filter(k=>k!=='rev'&&v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+gsCanon(v[k])).join(',')+'}'; return JSON.stringify(v===undefined?null:v); }
export function gsHash(v){ const s=gsCanon(v); let h=0x811c9dc5; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,0x01000193); } return (h>>>0).toString(36)+'.'+s.length.toString(36); }
function gsErr(code,msg){ const e=new Error(msg||code); e.code=code; return e; }
async function gsAes(k){ return crypto.subtle.importKey('raw',gsB64.dec(k),'AES-GCM',false,['encrypt','decrypt']); }
export function gsNewKey(){ return gsB64.enc(crypto.getRandomValues(new Uint8Array(32))); }
export async function gsSeal(obj,k,app){
  let bytes=new TextEncoder().encode(JSON.stringify(obj)), z=0;
  if(window.CompressionStream){ bytes=await gsPipe(bytes,new CompressionStream('deflate-raw')); z=1; }
  const iv=crypto.getRandomValues(new Uint8Array(12)), ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await gsAes(k),bytes);
  return JSON.stringify({app,format:1,z,iv:gsB64.enc(iv),data:gsB64.enc(new Uint8Array(ct))});
}
export async function gsUnseal(text,k){
  let f; try{ f=JSON.parse(text); }catch(e){ throw gsErr('format'); } if(!f||f.format!==1||!f.data) throw gsErr('format');
  let bytes;
  try{ bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:gsB64.dec(f.iv)},await gsAes(k),gsB64.dec(f.data))); }
  catch(e){ throw gsErr('key'); }
  if(f.z){ if(!window.DecompressionStream) throw gsErr('old','This browser is too old to read synced data'); bytes=await gsPipe(bytes,new DecompressionStream('deflate-raw')); }
  return JSON.parse(new TextDecoder().decode(bytes));
}

/* ---- setup link: carries the token and sync key to another device ---- */
export function gsSetupCode(token,k){ return gsB64.enc(new TextEncoder().encode(JSON.stringify({t:token,k}))); }
// Accepts a whole setup link or just the code after #sync=. Returns {t,k} or null.
export function gsParseSetup(text){
  const s=String(text||'').trim(), m=s.match(/#sync=([\w-]+)/), code=m?m[1]:/^[\w-]{20,}$/.test(s)?s:'';
  if(!code) return null;
  try{ const v=JSON.parse(new TextDecoder().decode(gsB64.dec(code))); return v&&v.t&&v.k?v:null; }catch(e){ return null; }
}

/* ---- sync code: a short code instead of a GitHub account ---- */
// The code (16 letters and digits, 80 random bits) never leaves the device. PBKDF2 stretches it into
// two unrelated 256-bit values: the AES-GCM key (state.k, the same kind of key the gist uses) and a
// secret that, hashed with the app id, names this app's box on the sync server. So one code works in
// every planner, and the server only ever sees a box id and ciphertext: it can't read the plans or
// work the code out. A small "marker" box (app '*') proves a code was really started, so a typo
// on a joining device says "no plans for that code" instead of quietly starting a new, empty sync.
const GS_ABC='0123456789ABCDEFGHJKMNPQRSTVWXYZ', GS_PBKDF2=210000; // Crockford base32: no I, L, O or U
const gsFmtCode=c=>c.match(/.{4}/g).join('-');
export function gsNewCode(){ const b=crypto.getRandomValues(new Uint8Array(16)); let c=''; for(const x of b) c+=GS_ABC[x&31]; return gsFmtCode(c); }
// Forgiving about case, spaces, dashes and look-alikes (O→0, I/L→1). Returns 16 characters or ''.
export function gsNormCode(t){ const c=String(t||'').toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,''); return /^[0-9A-HJKMNP-TV-Z]{16}$/.test(c)?c:''; }
export async function gsCodeKeys(code,app){
  const c=gsNormCode(code); if(!c) throw gsErr('badcode','That code should be 16 letters and numbers');
  const te=new TextEncoder(), pw=await crypto.subtle.importKey('raw',te.encode(c),'PBKDF2',false,['deriveBits']);
  const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode('centerline-sync-code-v1'),iterations:GS_PBKDF2},pw,512));
  const boxOf=async a=>gsB64.enc(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array([...bits.subarray(32),...te.encode('|'+a)]))));
  return {code:gsFmtCode(c),k:gsB64.enc(bits.subarray(0,32)),box:await boxOf(app),mark:await boxOf('*')};
}
// Stand-in for the Worker until it is deployed (codeApi 'demo'): boxes live in this browser's localStorage.
function gsDemoBox(box,opt){
  const k='centerlineSyncDemo.'+box, h=opt.headers||{}, m=opt.method||'GET'; let cur=null; try{ cur=JSON.parse(localStorage.getItem(k)); }catch(e){}
  const res=(st,body,et)=>new Response(body,{status:st,headers:et?{ETag:et}:{}});
  if(m==='GET') return !cur?res(404,'{}'):h['If-None-Match']===cur.e?res(304,null,cur.e):res(200,cur.text,cur.e);
  if(m==='DELETE'){ localStorage.removeItem(k); return res(200,'{"ok":true}'); }
  if(h['If-None-Match']==='*'&&cur) return res(412,'{}');
  const e='"'+Date.now().toString(36)+'"'; localStorage.setItem(k,JSON.stringify({text:opt.body,e})); return res(200,'{"ok":true}',e);
}
async function gsBox(s,box,opt={}){
  const r=s.api==='demo'?gsDemoBox(box,opt):await fetch(s.api.replace(/\/+$/,'')+'/v1/box/'+box,{...opt,cache:'no-store'});
  if(r.status===429) throw gsErr('rate');
  if(r.status===404) throw gsErr('missing');
  if(r.status===412) throw gsErr('exists');
  if(r.status===413) throw gsErr('big','There is too much to sync with a sync code');
  if(r.status!==304&&!r.ok) throw gsErr('http','Sync server error '+r.status);
  return r;
}
async function gsBoxRead(s,box=s.box){ const r=await gsBox(s,box,{headers:s.etag&&box===s.box?{'If-None-Match':s.etag}:{}}); return r.status===304?null:{etag:r.headers.get('etag')||'',text:await r.text()}; }
async function gsBoxWrite(s,text,create,box=s.box){ const r=await gsBox(s,box,{method:'PUT',body:text,headers:{'Content-Type':'application/json',...(create?{'If-None-Match':'*'}:{})}}); return r.headers.get('etag')||''; }

/* ---- GitHub ---- */
async function gsGh(token,path,opt={}){
  // Only headers GitHub's CORS allows (Authorization, Content-Type, If-None-Match...).
  const r=await fetch(GS_API+path,{...opt,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,...(opt.body?{'Content-Type':'application/json'}:{}),...(opt.headers||{})}});
  const limited=r.headers.get('x-ratelimit-remaining')==='0'||r.headers.get('retry-after')!=null||r.status===429;
  if(limited&&(r.status===403||r.status===429)) throw gsErr('rate');
  if(r.status===401||r.status===403) throw gsErr('auth');
  if(r.status===404) throw gsErr('missing');
  if(r.status!==304&&!r.ok) throw gsErr('http','GitHub error '+r.status);
  return r;
}
export async function gsFindGist(token,file){
  for(let page=1;page<=10;page++){
    const list=await (await gsGh(token,`/gists?per_page=100&page=${page}`)).json();
    const g=list.find(x=>x.files&&x.files[file]); if(g) return g.id;
    if(list.length<100) return null;
  }
  return null;
}
async function gsRead(s,file){
  const r=await gsGh(s.token,'/gists/'+s.gist,{headers:s.etag?{'If-None-Match':s.etag}:{}});
  if(r.status===304) return null;
  const g=await r.json(), f=g.files&&g.files[file]; if(!f) throw gsErr('missing');
  let text=f.content; if(f.truncated&&f.raw_url) text=await (await fetch(f.raw_url,{cache:'no-store'})).text();
  return {etag:r.headers.get('etag')||'',text};
}
async function gsWrite(s,file,text){ await gsGh(s.token,'/gists/'+s.gist,{method:'PATCH',body:JSON.stringify({files:{[file]:{content:text}}})}); }
async function gsCreate(token,cfg,text){ const r=await gsGh(token,'/gists',{method:'POST',body:JSON.stringify({description:cfg.desc,public:false,files:{[cfg.file]:{content:text}}})}); return (await r.json()).id; }

/* ---- merging ---- */
// Merge one collection item by item, three-way: base[id]={h,t} is the hash and
// time of the item when this device last synced. tomb['kind:id'] is when the
// item was deleted on some device. Hashes decide who changed what, so the
// result doesn't depend on the devices' clocks agreeing; time only breaks a tie
// when both sides changed the same item. An edit beats a deletion.
export function gsMergeList(kind,local,remote,base,tomb,timeOf,onConflict){
  const L=new Map(local.map(x=>[x.id,x])), R=new Map(remote.map(x=>[x.id,x])), out=[], now=Date.now();
  const ids=[...new Set([...L.keys(),...R.keys()])];
  for(const id of ids){ const l=L.get(id), r=R.get(id), b=base[id], t=tomb[kind+':'+id];
    if(l&&r){ const hl=gsHash(l), hr=gsHash(r);
      if(hl===hr) out.push(l);
      else if(b&&hl===b.h) out.push(r);                            // only the other device changed it
      else if(b&&hr===b.h) out.push(l);                            // only this device changed it
      else { const mineNewer=timeOf(l)>=timeOf(r); out.push(mineNewer?l:r); if(onConflict) onConflict(mineNewer?r:l,out); } }
    else if(l){ const edited=!b||gsHash(l)!==b.h;
      if(t&&!(edited&&timeOf(l)>t)) continue;                      // deleted elsewhere (unless edited here after that)
      out.push(l); }
    else { if(b&&gsHash(r)===b.h){ tomb[kind+':'+id]=tomb[kind+':'+id]||now; continue; } // deleted here
      if(t&&!(timeOf(r)>t)) continue;                              // deleted before (a write that raced ours brought it back)
      out.push(r); } }
  return out;
}

/* ---- the sync runner ---- */
export function createGistSync(cfg){
  const clean=cfg.clean||(x=>x), cols=cfg.collections;
  const state=()=>{ try{ return JSON.parse(localStorage.getItem(cfg.key))||null; }catch(e){ return null; } };
  const setState=s=>{ if(s) localStorage.setItem(cfg.key,JSON.stringify(s)); else localStorage.removeItem(cfg.key); };
  const on=()=>{ const s=state(); return !!(s&&s.k&&(s.via==='code'?s.box&&s.api:s.token&&s.gist)); };
  const via=()=>{ const s=on()&&state(); return s?(s.via==='code'?'code':'gist'):''; };
  const read=s=>s.via==='code'?gsBoxRead(s):gsRead(s,cfg.file);
  const emptyFile=k=>gsSeal({...Object.fromEntries(cols.map(c=>[c.name,[]])),deleted:{},saved:Date.now()},k,cfg.app);
  const emptyBase=()=>Object.fromEntries(cols.map(c=>[c.kind,{}]));
  // Local items go through the same clean-up and normalising as remote ones, so an item that only
  // gained default fields still hashes the same on both sides.
  const prep=(c,x)=>{ x=clean(JSON.parse(JSON.stringify(x))); return c.norm?c.norm(x):x; };
  const localData=()=>{ const d=cfg.local(); return Object.fromEntries(cols.map(c=>[c.name,(d[c.name]||[]).map(x=>prep(c,x)).filter(Boolean)])); };
  const hashData=(d,del)=>gsHash({...Object.fromEntries(cols.map(c=>[c.kind,d[c.name]||[]])),...(del?{d:del}:{})});
  let running=null, queued=null, timer=0, poll=0, msg='';
  const api={ state, on, via, get msg(){ return msg; }, applying:false };

  function merge(local,remote,s){
    const tomb={...(s.tomb||{}),...(remote.deleted||{})}, base=s.base||emptyBase(), conflicts=[], data={};
    for(const c of cols){
      const rem=(remote[c.name]||[]).map(x=>prep(c,x)).filter(Boolean);
      data[c.name]=gsMergeList(c.kind,local[c.name]||[],rem,base[c.kind]||{},tomb,c.time,c.conflict?(loser,out)=>{ const cp=c.conflict(loser); out.push(cp); conflicts.push(cp); }:null);
    }
    const cut=Date.now()-GS_TOMB_DAYS*864e5; for(const k of Object.keys(tomb)) if(tomb[k]<cut) delete tomb[k];
    const nb=emptyBase(); for(const c of cols) for(const x of data[c.name]) nb[c.kind][x.id]={h:gsHash(x),t:c.time(x)};
    data.deleted=tomb; return {data,base:nb,conflicts};
  }
  function setMsg(m){ if(msg!==m){ msg=m; cfg.status(m); } }
  // After an edit: 6 s for a gist; a sync code waits 20 s so a burst of edits is one server write.
  function schedule(ms){ if(!on()||api.applying) return; if(ms==null) ms=via()==='code'?20000:6000; clearTimeout(timer); timer=setTimeout(()=>{ timer=0; now(); },ms); }
  function now(quiet=true){
    if(!on()) return Promise.resolve(false);
    // Asked while one runs: wait for it, then run once more so it sees the latest edits.
    if(running){ if(!queued) queued=running.then(()=>{ queued=null; return now(quiet); }); return queued; }
    running=run(quiet).finally(()=>{ running=null; });
    return running;
  }
  async function run(quiet){
    const s=state();
    try{
      if(cfg.ready&&!(await cfg.ready())){ schedule(3000); return false; }
      let local=localData(); const localJ=hashData(local);
      let got=await read(s);                                       // null: unchanged since we last read it (304)
      if(!got){
        if(s.lastLocal===localJ){ s.last=Date.now(); setState(s); setMsg(''); return true; } // nothing new on either side
        const copy=localStorage.getItem(cfg.key+'.copy');
        got=copy?{etag:s.etag,text:copy}:await read({...s,etag:''});
      }
      const remote=await gsUnseal(got.text,s.k); let joined=false;
      if(s.join){ delete s.join; if(cols.some(c=>(remote[c.name]||[]).length)&&cfg.joinDrop){ const kept=cfg.joinDrop(local); if(hashData(kept)!==localJ){ local=kept; joined=true; } } }
      const before=hashData(Object.fromEntries(cols.map(c=>[c.name,remote[c.name]||[]])),remote.deleted||{});
      const m=merge(local,remote,s);
      const changedLocal=joined||hashData(m.data)!==localJ;
      if(changedLocal){ api.applying=true; try{ cfg.apply(m.data,{joined}); }finally{ setTimeout(()=>{ api.applying=false; },0); } }
      let etag=got.etag, copy=got.text;
      if(hashData(m.data,m.data.deleted)!==before){ copy=await gsSeal({...m.data,saved:Date.now()},s.k,cfg.app);
        if(s.via==='code') etag=await gsBoxWrite(s,copy);            // the server's new ETag is for exactly this copy
        else { await gsWrite(s,cfg.file,copy); etag=''; } }          // the next read fetches the gist's new ETag
      try{ localStorage.setItem(cfg.key+'.copy',copy); }catch(e){}
      // lastLocal is what this sync saw, so an edit made while it ran still counts as new next time.
      // tomb keeps our deletions here too, so a write from another device that raced ours can't bring them back.
      Object.assign(s,{etag,base:m.base,tomb:m.data.deleted,last:Date.now(),lastLocal:hashData(m.data)}); setState(s);
      setMsg(''); cfg.done&&cfg.done({conflicts:m.conflicts,changedLocal,quiet}); return true;
    }catch(e){
      console.warn('sync',e);
      const code=s&&s.via==='code';
      const t=code&&e.code==='missing'?'Sync stopped: the sync server no longer has data for this sync code. Turn the code off and start it again in Settings → Sync.'
        :code&&e.code==='rate'?'The sync server is busy; sync will try again in a few minutes.'
        :e.code==='big'?'Sync stopped: '+e.message+'. Use GitHub sync (Settings → Sync → Advanced) instead.'
        :e.code==='auth'?'Sync stopped: GitHub turned down the token (it may have expired). Add a new one in Settings → Sync.'
        :e.code==='key'?'Sync stopped: the sync key on this device does not match. Check it in Settings → Sync.'
        :e.code==='missing'?'Sync stopped: the sync gist is gone. Turn sync off and on again in Settings → Sync.'
        :e.code==='old'?'Sync stopped: '+e.message+'.'
        :e.code==='rate'?'GitHub asked the app to slow down; sync will try again in a few minutes.'
        :navigator.onLine===false?'':'Sync failed this time; it will try again.';
      // Passing problems don't need a lasting notice; ones the user must fix do.
      setMsg(['auth','key','missing','old','big'].includes(e.code)?t:''); if(!quiet&&t) cfg.toast&&cfg.toast(t); return false;
    }finally{ cfg.render(); }
  }
  async function setup(token,key){
    token=String(token||'').trim(); key=String(key||'').trim();
    if(!token) throw gsErr('notoken','Paste a GitHub token first');
    let gist=await gsFindGist(token,cfg.file);
    if(gist){
      if(!key) throw gsErr('needkey');
      const s={token,gist,k:key,base:emptyBase(),join:1}; const got=await gsRead(s,cfg.file); await gsUnseal(got.text,key); // checks the key
      setState(s);
    } else {
      const k=key||gsNewKey(), text=await gsSeal({...Object.fromEntries(cols.map(c=>[c.name,[]])),deleted:{},saved:Date.now()},k,cfg.app);
      gist=await gsCreate(token,cfg,text); setState({token,gist,k,base:emptyBase()});
    }
    localStorage.removeItem(cfg.key+'.copy');
    loop(); await now(false); return true;
  }
  // Sync code. fresh: start a new code on this device; otherwise join a code started on another device.
  async function setupCode(code,fresh){
    const a=cfg.codeApi&&cfg.codeApi(); if(!a) throw gsErr('noapi','There is no sync server yet');
    const x=await gsCodeKeys(code,cfg.app), s={via:'code',api:a,code:x.code,box:x.box,k:x.k,base:emptyBase()};
    const has=async box=>{ try{ return await gsBoxRead(s,box); }catch(e){ if(e.code==='missing') return null; throw e; } };
    let got=await has(x.box);
    if(got){ await gsUnseal(got.text,x.k); s.join=1; }              // checks the key
    else {
      if(!fresh&&!(await has(x.mark))) throw gsErr('nocode','No synced plans for that code. Check it for typos.');
      if(fresh) await gsBoxWrite(s,await gsSeal({started:Date.now()},x.k,'*'),true,x.mark);
      await gsBoxWrite(s,await emptyFile(x.k),true); if(!fresh) s.join=1;
    }
    setState(s); localStorage.removeItem(cfg.key+'.copy');
    loop(); await now(false); return x.code;
  }
  // Remove this app's synced copy from the sync server (other devices then stop with a notice).
  async function wipe(){ const s=state(); if(!s||s.via!=='code') return false; try{ await gsBox(s,s.box,{method:'DELETE'}); }catch(e){ if(e.code!=='missing') throw e; } off(); return true; }
  function off(){ setState(null); try{ localStorage.removeItem(cfg.key+'.copy'); }catch(e){} clearInterval(poll); clearTimeout(timer); setMsg(''); cfg.render(); }
  async function setToken(t){ const s=state(); t=String(t||'').trim(); if(!s||!t) return false; s.token=t; setState(s); setMsg(''); return now(false); }
  function link(){ const s=state(); return s&&s.via!=='code'?location.href.split('#')[0]+'#sync='+gsSetupCode(s.token,s.k):''; }
  function loop(){ clearInterval(poll); if(!on()) return; poll=setInterval(()=>{ if(document.visibilityState==='visible') now(); },120e3); }
  // Opened from a setup link (…#sync=…): take it out of the address at once, then offer to turn sync on.
  async function checkLink(){
    const h=location.hash; if(!h.startsWith('#sync=')) return false;
    history.replaceState(null,'',location.pathname+location.search);
    const v=gsParseSetup(h); if(!v){ cfg.toast&&cfg.toast('That sync link is damaged'); return true; }
    if(!confirm('Turn on sync on this device? Data from your other devices will be added here, and data on this device will be shared with them.')) return true;
    try{ await setup(v.t,v.k); cfg.toast&&cfg.toast('Sync is on'); }catch(e){ cfg.toast&&cfg.toast(e.code==='auth'?'GitHub turned down the token in that link':'Could not turn on sync: '+(e.message||e)); }
    return true;
  }
  function boot(){
    // Sync when the app comes back to the screen or online, and push right away when it is hidden
    // (on iPhone and iPad the app can be closed for good once it is in the background).
    document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') schedule(800); else if(on()&&timer){ clearTimeout(timer); timer=0; now(); } });
    addEventListener('online',()=>schedule(800));
    checkLink().then(done=>{ if(!done&&on()){ loop(); schedule(1200); } });
  }
  Object.assign(api,{schedule,now,setup,setupCode,wipe,off,setToken,link,checkLink,boot,loop});
  return api;
}
