// 🛟 Safety & terms: the one place for "you decide what's safe", "not affiliated" and the links to the full terms.
//
// Where it shows: a row at the bottom of the ⋯ menu (every level, also when editing is locked), a line in the first-run
// level picker (level.js), Settings → Data & sync (menu.js), and in Hockey Officiating a line under its box in the Plans
// panel (officials.js). The full wording is /terms/ on the site: change both together.
//
// A pack opts in by importing this module after menu.js and actions.js. G.officialPage (officials.js) picks the wording
// for officials.
import { G } from './g.js';
import { ACT } from './actions.js';
import { closeMenu, openModal } from './menu.js';
import { SPORT, TERM } from 'sport/sport.js';

// The names a coach is most likely to connect with this sport.
const SAFETY_ORGS={hockey:'USA Hockey, the NHL',soccer:'U.S. Soccer, FIFA',football:'the NFL, the NCAA',basketball:'the NBA, the NCAA',
  baseball:'Little League, Major League Baseball',lacrosse:'USA Lacrosse, the NCAA',volleyball:'USA Volleyball, the NCAA'};
export const notAffiliated=()=>`Center Line Sports is independent. It isn't affiliated with or endorsed by ${SAFETY_ORGS[SPORT.id]?SAFETY_ORGS[SPORT.id]+' or ':''}any ${SAFETY_ORGS[SPORT.id]?'other ':''}league or governing body.`;
const safetyLink=(path,t)=>`<a class="btn" href="https://centerlinesports.app/${path}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;justify-content:center;text-decoration:none">${t}</a>`;

export function openSafety(){ closeMenu(); const off=!!G.officialPage;
  openModal(`<div class="shead" style="margin-bottom:6px"><h3>🛟 Safety &amp; terms</h3><button class="btn" data-act="closeModal">Close</button></div><div class="sfty">
  ${off?`<h4>The rulebook has the last word</h4><p>This app helps you learn and practice. If it differs from the current USA Hockey rulebook, your league or your supervisor, follow them.</p>`:''}
  <h4>You decide what's safe</h4><p>Drills, plays and AI suggestions are ideas, not instructions. Choose what fits ${off?'the age, skill and fitness of the officials on the ice':"your players' age and skill"}, check the ${TERM.surface} and the gear, and supervise.</p>
  <h4>If someone is hurt</h4><p>Stop, get help, and follow your league's injury and concussion rules. This app doesn't give medical advice.</p>
  <h4>Not affiliated</h4><p>${notAffiliated()}</p>
  <h4>Free, and "as is"</h4><p>There's no warranty. The full terms say what that means.</p>
  <div class="row" style="justify-content:flex-start">${safetyLink('terms/#safety','Terms')}${safetyLink('privacy/','Privacy')}${safetyLink('license/','License')}</div></div>`); }
ACT.safety=openSafety;
const safetyCss=document.createElement('style'); safetyCss.textContent='.sfty h4{margin:12px 0 2px;font-size:15.5px}.sfty p{margin:0;line-height:1.45}.sfty .row{margin-top:14px}'; document.head.append(safetyCss);
G.safetyOn=true;
