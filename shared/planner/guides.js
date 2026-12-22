// 📖 How it works: short picture guides for coaches, one window with a page per topic.
//   send    📤 Sending a practice to your team (link, team page, PDF, video)
//   plans   💾 Where your plans live, and how not to lose them
//   sync    🔄 Sync on all your devices
//   rink    📵 At the rink with no signal
//   ai      ✨ AI: three ways, who pays
//   parents 👪 What parents and players can see
// Opened from ⋯ → Help → 📖 How it works, ⋯ → 🔗 Share → How sending works, and the
// "How does sending work?" link in the Share plan and Parent & player windows.
// Text and inline pictures only, no network: every page works offline.
import { G } from './g.js';
import { closeMenu, openModal } from './menu.js';
import { modal } from './state.js';
import { SPORT, TERM } from 'sport/sport.js';
import { esc } from './util.js';

/* ================= little pictures (inline SVG) ================= */
const GC='#334155';
const gPhone=(x,y=14)=>`<rect x="${x}" y="${y}" width="22" height="40" rx="5" fill="${GC}"/><rect x="${x+2.5}" y="${y+5}" width="17" height="30" rx="1.5" fill="#fff"/>`;
const gTablet=(x,y=12)=>`<rect x="${x}" y="${y}" width="34" height="44" rx="4" fill="${GC}"/><rect x="${x+3}" y="${y+3.5}" width="28" height="37" rx="1.5" fill="#fff"/>`;
const gLaptop=(x,y=16)=>`<rect x="${x+4}" y="${y}" width="40" height="27" rx="3" fill="${GC}"/><rect x="${x+7}" y="${y+3}" width="34" height="21" rx="1" fill="#fff"/><path d="M${x} ${y+30}h48l-3 4H${x+3}z" fill="${GC}"/>`;
const gCoach=(x,y=8)=>`<rect x="${x}" y="${y}" width="30" height="54" rx="6" fill="#0b1f3a"/><rect x="${x+3.5}" y="${y+6}" width="23" height="42" rx="2" fill="#f8fbff"/><path d="M${x+15} ${y+6}v42" stroke="#c8102e" stroke-width="1.6"/><path d="M${x+3.5} ${y+20}h23M${x+3.5} ${y+34}h23" stroke="#4fa8d8" stroke-width="1.2"/>`;
const gArrow=(x1,x2,y=35,c='#64748b')=>`<path d="M${x1} ${y}h${x2-x1-8}" stroke="${c}" stroke-width="2.2" stroke-dasharray="5 4"/><path d="M${x2-8} ${y-6}l8 6-8 6z" fill="${c}"/>`;
const gTwo=(x1,x2,y=35,c='#64748b')=>`<path d="M${x1+8} ${y}h${x2-x1-16}" stroke="${c}" stroke-width="2.2" stroke-dasharray="5 4"/><path d="M${x2-8} ${y-6}l8 6-8 6zM${x1+8} ${y-6}l-8 6 8 6z" fill="${c}"/>`;
const gCloud=(x,y=12,lock=true)=>`<path d="M${x+14} ${y+42}a12 12 0 0 1-1-24 17 17 0 0 1 32-4 13 13 0 0 1 16 14 10 10 0 0 1-3 14z" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.5"/>${lock?`<rect x="${x+24}" y="${y+24}" width="16" height="12" rx="2" fill="#c8102e"/><path d="M${x+27} ${y+24}v-3a5 5 0 0 1 10 0v3" fill="none" stroke="#c8102e" stroke-width="2"/>`:''}`;
const gDoc=(x,y,c,t)=>`<path d="M${x} ${y}h20l8 8v30a2 2 0 0 1-2 2H${x}a2 2 0 0 1-2-2V${y+2}a2 2 0 0 1 2-2z" fill="${c}"/><text x="${x+13}" y="${y+28}" font-size="8" font-weight="800" fill="#fff" text-anchor="middle" font-family="system-ui,sans-serif">${t}</text>`;
const gNoSig=(x,y)=>`<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="#15803d" stroke-width="2"/><path d="M${x-9} ${y-2}a13 13 0 0 1 18 0M${x-5.5} ${y+2.5}a7.5 7.5 0 0 1 11 0" fill="none" stroke="#15803d" stroke-width="2" stroke-linecap="round" opacity=".45"/><circle cx="${x}" cy="${y+7}" r="1.8" fill="#15803d"/><path d="M${x-10} ${y-10}l20 20" stroke="#15803d" stroke-width="2.4" stroke-linecap="round"/>`;
const gRink=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h*.3}" fill="#f8fbff" stroke="#94a3b8" stroke-width="1.5"/><path d="M${x+w/2} ${y}v${h}" stroke="#c8102e" stroke-width="2"/><path d="M${x+w*.33} ${y}v${h}M${x+w*.67} ${y}v${h}" stroke="#4fa8d8" stroke-width="1.6"/><path d="M${x+w*.18} ${y+h*.7}C${x+w*.35} ${y+h*.15} ${x+w*.55} ${y+h*.2} ${x+w*.78} ${y+h*.45}" stroke="#1d4ed8" stroke-width="1.8" fill="none"/><circle cx="${x+w*.18}" cy="${y+h*.7}" r="3.5" fill="#1d4ed8"/><circle cx="${x+w*.78}" cy="${y+h*.45}" r="3.5" fill="#c8102e"/>`;
const gEye=(x,y)=>`<path d="M${x-14} ${y}q14-13 28 0q-14 13-28 0z" fill="#fff" stroke="${GC}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="4.5" fill="${GC}"/>`;
const pic=(label,body)=>`<svg class="gdpic" viewBox="0 0 330 68" role="img" aria-label="${esc(label)}">${body}</svg>`;

