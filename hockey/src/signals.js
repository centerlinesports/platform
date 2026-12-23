// ✋ Officials' signals, drawn as a moving figure (officials.js shows them on cards, in the quiz and
// after a call). Based on the Official Signals appendix of the USA Hockey rulebook, and on the Basic Officials Manual for the release; words are ours.
// The figure faces you, so its right arm is on your left. The whistle is in its left hand and the right one signals.
//
// A pose is [right elbow, right hand, left elbow, left hand]; a signal is two to four poses.
const HANG=[[29,60],[31,78],[71,60],[69,78]], sgR=(e,h)=>[e,h,HANG[2],HANG[3]], sgUp=sgR([33,22],[34,3]);
const FRONT=[[31,58],[44,56],[69,58],[56,56]];
export const SIGNALS=[
  {id:'icing',name:'Icing',cat:'Lines',how:'Both arms folded across the chest. The back linesman gives it after the whistle.',p:[[[31,60],[60,55],[69,60],[40,57]]]},
  {id:'washout',name:'Washout',cat:'Lines',how:'Both arms sweep out to the sides at shoulder height, palms down. No icing, no offside, no goal: play on.',p:[[[34,54],[52,47],[66,54],[48,47]],[[20,44],[3,43],[80,44],[97,43]]]},
  {id:'release',name:'Release',cat:'Lines',how:'One motion out to the side and diagonally down, with the arm closest to center ice. A linesman back outside the blue line tells the partner that the line is covered.',p:[[[30,56],[45,55],[71,60],[69,78]],sgR([19,53],[4,66])]},
  {id:'delayed',name:'Slow whistle / delayed penalty',cat:'Lines',how:'Right arm straight up, palm flat. The whistle waits in the other hand in front of the chest, not in the mouth, until you are ready to blow. Used for a possible icing, a delayed offside and a delayed penalty.',p:[sgUp]},
  {id:'goal',name:'Goal',cat:'Lines',how:'Point once at the net with the right hand while blowing the whistle.',p:[FRONT,sgR([20,54],[4,64])]},
  {id:'handpass',name:'Hand pass',cat:'Lines',how:'Open right hand starts down at the side and swings forward and up once.',p:[HANG,sgR([28,58],[34,48])]},
  {id:'boarding',name:'Boarding',cat:'Penalties',how:'Strike a closed fist into the open palm of the other hand, once.',p:[[[26,56],[34,48],[70,60],[54,57]],[[31,60],[50,57],[70,60],[54,57]]]},
  {id:'bodycheck',name:'Body checking',cat:'Penalties',how:'Palm of the right hand comes across to the left shoulder. For the no-body-checking levels.',p:[HANG,sgR([38,58],[62,42])]},
  {id:'butt',name:'Butt-ending',cat:'Penalties',how:'One forearm, fist closed, slides under the other forearm, which is held palm down.',p:[[[24,64],[40,66],[70,56],[42,56]],[[32,66],[58,64],[70,56],[42,56]]]},
  {id:'charging',name:'Charging',cat:'Penalties',how:'Closed fists rotate around each other in front of the chest.',p:[[[30,60],[48,50],[70,60],[52,62]],[[30,60],[54,56],[70,60],[46,56]],[[30,60],[52,62],[70,60],[48,50]],[[30,60],[46,56],[70,60],[54,56]]]},
  {id:'behind',name:'Checking from behind',cat:'Penalties',back:true,how:'Arm behind the back, elbow bent, forearm level with the ice.',p:[sgR([22,62],[52,64])]},
  {id:'cross',name:'Cross-checking',cat:'Penalties',push:true,how:'Both closed fists push straight forward from the chest.',p:[[[28,58],[42,50],[72,58],[58,50]],[[30,56],[41,58],[70,56],[59,58]]]},
  {id:'delay',name:'Delay of game',cat:'Penalties',push:true,how:'Open right hand goes across the chest, then straight out in front.',p:[sgR([32,60],[56,50]),sgR([31,56],[36,52])]},
  {id:'elbowing',name:'Elbowing',cat:'Penalties',how:'Tap one elbow with the other hand.',p:[[[34,60],[56,54],[73,62],[60,74]],[[36,62],[70,61],[73,62],[60,74]]]},
  {id:'roughing',name:'Roughing / fighting',cat:'Penalties',how:'One punch out to the side, arm extended from the shoulder.',p:[sgR([24,54],[34,46]),sgR([20,43],[3,42])]},
  {id:'head',name:'Head contact',cat:'Penalties',back:true,how:'Right palm on the back of the helmet.',p:[HANG,sgR([22,28],[43,17])]},
  {id:'highstick',name:'High-sticking',cat:'Penalties',how:'Both fists closed, one just above the other, at the side of the head.',p:[[[22,40],[33,25],[52,38],[33,16]]]},
  {id:'holding',name:'Holding',cat:'Penalties',how:'Clasp the left wrist (the whistle hand) with the right hand, out in front of the chest.',p:[[[30,60],[42,62],[70,62],[50,50]],[[32,60],[53,54],[70,62],[50,50]]]},
  {id:'facemask',name:'Holding the facemask',cat:'Penalties',how:'Closed fist in front of the face, palm in, pulled straight down once.',p:[sgR([28,42],[48,25]),sgR([30,58],[48,46])]},
  {id:'hooking',name:'Hooking',cat:'Penalties',push:true,how:'One hand in front of the other, as if holding a rope. Pull both in to the stomach once.',p:[[[30,57],[45,60],[70,50],[53,50]],[[25,62],[43,71],[75,60],[55,63]]]},
  {id:'interference',name:'Interference',cat:'Penalties',how:'Arms crossed and still in front of the chest, fists closed.',p:[[[33,62],[59,45],[67,62],[41,45]]]},
  {id:'kneeing',name:'Kneeing',cat:'Penalties',how:'Reach straight down and tap the right knee once with the right hand. Stay upright, both skates on the ice.',p:[HANG,sgR([30,70],[41,94])]},
  {id:'slashing',name:'Slashing',cat:'Penalties',how:'One chop of the hand across the other, straightened forearm.',p:[[[24,50],[36,40],[62,64],[44,70]],[[30,60],[50,64],[62,64],[44,70]]]},
  {id:'spearing',name:'Spearing',cat:'Penalties',push:true,how:'One jab forward with both hands together, then drop the hands to the sides.',p:[[[30,60],[46,58],[70,60],[52,58]],[[32,56],[47,48],[68,56],[53,48]],HANG]},
  {id:'tripping',name:'Tripping / clipping',cat:'Penalties',how:'Bend at the knees and waist, strike the side of the knee with a flat hand and follow through once. Head up, both skates on the ice.',p:[sgR([38,70],[42,97]),sgR([28,68],[24,92])]},
  {id:'unsport',name:'Unsportsmanlike / time-out',cat:'Penalties',how:'Make a “T” with both hands.',p:[[[28,58],[50,62],[72,46],[50,46]]]},
  {id:'misconduct',name:'Misconduct',cat:'Penalties',how:'Both hands on the hips, once.',p:[HANG,[[18,62],[37,74],[82,62],[63,74]]]},
  {id:'match',name:'Match penalty',cat:'Penalties',how:'Tap the top of the head with an open palm.',p:[sgR([24,20],[44,4]),sgR([24,24],[47,10])]},
  {id:'penshot',name:'Penalty shot',cat:'Penalties',how:'Arms crossed above the head, fists closed.',p:[[[30,20],[60,-2],[70,20],[40,-2]]]}];
