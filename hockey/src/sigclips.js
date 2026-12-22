// ✋ The officials' signals as short clips of a real 3D official, with orange arrows that can be turned off.
//
// hockey/signals/<id>.mp4 is one loop (3.2 s, no sound), filmed from the 3D view's official (hockey/signals/README.md).
// The arrows are not in the clip: SIG_ARROWS has the path of each hand on a 300 x 400 picture and when, as a part of
// the loop, it is drawn. <sg-clip sig="icing"> plays a clip while it is on screen; tapping it pauses it. If a clip
// can't load or play, the flat figure (signals.js) shows instead.
import { G } from '../../shared/planner/g.js';
import { signalById, signalSVG, SIG_REF } from './signals.js';

const SIG_ARROWS={
 offline:[[0.22,0.38],'125,318 126,318 131,316 138,313 147,310 158,305 171,299 185,293 199,285 214,277 228,268 241,260 248,249 253,240 256,233 258,229 259,227'],
 offspot:[[0.12,0.3],'144,293 142,292 139,290 134,286 127,281 118,275 108,268 97,259 86,250 76,240 65,230 56,220 48,212 42,205 37,199 34,196 32,195'],
 offside:[[0.3,0.46],'144,293 142,292 139,290 134,286 127,281 118,275 108,268 97,259 86,250 76,240 65,230 56,220 48,212 42,205 37,199 34,196 32,195'],
 stopup:[[0.02,0.16],'105,324 105,314 105,301 105,286 105,269 106,250 105,234 98,178 107,142 107,124 107,105 108,87 108,72 108,59 109,50 109,43 109,41'],
 icing:[[0.13,0.32],'179,291 174,285 169,278 164,270 159,262 155,255 151,247 148,240 145,233 143,227 141,222 139,217 137,213 136,210 135,208 135,207 135,206','138,289 145,280 152,271 159,261 165,252 171,242 176,233 181,225 185,217 189,210 192,204 195,199 198,195 200,191 202,188 203,187 203,186'],
 washout:[[0.24,0.42],'138,187 139,186 143,185 149,183 158,180 168,177 179,174 194,172 215,170 236,163 248,155 258,150 266,146 273,142 278,140 281,138 283,138','183,186 182,186 177,185 170,183 161,180 151,177 138,174 124,172 101,170 75,163 58,155 45,149 34,144 25,141 19,138 14,136 13,136'],
 delayed:[[0.06,0.3],'195,321 193,316 191,310 188,303 184,295 177,285 166,268 164,242 168,226 169,216 170,208 169,201 169,194 168,189 168,186 167,183 167,182','105,310 105,297 105,283 105,267 106,249 106,234 99,196 105,143 107,130 107,112 107,96 108,81 108,67 108,57 109,48 109,43 109,41'],
 goal:[[0.22,0.36],'195,238 195,238 196,239 198,240 201,242 203,244 207,247 210,249 213,251 217,254 221,256 224,258 227,260 230,262 232,263 232,263 232,263'],
 handpass:[[0.2,0.42],'88,281 89,281 93,279 99,277 107,274 117,270 130,265 146,259 164,248 180,235 193,221 204,210 214,201 222,194 228,189 232,185 234,184'],
 boarding:[[0.2,0.36],'126,205 127,205 129,205 132,205 136,205 142,205 147,205 153,205 160,206 166,206 172,206 178,206 183,206 187,206 190,206 192,206 193,206'],
 bodycheck:[[0.06,0.3],'104,319 110,312 117,304 125,294 134,283 144,270 153,255 161,240 168,226 174,213 180,202 184,191 188,183 192,176 194,171 196,168 197,167'],
 butt:[[0.2,0.36],'125,230 126,230 129,229 132,229 137,229 143,229 149,229 156,229 163,229 170,229 177,229 184,229 189,229 194,229 198,228 200,228 201,228'],
 charging:[[0.3,0.4],'216,183 217,188 218,194 220,200 221,206 221,212 220,218 218,223 216,229 215,234 212,237 208,239 205,240 202,242 198,243 195,240 192,237','177,231 175,225 174,220 173,214 172,208 171,202 173,197 174,191 176,186 178,181 180,178 184,176 187,174 190,172 194,171 197,174 200,177'],
 behind:[[0.06,0.3],'195,318 192,316 188,314 183,311 177,307 172,303 166,298 160,292 156,286 152,280 148,274 146,270 143,266 142,262 140,260 139,259 139,258'],
 cross:[[0.2,0.36],'212,191 213,191 215,191 218,192 221,192 226,193 231,193 236,194 242,195 248,196 253,196 258,197 263,198 267,198 270,198 272,199 273,199','174,193 174,193 176,194 179,194 183,194 188,195 193,196 199,196 205,197 211,198 217,199 223,199 228,200 232,200 235,201 237,201 238,201'],
 delay:[[0.3,0.46],'201,192 205,192 209,192 213,192 217,193 221,193 225,193 228,194 231,194 233,194 235,194 237,195 239,195 240,195 241,195 241,195 242,195'],
 elbowing:[[0.17,0.28],'156,218 156,218 157,218 158,217 159,217 161,216 163,215 165,214 167,213 169,212 171,211 173,210 174,209 176,208 177,208 177,207 178,207'],
 roughing:[[0.2,0.33],'167,156 166,156 161,155 154,153 144,150 131,147 114,145 96,145 79,147 65,149 53,150 43,150 34,150 27,149 22,149 18,148 17,148'],
 head:[[0.06,0.3],'127,332 128,319 129,304 130,288 132,269 134,249 136,227 136,205 134,190 129,168 131,141 134,129 135,117 134,107 134,99 134,94 134,93'],
 highstick:[[0.13,0.3],'191,257 188,243 186,229 184,214 183,199 182,185 182,171 182,159 182,147 182,136 183,126 183,118 183,111 183,105 184,101 184,98 184,97','147,268 155,256 163,243 171,230 178,217 184,205 190,193 196,181 201,171 205,161 210,153 213,145 216,139 219,134 221,130 222,128 223,127'],
 holding:[[0.22,0.36],'74,239 75,238 76,237 78,236 80,234 83,232 85,230 89,227 92,224 95,222 98,219 101,217 104,214 106,213 108,211 109,210 109,210'],
 facemask:[[0.28,0.46],'196,101 196,102 196,105 195,110 194,116 193,124 193,132 192,141 190,149 189,158 188,167 188,175 187,182 186,188 186,192 185,195 185,196'],
 hooking:[[0.27,0.45],'277,211 277,212 276,213 274,215 272,219 269,222 264,224 260,227 255,230 250,233 246,236 241,239 238,241 234,243 232,244 230,245 230,246','231,217 230,217 229,218 226,220 223,222 220,224 216,227 211,230 207,233 203,236 199,239 195,241 191,244 188,246 186,247 185,248 184,248'],
 interference:[[0.1,0.3],'189,298 182,290 174,281 166,270 158,256 152,241 149,227 146,215 144,204 142,195 140,188 139,181 137,176 135,171 134,168 134,166 133,165','123,301 131,293 140,283 151,270 160,256 167,240 172,226 176,214 180,203 183,194 187,186 190,180 193,174 195,170 197,166 198,164 198,163'],
 kneeing:[[0.26,0.38],'206,196 200,205 193,214 187,222 181,230 175,238 170,245'],
 slashing:[[0.2,0.36],'192,127 192,127 193,130 194,133 196,137 198,143 200,148 202,155 203,161 205,168 207,174 208,180 210,185 211,190 212,193 212,195 212,196'],
 spearing:[[0.24,0.38],'213,217 214,217 215,217 218,217 222,217 226,216 231,216 236,216 241,215 247,215 252,215 257,214 262,214 265,214 268,213 269,212 269,211','174,223 174,222 176,222 178,222 182,222 186,222 190,221 195,221 200,220 205,220 210,220 215,219 219,219 222,219 225,218 227,218 228,218'],
 tripping:[[0.24,0.52],'213,199 211,200 205,204 197,209 187,215 176,219 167,221 160,223 158,223 155,223 149,224 139,224 127,223 114,220 104,217 97,214 94,213'],
 unsport:[[0.1,0.3],'201,300 198,292 195,283 192,273 189,262 186,251 183,239 181,228 180,217 178,207 178,197 177,189 176,182 176,176 176,172 175,169 175,168','110,320 115,315 120,310 127,304 141,276 138,240 139,231 142,225 146,220 150,215 153,211 157,207 159,203 162,200 163,198 165,197 165,197'],
 misconduct:[[0.06,0.3],'210,323 210,322 209,320 209,318 208,316 207,313 207,311 206,308 205,305 205,302 204,299 204,296 203,294 203,292 203,290 202,289 202,289','94,329 95,328 96,326 98,323 99,321 100,318 102,315 103,312 105,309 106,306 107,303 108,300 109,297 109,295 110,294 110,293 110,292'],
 match:[[0.17,0.28],'135,74 135,74 135,75 135,76 136,78 136,80 137,82 137,84 138,87 139,89 139,92 140,94 140,96 141,97 141,99 141,99 141,100'],
 penshot:[[0.1,0.3],'182,276 176,263 170,248 162,230 153,211 144,188 147,164 147,146 146,131 144,117 143,105 141,94 140,85 139,77 138,72 137,68 137,67','123,278 129,265 136,249 144,231 153,210 161,187 160,164 161,146 162,130 164,116 165,104 167,93 169,84 170,76 171,71 172,67 172,66']};