/* ================= the pages ================= */
const ON='<span class="gdb on">📶 Needs signal</span>', OFF='<span class="gdb off">✈︎ Works with no signal</span>';
// Each card: ic, t (title), rows [[label, text]...], net (badges html), note, act/btn (a button to the feature).
const PAGES=()=>[
 {id:'send',ic:'📤',tab:'Sending',title:'Sending a practice to your team',
  pic:pic("The coach's phone sends to players' phones, tablets and computers",gCoach(4)+gArrow(42,100)+gPhone(112)+gPhone(146)+gTablet(182)+gLaptop(228)+gLaptop(282)),
  lead:'<b>Players need nothing extra.</b> No app to install and no account. It opens on any iPhone, iPad, Android, Mac or PC, in the browser they already have.',
  cards:[
   {ic:'🔗',t:'Plan link',rows:[['Best for','One practice, sent in a text or email.'],['Players see',`Every drill drawn and playing on the ${TERM.surface}. They can keep a copy.`]],net:`${ON} the first time ${OFF} after that`,act:'sharePlan',btn:'Share plan link'},
   {ic:'👪',t:'Team page',rows:[['Best for','The whole season, with one link families can bookmark.'],['Players see','The practices you tick, plus your message. It updates itself when you sync.']],net:`${ON} for new practices ${OFF} shows the last one`,note:'Needs 🐙 GitHub sync (Settings → Data & sync → Advanced).',act:'parentLink',edit:1,btn:'Parent & player link'},
   {ic:'📄',t:'PDF',rows:[['Best for','Printing, or families who like paper.'],['Players see','Every drill as a picture, with your notes. It does not move.']],net:`${OFF} once they have it`,act:'sendTeam',v:'pdf',btn:'Send as PDF'},
   {ic:'🎬',t:'Video',rows:[['Best for','Showing the whole practice in motion.'],['Players see','One video: a title card, then each drill’s name and the drill playing. It plays in Photos or any video app.']],net:`${OFF} once they have it`,act:'sendTeam',v:'video',btn:'Send as video'}],
  soon:'<b>📤 Send to team</b> (⋯ → 🔗 Share → Send to team) does Link, PDF or Video in one window, then opens your phone’s share sheet.',soonAct:'sendTeam',soonBtn:'📤 Send to team',
  tip:`<b>No signal at the ${esc(TERM.surface)}?</b> Ask players to open the link once at home on Wi‑Fi. After that the app and the practice open without internet. Sending a text or email needs signal; AirDrop works without it.`},
 {id:'plans',ic:'💾',tab:'Your plans',title:'Where your plans live, and how not to lose them',
  pic:pic('Plans stay on your device, with a backup file and sync to your own account',gCoach(10)+gArrow(48,98)+gDoc(108,14,'#475569','JSON')+`<text x="122" y="64" font-size="9" fill="#475569" text-anchor="middle" font-family="system-ui,sans-serif">Backup</text>`+gTwo(150,196)+gCloud(200)+`<text x="232" y="64" font-size="9" fill="#475569" text-anchor="middle" font-family="system-ui,sans-serif">Sync</text>`+gPhone(282)),
  lead:'<b>Your plans are saved on this device, in this browser.</b> There is no Center Line Sports server holding them, so a backup or Sync is what keeps them safe.',
  cards:[
   {ic:'⬆︎',t:'Back up',rows:[['How','⋯ → Backup & import → Export all plans. It saves one file you can keep anywhere.'],['Reminder','Every 7 days (change it in Settings). On a Mac or PC it can save the backup by itself.']],net:OFF,act:'exportAll',edit:1,btn:'Export all plans'},
   {ic:'🔄',t:'Sync',rows:[['What','The same plans on your iPhone, iPad and computer. Easiest: a 🔢 sync code, no account.'],['Safe','Encrypted on your device before it leaves.']],net:ON,act:'guide',v:'sync',btn:'How Sync works'},
   {ic:'⚠️',t:'Ways plans get lost',rows:[['Private window','A private or incognito window forgets everything when it closes.'],['Clearing data','Clearing history or website data removes them. So does a new phone, until you import or sync.']]},
   {ic:'📱',t:'iPhone and iPad',rows:[['Two places','Safari and the Home Screen app keep separate plans.'],['Move them','Export in Safari, then import in the Home Screen app. Or turn on Sync in both.']]}],
  tip:'<b>Habit that saves a season:</b> export a backup after each big planning session, and keep the file in iCloud Drive, Google Drive or email.'},
 {id:'sync',ic:'🔄',tab:'Sync',title:'Sync on all your devices',
  pic:pic('Your phone, tablet and computer share the same plans, encrypted',gPhone(8)+gTwo(36,104)+gCloud(112)+gTwo(180,236)+gTablet(244)+gLaptop(282,20)),
  lead:'<b>Sync keeps the same plans on every device you coach from.</b> Pick a way in ⚙︎ Settings → 💾 Data & sync. Plans are encrypted on your device before they leave it.',
  cards:[
   {ic:'🔢',t:'Sync code (easiest)',rows:[['How','Tap Start a sync code on your first device. On the others, tap I have a code and type it.'],['Good to know','Automatic, no account. One code works in every Center Line planner. If it says Coming soon, use iCloud Drive or Manual for now.']],net:`${ON} to sync ${OFF} to plan`,act:'openSync',edit:1,btn:'Open Data & sync'},
   {ic:'☁️',t:'iCloud Drive',rows:[['How','Save to iCloud Drive on one device, then Open from iCloud Drive on the other.'],['Good to know','You tap to save. Each save is also a backup.']],net:ON},
   {ic:'📁',t:'Manual',rows:[['How','Export all plans, AirDrop or email the file, then Import plans on the other device.'],['Good to know','No account. AirDrop works with no signal.']],net:OFF},
   {ic:'🐙',t:'GitHub (Advanced)',rows:[['How','Automatic, with a free GitHub account of your own.'],['Good to know','Needed for the 👪 team page, which updates after each sync.']],net:ON}],
  tip:'<b>Keep your sync code to yourself:</b> anyone with it can see and change your synced plans. Changes made with no signal sync the next time you’re online.'},
 {id:'rink',ic:'📵',tab:'No signal',title:`At the ${TERM.surface} with no signal`,
  pic:pic(`The planner works on the ${TERM.surface} with no signal`,gCoach(10)+gRink(70,10,180,50)+gNoSig(290,34)),
  lead:'<b>After the first visit, the planner opens with no internet.</b> Open it once on Wi‑Fi (and once after each update) and it is ready wherever you are.',
  cards:[
   {ic:'✅',t:'Works with no signal',rows:[['Plans','Open, edit and build plans and drills.'],['Practice',`▶︎ Run practice, 🏟 Bench mode, play drills on the ${TERM.surface}${SPORT.id==='hockey'?', 🧊 3D view':''}.`],['Help','💬 Ask a question (the offline answers), PDF and video.']],net:OFF},
   {ic:'📶',t:'Needs signal',rows:[['Online','✨ AI tools, 🔄 Sync, sending links, team page updates, the drill exchange.']],net:ON},
   {ic:'🧭',t:'Before you leave home',rows:[['Checklist','Open today’s plan, let it sync, and save a PDF if you like paper on the bench.']]},
   {ic:'👟',t:'Your players',rows:[['Tip','Players who open your link once at home on Wi‑Fi can watch the drills at the rink with no signal.']]}]},
 {id:'ai',ic:'✨',tab:'AI',title:'AI: three ways, who pays',
  pic:pic('Three ways to use AI: none, your own key, or your Claude app',`<rect x="6" y="12" width="92" height="46" rx="10" fill="#f1f5f9" stroke="#cbd5e1"/><text x="52" y="40" font-size="13" font-weight="700" fill="#334155" text-anchor="middle" font-family="system-ui,sans-serif">No AI</text><rect x="118" y="12" width="92" height="46" rx="10" fill="#e8effd" stroke="#93c5fd"/><text x="164" y="33" font-size="13" font-weight="700" fill="#1d4ed8" text-anchor="middle" font-family="system-ui,sans-serif">Your key</text><text x="164" y="49" font-size="10" fill="#1d4ed8" text-anchor="middle" font-family="system-ui,sans-serif">🔵 Coach</text><rect x="230" y="12" width="92" height="46" rx="10" fill="#f3e8ff" stroke="#c4b5fd"/><text x="276" y="33" font-size="13" font-weight="700" fill="#6d28d9" text-anchor="middle" font-family="system-ui,sans-serif">Claude app</text><text x="276" y="49" font-size="10" fill="#6d28d9" text-anchor="middle" font-family="system-ui,sans-serif">🟣 Pro</text>`),
  lead:'<b>AI is optional.</b> The planner is free and has no server, so AI runs on your own account and you pay the AI company directly, if anything.',
  cards:[
   {ic:'⚪',t:'No AI',rows:[['Cost','Free.'],['You get','Everything else: drawing, plans, playbook, sharing, PDF, video.']],net:OFF},
   {ic:'🔑',t:'Your own key',rows:[['Who','Claude, ChatGPT or Gemini. 🔵 Coach level and up.'],['Cost','About 1¢ to 5¢ a drill. Gemini has a free tier. Setup takes about 2 minutes.']],net:ON,act:'aiSettings',edit:1,btn:'AI settings'},
   {ic:'🟣',t:'Your Claude app',rows:[['Who','🟣 Pro level. No key: copy the request, paste Claude’s answer.'],['Cost','Uses the Claude plan you already have.']],net:ON},
   {ic:'💬',t:'Links from Claude',rows:[['How','Add the free Center Line skill to Claude. Ask for a drill in any chat and tap its ▶︎ link.'],['Cost','Your Claude plan. Nothing to set up in the planner.']],net:ON,act:'claudeLinks',btn:'From the Claude app'}],
  tip:'<b>Your key stays on this device.</b> It is sent only to the AI company you picked, never to Center Line Sports.'},
 {id:'parents',ic:'👪',tab:'Parents',title:'What parents and players can see',
  pic:pic('Families see only what you choose, read-only',gCoach(10)+gArrow(48,112)+gCloud(118)+gArrow(186,236)+gPhone(244)+gEye(300,34)),
  lead:'<b>Families see only what you choose, and they can’t change anything.</b> Links and the team page are read-only.',
  cards:[
   {ic:'📋',t:'What’s in it',rows:[['Practices','Only the ones you tick, with each drill, its notes (you can turn notes off), video links and your message.']]},
   {ic:'🏷',t:'Names',rows:[['Off by default','Players show as positions, like F1 and D2.'],['If you turn them on','First names and numbers only.']]},
   {ic:'🚫',t:'Never in it',rows:[['Kept on your device','Attendance, last names, groups, your other plans and your AI key.']]},
   {ic:'🔒',t:'Private and temporary',rows:[['Team page','Encrypted. Only people with the link can read it.'],['Clean-up','Practices drop off a week after their date. Turn the page off any time.']],act:'parentLink',edit:1,btn:'Parent & player link'}]}];