// Not in the rulebook's list, so not in the signals window or the quiz: what "Show me the call" acts out.
const SIG_MORE=[{id:'offspot',name:'Point to the face-off spot',how:'An open palm to the face-off spot.',p:[FRONT,sgR([20,54],[4,64])]},
  {id:'offside',name:'Whistle, point to the spot',how:'Blow the whistle right away and, in the same motion, point an open palm straight to the face-off spot.',p:[FRONT,sgR([20,54],[4,64])]},
  {id:'stopup',name:'Whistle, arm up',how:'The arm stays up while the whistle blows.',p:[sgUp]}];
// Slow whistle, washout and the raised arm belong to the linesmen. These are the same three given by the referee (armbands).
export const SIG_REF={delayed:'armref',washout:'washref',stopup:'stopref'};
for(const [a,b] of Object.entries(SIG_REF)) SIG_MORE.push({...(SIGNALS.find(s=>s.id===a)||SIG_MORE.find(s=>s.id===a)),id:b});
export const sigBy=(id,ref)=>ref&&SIG_REF[id]||id; // the clip for a call, by who makes it
export const signalById=id=>SIGNALS.find(s=>s.id===id)||SIG_MORE.find(s=>s.id===id);

export function signalSVG(s,still){ const P=s.p, n=P.length, seq=n===1?P:[...P,P[0]], dur=(n>2?1.4:1.7);
  const pts=(q,a)=>a==='r'?`36,42 ${q[0]} ${q[1]}`:`64,42 ${q[2]} ${q[3]}`;
  // Two poses: hold each a moment. More: keep turning.
  const kt=n===2?'0;.3;.5;.85;1':seq.map((_,i)=>(i/(seq.length-1)).toFixed(2)).join(';'), vals=f=>(n===2?[P[0],P[0],P[1],P[1],P[0]]:seq).map(f).join(';');
  const an=(at,f)=>n===1||still?'':`<animate attributeName="${at}" dur="${dur}s" repeatCount="indefinite" keyTimes="${kt}" values="${vals(f)}"/>`;
  const end=still?P[n>2?0:n-1]:P[0];
  const arm=a=>{ const i=a==='r'?1:3, line=(w,c)=>`<polyline points="${pts(end,a)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${an('points',q=>pts(q,a))}</polyline>`;
    const grow=s.push&&n>1&&!still?`<animate attributeName="r" dur="${dur}s" repeatCount="indefinite" keyTimes="${kt}" values="${(n===2?(s.id==='hooking'?[6.4,6.4,4.2,4.2,6.4]:[4.2,4.2,6.4,6.4,4.2]):[4.2,6.4,4.2,4.2]).join(';')}"/>`:'';
    return line(10,'#0f172a')+line(7.6,'#fff')+(a==='r'?line(7.6,'#111').replace('<polyline','<polyline stroke-dasharray="3 3.4"').replace('stroke-linecap="round"',''):line(7.6,'#111').replace('<polyline','<polyline stroke-dasharray="3 3.4"').replace('stroke-linecap="round"',''))+
      `<circle cx="${end[i][0]}" cy="${end[i][1]}" r="4.2" fill="#f2c9a1" stroke="#0f172a" stroke-width="1.1">${an('cx',q=>q[i][0])}${an('cy',q=>q[i][1])}${grow}</circle>`; };
  const body=`<path d="M38 74L36 118M62 74L64 118" stroke="#111827" stroke-width="13" stroke-linecap="round"/><path d="M27 124H44M56 124H73" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round"/><path d="M26 128.5H45M55 128.5H74" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round"/>
   <rect x="33" y="35" width="34" height="42" rx="7" fill="#fff" stroke="#0f172a" stroke-width="1.4"/><path d="M39.5 36V76M46.5 36V76M53.5 36V76M60.5 36V76" stroke="#111" stroke-width="3.4"/>`;
  const headS=`<circle cx="50" cy="21" r="9.5" fill="#f2c9a1" stroke="#0f172a" stroke-width="1.2"/><path d="M39.6 20A10.4 10.4 0 0 1 60.4 20Z" fill="#111827"/><path d="M41 21.5H59" stroke="#cbd5e1" stroke-width="2.6" stroke-opacity=".85"/>`;
  const R=arm('r'), L=arm('l');
  return `<svg class="sgsvg" viewBox="-2 -10 104 142" role="img" aria-label="${s.name} signal">${s.back?R:''}${s.id==='head'?headS+body:body+headS}${s.back?'':R}${L}</svg>`; }
