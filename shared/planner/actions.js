// Button actions, form inputs and keyboard shortcuts.
import { G } from './g.js';
import { animBack, animNext, animPlay, animReset } from './anim.js';
import { DBNAME, isLeftView, isSkate } from './constants.js';
import { blankDrill, newPlan, saveSettings } from './data.js';
import { commit, copySel, delSel, dupSel, finishDrawing, nextNum, pasteAt, pushUndo, redo, undo } from './edit.js';
import { closeDrawer, exportPlans, freshIds, openDrawer, openDrill, openPlan, resetEditor, saveImage, savePDF, slug } from './files.js';
import { histPick, newFromTpl, openHistory, openNewPlan, saveTemplate } from './history.js';
import { boardPt, zoomAround } from './input.js';
import { libAdd, libSaveGo, openLibSave, openLibrary, renderLibList } from './library.js';
import { UPD_KEY, askPassword, backupNow, closeMenu, closeModal, hashPw, lockNow, menuIsOpen, openGuide, openMenu, openSettings, openWhatsNew, renderNotice, renderPwBox, renderUpdate, setTab, toggleSec, openPlanMenu, togglePlans } from './menu.js';
import { openAsk } from './ask.js';
import { AI_ACT } from './ai.js';
import { assignRoster, fillLines, linesData, makeGroups, openAttend, openTeam, openUseLines, rosAdd, rosDel, rosPasteGo, setRoster, teamSaved, useLinesGo, LINE_SETS } from './people.js';
import { applyView, refresh, renderAll, renderAnimBar, renderCtx, closePop, ctxPopEl, renderDrawer, renderDrillList, renderHeader, renderLines, renderObjects, renderPlanList, renderRink, renderStnChart, renderTools, renderUI, setTool, toolGroup, lastIn, closeFly, renderFly } from './render.js';
import { renderRunBar, runGo, runStart, runStop, runToggle } from './run.js';
import { openLastTeam, openParentShare, pvBack, pvClose, pvGo, pvPreview, pvShare, pvStop, pvSyncSetup, pvWatch } from './parents.js';
import { samplePlan } from 'sport/samples.js';
import { openClaudeLinks, openPasteLink, pasteLinkGo, shareCalls, shareDrill, sharePlan, sharedInto, sharedPlanKeep, sharedPlanOpen, sharedPlanRemove } from './share.js';
import { SPORT } from 'sport/sport.js';
import { board, canEdit, ctxEl, getSel, menu, modal, stage } from './state.js';
import { save, saveNow, touch } from './storage.js';
import { setupLink, syncNow, syncOff, syncSetToken, syncSetup, syncState, syncUseLink } from './sync.js';
import { PACK_ACT, centerTilesH, renderCenterBox, rinkTilesH } from 'sport/ui.js';
import { $, clone, esc, toast, uid } from './util.js';
import { choosePrint, doPrint, recordVideo, savePlanPDF } from './video.js';
import { guideAct, openSendHelp } from './guides.js';