for(const [a,b] of Object.entries(SIG_REF)) SIG_ARROWS[b]=SIG_ARROWS[a]; // the same three by a referee
const SG_DIR=/\/src\/app\.html$/.test(location.pathname)?'../signals/':'signals/';
export const sgUrl=id=>new URL(SG_DIR+id+'.mp4',location.href).href;
export const sgArrows=()=>G.settings.sigArrows!==false;
const sgBlobs=new Map(); // id -> object url. Whole files, because Safari can't play a video in pieces from the offline copy.
export function sgLoad(id){ if(!sgBlobs.has(id)) sgBlobs.set(id,fetch(sgUrl(id)).then(r=>{ if(!r.ok) throw 0; return r.arrayBuffer(); }).then(b=>URL.createObjectURL(new Blob([b],{type:'video/mp4'}))).catch(()=>{ sgBlobs.delete(id); return ''; })); return sgBlobs.get(id); }
// An arrow along the first part (0..1) of a path.
function sgArrow(pts,k){ const n=Math.max(2,Math.round(k*(pts.length-1))+1), p=pts.slice(0,n), a=p[n-1], b=p[Math.max(0,n-3)], an=Math.atan2(a[1]-b[1],a[0]-b[0]), at=(r,t)=>(a[0]+Math.cos(an+t)*r).toFixed(1)+' '+(a[1]+Math.sin(an+t)*r).toFixed(1);
  return [`M${p.map(q=>q.join(' ')).join('L')}`,`M${at(12,0)}L${at(11,2.35)}L${at(11,-2.35)}Z`]; }
