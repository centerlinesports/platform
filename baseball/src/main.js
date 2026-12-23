// Startup for the Baseball Practice Planner. Most of the app is the planner core every sport
// shares (shared/planner/); this folder holds the baseball pack: sport.js (facts and words),
// markup.js (drawing the field), ui.js (baseball-only controls), plays.js and drills.js (the
// Playbook's formations and starter plays, the starter drill pack) and samples.js (sample plan,
// templates, tags). The imports below are also the order build.mjs joins the files in.
import './sport.js';
import '../../shared/planner/constants.js';
import '../../shared/planner/util.js';
import '../../shared/planner/data.js';
import './plays.js';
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
import '../../shared/planner/guides.js';
import '../../shared/help-chat.js';
import '../../shared/planner/ask.js';
import '../../shared/planner/ai.js';
import '../../shared/gist-sync.js';
import '../../shared/planner/sync.js';
import '../../shared/planner/actions.js';
import '../../shared/planner/planpick.js';
import '../../shared/planner/syncways.js';
import '../../shared/install-guide.js';
import '../../shared/planner/install.js';
import '../../shared/apps-home.js';
import '../../shared/planner/appshome.js';
import '../../shared/planner/season.js';
import '../../shared/planner/planlist.js';
import '../../shared/planner/tour.js';
import '../../shared/planner/bench.js';
import '../../shared/planner/landscape.js';
import '../../shared/planner/back.js';
import '../../shared/planner/review.js';
import '../../shared/planner/send.js';
import '../../shared/planner/playbook.js';
import '../../shared/planner/view3d.js';
import '../../shared/planner/rig3d.js';
import '../../shared/planner/faceoff3d.js';
import '../../shared/planner/quality3d.js';
import '../../shared/planner/uniform3d.js';
// view3d.js calls into hockey's Game look (quality, scoreboard, stops), so every sport with 3D needs these four.
import '../../shared/planner/gear3d.js';
import '../../shared/planner/mitts3d.js';
import '../../shared/planner/pads3d.js';
import '../../shared/planner/game3d.js';
import '../../shared/planner/athlete3d.js';
import '../../shared/planner/court3d.js';
import './scene3d.js';
import './players3d.js';
import '../../shared/planner/voice.js';
import '../../shared/planner/vary.js';
import '../../shared/planner/level.js';
import '../../shared/planner/tutorials.js';
import '../../shared/planner/sidebar.js';
import '../../shared/planner/stats.js';
import '../../shared/planner/boot.js';
import { startPlanner } from '../../shared/planner/boot.js';

startPlanner();
