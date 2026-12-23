// 👁 Show me the call, the second way to use a make-the-call play: nothing is asked. The play runs, the right official
// makes the call at the right moment (one whistle, the arm, the signal by the real 3D official), and the face-off spot lights up.
//
// Also here, because it draws on the same layer: tapping the face-off spot on the rink to answer (ofTap).
// officials.js calls ofShowFrame on every frame and owns the card; this file fills it.
import { G } from '../../shared/planner/g.js';
import { ACT } from '../../shared/planner/actions.js';
import { animDraw, animPause, animPlay, buildTimeline, computeFrame } from '../../shared/planner/anim.js';
import { lineGeom } from '../../shared/planner/geometry.js';
import { KIND } from './sport.js';
import { toWorld } from '../../shared/planner/input.js';
import { sndPlay, soundOn } from '../../shared/planner/sound.js';
import { board, rosterOf, stage, world } from '../../shared/planner/state.js';
import { esc } from '../../shared/planner/util.js';
import { voSay } from '../../shared/planner/voice.js';
import { O3, o3Event, o3Wide, o3Lines, o3On, o3Ready, o3Stop, o3View, o3Want } from './show3d.js';
import { pnRoute } from './offcalls5.js';
import { OF_DOTS, OF_NETS } from './offshow.js';
import { signalClip } from './sigclips.js';
import { signalById, sigBy } from './signals.js';

export const ofModeNow=()=>{ const m=G.settings.ofMode; return m==='show'||m==='eyes'&&G.drill&&G.drill.eyes?m:'ask'; };
export const ofShowOn=()=>G.settings.ofMode==='show'&&!(G.plan&&G.plan.mix); // a 🎲 mixed game is always Make the call
export const ofModeH=()=>`<div class="ofmrow"><div class="ofmode" role="group" aria-label="How calls work">${[['ask','🙋 Make the call'],['show','👁 Show me the call'],...(G.drill&&G.drill.eyes?[['eyes','🦓 Official’s eyes']]:[])].map(([v,n])=>`<button data-act="ofMode" data-v="${v}" aria-pressed="${v===ofModeNow()}">${n}</button>`).join('')}</div>${ofShowOn()?`<div class="ofmode of3v" role="group" aria-label="Rink view">${[['3d','🧊 3D'],['flat','▭ Flat']].map(([v,n])=>`<button data-act="ofView" data-v="${v}" aria-pressed="${(v==='3d')===(G.cam==='3d')}">${n}</button>`).join('')}</div>`:''}</div>`;

/* ---------------- drawing on the rink ---------------- */
const ofLay=document.createElementNS('http://www.w3.org/2000/svg','g'); ofLay.id='ofLayer'; ofLay.setAttribute('pointer-events','none'); world.append(ofLay);
const ofUp=(x,y,h)=>`<g transform="translate(${x} ${y}) rotate(${-G.rot||0})">${h}</g>`;
export const ofClear=()=>{ ofLay.innerHTML=''; };
const ofSpotH=(p,c='#16a34a')=>`<circle class="ofpulse" cx="${p[0]}" cy="${p[1]}" r="5" fill="${c}" fill-opacity=".18" stroke="${c}" stroke-width="1.3"/><circle cx="${p[0]}" cy="${p[1]}" r="1.5" fill="${c}"/>`;
export function ofDrawSpots(right,wrong){ ofLay.innerHTML=(right||[]).map(p=>ofSpotH(p)).join('')+(wrong?`<path d="M${wrong[0]-2.6} ${wrong[1]-2.6}l5.2 5.2m0 -5.2l-5.2 5.2" stroke="#dc2626" stroke-width="1.5" stroke-linecap="round"/>`:''); }
function ofMark(ev,spots){ const p=ev.o&&G.frame&&G.frame.pos[ev.o.id]; let h='';
  for(const o of ev.also||[]){ const q=o&&G.frame&&G.frame.pos[o.id]; if(q) h+=`<circle cx="${q.x}" cy="${q.y}" r="4.1" fill="none" stroke="#f97316" stroke-width="1.2"/>`; }
  if(p){ if(ev.point) for(const s of ev.to?[ev.to]:spots.slice(0,1)){ const dx=s[0]-p.x, dy=s[1]-p.y, L=Math.hypot(dx,dy)||1; if(L>20) h+=`<path d="M${p.x+dx/L*12} ${p.y+dy/L*12}L${s[0]-dx/L*6.5} ${s[1]-dy/L*6.5}" stroke="#f97316" stroke-width="1.1" stroke-dasharray="2.4 1.8" stroke-linecap="round" fill="none"/>`; }
    h+=`<circle cx="${p.x}" cy="${p.y}" r="4.1" fill="none" stroke="#f97316" stroke-width="1.2"/>`;
    if(ev.w) h+=[6,8.4,10.8].map((r,i)=>`<circle class="oftweet" style="animation-delay:${i*.14}s" cx="${p.x}" cy="${p.y}" r="${r}" fill="none" stroke="#f97316" stroke-width="1"/>`).join('');
    const to=ev.icon==='🫱'&&(ev.to||ev.point&&spots[0]);
    if(to){ const an=Math.atan2(to[1]-p.y,to[0]-p.x); h+=`<g transform="translate(${p.x+Math.cos(an)*8.4} ${p.y+Math.sin(an)*8.4}) rotate(${an*180/Math.PI}) scale(1 ${Math.cos(an)<0?-1:1})"><text text-anchor="middle" dominant-baseline="central" font-size="6.4">${ev.icon}</text></g>`; }
    else { const top=G.rot?0:(p.y<42?1:-1); h+=ofUp(p.x,p.y+(G.rot?0:top*8.2),`<text ${G.rot?'x="8.5"':''} text-anchor="middle" dominant-baseline="central" font-size="6.4">${ev.icon}</text>`); } }
  const m=ev.mark&&G.frame&&G.frame.pos[ev.mark.id]; if(m) h+=`<circle cx="${m.x}" cy="${m.y}" r="4.3" fill="none" stroke="#dc2626" stroke-width="1.3" stroke-dasharray="2 1.2"/>`+ofUp(m.x,m.y,`<g transform="translate(${G.rot?9:0} ${G.rot?0:7.6})"><rect x="-4" y="-2.6" width="8" height="5.2" rx="1.6" fill="#dc2626"/><text text-anchor="middle" dominant-baseline="central" font-size="4" font-weight="800" fill="#fff">${esc(ev.no||"")}</text></g>`);
  ofLay.innerHTML=(ev.spot?spots.map(s=>ofSpotH(s)).join(''):'')+h; }

