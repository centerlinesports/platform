// The short names hockey's starter drills are written with (drills.js, drillsgames.js, drillsskills.js).
// O object, P player, G goalie, L line, Arc points around a circle.
// The rink and the rules for lines are explained at the top of drills.js.
export const pkO=(type,x,y,extra={})=>({type,x,y,...extra});
export const pkP=(role,num,team,x,y)=>pkO('player',x,y,{role,num,team});
export const pkG=(team='B',x=185.5)=>pkP('G',1,team,x,42.5);
export const pkL=(kind,pts,step,color='#111827',extra={})=>({kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x,y})),...extra});
export const pkBlu='#2563eb', pkRed='#dc2626', pkGrn='#16a34a', pkOrg='#ea580c';
// Points around a circle, for figure-8s and crossovers (start angle a0, sweep in degrees).
export const pkArc=(cx,cy,r,a0,sweep,n=8)=>Array.from({length:n+1},(_,i)=>{ const a=(a0+sweep*i/n)*Math.PI/180; return [Math.round((cx+r*Math.cos(a))*10)/10,Math.round((cy+r*Math.sin(a))*10)/10]; });
