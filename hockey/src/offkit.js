// 🦓 Hockey Officiating: the short names the officials' drills are written with.
// Same rink and line rules as drills.js. Blue (team A) attacks to the right. The players' benches are
// along the top boards (y=0); the penalty benches and the timekeeper are along the bottom (y=85).
export const oP=(role,num,team,x,y)=>({type:'player',role,num,team,x,y});
export const oR=(tag,x,y)=>({type:'ref',tag,x,y}), oL=(tag,x,y)=>({type:'linesman',tag,x,y});
export const oPuck=(x,y)=>({type:'puck',x,y}), oTxt=(text,x,y,size=2.6)=>({type:'text',text,x,y,size,color:'#475569'});
export const oG=()=>oP('G',1,'B',185.5,42.5);
export const oLn=(kind,step,pts,color='#111827',extra={})=>({kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x,y})),...extra});
export const oBlu='#2563eb', oRed='#dc2626', oRef='#ea580c', oLin='#9333ea';