/* ================= the window ================= */
G.guideId='send';
export function openGuides(id){ closeMenu(); const all=PAGES(), p=all.find(x=>x.id===id)||all.find(x=>x.id===G.guideId)||all[0]; G.guideId=p.id;
  const card=c=>`<section class="gdway"><h4><span class="gdic">${c.ic}</span>${esc(c.t)}</h4>${c.rows.map(([l,t])=>`<p><b>${esc(l)}</b> ${esc(t)}</p>`).join('')}
    ${c.net?`<p class="gdnet">${c.net}</p>`:''}${c.note?`<p class="gdnote">${esc(c.note)}</p>`:''}
    ${c.act&&(!c.edit||G.editMode)?`<button class="btn sm" data-act="${c.act}"${c.v?` data-v="${c.v}"`:''}>${esc(c.btn)}</button>`:''}</section>`;
  openModal(`<div class="gdtabs" role="tablist">${all.map(x=>`<button role="tab" aria-selected="${x===p}" class="${x===p?'on':''}" data-act="guide" data-v="${x.id}">${x.ic} ${esc(x.tab)}</button>`).join('')}</div>
   <h3>${p.ic} ${esc(p.title)}</h3>${p.pic}<p class="gdok">${p.lead}</p>
   <div class="gdgrid">${p.cards.map(card).join('')}</div>
   ${p.soon?`<div class="gdsoon">${p.soon}${p.soonAct&&G.editMode?`<br><button class="btn sm pri" data-act="${p.soonAct}">${esc(p.soonBtn)}</button>`:''}</div>`:''}${p.tip?`<p class="note">${p.tip}</p>`:''}
   <div class="row"><button class="btn pri" data-act="closeModal">Got it</button></div>`);
  const m=modal.querySelector('.mcard'); m.classList.add('wide','guides'); m.scrollTop=0;
  const on=m.querySelector('.gdtabs .on'); if(on) on.scrollIntoView({block:'nearest',inline:'center'}); }