/* ---------------- the moments of a play ---------------- */
// When the puck last goes over the line at x, moving right, as [step, time].
export function ofWhen(steps,x){ const pk=G.drill.objects.find(o=>o.type==='puck'), keep=G.A, kf=G.frame; let hit=null, was=null; if(!pk) return null;
  steps.forEach((st,si)=>{ for(let t=0;t<=st.dur;t+=.04){ G.A={...keep,steps,si,t}; computeFrame(); const q=G.frame.pos[pk.id]; if(!q) break; if(was!=null&&was<=x&&q.x>x) hit=[si,t]; was=q.x; } }); G.A=keep; G.frame=kf; return hit; }
// In Make the call, a play about the blue line stops for the question right as the puck gets over it: that is when the call is made.
const ofStops=new WeakMap();
export function ofStopAt(c){ const st=G.A.steps; if(!/^(off|on)$/.test(c.show||'')) return null; let m=ofStops.get(st); if(!m) ofStops.set(st,m=new Map()); if(!m.has(c)) m.set(c,ofWhen(st,OF_IN)); return m.get(c); }
const OF_IN=126.4, OF_GL=190.2;
export function ofMoments(c,steps){ const L=t=>G.drill.objects.find(o=>o.type==='linesman'&&o.tag===t), n=Math.min(c.after,steps.length)-1, end=[n,steps[n].dur], late=(m,s=.18)=>m?[m[0],Math.min(steps[m[0]].dur,m[1]+s)]:end;
  // When the puck is sent down the ice: the last pass or shot from behind the red line to past it (not a touch on the way).
  const shot=()=>{ const all=G.drill.lines.filter(l=>/shot|pass/.test(l.kind)).sort((a,b)=>b.step-a.step||b.points[1].x-a.points[1].x), l=all.find(l=>l.points[0].x<100.5&&l.points[l.points.length-1].x>100)||all[0]; return [(l?l.step:1)-1,(l&&+l.delay||0)+.3]; }, line=()=>late(ofWhen(steps,OF_IN),.02), L1=L('L1'), L2=L('L2');
  const up=(o,at,say)=>({at,o,sig:'delayed',icon:'✋',head:'Arm up',say});
  // A possible icing: the back linesman calls it out loud with the arm up. The front linesman decides. Waved off, the arm comes down.
  const icing=(say='Shot from behind the red line, so it can be icing. The back linesman calls it and raises an arm.')=>({...up(L2,shot(),say),voice:'Icing!',hold:2.2,peek:1,head:'Call “Icing!”, arm up'});
  if(c.act&&!c.show) return ofActs(c,steps,{L,end,up,shot,late,icing});
  switch(c.show){
    // A penalty (c.pen: who, the words, the minutes). The manual's order: arm up, whistle when that team has the puck, stop,
    // point, say color, number and penalty, signal; then to the penalty bench, stop, and say and signal it again. The
    // minutes are only said at the bench: the manual keeps minor or major out of the first call.
    case 'pen': { const R=G.drill.objects.find(o=>o.type==='ref'), q=c.pen, p=G.drill.objects.find(o=>o.type==='player'&&o.team===q.team&&o.role===q.role&&o.num===q.num), r=rosterOf(p), no=r&&r.num||q.num, col=q.team==='A'?'Blue':'Red', E=i=>[i-1,steps[i-1].dur];
      const wait=+q.at<c.after; // the other team still has the puck, so it is a delayed penalty
      return [...(wait?[{...up(R,E(q.at),`${col} ${no} fouls, but ${q.team==='A'?'Red':'Blue'} still has the puck. Play goes on.`),mark:p,no}]:[]),{at:E(c.after),o:R,sig:'stopup',icon:'✋',w:1,mark:p,no,head:wait?'One whistle':'Arm up, one whistle',say:wait?`${col} has touched the puck, so the delay is over.`:`${col} ${no} fouls, and ${q.team==='A'?'Red':'Blue'} does not have the puck, so play stops now.`},
        {at:E(c.after+1),o:R,sig:c.sig,icon:'🫱',hold:4.2,mark:p,no,head:'Stop, point, say it, signal it',voice:`${col}, ${no}, ${q.name}.`,say:''},
        {at:[Math.min(c.after+1,steps.length-1),.05],o:R,icon:'',cam:1,follow:1,head:'To the penalty bench',say:'Three quick strides forward, then turn and skate backward, eyes on the players.'},
        {at:E(steps.length),o:R,sig:c.sig,icon:'🗣',stop:1,big:1,spot:1,head:'At the penalty bench: say it and signal it again',voice:`${col}, number ${no}. ${q.mins}, ${q.name}.`,say:''}]; }
    case 'off': return [{at:line(),o:L1,sig:'offside',icon:'🫱',w:1,stop:1,point:1,spot:1,then:ofOffed,head:'Whistle, and point to the face-off spot',say:'Offside. Linesman 1 blows it the moment the puck is over the line, and points straight to where it will be dropped.'}];
    case 'on': return [{at:line(),o:L1,sig:'washout',icon:'👐',stop:1,head:'Washout: onside',say:'No whistle. Both arms sweep out, and play goes on.'}];
    case 'tag': return [up(L1,line(),'Delayed offside. Linesman 1 lets play go on and waits.'),{at:end,o:L1,sig:'offside',icon:'🫱',w:1,stop:1,point:1,spot:1,then:ofOffed,head:'Whistle, and point to the face-off spot',say:'Offside. The arm that was up comes down and points to where the puck will be dropped.'}];
    case 'tagdown': return [up(L1,line(),'Delayed offside. Linesman 1 lets play go on and waits.'),{at:end,o:L1,sig:null,pic:'👍',icon:'👍',stop:1,head:'Arm down: play on',say:'Everyone cleared at the same moment, so there is no whistle.'}];
    case 'tagstay': return [up(L1,line(),'Delayed offside. Linesman 1 lets play go on and waits.'),{at:end,o:L1,sig:'delayed',icon:'✋',stop:1,head:'Arm stays up: play on',say:'No whistle yet. Linesman 1 keeps watching the line.'}];
    case 'ice': return [icing(),{at:late(ofWhen(steps,OF_GL)),o:L1,sig:'stopup',icon:'✋',w:1,stop:1,then:ofIced,head:'Whistle: icing',say:'The front linesman blows it as the puck crosses the goal line.'}];
    case 'noice': return [icing(),{at:end,o:L1,sig:'washout',icon:'👐',stop:1,keep:1,head:'Washout: no icing',voice:'No!',say:'The front linesman waves it off.'},{wait:2.6,o:L2,sig:'delayed',same:1,cam:1,icon:'✋',head:'Arm down: play on',say:'The back linesman sees the washout and drops the arm. Play goes on.'},{wait:1.2,o:L2,sig:null,cam:1,pic:'👇',icon:'👇',head:'Arm down: play on',say:'No whistle.'}];
    case 'nowait': return [{at:end,o:L1,sig:'washout',icon:'👐',stop:1,head:'No icing: play on',say:'It was never a possible icing, so nobody’s arm goes up. A washout tells everyone.'}];
    case 'short': return [{at:end,o:L2,sig:'washout',icon:'👐',stop:1,head:'Washout: no icing',say:'The back linesman sees the team is short-handed and waves it off.'}];
    case 'goal': return [icing('It can be icing, until it goes in the net.'),{at:end,o:L1,sig:'offside',icon:'🫱',w:1,stop:1,spot:1,head:'Whistle: goal',say:'It went straight in, so it is a goal, not icing.'}];
  }
  return [{at:end,o:null,sig:c.sig,icon:'',w:c.stop?1:0,stop:1,spot:1,head:String(c.opts[c.ans]),say:''}]; }

