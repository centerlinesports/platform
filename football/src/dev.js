// Development only (not in the built football.html): put every module's exports on window
// so the console and smoke tests can call them, as they can in the one-file build.
import * as g_ from '../../shared/planner/g.js';
import * as sport_ from './sport.js';
import * as constants_ from '../../shared/planner/constants.js';
import * as util_ from '../../shared/planner/util.js';
import * as data_ from '../../shared/planner/data.js';
import * as plays_ from './plays.js';
import * as drills_ from './drills.js';
import * as samples_ from './samples.js';
import * as storage_ from '../../shared/planner/storage.js';
import * as state_ from '../../shared/planner/state.js';
import * as geometry_ from '../../shared/planner/geometry.js';
import * as markup_ from './markup.js';
import * as draw_ from '../../shared/planner/draw.js';
import * as ui_ from './ui.js';
import * as highlight_ from '../../shared/planner/highlight.js';
import * as render_ from '../../shared/planner/render.js';
import * as edit_ from '../../shared/planner/edit.js';
import * as input_ from '../../shared/planner/input.js';
import * as anim_ from '../../shared/planner/anim.js';
import * as files_ from '../../shared/planner/files.js';
import * as video_ from '../../shared/planner/video.js';
import * as run_ from '../../shared/planner/run.js';
import * as people_ from '../../shared/planner/people.js';
import * as history_ from '../../shared/planner/history.js';
import * as library_ from '../../shared/planner/library.js';
import * as share_ from '../../shared/planner/share.js';
import * as parents_ from '../../shared/planner/parents.js';
import * as menu_ from '../../shared/planner/menu.js';
import * as ai_ from '../../shared/planner/ai.js';
import * as gistsync_ from '../../shared/gist-sync.js';
import * as sync_ from '../../shared/planner/sync.js';
import * as actions_ from '../../shared/planner/actions.js';
import * as playbook_ from '../../shared/planner/playbook.js';
import * as boot_ from '../../shared/planner/boot.js';
<<<<<<< HEAD
for (const m of [g_, sport_, constants_, util_, data_, plays_, drills_, samples_, storage_, state_, geometry_, markup_, draw_, ui_, highlight_, render_, edit_, input_, anim_, files_, video_, run_, people_, history_, library_, share_, menu_, ai_, gistsync_, sync_, actions_, playbook_, boot_]) Object.assign(window, m);
=======
for (const m of [sport_, constants_, util_, data_, samples_, storage_, state_, geometry_, markup_, draw_, ui_, highlight_, render_, edit_, input_, anim_, files_, video_, run_, people_, history_, library_, share_, parents_, menu_, ai_, gistsync_, sync_, actions_, playbook_, boot_]) Object.assign(window, m);
>>>>>>> origin/main