/* ================= actions ================= */
export const selPlayer=()=>{ const s=getSel(); return s&&s.kind==='obj'&&s.o.type==='player'?s.o:null; };
export const selLine=()=>{ const s=getSel(); return s&&s.kind==='line'?s.l:null; };
export const ACT={
  tool:b=>{ setTool(b.dataset.v); G.fly=null; refresh(); },
  // A tool group button: picks the group's last tool (or keeps the current one if it's in the group)
  // and opens the group's flyout; tapping it again closes the flyout.
  toolGroup:b=>{ const g=toolGroup(b.dataset.v); if(!g) return; if(G.fly===g.id){ closeFly(); return; }
    if(!g.tools.includes(G.tool)) setTool(lastIn(g)); G.fly=g.id; refresh(); },
  role:b=>{ const o=selPlayer(); if(o){ pushUndo(); o.role=b.dataset.v; o.num=nextNum(o.team,o.role,o.id); commit(); } else { G.playerRole=b.dataset.v; renderTools(); renderCtx(); } },
  pteam:b=>{ // Team A/B for a player. (It was 'team', which the 👥 Team window's own 'team' key below replaced, so it opened that window.)
    const o=selPlayer(); if(o){ pushUndo(); if(o.team!==b.dataset.v) setRoster(o,''); o.team=b.dataset.v; o.num=nextNum(o.team,o.role,o.id); commit(); } else { G.team=b.dataset.v; renderTools(); renderCtx(); } },
  numInc:()=>{ const o=selPlayer(); if(o){ pushUndo(); o.num=Math.min(99,(o.num||0)+1); commit(); } },
  numDec:()=>{ const o=selPlayer(); if(o){ pushUndo(); o.num=Math.max(0,(o.num||0)-1); commit(); } },
  color:b=>{ const l=selLine(); if(l){ pushUndo(); l.color=b.dataset.v; commit(); } else { G.lineColor=b.dataset.v; if(G.drawing) G.drawing.color=G.lineColor; renderCtx(); renderUI(); } },
  lineShape:b=>{ G.lineShape=b.dataset.v; try{ localStorage.setItem(DBNAME+'.lineShape',G.lineShape); }catch(e){} renderCtx(); },
  lineW:b=>{ const v=+b.dataset.v, l=selLine(); if(l){ pushUndo(); if(v===1) delete l.width; else l.width=v; commit(); } else { G.lineWidth=v; if(G.drawing) G.drawing.width=v; renderCtx(); renderUI(); } },
  stepInc:()=>{ const l=selLine(); if(l){ pushUndo(); l.step=Math.min(30,l.step+1); commit(); } else { G.curStep=Math.min(30,G.curStep+1); if(G.drawing) G.drawing.step=G.curStep; renderCtx(); } },
  stepDec:()=>{ const l=selLine(); if(l){ pushUndo(); l.step=Math.max(1,l.step-1); commit(); } else { G.curStep=Math.max(1,G.curStep-1); if(G.drawing) G.drawing.step=G.curStep; renderCtx(); } },
  endMode:b=>{ const v=b.dataset.v, apply=o=>{ o.stop=v==='stop'||v==='screen'; o.end=v==='pivot'||v==='screen'?v:''; }; const l=selLine(); if(l){ pushUndo(); apply(l); commit(); } else { G.stopEnd=v; if(G.drawing) apply(G.drawing); renderCtx(); renderUI(); } },
  stopToggle:()=>{ const l=selLine(); if(l){ pushUndo(); l.stop=!l.stop; commit(); } else { G.stopEnd=!G.stopEnd; if(G.drawing) G.drawing.stop=G.stopEnd; renderCtx(); renderUI(); } },
  // A lane's look (KIND wide): Fade or Solid, and how strong the shading is. With no lane selected it sets the next lane.
  laneFade:b=>{ const v=b.dataset.v==='solid', l=selLine(); G.laneLook.solid=v; if(l){ pushUndo(); if(v) l.solid=true; else delete l.solid; commit(); } else renderCtx(); },
  laneOp:b=>{ const v=+b.dataset.v, l=selLine(); G.laneLook.op=v; if(l){ pushUndo(); l.op=v; commit(); } else renderCtx(); },
  kind:b=>{ const l=selLine(); if(!l) return; pushUndo(); if(isSkate(b.dataset.v)!==isSkate(l.kind)) l.actor=null; l.kind=b.dataset.v; commit(); },
  dup:dupSel, del:delSel,
  gearKind:b=>{ G.gearKind=b.dataset.v; renderTools(); renderCtx(); },
  puckKind:b=>{ G.puckKind=b.dataset.v; renderCtx(); },
  paintColor:b=>{ G.paintColor=b.dataset.v; renderCtx(); },
  xMode:b=>{ G.xMode=b.dataset.v; renderCtx(); },
  xReset:()=>{ const sel=getSel(); if(!sel) return; pushUndo(); if(G.xMode==='rotate'&&sel.o) sel.o.rot=0; if(G.xMode==='scale'&&sel.o) sel.o.scale=1; if(G.xMode==='width'&&sel.l) sel.l.width=1; commit(); },
  tSize:b=>{ const sel=getSel(); if(sel&&sel.o&&sel.o.type==='text'){ pushUndo(); sel.o.size=Math.min(20,Math.max(1,(sel.o.size||3)+(+b.dataset.v))); commit(); } },
  tColor:b=>{ const sel=getSel(); if(sel&&sel.o&&sel.o.type==='text'){ pushUndo(); sel.o.color=b.dataset.v; commit(); } },
  cam:b=>{ if(G.cam===b.dataset.v) return; G.cam=b.dataset.v; G.zoom=null; G.selection=null; G.drawing=null; applyView(); renderRink(); refresh(); if(G.cam!=='flat'&&!b.quiet) toast('Press Play to watch the drill from here'); },
  copy:copySel,
  numDigit:b=>{ const s=getSel(); if(s&&s.o&&s.o.type==='number'){ pushUndo(); s.o.n=+b.dataset.v; commit(); } else { G.numDigit=+b.dataset.v; renderCtx(); renderTools(); } },
  oColor:b=>{ const s=getSel(); if(s&&s.o){ pushUndo(); if(b.dataset.v) s.o.color=b.dataset.v; else delete s.o.color; commit(); } },
  paste:()=>{ if(!G.clip) return; G.tool='paste'; G.selection=null; G.drawing=null; refresh(); },
  finish:()=>finishDrawing(false), cancelDraw:()=>{ G.drawing=null; refresh(); },
  undo, redo,
  flipEnd:()=>{ const v=G.drill.view; if(v==='full') return; ACT.view({dataset:{v:isLeftView(v)?v.slice(0,-1):v+'L',flip:1}}); },
  view:b=>{ if(!b.dataset.flip&&b.dataset.v!=='full'&&isLeftView(G.drill.view)&&!b.dataset.v.endsWith('L')) b={dataset:{v:b.dataset.v+'L'}}; if(G.drill.view===b.dataset.v) return; G.zoom=null; if(G.editMode) pushUndo(); G.drill.view=b.dataset.v; animReset(true); touch(); save(); applyView(); renderHeader(); refresh(); },
  menu:()=>{ menu.classList.contains('show')?closeMenu():openMenu(); },
  menuSub:b=>openMenu(b.dataset.v), menuBack:()=>openMenu(), plansToggle:()=>togglePlans(),
  secToggle:b=>toggleSec(b.dataset.v), planMenu:()=>openPlanMenu(),
  minStep:b=>{ if(!canEdit()) return; G.drill.minutes=Math.min(180,Math.max(0,(+G.drill.minutes||0)+(+b.dataset.v))); $('#dMin').value=G.drill.minutes; stnFit(); touch(); save(); renderDrillList(); renderPlanList(); },
  drawerOpen:openDrawer, drawerClose:closeDrawer,
  openPlan:b=>openPlan(b.dataset.id),
  newPlan:()=>{ const p=newPlan(); G.db.plans.push(p); G.plan=p; G.drill=p.drills[0]; resetEditor(); saveNow(); renderAll(); setTimeout(()=>{ $('#pName').focus(); $('#pName').select(); },60); },
  dupPlan:()=>{ const p=freshIds(clone(G.plan)); p.name+=' (copy)'; p.absent=[]; delete p.star; delete p.review; p.updated=Date.now(); G.db.plans.push(p); G.plan=p; G.drill=p.drills[0]; resetEditor(); saveNow(); renderAll(); toast('Plan duplicated'); },
  resetSample:()=>{ const fresh=samplePlan(), old=G.db.plans.find(p=>p.sample&&!p.book)||G.db.plans.find(p=>p.name===fresh.name&&!p.book);
    if(old){ if(!confirm(`Put “${old.name}” back to the original sample plan? Changes you made to it will be replaced. Your other plans are not touched.`)) return;
      Object.assign(old,{name:fresh.name,date:fresh.date,drills:fresh.drills,sample:true,startTime:'',absent:[],groups:[]}); }
    else G.db.plans.push(fresh);
    const p=old||fresh; G.plan=p; G.drill=p.drills[0]; G.undoStack=[]; G.redoStack=[]; resetEditor(); touch(); saveNow(); closeModal(); renderAll(); toast(old?'Sample plan reset':'Sample plan added'); },
  delPlan:()=>{ if(!confirm(`Delete the plan "${G.plan.name}" and all its drills? This can't be undone.`)) return; G.db.plans=G.db.plans.filter(p=>p!==G.plan); if(!G.db.plans.some(p=>!p.book)) G.db.plans.push(newPlan()); G.plan=G.db.plans.find(p=>!p.book); G.drill=G.plan.drills[0]; resetEditor(); saveNow(); renderAll(); },
  openDrill:b=>openDrill(b.dataset.id),
  addDrill:()=>{ const d=blankDrill('Drill '+(G.plan.drills.length+1)); d.view=G.drill.view; G.plan.drills.push(d); G.drill=d; resetEditor(); touch(); saveNow(); renderAll(); },
  dupDrill:()=>{ const d=clone(G.drill); d.id=uid(); d.name+=' (copy)'; G.plan.drills.splice(G.plan.drills.indexOf(G.drill)+1,0,d); G.drill=d; resetEditor(); touch(); saveNow(); renderAll(); },
  delDrill:()=>{ if(G.plan.drills.length<2){ toast('A plan needs at least one drill'); return; } if(!confirm(`Delete the drill "${G.drill.name}"? This can't be undone.`)) return; const i=G.plan.drills.indexOf(G.drill); G.plan.drills.splice(i,1); G.drill=G.plan.drills[Math.max(0,i-1)]; resetEditor(); touch(); saveNow(); renderAll(); },
  drillUp:b=>{ const i=G.plan.drills.findIndex(d=>d.id===b.dataset.id); if(i>0){ [G.plan.drills[i-1],G.plan.drills[i]]=[G.plan.drills[i],G.plan.drills[i-1]]; touch(); save(); renderDrillList(); renderHeader(); } },
  drillDown:b=>{ const i=G.plan.drills.findIndex(d=>d.id===b.dataset.id); if(i>=0&&i<G.plan.drills.length-1){ [G.plan.drills[i+1],G.plan.drills[i]]=[G.plan.drills[i],G.plan.drills[i+1]]; touch(); save(); renderDrillList(); renderHeader(); } },
  animReset:()=>animReset(), animBack, animPlay, animNext,
  // Play-bar shortcut for Settings → Playback → Skating (Running) lines.
  linesTog:()=>{ const hide=G.settings.animLines!=='hide'; if(hide) G.settings.lastAnimLines=G.settings.animLines||'all'; G.settings.animLines=hide?'hide':(G.settings.lastAnimLines||'all'); saveSettings(); renderLines(); renderAnimBar(); if(!G.A) toast(hide?'Lines will be hidden while the drill plays':'Lines will show while the drill plays'); const s=$('#sALines'); if(s) s.value=G.settings.animLines; },
  loop:()=>{ G.loop=!G.loop; renderAnimBar(); },
  img:saveImage, pdf:savePDF, planPdf:savePlanPDF, print:choosePrint, printGo:b=>{ closeModal(); doPrint(b.dataset.v); },
  eraseLines:()=>{ if(!G.drill.lines.length&&!G.drill.objects.length) return; if(!confirm(`Erase everything drawn on “${G.drill.name||'this drill'}”? (You can undo.)`)) return; pushUndo(); G.drill.lines=[]; G.drill.objects=[]; G.selection=null; G.drawing=null; animReset(true); commit(); toast('Drawing erased — tap Undo to bring it back'); },
  clearSel:()=>{ G.selection=null; refresh(); },
  ctxPop:b=>{ const v=b.dataset.v; if(G.ctxPop===v) closePop(); else { G.ctxPop=v; renderCtx(); } }, // line menu pickers (render.js)
  exportPlan:()=>exportPlans([G.plan],slug(G.plan.name)+'.json'),
  exportAll:()=>backupNow(),
  runStart:()=>runStart(false), runStop, runToggle, runPrev:()=>runGo(-1), runNext:()=>runGo(1),
  runNotes:()=>{ G.notesOpen=!G.notesOpen; renderRunBar(); },
  library:openLibrary, libSave:openLibSave, libSaveGo:b=>libSaveGo(b.dataset.v==='update'), libSaveNew:()=>libSaveGo(false),
  tagToggle:b=>b.classList.toggle('on'),
  tagAdd:()=>{ const inp=$('#lsNew'); const t=(inp.value||'').trim().replace(/,/g,''); if(!t) return; let b=[...document.querySelectorAll('#lsTags .tag')].find(x=>x.dataset.v.toLowerCase()===t.toLowerCase());
    if(!b){ $('#lsTags').insertAdjacentHTML('beforeend',`<button class="tag" data-act="tagToggle" data-v="${esc(t)}">${esc(t)}</button>`); b=$('#lsTags').lastElementChild; } b.classList.add('on'); inp.value=''; },
  libFilter:b=>{ const t=b.dataset.v; G.libTags=G.libTags.includes(t)?G.libTags.filter(x=>x!==t):[...G.libTags,t]; renderLibList(); },
  libAdd:b=>libAdd(b.dataset.id),
  libDel:b=>{ const x=G.db.library.find(e=>e.id===b.dataset.id); if(!x||!confirm(`Delete “${x.drill.name}” from the library? Drills already in plans are not affected.`)) return; G.db.library=G.db.library.filter(e=>e!==x); saveNow(); renderLibList(); },
  shareDrill, sharePlan, shareCalls, openLink:openPasteLink, claudeLinks:openClaudeLinks, sharedPlanOpen, sharedPlanKeep, sharedPlanRemove,
  copyShare:async()=>{ const t=$('#shareUrl'); try{ await navigator.clipboard.writeText(t.value); toast('Link copied'); }catch(e){ t.select(); document.execCommand&&document.execCommand('copy'); toast('Link copied'); } },
  pasteGo:pasteLinkGo,
  sharedAdd:()=>sharedInto('cur'), sharedPlan:()=>sharedInto('plan'), sharedLib:()=>sharedInto('lib'),
  assignRoster,
  zoomReset:()=>{ G.zoom=null; applyView(); },
  video:recordVideo, recCancel:()=>{ G.recCancel=true; closeModal(); },
  delayInc:()=>{ const l=selLine(); if(l){ pushUndo(); l.delay=Math.min(10,Math.round(((+l.delay||0)+.5)*10)/10); commit(); } },
  delayDec:()=>{ const l=selLine(); if(l){ pushUndo(); l.delay=Math.max(0,Math.round(((+l.delay||0)-.5)*10)/10); commit(); } },
  lspeed:b=>{ const l=selLine(); if(l){ pushUndo(); l.speed=+b.dataset.v; commit(); } },
  attend:openAttend,
  // p.att marks a practice where attendance was taken (👥 Team's Here column counts those).
  attToggle:b=>{ const id=b.dataset.id; G.plan.absent=G.plan.absent.includes(id)?G.plan.absent.filter(x=>x!==id):[...G.plan.absent,id]; G.plan.att=true; touch(); save(); openAttend(); },
  attAll:()=>{ G.plan.absent=[]; G.plan.att=true; touch(); save(); openAttend(); },
  team:b=>openTeam(b&&b.dataset&&b.dataset.v||undefined), teamTab:b=>openTeam(b.dataset.v), teamSide:b=>{ G.teamSide=b.dataset.v; G.teamPaste=false; openTeam(); },
  rosAdd, rosDel:b=>rosDel(b.dataset.id), rosPaste:()=>{ G.teamPaste=!G.teamPaste; openTeam(); }, rosPasteGo,
  linesFill:()=>{ const n=fillLines(); teamSaved(); openTeam(); toast(n?`Filled ${n} spot${n>1?'s':''}`:'No one left to fill empty spots (absent players are skipped)'); },
  linesClear:()=>{ if(!confirm('Clear every line, pair and goalie?')) return; const L=linesData(); for(const s of LINE_SETS) L[s.id]=[]; teamSaved(); openTeam(); },
  useLines:openUseLines, useLinesGo,
  sendHelp:openSendHelp, guide:guideAct, // 📖 How it works pages (guides.js)
  parentLink:openParentShare, pvKind:b=>{ G.pvKind=b.dataset.v; openParentShare(); }, pvGo, pvPreview, pvStop, pvShare, pvSyncSetup, pvWatch, pvBack, pvClose, openLastTeam,
  mkGroups:b=>makeGroups(+b.dataset.v,!!b.dataset.shuffle), clrGroups:()=>{ G.plan.groups=[]; touch(); save(); openAttend(); },
  newPlanMenu:openNewPlan, newFromTpl:b=>newFromTpl(b.dataset.id), saveTpl:saveTemplate,
  delTpl:b=>{ const t=G.db.templates.find(x=>x.id===b.dataset.id); if(!t||!confirm(`Delete the template “${t.name}”? Plans made from it are not affected.`)) return; G.db.templates=G.db.templates.filter(x=>x!==t); saveNow(); openNewPlan(); },
  history:openHistory, histRestore:b=>histPick(b.dataset.t,false), histCopy:b=>histPick(b.dataset.t,true),
  stnN:b=>{ pushUndo(); const st=G.drill.stations, m=+G.drill.minutes||0; st.n=+b.dataset.v; if(st.n){ if(m>=st.n) st.every=Math.min(60,Math.floor(m/st.n)); else G.drill.minutes=st.every*st.n; $('#dMin').value=G.drill.minutes; } touch(); save(); renderRink(); renderDrawer(); renderRunBar(); renderDrillList(); renderPlanList(); },
  openSync:()=>openSettings('sync'),
  syncOn:async b=>{ const msg=$('#syMsg'), tok=$('#syTok').value, key=$('#syKey')?$('#syKey').value:''; b.disabled=true; msg.textContent='Connecting to GitHub…';
    try{ await syncSetup(tok,key); toast('Sync is on'); }
    catch(e){ b.disabled=false; if(e.code==='needkey'){ $('#syKeyRow').hidden=false; msg.textContent='This GitHub account already has synced plans. Enter the sync key from your other device (Settings → Data & sync → Show sync key), or paste a setup link above instead.'; }
      else msg.textContent=e.code==='auth'?'GitHub turned down that token. Check that it has Gists: Read and write.':e.code==='key'?'That sync key does not match your synced plans.':'Could not turn on sync: '+(e.message||e); } },
  syncUseLink:async b=>{ const msg=$('#syMsg'); b.disabled=true; msg.textContent='Connecting to GitHub…';
    try{ await syncUseLink($('#syLink').value); toast('Sync is on'); }
    catch(e){ b.disabled=false; msg.textContent=e.code==='auth'?'GitHub turned down the token in that link. Make a new link on your other device.':e.code==='key'?'The sync key in that link does not match your synced plans.':e.message||String(e); } },
  syncNow:()=>syncNow(false),
  syncOff:()=>{ if(confirm('Turn off sync on this device? Plans here stay as they are, and your other devices keep syncing.')) syncOff(); },
  syncLink:async()=>{ const l=setupLink(); $('#syExtra').innerHTML=`<label class="fld">Setup link (keep it private)<textarea rows="3" readonly onfocus="this.select()">${esc(l)}</textarea></label>`; try{ await navigator.clipboard.writeText(l); toast('Setup link copied. Send it to yourself and paste it on your other device.'); }catch(e){ toast('Copy the setup link below'); } },
  syncKey:()=>{ const s=syncState(); $('#syExtra').innerHTML=`<label class="fld">Sync key<input readonly value="${esc(s.k)}" onfocus="this.select()"></label><p class="note">Anyone with this key and access to your GitHub account can read your synced plans.</p>`; },
  syncToken:()=>{ $('#syExtra').innerHTML=`<label class="fld">New GitHub token<input id="syNewTok" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></label><button class="btn pri" data-act="syncTokenSave">Save token</button>`; },
  syncTokenSave:async()=>{ const t=$('#syNewTok').value.trim(); if(!t) return; await syncSetToken(t); },
  backupLater:()=>{ G.db.snooze=Date.now()+3*864e5; saveNow(); renderNotice(); },
  reloadPage:()=>location.reload(),
  reloadApp:()=>{ try{ sessionStorage.setItem(UPD_KEY,'1'); }catch(e){} saveNow().then(()=>location.reload()); },
  updateLater:()=>{ G.updateLater=true; renderUpdate(); },
  whatsNew:()=>{ closeModal(); openWhatsNew(); },
  importPlans:()=>$('#fileIn').click(),
  clearDrill:()=>{ if(!G.drill.objects.length&&!G.drill.lines.length) return; if(!confirm('Remove everything from this drill? (You can undo.)')) return; pushUndo(); G.drill.objects=[]; G.drill.lines=[]; G.selection=null; animReset(true); commit(); },
  stab:b=>setTab(b.dataset.v),
  rinkStyle:b=>{ G.settings[SPORT.styleKey]=b.dataset.v; saveSettings(); applyView(); renderRink(); refresh(); const t=$('#rinkTiles'); if(t) t.innerHTML=rinkTilesH(); },
  centerType:b=>{ G.settings.center.type=b.dataset.v; saveSettings(); renderRink(); $('#centerTiles').innerHTML=centerTilesH(); renderCenterBox(); if(b.dataset.v==='image'&&!G.settings.center.image) $('#logoIn').click(); },
  pickLogo:()=>$('#logoIn').click(),
  cColor:b=>{ G.settings.center[b.dataset.k]=b.dataset.v||null; saveSettings(); renderRink(); $('#centerTiles').innerHTML=centerTilesH(); renderCenterBox(); },
  removeLogo:()=>{ G.settings.center.image=null; saveSettings(); renderRink(); $('#centerTiles').innerHTML=centerTilesH(); renderCenterBox(); },
  settings:openSettings, help:openGuide, ask:openAsk, closeModal,
  lock:lockNow, unlock:askPassword,
  setPw:async()=>{ const a=$('#pw1').value, b=$('#pw2').value; if(a.length<3){ toast('Use at least 3 characters'); return; } if(a!==b){ toast('Passwords do not match'); return; } G.settings.pwHash=await hashPw(a); saveSettings(); renderPwBox(); toast('Password saved'); },
  ...AI_ACT, // ✨ Describe a drill (ai.js)
  ...PACK_ACT, // the sport pack's own buttons (ui.js)
  removePw:()=>{ if(!confirm('Remove the password? The app will always open in edit mode.')) return; G.settings.pwHash=null; saveSettings(); renderPwBox(); toast('Password removed'); }
};
// While a drill plays the rink or field redraws every frame. iPhone/iPad Safari can then drop a tap
// (it sees the page changing under the finger and never sends the click), which made Pause
// look broken. So buttons in the play bar act on a finger's pointerup, and the click that may
// follow is ignored. A scroll of the bar sends pointercancel instead, so it presses nothing.
G.tapDown=null, G.tapDone=null;
const barBtn=e=>{ const b=e.target.closest&&e.target.closest('#animBar button[data-act]'); return b&&!b.disabled&&ACT[b.dataset.act]?b:null; };
document.addEventListener('pointerdown',e=>{ G.tapDown=e.pointerType!=='mouse'&&e.isPrimary?barBtn(e):null; });
document.addEventListener('pointercancel',()=>{ G.tapDown=null; });
document.addEventListener('pointerup',e=>{ const b=G.tapDown; G.tapDown=null; if(!b||barBtn(e)!==b) return; G.tapDone={b,t:Date.now()}; ACT[b.dataset.act](b,e); });
document.addEventListener('click',e=>{
  if(menu.classList.contains('show')&&!e.target.closest('#btnMore')) closeMenu();
  const b=e.target.closest('[data-act]'); if(!b||b.tagName==='SELECT'||b.disabled) return;
  if(G.tapDone&&G.tapDone.b===b&&Date.now()-G.tapDone.t<1000){ G.tapDone=null; e.preventDefault(); return; }
  const f=ACT[b.dataset.act]; if(f){ e.preventDefault(); f(b,e); }
});
const ctxChange=e=>{ if(e.target.dataset.act==='rid'){ const o=selPlayer(); if(o){ pushUndo(); setRoster(o,e.target.value); commit(); } return; }
  if(e.target.dataset.act==='actor'){ const l=selLine(); if(l){ pushUndo(); l.actor=e.target.value||null; commit(); } } };
