// 🦓 Hockey Officiating: the pre-game checklist, to tick off at the rink. The ticks stay on this device until Start over.
//
// From the pre-game chapters of USA Hockey's Basic, Intermediate and Advanced Officials Manuals (2025), in our own words.
// [group, icon, [[id, what to do, detail?]…]]. Ids are saved, so keep them when the words change.
import { G } from '../../shared/planner/g.js';
import { esc } from '../../shared/planner/util.js';
import { ACT } from '../../shared/planner/actions.js';
import { saveSettings } from '../../shared/planner/data.js';
import { closeDrawer } from '../../shared/planner/files.js';
import { openModal } from '../../shared/planner/menu.js';

export const OF_PREGAME=[
  ['At home','🎒',[
    ['kit','Everything is in the bag','Black helmet and half shield, sweater, armbands, skates, two whistles, laces, tape measure.'],
    ['rules','League and age-group rules read again','Period length, penalty times, tag-up, body checking.'],
    ['mind','A quiet moment to picture a few plays','See yourself in position for an icing, a rush and a scramble.']]],
  ['At the rink','🏟',[
    ['early','Arrived at least 30 minutes early'],
    ['crew','Talked it through with your partners','Hand pass and high stick, puck out of play, covering for each other, late changes, a net off its posts, intentional offside, trouble after the whistle.'],
    ['table','Met the off-ice officials','Clock and lights, how penalties go up and stack, suspended players, who watches the goal line and who decides.'],
    ['stretch','Stretched, off the ice']]],
  ['On the ice, 3 to 5 minutes before the teams','⛸',[
    ['ice','Ice, boards and glass','Nothing sticking out, no cracks or deep ruts, doors latch. If it isn’t safe, the game waits.'],
    ['nets','Both nets','No holes, posts pinned, frame straight. Look again before each period.'],
    ['clock','Clock, penalty benches and timekeeper ready'],
    ['laps','Warmed up in your own lanes','Turns, stops, starts and crossunders.']]],
  ['While the teams warm up','👀',[
    ['line','One of you watches the center red line','Teams stay on their own side.'],
    ['gear','Player equipment','Chin straps, facemasks, mouthpieces and neck protectors.'],
    ['card','Starting line-ups checked','Each linesman takes one team.'],
    ['anthem','Everyone knows where to stand for the anthem','Referee on the center dot, linesmen where the red line meets the circle, helmets off.']]]];
const pgOn=()=>G.settings.ofPregame||{}, pgAll=()=>OF_PREGAME.flatMap(g=>g[2]), pgHead=()=>{ const on=pgOn(), n=pgAll().filter(i=>on[i[0]]).length, all=pgAll().length; return n===all?`All ${all} done. Have a good game.`:`${n} of ${all} done`; };
ACT.pgOpen=()=>{ closeDrawer(); const on=pgOn(); openModal(`<div class="shead" style="margin-bottom:4px"><h3>☑ Pre-game checklist</h3><button class="btn" data-act="closeModal">Close</button></div><p class="note" id="pgN" aria-live="polite" style="margin:0 0 6px">${pgHead()}</p><div class="pgl">${OF_PREGAME.map(([name,icon,items])=>`<h4>${icon} ${esc(name)}</h4>${items.map(([id,t,d])=>`<button class="pgi" role="checkbox" aria-checked="${!!on[id]}" data-act="pgTick" data-v="${id}"><i aria-hidden="true"></i><span><b>${esc(t)}</b>${d?`<small>${esc(d)}</small>`:''}</span></button>`).join('')}`).join('')}</div><div class="row"><button class="btn" data-act="pgClear">↺ Start over</button></div>`); };
ACT.pgTick=b=>{ const id=b.dataset.v, on={...pgOn()}; if(on[id]) delete on[id]; else on[id]=1; G.settings.ofPregame=on; saveSettings(); b.setAttribute('aria-checked',String(!!on[id])); document.getElementById('pgN').textContent=pgHead(); };
ACT.pgClear=()=>{ G.settings.ofPregame={}; saveSettings(); ACT.pgOpen(); };
const pgCss=document.createElement('style'); pgCss.textContent=`.pgl h4{margin:12px 0 4px;font-size:14px;color:#475569}
.pgi{display:flex;gap:11px;align-items:flex-start;width:100%;min-height:44px;padding:8px 4px;border:0;border-bottom:1px solid #e2e8f0;background:none;color:#0f172a;text-align:left;font:inherit;cursor:pointer}
.pgi i{flex:none;width:24px;height:24px;border:2px solid #94a3b8;border-radius:7px;box-sizing:border-box}.pgi[aria-checked=true] i{border-color:#15803d;background:#15803d url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M4 10.5l4 4 8-9' fill='none' stroke='%23fff' stroke-width='3'/%3E%3C/svg%3E") center/20px}
.pgi b{display:block;font-size:15px;line-height:1.35}.pgi small{display:block;margin-top:1px;color:#475569;font-size:13px;line-height:1.35}.pgi[aria-checked=true] b{color:#475569}`; document.head.append(pgCss);
