// Startup for the Hockey Practice Planner. Most of the app is the planner core every sport
// shares (shared/planner/); this folder holds the hockey pack: sport.js (facts and words),
// rink.js (NHL or International rink size), markup.js (drawing the rink), ui.js (hockey-only controls) and samples.js (sample plan,
// templates, tags), with drills.js the starter drill pack. The imports below are also the order build.mjs joins the files in.
import './sport.js';
import './rink.js';
import '../../shared/planner/constants.js';
import '../../shared/planner/util.js';
import '../../shared/planner/data.js';
import './drills.js';
import './samples.js';
import '../../shared/planner/storage.js';
import '../../shared/planner/state.js';
import '../../shared/planner/geometry.js';
import './markup.js';
import '../../shared/planner/draw.js';
import './ui.js';
import '../../shared/planner/highlight.js';
import '../../shared/planner/render.js';
import '../../shared/planner/edit.js';
import '../../shared/planner/input.js';
import '../../shared/planner/anim.js';
import '../../shared/planner/files.js';
import '../../shared/planner/video.js';
import '../../shared/planner/run.js';
import '../../shared/planner/people.js';
import '../../shared/planner/history.js';
import '../../shared/planner/library.js';
import '../../shared/planner/drillclean.js';
import '../../shared/planner/share.js';
import '../../shared/planner/parents.js';
import '../../shared/planner/menu.js';
import '../../shared/help-chat.js';
import '../../shared/planner/ask.js';
import '../../shared/planner/ai.js';
import '../../shared/gist-sync.js';
import '../../shared/planner/sync.js';
import '../../shared/planner/actions.js';
import '../../shared/planner/season.js';
import '../../shared/planner/tour.js';
import '../../shared/planner/bench.js';
import '../../shared/planner/landscape.js';
import '../../shared/planner/back.js';
import '../../shared/planner/review.js';
import '../../shared/planner/playbook.js';
import '../../shared/planner/exchange.js';
import '../../shared/planner/view3d.js';
import '../../shared/planner/rig3d.js';
import '../../shared/planner/faceoff3d.js';
import '../../shared/planner/sound.js';
import '../../shared/planner/level.js';
import '../../shared/planner/stats.js';
import '../../shared/planner/boot.js';
import { startPlanner } from '../../shared/planner/boot.js';
import { $ } from '../../shared/planner/util.js';
import { logoSVG } from './ui.js';

(()=>{ const sp=$('#splash'); $('#splashLogo').innerHTML=logoSVG(false,Math.min(220,innerWidth*0.28)); const hide=()=>{ sp.classList.add('hide'); setTimeout(()=>sp.remove(),500); }; sp.addEventListener('click',hide); setTimeout(hide,2200); })();
startPlanner();