ctxEl.addEventListener('change',ctxChange); ctxPopEl.addEventListener('change',ctxChange); // Moves lives in the line menu's ⋯ More
$('#drillSel').addEventListener('change',e=>openDrill(e.target.value));
$('#speedSel').addEventListener('change',e=>{ G.speedMul=parseFloat(e.target.value)||1; });
$('#pName').addEventListener('input',e=>{ G.plan.name=e.target.value; touch(); save(); renderPlanList(); renderHeader(); });
$('#pDate').addEventListener('change',e=>{ G.plan.date=e.target.value; touch(); save(); renderPlanList(); });
$('#pStart').addEventListener('change',e=>{ G.plan.startTime=e.target.value||''; touch(); save(); renderDrillList(); });
$('#dName').addEventListener('input',e=>{ G.drill.name=e.target.value; touch(); save(); renderDrillList(); renderHeader(); });
// With stations on, changing the drill's minutes changes the rotation length to fit (whole minutes).
function stnFit(){ const st=G.drill.stations, m=+G.drill.minutes||0; if(!st||!st.n||m<st.n) return; st.every=Math.min(60,Math.floor(m/st.n)); const ev=$('#stnEvery'); if(ev&&document.activeElement!==ev) ev.value=st.every; renderStnChart(); }
$('#dMin').addEventListener('input',e=>{ G.drill.minutes=Math.max(0,parseInt(e.target.value)||0); stnFit(); touch(); save(); renderDrillList(); renderPlanList(); });
$('#dNets').addEventListener('change',e=>{ pushUndo(); G.drill.nets=e.target.checked; renderRink(); commit(); });
$('#dNotes').addEventListener('input',e=>{ G.drill.notes=e.target.value; touch(); save(); });
// Station fields: rotation length (sets the drill's minutes to stations × rotation), names (redraw the
// tags on the surface), coach and focus (shown in Run practice and on print and the PDF).
$('#stnBox').addEventListener('input',e=>{ const st=G.drill.stations, t=e.target, ds=t.dataset;
  if(t.id==='stnEvery'){ const v=parseInt(t.value); if(!(v>=1)) return; st.every=Math.min(60,v); G.drill.minutes=st.every*st.n; $('#dMin').value=G.drill.minutes; renderDrillList(); renderPlanList(); }
  else if(ds.stn!=null){ st.names[+ds.stn]=t.value; renderRink(); }
  else if(ds.stc!=null){ (st.coaches=st.coaches||[])[+ds.stc]=t.value; }
  else if(ds.stf!=null){ (st.focus=st.focus||[])[+ds.stf]=t.value; }
  else return; renderStnChart(); touch(); save(); });