/* ---------------- every other call (offshow.js, OF_ACTS) ---------------- */
const ofCol=t=>t==='A'?'Blue':'Red', ofWho=([team,role,num])=>{ const o=G.drill.objects.find(o=>o.type==='player'&&o.team===team&&o.role===role&&o.num===num), r=rosterOf(o); return {o,no:r&&r.num||num,col:ofCol(team)}; };
function ofActs(c,steps,{L,end,up,shot,late,icing}){ const a=c.act, R=G.drill.objects.find(o=>o.type==='ref'), by=k=>L(k)||R, o=by(a.by), E=i=>[i-1,steps[i-1].dur], q=a.who&&ofWho(a.who), ref=o===R, evs=[], tag=x=>x===R?'The referee':'Linesman '+x.tag.slice(1), bench=a.bench&&[a.bench==='A'?77.5:122.5,2];
  if(a.arm) evs.push({...up(R,E(a.arm[0]),a.arm[1]),...(q?{mark:q.o,no:q.no}:{})});
  if(a.armIce) evs.push(icing());
  const at=a.at?E(a.at):a.armIce?late(ofWhen(steps,OF_GL)):end, w={at,o,w:1,stop:1}, spot={wait:3.2,o:by(a.by2||a.by),sig:'offspot',icon:'🫱',point:1,spot:1,head:'Point to the face-off spot',say:a.say2||`${tag(by(a.by2||a.by))} points to where the puck will be dropped.`};
  switch(a.do){
    case 'stop': return [...evs,{...w,sig:'stopup',icon:'✋',...(q?{mark:q.o,no:q.no}:{}),...(a.at?{stop:0}:{}),head:a.arm&&a.by==='R'?'One whistle':'Whistle, arm up',say:a.say},...(a.sig?[{wait:2.4,o:by(a.by2||a.by),sig:a.sig,icon:'🫱',loop:1,head:'Signal: '+a.head2.toLowerCase(),say:'So everyone knows why play stopped.'}]:[]),a.at?{...spot,wait:0,at:end,stop:1}:a.sig?{...spot,wait:3.8}:spot];
    case 'goal': return [...evs,{...w,sig:'goal',icon:'🫱',to:OF_NETS[a.net||'B'],spot:1,head:'Whistle, and point to the net: goal',say:a.say}];
    case 'nogoal': return [...evs,{...w,...(a.play?{w:0}:{}),sig:a.sig||'washout',icon:a.sig?'🙅':'👐',head:a.head2?'Whistle: '+a.head2.toLowerCase():a.play?'Washout: no goal, play on':'Whistle and washout: no goal',say:a.say},...(a.spots===null||a.play?[]:[spot])];
    case 'wash': return [...evs,{at:end,o,sig:'washout',icon:'👐',stop:1,head:'Washout: play on',say:a.say}];
    case 'hold': return [...evs,{at:end,o,sig:'delayed',icon:'✋',stop:1,head:'Arm stays up: play on',say:a.say}];
    case 'eject': { const col=ofCol(a.team), C=G.drill.objects.find(p=>p.role==='C'&&p.team===a.team), l1=L('L1'), far=a.by==='L2'; // the center goes out: words only, no thumb
      const out={o:l1,sig:'say',to:[C.x,C.y],stop:1,icon:'🗣',pic:'🗣',head:'Send the center out',voice:`${col}, you’re out.`,say:'Said once, without pointing at the player. Any teammate on the ice comes in.'};
      return a.by?[{at:end,o:by(a.by),sig:far?'offside':'offspot',icon:'🫱',w:far?1:0,stop:1,point:1,to:a.team==='A'?OF_NETS.A:OF_NETS.B,head:`${far?'Whistle, and point':'Point, no whistle'}: ${col}’s end`,say:a.say},{...out,wait:3.2}]:[{...out,at:end}]; }
    case 'warn': return [{at:end,o,sig:'say',to:a.to,stop:1,hold:0,icon:'🗣',pic:'🗣',head:a.head||'Warn the bench',voice:a.voice,say:''}];
    case 'foul': return [...evs,...(a.first?[{at:[end[0],Math.max(0,end[1]-1.4)],o:R,sig:'say',to:[q.o.x,q.o.y],icon:'🗣',pic:'🗣',mark:q.o,no:q.no,head:'Talk first',voice:a.first,say:'Give the player a chance to keep the puck moving.'}]:[]),
      {...w,sig:'stopup',icon:'✋',...(q?{mark:q.o,no:q.no}:{}),then:ofReport,head:a.arm&&!a.after?'One whistle':'Whistle, arm up',say:a.say||(a.soon?`${q?q.col+' '+q.no:ofCol(a.bench)} breaks the rule while ${ofCol((a.bench||a.who[0])==='A'?'B':'A')} has the puck, so the arm goes up and play goes on until ${ofCol(a.bench||a.who[0])} touches it. This play skips ahead to the whistle.`:a.bench?`${tag(o)} stops play and tells the referee, who gives the penalty.`:a.arm?`Play is over, so ${q.col} ${q.no}’s penalty is called now.`:`${q.col} ${q.no} fouls, so play stops now.`)}]; }
  return [{at:end,o:null,sig:'',icon:'',pic:'👀',stop:1,head:'No whistle, no signal: '+(/play on|let/i.test(c.opts[c.ans])?'play on':'wait'),say:a.say}]; }
