// Fixed tables every sport shares: line kinds, views, net directions, storage keys.
// Sport facts (line names and speeds, roles, gear, rink or field size) come from the
// sport pack's sport.js, loaded through the "sport/" import map entry in app.html.
import { KIND, SPORT } from 'sport/sport.js';

/* ================= constants ================= */
// Saved-data names all come from the sport id, e.g. hockeyPlanner.v1 for hockey.
export const DBNAME=SPORT.id+'Planner';
export const STORE=DBNAME+'.v1', SSTORE=DBNAME+'.settings.v1';
export const APP_NAME=SPORT.name+'PracticePlanner'; // the "app" field in exported files and the sync gist
export const SYNC={key:DBNAME+'.sync.v1',file:SPORT.id+'-planner-sync.json',desc:SPORT.name+' Practice Planner sync (encrypted)',app:APP_NAME};
export const TITLE=SPORT.title||SPORT.name+' Plans';
export const LINE_KINDS=Object.keys(KIND);
export const isLineTool=t=>LINE_KINDS.includes(t);
// Lines that move a player (not the puck or ball). A pack can add its own with move:true (football's Block, Motion).
export const isSkate=k=>k==='skate'||k==='back'||k==='carry'||!!(KIND[k]&&(KIND[k].move||KIND[k].ball));
// Lines that move a player AND the puck or ball with them: carry, plus a pack's ball:true kinds (lacrosse's Dodge).
export const isCarry=k=>k==='carry'||!!(KIND[k]&&KIND[k].ball);
export const isLeftView=v=>v==='halfL'||v==='zoneL';
export const RED='#c8102e', BLUE='#0033a0';
export const FONT='font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" dy=".36em"';
export const NET_DIRS=[['up','↑ Up',270],['left','← Left',180],['right','→ Right',0],['down','↓ Down',90]];
export const netDirOf=o=>{ const r=((o.rot||0)%360+360)%360; const d=NET_DIRS.find(x=>x[2]===r); return d?d[0]:''; };
