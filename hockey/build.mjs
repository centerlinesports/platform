// Builds hockey.html, the one-file app, from the shared planner core (shared/planner/)
// and the hockey pack in src/. The work is done by shared/planner/build.mjs.
//
//   node build.mjs          write hockey.html
//   node build.mjs --check  exit 1 if hockey.html or how-to.html is out of date (CI runs this)
//
// It also turns HOW-TO-USE.md into how-to.html (see howto.mjs).
import { buildPlanner } from '../shared/planner/build.mjs';
import { howtoPage } from './howto.mjs';

buildPlanner({ sport: 'hockey', title: 'Hockey Plans: How to use', accent: '#1d4ed8', howtoPage });
