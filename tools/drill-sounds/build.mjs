// Builds the tap-to-listen page: node tools/drill-sounds/build.mjs <out.html>
// The synth and the existing sounds are cut straight out of shared/planner/sound.js, so what the
// page plays is what a planner would play. new-sounds.js adds the sounds that are still on trial.
import fs from 'node:fs';
const at=p=>new URL(p,import.meta.url), src=fs.readFileSync(at('../../shared/planner/sound.js'),'utf8');
const cut=(a,b)=>{ const i=src.indexOf(a), j=src.indexOf(b,i); if(i<0||j<0) throw new Error('sound.js changed: cannot find '+(i<0?a:b)); return src.slice(i,j); };
const engine="const G={}, sndVol=()=>document.querySelector('#vol').value/100;\n"+cut('let sndCtx=null','// iPhone: the ring')+cut('// Building blocks.','// How far before the line').replace('export const','const')+fs.readFileSync(at('new-sounds.js'),'utf8');
fs.writeFileSync(process.argv[2],fs.readFileSync(at('page.html'),'utf8').replace('/*ENGINE*/',()=>engine));