// Lines added to the run after the whistle, as steps of their own; the drill itself does not change.
function ofAdd(s,lines){ const A=s.A, pos=G.frame.pos, d=G.drill; G.drill={...d,objects:d.objects.map(o=>pos[o.id]?{...o,x:pos[o.id].x,y:pos[o.id].y}:o),lines}; let more; try{ more=buildTimeline(); } finally { G.drill=d; }
  const n=A.si+1; A.steps=[...A.steps.slice(0,n),...more]; A.si=n; A.t=0; A.done=false; s.coast=false; return {n,more}; }
// The referee reports a penalty: up to the player, stop, say it and signal it, then skate backward to the penalty bench and do it again.
function ofReport(s){ const a=s.c.act, all=G.drill.objects, pos=G.frame.pos, R=all.find(o=>o.type==='ref'), q=a.who&&ofWho(a.who), q2=a.also&&ofWho(a.also), t=a.bench||a.who[0], col=ofCol(t), oth=ofCol(t==='A'?'B':'A'), c=s.c, at=q?pos[q.o.id]:{x:t==='A'?77.5:122.5,y:3}, bench={x:t==='A'?97:103,y:74}, P=pos[R.id];
  const {stop,turn}=pnRoute(P,{x:Math.max(8,Math.min(192,at.x)),y:Math.max(4,Math.min(81,at.y))},bench,all.filter(o=>o!==R&&/player|linesman/.test(o.type)&&pos[o.id]).map(o=>pos[o.id])), ln=(k,step,kind,p,v)=>({id:'ofr'+k,kind,color:'#ea580c',step,actor:R.id,delay:0,speed:v,points:p.map(({x,y})=>({x,y}))});
  const {n,more}=ofAdd(s,[ln(1,1,'skate',[P,stop],2),ln(2,2,'skate',[stop,turn],1.6),ln(3,3,'back',[turn,bench],2.6)]), known=signalById(c.sig)&&!/icing|delayed/.test(c.sig||'')?c.sig:a.shot?'penshot':a.after&&signalById(a.call)?a.call:/hooking|tripping|slashing|interference/.test(a.call)?a.call:null, sig=known||(a.bench?'offspot':'say');
  const words=a.bench?`${col} bench minor, ${a.call}.`:q2?`${q.col}, ${q.no}, ${a.call}. ${q2.col}, ${q2.no}, ${a.call}.`:`${q.col}, ${q.no}, ${a.call}.${a.shot?' Penalty shot.':''}`, full=a.bench?`${col} bench minor. ${a.mins}, ${a.call}.`:q2?`${q.col}, number ${q.no}, and ${q2.col}, number ${q2.no}. ${a.mins} each, ${a.call}.`:a.shot?`Penalty shot for ${oth}. ${q.col}, number ${q.no}, ${a.call}.`:`${q.col}, number ${q.no}. ${a.mins}, ${a.call}.`;
  s.evs.push({at:[n,more[0].dur],o:R,sig,icon:'🫱',pic:'🗣',hold:4.2,...(q?{mark:q.o,no:q.no}:{to:[t==='A'?77.5:122.5,2],point:1}),head:known?'Stop, point, say it, signal it':a.bench?'Stop, point to the bench, say it':'Stop, face the player, say it',voice:words,say:known||a.bench?'':'This one has no signal of its own.'},
    {at:[n+1,.05],o:R,icon:'',cam:1,follow:1,head:'To the penalty bench',say:'Three quick strides forward, then turn and skate backward, eyes on the players.'},
    {at:[n+2,more[2].dur],o:R,sig:known||'say',icon:'🗣',pic:'🗣',stop:1,big:1,spot:1,head:known?'At the penalty bench: say it and signal it again':'At the penalty bench: say it again',voice:full,say:a.shot?`${oth} may choose the two minutes instead.`:''}); animPlay(); }