export const openSendHelp=()=>openGuides('send');
export const guideAct=b=>openGuides(b&&b.dataset?b.dataset.v:'');

// The "How does sending work?" link that other windows put beside their buttons.
export const sendHelpLink=()=>`<button class="gdlink" data-act="sendHelp">How does sending work?</button>`;

(()=>{ const st=document.createElement('style'); st.textContent=`.mcard.guides{max-width:760px}
.gdtabs{display:flex;gap:6px;overflow-x:auto;margin:-4px -4px 10px;padding:4px;scrollbar-width:thin}
.gdtabs button{flex:none;border:1px solid #cbd5e1;background:#fff;border-radius:999px;padding:6px 12px;font-size:13.5px;font-weight:600;color:#334155;cursor:pointer;min-height:36px}
.gdtabs button.on{background:#0b1f3a;border-color:#0b1f3a;color:#fff}
.gdpic{display:block;width:100%;max-width:330px;height:auto;margin:0 auto 6px}
.gdok{margin:4px 0 10px;padding:8px 12px;border-radius:10px;background:#e6f4ea;color:#14532d;border:1px solid #bbe3c6}
.gdgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.gdway{border:1px solid var(--line,#e2e8f0);border-radius:12px;padding:10px 12px;background:#fff;display:flex;flex-direction:column;gap:3px}
.mcard .gdway h4{margin:0 0 2px;font-size:16px;text-transform:none;letter-spacing:0;color:#0f172a;display:flex;gap:6px;align-items:center}
.gdic{min-width:24px;height:24px;border-radius:7px;background:#f1f5f9;display:inline-flex;align-items:center;justify-content:center;font-size:14px;font-weight:800;color:#0b1f3a}
.gdway p{margin:0;font-size:13.5px;line-height:1.4}.gdway p b{display:block;font-size:11.5px;color:#64748b;font-weight:700}
.gdnet{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;margin-top:4px!important;font-size:12.5px!important;color:#475569}
.gdb{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap}
.gdb.on{background:#e8effd;color:#1d4ed8}.gdb.off{background:#e6f4ea;color:#15803d}
.gdnote{color:#92400e}.gdway .btn.sm{margin-top:auto;align-self:flex-start;font-size:13px;padding:6px 10px}.gdway p+.btn.sm{margin-top:8px}
.gdsoon{margin:10px 0 4px;padding:10px 12px;border-radius:10px;border:1px solid #bfdbfe;background:#eff6ff;color:#1e3a8a;font-size:13.5px}.gdsoon .btn{margin-top:8px}
.gdlink{border:0;background:none;padding:2px 0;color:#1d4ed8;font-weight:600;font-size:13.5px;text-decoration:underline;cursor:pointer}
@media (max-width:560px){.gdgrid{grid-template-columns:minmax(0,1fr)}}`; document.head.append(st); })();
