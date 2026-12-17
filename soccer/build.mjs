// Builds soccer.html, the one-file app, from the shared planner core (shared/planner/)
// and the soccer pack in src/. The work is done by shared/planner/build.mjs.
//
//   node build.mjs          write soccer.html
//   node build.mjs --check  exit 1 if soccer.html or how-to.html is out of date (CI runs this)
//
// It also turns HOW-TO-USE.md into how-to.html (see howto.mjs).
import { buildPlanner } from '../shared/planner/build.mjs';
import { howtoPage } from './howto.mjs';

buildPlanner({ sport: 'soccer', title: 'Soccer Plans: How to use', accent: '#15803d', howtoPage });
