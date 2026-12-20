// Builds lacrosse.html, the one-file app, from the shared planner core (shared/planner/)
// and the lacrosse pack in src/. The work is done by shared/planner/build.mjs.
//
//   node build.mjs          write lacrosse.html
//   node build.mjs --check  exit 1 if lacrosse.html or how-to.html is out of date (CI runs this)
//
// It also turns HOW-TO-USE.md into how-to.html (see howto.mjs).
import { buildPlanner } from '../shared/planner/build.mjs';
import { howtoPage } from './howto.mjs';

buildPlanner({ sport: 'lacrosse', title: 'Lacrosse Plans: How to use', accent: '#1e3a8a', howtoPage });