const sgLive=new Set(); let sgTick=0;
function sgFrame(){ sgTick=0; for(const e of sgLive) e.draw(); if(sgLive.size) sgTick=requestAnimationFrame(sgFrame); }
const sgSeen=new IntersectionObserver(es=>es.forEach(x=>x.target.seen(x.isIntersecting)),{rootMargin:'60px'});
class SgClip extends HTMLElement{
  connectedCallback(){ if(this.v) { sgSeen.observe(this); return; } const id=this.getAttribute('sig'), [t,...paths]=SIG_ARROWS[id]; this.t=t; this.pts=paths.map(p=>p.split(' ').map(q=>q.split(',').map(Number)));
    this.innerHTML='<video muted playsinline loop disablepictureinpicture tabindex="-1"></video><svg viewBox="0 0 300 400" aria-hidden="true">'+this.pts.map(()=>'<g><path class="o"/><path class="o h"/><path/><path class="h"/></g>').join('')+'</svg>';
    this.setAttribute('role','img'); this.setAttribute('aria-label',this.getAttribute('label')||'Signal'); const v=this.v=this.firstChild; v.muted=true; v.onerror=()=>this.flat(); sgSeen.observe(this);
    this.onclick=()=>{ this.held=!v.paused; if(v.paused) v.play().catch(()=>{}); else v.pause(); }; }
  disconnectedCallback(){ sgSeen.unobserve(this); sgLive.delete(this); if(this.v) this.v.pause(); }
  async seen(on){ const v=this.v; if(!v) return; this.on=on; if(!on){ sgLive.delete(this); v.pause(); return; }
    if(!v.src){ const u=await sgLoad(this.getAttribute('sig')); if(!this.isConnected||!this.v||v.src) return; if(!u){ this.flat(); return; } v.src=u; if(!this.on) return; }
    sgLive.add(this); if(!sgTick) sgTick=requestAnimationFrame(sgFrame); if(this.held) return;
    // Low Power Mode and Reduce Motion: hold the finished pose until it is tapped.
    const hold=()=>{ this.held=true; const f=()=>{ v.currentTime=v.duration*.7; }; if(v.duration) f(); else v.addEventListener('loadedmetadata',f,{once:true}); };
    if(matchMedia('(prefers-reduced-motion:reduce)').matches) hold(); else v.play().catch(e=>{ if(e&&e.name==='NotAllowedError') hold(); }); }
  draw(){ const v=this.v; if(!v) return; const u=v.duration?v.currentTime/v.duration:0, k=Math.min(1,(u-this.t[0])/(this.t[1]-this.t[0])), op=sgArrows()&&k>0?Math.max(0,Math.min(1,(.95-u)/.1)):0; const svg=this.lastChild; svg.style.opacity=op; if(op) this.pts.forEach((p,i)=>{ const d=sgArrow(p,k), g=svg.children[i]; [...g.children].forEach((q,j)=>q.setAttribute('d',d[j%2])); }); }
  flat(){ sgLive.delete(this); sgSeen.unobserve(this); this.v=null; this.classList.add('flat'); this.innerHTML=signalSVG(signalById(this.getAttribute('sig'))); this.onclick=null; } }
customElements.define('sg-clip',SgClip);
export const signalClip=(s,label)=>`<sg-clip sig="${s.id}" label="${label||s.name+' signal'}"></sg-clip>`;
// Keep every clip for offline use, quietly, once the page's service worker is running.
export async function sgKeep(){ try{ if(!('caches' in window)||(navigator.connection&&navigator.connection.saveData)) return; await navigator.serviceWorker.ready; if(!navigator.serviceWorker.controller) return;
  for(const id in SIG_ARROWS) if(!await caches.match(sgUrl(id))) await (await fetch(sgUrl(id))).arrayBuffer(); }catch(e){} }