/* ---------------- after an icing whistle ---------------- */
// Everyone goes to the face-off at the other end. The back linesman skates backward to the dot with the arms folded, the
// front linesman brings the puck, hands it over and goes on behind the net to the blue line, and the referees and players
// take their places. Order and places: the officials manuals. The front linesman's way round the nets: Kurt.
// These steps are added to the run, not to the drill, so a question never shows them early. Points are written for a
// face-off at the bottom dot (31, 64.5) and flipped for the top one.
function ofIced(s){ const A=s.A, dot=(s.c.spot||[[31,64.5]])[0], my=y=>dot[1]>42.5?y:85-y, all=G.drill.objects, pos=G.frame.pos, lines=[], go=(o,step,kind,pts,sec,delay=0,x={})=>{ if(!o) return; const l={id:'ofi'+lines.length,kind,color:'#111827',step,actor:o.id,delay,points:pts.map(([x,y])=>({x,y})),...x}; l.speed=lineGeom(l.points).len/(KIND[kind].speed*sec); lines.push(l); };
  const L=t=>all.find(o=>o.type==='linesman'&&o.tag===t), L1=L('L1'), L2=L('L2'), refs=all.filter(o=>o.type==='ref').sort((a,b)=>pos[b.id].x-pos[a.id].x), [R1,R2]=refs, puck=all.find(o=>o.type==='puck'), at=o=>[pos[o.id].x,pos[o.id].y], P=at(puck), far=my(P[1])<50;
  const l2=at(L2), dd=Math.hypot(31-l2[0],my(71)-l2[1]), k=Math.min(.5,14/dd), start=[l2[0]+(31-l2[0])*k,l2[1]+(my(71)-l2[1])*k], hand=[36.2,my(71.5)];
  go(L1,1,'skate',[at(L1),P],2.4,0,{fwd:1}); go(L2,1,'skate',[l2,start],2.2,.2);
  go(L1,2,'carry',[P,...(far?[[196,my(34)],[196,my(50)],[188,my(66)]]:[]),[168,my(74)],[100,my(75)],hand],7.6); go(L2,2,'back',[start,[31,my(71)]],5.2);
  if(R1){ const q=at(R1), q2=[q[0]-8,q[1]]; go(R1,1,'skate',[q,q2],1.6,.8); go(R1,2,'skate',[q2,[100,my(12)],[13,my(20.5)]],7.2); }
  if(R2){ go(R2,2,'skate',[at(R2),[90,42.5]],3.6,.4); go(R2,3,'back',[[90,42.5],[81,my(64)]],2.6,.6); }
  go(L1,3,'skate',[hand,[27,my(75)],[12,my(70)],[5,my(52)],[4.5,my(24)],[10,my(10)],[26,my(6)],[68,my(12)]],4.8,1.3);
  lines.push({id:'ofip',kind:'pass',color:'#111827',step:3,actor:puck.id,delay:.1,speed:.5,points:[{x:hand[0]-2,y:hand[1]},{x:31.6,y:my(71)}]});
  const W={A:[[28.2,64.5],[27.5,48],[27.5,81],[17,58],[18,47]],B:[[33.8,64.5],[34.5,48],[34.5,81],[66,66],[66,46]]};
  for(const t of ['A','B']){ const ps=all.filter(o=>o.type==='player'&&o.team===t&&o.role!=='G').sort((a,b)=>(a.role==='D')-(b.role==='D')), spots=[...W[t]]; ps.slice(0,5).forEach((o,i)=>{ const w=o.role==='D'&&spots.length>1?spots.splice(Math.max(0,spots.length-(ps.length>i+1&&ps[i+1].role==='D'?2:1)),1)[0]:spots.shift(); go(o,2,'skate',[at(o),[w[0],my(w[1])]],6.2,.3+i*.25); }); }
  const crew=[L1,L2,...refs].filter(Boolean), two=refs.length>1, {n,more}=ofAdd(s,lines), end=[n+2,more[2].dur];
  O3.hand=A=>A.si===n+1?{puck:puck.id,a:L1.id}:A.si===n+2?{puck:puck.id,a:L1.id,b:L2.id,k:Math.max(0,Math.min(1,(A.t-.45)/.5))}:null; // in 3D the puck is in their hands

  s.evs.push({at:[n,.05],o:L2,sig:'offspot',icon:'🫱',point:1,spot:1,also:[L1],head:'Point to the face-off end',say:'Linesman 2 points, watches the players and takes three strides. Linesman 1 goes to get the puck.'},
    {at:[n+1,.3],o:L2,sig:'icing',cam:1,pair:1,icon:'🙅',spot:1,also:[L1],head:'Skate backward, arms crossed: icing',say:`Linesman 1 brings the puck${far?' behind the net and':''} down the ice.${two?' Both referees go to their face-off positions.':R1?' The referee goes to the face-off position.':''}`},
    {at:[n+1,5.3],o:L2,sig:'',cam:1,pair:1,icon:'',pic:'🧍',spot:1,also:[L1],head:'Arms down at the dot',say:'Linesman 2 waits there for the puck.'},
    {at:[n+2,.05],o:L1,sig:'',give:1,icon:'🤝',pic:'🤝',spot:1,also:[L2],head:'Hand off the puck',say:'Like a handshake, right hand to right hand or left to left.'},
    {at:[n+2,1.6],o:L1,sig:'',wide:1,icon:'',pic:'⛸️',spot:1,head:'Behind the net, up to the blue line',say:`Linesman 1 keeps going and takes the far side.${two?' The second referee backs up to the blue line.':''}`},
    {at:end,o:null,drop:L2,sig:'',icon:'',pic:'✅',spot:1,stop:1,wide:1,also:crew,head:'Everyone is in position',say:`Linesman 2 has the puck. Linesman 1 is just inside the blue line on the far side.${two?' One referee is on the goal line, the other just outside the blue line.':R1?' The referee is on the goal line.':''}`});
  animPlay(); }

