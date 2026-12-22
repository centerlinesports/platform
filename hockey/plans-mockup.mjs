// MOCKUP ONLY, not for main: writes plans-mockup.html, the real app with 100 made-up plans in its
// own storage, so it never touches saved plans. Run after build.mjs: node hockey/plans-mockup.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url);
let h = readFileSync(new URL('hockey.html', dir), 'utf8');
const swap = (a, b) => { if (!h.includes(a)) throw new Error('not found: ' + a); h = h.replace(a, () => b); };
swap("const DBNAME=SPORT.id+'Planner';", "const PM_V=new URLSearchParams(location.search).get('show')||'100', DBNAME='hockeyPlansMockup'+(PM_V==='4'?'4':'100');\ntry{ if(!localStorage.getItem(DBNAME+'.settings.v1')) localStorage.setItem(DBNAME+'.settings.v1','{\"level\":\"pro\"}'); localStorage.setItem(DBNAME+'.tour','done'); }catch(e){}");
swap("if('serviceWorker' in navigator&&", "if(false&&");
swap('</body>', `<style>#splash{display:none!important}#pmBar{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;padding:6px 12px;background:#0f172a;color:#fff;font-size:13px}#pmBar a{color:#bfdbfe;padding:6px 0}#pmBar a.on{color:#fff;font-weight:800;text-decoration:none}</style>
<script>
(()=>{ const bar=document.createElement('div'); bar.id='pmBar'; bar.innerHTML='<span>Mockup, made-up plans:</span>'+[['100','100 plans'],['today','100 plans, list as it is now'],['4','4 plans']].map(([v,t])=>'<a href="?show='+v+'"'+(PM_V===v?' class="on" aria-current="page"':'')+'>'+t+'</a>').join('');
  document.querySelector('#mainCol').prepend(bar);
  if(PM_V==='today') G.longPlans=null;
  // Same plans every time, dated around today.
  let sd=7; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647, pick=a=>a[Math.floor(rnd()*a.length)];
  const NAMES=[['Breakouts and regroups',['pk-dtod','pk-wheel','pk-3on2']],['Power play tune-up',['pk-ppumbrella','pk-pointscreen','pk-netfront']],['Edges and crossovers',['pk-fig8','pk-backcircle','pk-stopstart']],['Battle day',['pk-corner1on1','pk-netfront','pk-keepaway']],['Passing under pressure',['pk-partner','pk-triangle','pk-giveandgo']],['Shooting and rebounds',['pk-cornerslot','pk-pointscreen','pk-goaliepost']],['Rushes both ways',['pk-3on2','pk-2on0','pk-dtod']],['Small-area games',['pk-cross3v3','pk-keepaway','pk-corner1on1']],['Goalie focus',['pk-goaliepost','pk-cornerslot','pk-netfront']],['Before the Wolves game',['pk-partner','pk-dtod','pk-ppumbrella']],['Skating and stations',['pk-agility','pk-weave','pk-fig8']],['D-zone coverage',['pk-netfront','pk-corner1on1','pk-wheel']],['Conditioning',['pk-stopstart','pk-sharks','pk-backcircle']],['Tuesday practice',['pk-partner','pk-3on2','pk-cross3v3']],['Thursday practice',['pk-2on0','pk-wheel','pk-giveandgo']]];
  const NOTES=['Short shifts, keep the lines moving.','Split ice with the Squirts tonight.','Work on the left wing low in the zone.','Goalie coach here for the first 20 minutes.','',''];
  const ALL=NAMES.flatMap(n=>n[1]), iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const mk=(name,ids,date,run)=>{ const l=[...ids]; while(l.length<4+Math.floor(rnd()*3)){ const k=pick(ALL); if(!l.includes(k)) l.push(k); }
    const p=normPlan({name,date,drills:l.map(k=>{ const d=clone(STARTER_DRILLS.find(x=>x.id===k).drill); d.id=uid(); d.minutes=pick([8,10,10,12]); return d; })});
    const nt=pick(NOTES); if(nt) p.drills[0].notes+='\\n'+nt; if(date) p.startTime=pick(['17:30','18:15','19:00']); const t=date?new Date(date+'T20:00').getTime():Date.now()-9e8*(1+rnd()*9);
    p.updated=Math.min(Date.now()-6e4,t-864e5*Math.floor(rnd()*4)); if(run) p.ranAt=t; return p; };
  const make=n=>{ const out=[], day=k=>{ const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+k); return d; };
    if(n===4) return [mk('Breakouts and regroups',NAMES[0][1],iso(day(2))),mk('Power play tune-up',NAMES[1][1],iso(day(-3)),1),mk('Edges and crossovers',NAMES[2][1],iso(day(-7)),1),mk('Battle day',NAMES[3][1],iso(day(-10)),1)];
    const nd=[['Backup plan: half ice',NAMES[7][1]],['Tryout skate',NAMES[2][1]],['First practice with a new team',NAMES[4][1]],['Short bench (9 skaters)',NAMES[6][1]],['Goalie-only session',NAMES[8][1]]].map(x=>mk(x[0],x[1],''));
    nd[0].star=nd[3].star=true; out.push(...nd);
    // Tuesdays and Thursdays, September to March, from 6 weeks ahead going back.
    let i=0, k=30; const dated=[]; while(dated.length<95){ const d=day(k--), m=d.getMonth(); if(![2,4].includes(d.getDay())||(m>2&&m<8)) continue; const x=NAMES[(i*7+Math.floor(i/15))%15]; i++; dated.push(mk(/^(Tues|Thurs)day/.test(x[0])?(d.getDay()===2?'Tuesday practice':'Thursday practice'):x[0],x[1],iso(d),k<-1&&rnd()<.9)); }
    dated[14].star=dated[37].star=true;
    // A 12-practice season made by the AI season planner.
    dated.slice(4,16).reverse().forEach((p,j)=>{ p.season={id:'pmSeason',name:'Winter 12U season',i:j+1,n:12,focus:'',age:'U12',len:60,arc:''}; });
    return out.concat(dated); };
  const go=()=>{ if(!G.db) return setTimeout(go,50); if(!G.settings.pmSeed){ G.settings.pmSeed=1; saveSettings(); G.db.plans=make(PM_V==='4'?4:100);
      const now=today(); G.plan=G.db.plans.filter(p=>p.date>=now).sort((a,b)=>a.date.localeCompare(b.date))[0]; G.drill=G.plan.drills[0]; resetEditor(); saveNow(); }
    renderAll(); if(isNarrow()) openDrawer(); };
  go(); })();
</script>
</body>`);
writeFileSync(new URL('plans-mockup.html', dir), h);