$('#capBox').addEventListener('input',e=>{ const k=e.target.dataset.cap; if(!k) return; G.drill.captions=G.drill.captions||{}; const v=e.target.value; if(v.trim()) G.drill.captions[k]=v; else delete G.drill.captions[k]; touch(); save(); });
// The tool flyout closes on any tap outside it (the tap still goes through, so tapping the
// rink places the tool you just picked), on Escape, and when the toolbar scrolls its button away.
document.addEventListener('pointerdown',e=>{ if(G.fly&&!(e.target.closest&&e.target.closest('#toolFly,[data-act="toolGroup"]'))) closeFly(); },true);
$('#tools').addEventListener('scroll',()=>{ if(!G.fly) return; const b=$(`#tools [data-act="toolGroup"][data-v="${G.fly}"]`), r=b&&b.getBoundingClientRect(), t=$('#tools').getBoundingClientRect();
  const cx=r&&r.left+r.width/2, cy=r&&r.top+r.height/2; // across for the top toolbar, down for the landscape rail
  if(r&&cx>t.left&&cx<t.right&&cy>t.top&&cy<t.bottom) renderFly(); else closeFly(); },{passive:true});
addEventListener('resize',()=>{ if(G.fly) renderFly(); });
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&G.fly&&!modal.classList.contains('show')){ closeFly(); return; }
  if((e.key==='Enter'||e.key===' ')&&e.target.getAttribute&&e.target.getAttribute('role')==='button'&&e.target.dataset.act){ e.preventDefault(); e.target.click(); return; }
  if(e.key==='Escape'&&modal.classList.contains('show')){ closeModal(); return; }
  if(e.key==='Escape'&&menuIsOpen()){ closeMenu(); $('#btnMore').focus(); return; }
  if(e.key==='\\'&&(e.metaKey||e.ctrlKey)&&!G.run){ e.preventDefault(); togglePlans(); return; }
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName||'')||modal.classList.contains('show')) return;
  if(e.altKey&&(e.key==='ArrowUp'||e.key==='ArrowDown')&&e.target.classList&&e.target.classList.contains('ditem')&&canEdit()){ e.preventDefault(); const id=e.target.dataset.id; ACT[e.key==='ArrowUp'?'drillUp':'drillDown']({dataset:{id}}); const it=$(`#drillList [data-id="${id}"]`); if(it) it.focus(); return; }
  if(e.key==='?'){ e.preventDefault(); openAsk(); return; }
  if(e.key===' '){ e.preventDefault(); animPlay(); return; }
  if((e.key==='='||e.key==='+'||e.key==='-')&&!e.metaKey&&!e.ctrlKey&&G.cam==='flat'){ const r=board.getBoundingClientRect(), c={x:r.left+r.width/2,y:r.top+r.height/2}; zoomAround((G.zoom?G.zoom.s:1)*(e.key==='-'?1/1.25:1.25),boardPt(c.x,c.y),c); return; }
  if(e.key==='0'&&G.zoom&&!e.metaKey){ G.zoom=null; applyView(); return; }
  if(G.run&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){ e.preventDefault(); runGo(e.key==='ArrowRight'?1:-1); return; }
  if(!canEdit()) return;
  const mod=e.metaKey||e.ctrlKey;
  if(mod&&e.key.toLowerCase()==='z'){ e.preventDefault(); e.shiftKey?redo():undo(); return; }
  if(mod&&e.key.toLowerCase()==='y'){ e.preventDefault(); redo(); return; }
  if(mod&&e.key.toLowerCase()==='c'&&getSel()){ e.preventDefault(); copySel(); return; }
  if(mod&&e.key.toLowerCase()==='v'&&G.clip){ e.preventDefault(); pasteAt(null); return; }
  if(e.key==='Escape'){ if(G.ctxPop){ closePop(); return; } if(G.drawing) G.drawing=null; else G.selection=null; refresh(); return; }
  if(e.key==='Enter'&&G.drawing&&G.drawing.points.length>=2){ e.preventDefault(); finishDrawing(false); return; }
  if((e.key==='Delete'||e.key==='Backspace')&&getSel()){ e.preventDefault(); delSel(); }
});
addEventListener('pagehide',saveNow);
document.addEventListener('visibilitychange',()=>{ if(document.hidden) saveNow(); });
new ResizeObserver(()=>{ if(!G.drill) return; const old=G.rot; applyView(); if(G.rot!==old){ renderRink(); renderLines(); renderObjects(); renderUI(); } }).observe(stage);