// After an offside whistle, the same way: one official goes to the spot and the other brings the puck. The one who blew it
// takes the spot (officials manuals), but with three or four officials each linesman takes the face-offs in their own half,
// so a face-off all the way back in Blue's end is Linesman 2's. Points are written for a bottom dot and flipped for a top one.
function ofOffed(s){ const A=s.A, dot=(s.c.spot||[[120,64.5]])[0], my=y=>dot[1]>42.5?y:85-y, all=G.drill.objects, pos=G.frame.pos, lines=[], at=o=>[pos[o.id].x,pos[o.id].y], back=dot[0]<75;
  const go=(o,step,kind,pts,sec,delay=0,x={})=>{ if(!o||lineGeom(pts.map(([x,y])=>({x,y}))).len<1) return; const l={id:'ofo'+lines.length,kind,color:'#111827',step,actor:o.id,delay,points:pts.map(([x,y])=>({x,y})),...x}; l.speed=lineGeom(l.points).len/(KIND[kind].speed*sec); lines.push(l); };
  const L=t=>all.find(o=>o.type==='linesman'&&o.tag===t), T=L(back?'L2':'L1'), P=L(back?'L1':'L2'), R=all.find(o=>o.type==='ref'), puck=all.find(o=>o.type==='puck'), pk=at(puck), side=pk[0]<dot[0]?-1:1, hand=[dot[0]+5.2*side,my(71.5)], far=Math.hypot(pk[0]-dot[0],pk[1]-dot[1]), tn='Linesman '+T.tag.slice(1), pn='Linesman '+P.tag.slice(1);
  if(pk[0]>189||pk[0]<11) pk[1]=Math.max(8,Math.min(77,pk[1]));
  go(P,1,'skate',[at(P),pk],2.6,.3,{fwd:1}); go(T,1,back?'back':'skate',[at(T),[(at(T)[0]+dot[0])/2,(at(T)[1]+my(71))/2]],2.4,.3);
  go(P,2,'carry',[pk,...(far>40?[[(pk[0]+dot[0])/2,my(76)]]:[]),hand],Math.max(2.6,Math.min(6,far/17))); go(T,2,back?'back':'skate',[[(at(T)[0]+dot[0])/2,(at(T)[1]+my(71))/2],[dot[0],my(71)]],2.4);
  if(R) go(R,1,'skate',[at(R),back?[13,my(20.5)]:[148,my(15)]],5);
  go(P,3,'skate',[hand,[hand[0]+6*side,my(60)],back?[70,my(8)]:[127,my(5.5)]],3.4,1.2);
  lines.push({id:'ofop',kind:'pass',color:'#111827',step:3,actor:puck.id,delay:.1,speed:.5,points:[{x:hand[0]-2*side,y:hand[1]},{x:dot[0]+.6*side,y:my(71)}]});
  const W=back?{A:[[28.2,64.5],[27.5,48],[27.5,81],[17,58],[18,47]],B:[[33.8,64.5],[34.5,48],[34.5,81],[66,66],[66,46]]}:{A:[[117.2,64.5],[117,47],[110,78],[100,58],[101,38]],B:[[122.8,64.5],[123,47],[130,78],[140,58],[139,38]]};
  for(const t of ['A','B']) all.filter(o=>o.type==='player'&&o.team===t&&o.role!=='G').slice(0,5).forEach((o,i)=>{ const w=W[t][i]; go(o,1,'skate',[at(o),[w[0],my(w[1])]],5,.4+i*.25); });
  const {n,more}=ofAdd(s,lines), end=[n+2,more[2].dur];
  O3.hand=A=>A.si===n+1?{puck:puck.id,a:P.id}:A.si===n+2?{puck:puck.id,a:P.id,b:T.id,k:Math.max(0,Math.min(1,(A.t-.45)/.5))}:null;
  s.evs.push({at:[n,.05],o:P,sig:'',wide:1,icon:'',pic:'⛸️',spot:1,also:[T],head:`${pn} gets the puck`,say:back?`The face-off is in ${tn}’s half, so ${tn} takes it. Both keep the players in view.`:`${tn} blew it, so ${tn} goes to the spot. Both keep the players in view.`},
    {at:[n+2,.05],o:P,sig:'',give:1,icon:'🤝',pic:'🤝',spot:1,also:[T],head:'Hand off the puck',say:'Like a handshake, right hand to right hand or left to left.'},
    {at:end,o:null,drop:T,sig:'',icon:'',pic:'✅',spot:1,stop:1,wide:1,far:2.3,also:[T,P,R].filter(Boolean),head:'Everyone is in position',say:`${tn} has the puck. ${pn} hustled across the ice, just inside the nearest blue line.`});
  animPlay(); }

