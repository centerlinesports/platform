// The three-screen picture for 31-plans-panel.mjs: All plans, Your practice, One drill, drawn over the app
// with each one lit up as it is named. Side by side on wide screens, stacked on phones.
// w: the sport's words for the picture, { plans: [two plan names], drills: [three drill names] }
export async function showMap(t, w) {
  await t.js(([phone, w]) => {
    const row = (a, b = '') => `<div class="r"><span>${a}</span><em>${b}</em></div>`;
    const card = (k, n, title, sub, body) => `<section data-k="${k}"><header><i>${n}</i><div><b>${title}</b><small>${sub}</small></div></header><div class="b">${body}</div></section>`;
    const link = (k, go) => `<div class="l" data-l="${k}"><div class="go"><span>${go}</span><u></u></div><div class="bk"><u></u><span>back</span></div></div>`;
    const d = document.createElement('div'); d.id = 'vtMap'; d.className = phone ? 'ph' : '';
    d.innerHTML = `<style>
#vtMap{position:fixed;inset:0;z-index:2147483000;background:#eef2f7;display:flex;align-items:center;justify-content:center;gap:16px;padding:24px;font-family:Inter,system-ui,sans-serif;color:#0f172a}
#vtMap:not(.ph)>*{zoom:1.12}
#vtMap section{width:330px;background:#fff;border:3px solid #cbd5e1;border-radius:20px;overflow:hidden;opacity:.45;transition:all .35s}
#vtMap section.on{opacity:1;border-color:#2563eb;box-shadow:0 0 0 6px rgba(37,99,235,.18),0 16px 40px rgba(15,23,42,.18)}
#vtMap header{display:flex;align-items:center;gap:12px;padding:16px;background:#0f172a;color:#fff}#vtMap header i{font-style:normal;font-weight:800;font-size:20px;width:38px;height:38px;border-radius:50%;background:#2563eb;display:grid;place-items:center}
#vtMap header b{display:block;font-size:23px}#vtMap header small{font-size:15px;color:#cbd5e1}
#vtMap .b{padding:16px;min-height:290px;display:flex;flex-direction:column;gap:9px}
#vtMap .r{display:flex;justify-content:space-between;align-items:center;background:#f1f5f9;border-radius:10px;padding:12px 14px;font-size:17px;font-weight:600}#vtMap .r em{font-style:normal;color:#64748b;font-weight:500}
#vtMap .p{margin-top:auto;background:#2563eb;color:#fff;font-weight:700;border-radius:10px;padding:12px;text-align:center;font-size:17px}
#vtMap .l{width:112px;display:flex;flex-direction:column;gap:34px;font-size:17px;font-weight:700;text-align:center;opacity:.3;transition:opacity .35s}#vtMap .l.on{opacity:1}
#vtMap .go{color:#1d4ed8}#vtMap .bk{color:#475569}#vtMap .bk{display:flex;flex-direction:column-reverse}
#vtMap u{display:block;height:4px;background:currentColor;margin:9px 0;position:relative;border-radius:2px}#vtMap u::after{content:'';position:absolute;top:-5px;width:11px;height:11px;border:solid currentColor;border-width:4px 4px 0 0}
#vtMap .go u::after{right:0;transform:rotate(45deg)}#vtMap .bk u::after{left:0;transform:rotate(-135deg)}
#vtMap.ph{flex-direction:column;gap:7px;padding:10px 16px}#vtMap.ph section{width:100%;border-radius:14px}
#vtMap.ph header{padding:8px 12px;gap:10px}#vtMap.ph header i{width:28px;height:28px;font-size:15px}#vtMap.ph header b{font-size:18px}#vtMap.ph header small{font-size:13px}
#vtMap.ph .b{padding:8px 10px;min-height:0;gap:5px}#vtMap.ph .r{padding:7px 10px;font-size:14.5px}#vtMap.ph .p{padding:7px;font-size:14.5px}#vtMap.ph .x{display:none}
#vtMap.ph .l{width:100%;flex-direction:row;justify-content:center;gap:44px;font-size:14.5px}#vtMap.ph .go,#vtMap.ph .bk{display:flex;flex-direction:row;align-items:center;gap:9px}
#vtMap.ph u{width:4px;height:26px;margin:0}#vtMap.ph u::after{left:-4px;right:auto}#vtMap.ph .go u::after{top:auto;bottom:0;transform:rotate(135deg)}#vtMap.ph .bk u::after{top:0;left:-4px;transform:rotate(-45deg)}
</style>` + card('plans', 1, 'All plans', 'Find a practice', row('🔎 Find a plan') + row(w.plans[0], 'Today') + row(w.plans[1], 'Thu') + '<div class="r x"><span>📅 Calendar</span></div>')
      + link('a', 'tap a plan') + card('plan', 2, 'Your practice', 'Its drills, in order', row('1. ' + w.drills[0], '›') + row('2. ' + w.drills[1], '›') + '<div class="r x"><span>3. ' + w.drills[2] + '</span><em>›</em></div><div class="p">▶︎ Run practice</div>')
      + link('b', 'tap ›') + card('drill', 3, 'One drill', 'Everything about it', row('Minutes', '10') + row('Notes', '›') + row('Step captions', '›') + '<div class="r x"><span>Setup</span><em>›</em></div>');
    document.documentElement.appendChild(d); const f = document.getElementById('vtF'); if (f) f.style.visibility = 'hidden';
  }, [t.phone, w]);
}
// light up these screens (plans, plan, drill) and arrows (a, b)
export const light = (t, ...ks) => t.js(ks => document.querySelectorAll('#vtMap [data-k],#vtMap [data-l]').forEach(e => e.classList.toggle('on', ks.includes(e.dataset.k || e.dataset.l))), ks);
export const hideMap = t => t.js(() => { document.getElementById('vtMap')?.remove(); const f = document.getElementById('vtF'); if (f) f.style.visibility = ''; });
