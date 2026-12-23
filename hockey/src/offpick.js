// ＋ New plan in Hockey Officiating: what is in the window. The window itself is shared: shared/planner/planpick.js.
//
//   Practices               the clinic, skating, and working with 2, 3 or 4 officials
//   By USA Hockey manual    a card for each manual that has practices (offmanual.js), in the manual's color and order
//   Make the call           a card for each subject; folded at first, because this is the longest section
//
// A new plan shows up by itself: a practice with a manual under that manual, a "Make the call" plan with no group below under
// Puck and goals. The coach planner keeps its own ＋ New plan window.
import { ACT } from '../../shared/planner/actions.js';
import { closeDrawer } from '../../shared/planner/files.js';
import { openPlanPick } from '../../shared/planner/planpick.js';
import { OFFICIAL_PLANS } from './offdrills.js';
import { OF_LEVELS } from './offlevel.js';
import { ofMins, ofOn } from './officials.js';

// The card colors. The four manuals' colors mean the manual, so the subjects use others.
const OPK_TONES={'Basic manual':'green','Intermediate manual':'blue','Advanced manual':'amber','Four-official manual':'red','Lines and spots':'teal','Penalties':'violet','Puck and goals':'pink','Official’s eyes':'blue'};
const OPK_CALLS={'Lines and spots':['ofIcing','ofOffside','ofSpots','ofAlign','ofLines'],'Penalties':['ofDelayed','ofEnds','ofPens','ofBody','ofIntf','ofSticks','ofPshot'],'Puck and goals':[],'Official’s eyes':['ofEyes','ofEyesL','ofEyesR']};
export const opkSec=t=>t.train?'call':t.manual?'man':'ice';
const opkGroup=t=>t.train?/ manual$/.test(t.name)?'By manual':Object.keys(OPK_CALLS).find(g=>OPK_CALLS[g].includes(t.id))||'Puck and goals':t.manual||'';
const opkCap=s=>s.charAt(0).toUpperCase()+s.slice(1);
// On its card a plan needs less of a name: badge 1 and "Skating and face-offs" under Basic manual, "Icing" under Make the call.
const opkName=t=>{ const m=t.manual&&t.name.match(/^\D*(\d+): (.*)$/); return m?{n:m[1],name:opkCap(m[2])}:{name:opkCap(t.name.replace(t.train?/^Make the call: /:/^Working with /,''))}; };
const opkGroups=(sec,names)=>names.map(name=>({name,tone:OPK_TONES[name],items:OFFICIAL_PLANS.filter(t=>opkSec(t)===sec&&opkGroup(t)===name).map(t=>({act:'ofPlan',v:t.id,...opkName(t),small:t.train?`${t.drills.length} plays`:`${ofMins(t)} min`}))}));
export const ofPick=at=>openPlanPick({key:'officials',at,blank:'ofBlank',note:'Pick a template. You get your own copy to change.',sections:[
  {id:'ice',name:'Practices',groups:opkGroups('ice',[''])},
  {id:'man',name:'By USA Hockey manual',groups:opkGroups('man',OF_LEVELS)},
  {id:'call',name:'Make the call',shut:true,groups:opkGroups('call',[...Object.keys(OPK_CALLS),'By manual'])}]});
// The subjects for the 🙋 Make the call card (offhome.js), which has its own rows for Official's eyes.
export const opkCalls=()=>opkGroups('call',[...Object.keys(OPK_CALLS).filter(g=>g!=='Official’s eyes'),'By manual']).filter(g=>g.items.length);
const opkCoach=ACT.newPlanMenu;
ACT.newPlanMenu=b=>ofOn()?ofPick():opkCoach(b);
// 📘 Practices by manual, under the cards (offhome.js): the same window, at that section.
ACT.ofManuals=()=>{ closeDrawer(); ofPick('man'); };