/* ---------------- running it ---------------- */
export const OFW={s:null}; window.OFW=OFW; // test hook
export function ofShowStop(){ const s=OFW.s; if(s){ clearTimeout(s.tm); cancelAnimationFrame(s.raf); } OFW.s=null; ofClear(); ofBigOff(); document.body.classList.remove('of3d'); if(s) o3Stop(); try{ if(s) speechSynthesis.cancel(); }catch(e){} }
// iPhone and iPad only let a page speak if its first words come from a tap: an empty line on every Play does that.
export function ofPrime(){ if(!ofShowOn()||!soundOn()||ofPrime.did) return; try{ speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); ofPrime.did=true; }catch(e){} }
const ofBigOff=()=>{ const b=document.getElementById('ofBig'); if(b) b.remove(); };
function ofBigOn(e){ ofBigOff(); const b=document.createElement('div'); b.id='ofBig'; const d3=o3On(); b.classList.toggle('d3',d3); b.innerHTML=(d3||!signalById(e.sig)?'':signalClip(signalById(e.sig)))+`<div class="ofbub">“${esc(e.voice)}”</div><button class="ofx" data-act="ofBigOff">Show the rink</button>`; b.classList.toggle('tall',stage.clientHeight>stage.clientWidth*.95); stage.append(b); }
ACT.ofBigOff=()=>{ ofBigOff(); if(o3On()) ACT.ofWide(); };
// box: the card. next: the buttons under the last moment, as html.
export function ofShowFrame(c,box,next,done){ if(c.act&&!c.spot) c=ofShowFrame.c&&ofShowFrame.c.act===c.act&&ofShowFrame.c.q===c.q?ofShowFrame.c:ofShowFrame.c={...c,spot:c.act.spots||undefined}; const A=G.A; let s=OFW.s;
  if(s&&s.end&&A.playing&&A.si===0&&A.t<=.05) s=null; // Play again from the start
  if(!s||s.A!==A||s.c!==c){ if(s&&s.end) return; ofShowStop(); s=OFW.s={A,c,box,next,done,k:0,evs:ofMoments(c,A.steps).map(e=>e.sig?{...e,sig:sigBy(e.sig,e.o&&e.o.type==='ref')}:e)}; ofCard(s,null); ofGate(s); }
  if(s.gate) return;
  if(s.end||s.coast) return; const e=s.evs[s.k]; if(!e||!e.at) return; if(s.now&&s.now.o) ofMark(s.now,c.spot||[]);
  if(A.si>e.at[0]||(A.si===e.at[0]&&A.t>=e.at[1]-1e-6)) ofFire(s,e); }
// In 3D the play waits at its start until the officials have loaded, twelve seconds at most.
function ofGate(s){ if(!o3Want()&&G.cam!=='3d'||!window.WebGLRenderingContext) return; s.gate=true; const t0=performance.now(), on=()=>OFW.s===s&&G.A===s.A;
  animPause(); setTimeout(()=>{ if(!on()) return; if(o3Want()&&G.cam!=='3d'){ O3.auto=true; o3View('3d'); ofCard(s,null); } const wait=()=>{ if(!on()) return; if(G.cam==='3d'&&!o3Ready()&&performance.now()-t0<12000){ if(performance.now()-t0>500&&!s.said){ s.said=true; ofCard(s,{head:'Getting the 3D officials ready…',say:'The first time takes a few seconds.',pic:'🧊'}); } s.tm=setTimeout(wait,150); return; } s.gate=false; if(G.cam==='3d') o3Lines(false); ofCard(s,null); animPlay(); }; wait(); },0); }
function ofFire(s,e){ s.k++; s.now=e; if(o3On()) o3Event(e,s.c.spot||[]); if(e.w) sndPlay('refTweet'); ofMark(e,s.c.spot||[]); const nx=s.evs[s.k], last=!nx&&!e.then; if(last){ s.end=true; s.done(); }
  if(e.voice&&soundOn()) voSay(e.voice,{flush:true}); if(e.big) ofBigOn(e);
  if(e.hold){ animPause(); s.tm=setTimeout(()=>{ if(OFW.s===s&&G.A===s.A&&!s.A.playing){ if(e.peek) o3Wide(); animPlay(); } },e.hold*1000); }
  if(e.stop) ofCoast(s,e); ofCard(s,e,last); if(nx&&nx.wait) s.tm=setTimeout(()=>{ if(OFW.s===s) ofFire(s,nx); },nx.wait*1000); }
// After the call everyone glides to a stop, instead of freezing.
function ofCoast(s,e){ const A=s.A; animPause(); s.coast=true; let k=1, was=performance.now(); const f=now=>{ if(OFW.s!==s||G.A!==A) return; const dt=Math.min(.05,(now-was)/1000); was=now; k-=dt/.9; const d=A.steps[A.si].dur; if(k<=0||A.t>=d){ if(e.then) s.tm=setTimeout(()=>{ if(OFW.s===s&&G.A===A) e.then(s); },o3On()?2600:900); return; } A.t=Math.min(d,A.t+dt*k*(G.speedMul||1)); animDraw(); ofMark(s.now,s.c.spot||[]); s.raf=requestAnimationFrame(f); }; s.raf=requestAnimationFrame(f); }
function ofCard(s,e,last){ const c=s.c, sg=e&&e.sig&&signalById(e.sig), who=e&&e.o?(e.o.type==='ref'?'Referee':'Linesman '+String(e.o.tag||'').replace(/\D/g,'')):'';
  const spot=e&&e.spot&&c.spot?(c.spot.length>1?'Face-off at either green spot.':'Face-off at the green spot.'):'';
  s.card=[e,last]; s.in3d=G.cam==='3d'; document.body.classList.toggle('of3d',s.in3d); s.box.innerHTML=`${ofModeH()}<div class="ofr ofshow">${G.cam==='3d'?'':`<div class="ofsig">${sg?signalClip(sg):`<div class="ofwait">${e&&e.pic||'👀'}</div>`}</div>`}<div class="oft2">${e?`<small>${esc(who)}</small><b>${esc(e.head)}</b>${e.voice?`<p class="ofsay">“${esc(e.voice)}”</p>`:''}<p>${esc(e.say)}${spot?` <strong>${spot}</strong>`:''}</p>${last?`<p>${esc(c.why||'')}</p>`:''}`:`<small>Watch the officials</small><b>${esc(String(c.q||'').replace(/\s*[^.!?]*\?\s*$/,'')||'Watch the play.')}</b>`}</div></div><div class="ofo"><button data-act="ofAgain">↺ Watch again</button>${soundOn()?'':'<button data-act="ofSound">🔇 Sound is off</button>'}${last?s.next():''}</div>`; s.box.hidden=false; }

// Flat shows the signal beside the words and 3D shows it on the ice, so the card is drawn again when the view changes.
G.hooks.ui.push(()=>{ const s=OFW.s; if(s&&s.card&&!s.box.hidden&&s.in3d!==(G.cam==='3d')) ofCard(s,...s.card); return ''; });

/* ---------------- 📍 tap the spot ---------------- */
let ofTapFn=null;
export const ofCanTap=c=>Array.isArray(c.spot)&&!c.show&&(!G.cam||G.cam==='flat');
export function ofTap(fn){ ofTapFn=fn; ofLay.innerHTML=fn?OF_DOTS.map(p=>ofSpotH(p,'#1d4ed8')).join(''):''; board.style.cursor=fn?'pointer':''; }
board.addEventListener('pointerdown',e=>{ if(!ofTapFn) return; e.stopPropagation(); e.preventDefault(); const q=toWorld(e); let b=null, bd=15; for(const p of OF_DOTS){ const d=Math.hypot(p[0]-q.x,p[1]-q.y); if(d<bd){ bd=d; b=p; } } if(b){ const f=ofTapFn; ofTapFn=null; board.style.cursor=''; f(b); } },true);
ACT.ofSound=b=>{ ACT.soundTog(); ofPrime(); b.remove(); };
