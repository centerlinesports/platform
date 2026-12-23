# Writes /features/all/index.html from the public list, and the total in the "Want the whole list?" box
# on the Features page. Run through tools/features/build.sh.
import json,html,re,os
OUT=os.environ.get('OUT') or '/tmp/cls-features'
cats,sports,WATCH,vids=json.load(open(OUT+'/list.json'))
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','features'))+'/'
e=lambda s:html.escape(s,quote=False)
by={c[0]:c for c in cats}
groups=[
('ai','✨','AI',['AI features']),
('drills','🏒','Drills',['Drawing drills','Playing drills','Read aloud and your voice','Drill sounds','Drill library']),
('view3d','🧊','3D view',['3D view']),
('practice','📋','Practice',['Practice plans','Running practice','Team and roster']),
('playbook','📖','Playbook',['Playbook']),
('share','📤','Share and save',['Sharing, printing and video','Saving, sync and backup']),
('help','💬','Help and settings',['Help and videos','Settings and devices']),
('officials','🙋','Officiating',['Hockey Officiating']),
('more','⛳','Golf and more',['Golf Stats','Zamboni Race','The website']),
]
assert sorted(sum((g[3] for g in groups),[]))==sorted(by)
total=sum(len(c[2]) for c in cats)
tagc={'Hockey':'t-h','Soccer':'t-s','Football':'t-f','Basketball':'t-b','Lacrosse':'t-l','Volleyball':'t-v','Baseball':'t-r'}
def tags(t):
    o=''
    for x in re.findall(r'<b[^>]*>(.*?)</b>',t):
        o+=f'<span class="tag {tagc.get(x,"lv-"+x.lower())}">{x+" level" if x in("Coach","Pro") else x}</span>'
    return o and f'<span class="tags">{o}</span>'
slug=lambda s:re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
tabs=opts=panels=''
for id,ic,nm,cs in groups:
    n=sum(len(by[c][2]) for c in cs)
    tabs+=f'<a href="#{id}" id="tab-{id}">{ic} {e(nm)}</a>\n    '
    opts+=f'<option value="{id}">{ic} {e(nm)} ({n})</option>'
    panels+=f'<div class="panel" id="{id}" data-tab="{id}">'
    for c in cs:
        t,lead,items=by[c]
        lead=lead.replace('centerlinesports.app','The homepage and the pages around it.') if t=='The website' else lead
        panels+=f'\n<section class="cat" id="{slug(t)+"-list"}"><h2>{e(t)} <small>{len(items)}</small></h2><p class="lead">{e(lead)}</p><ul>'
        for a,b,tg in items:
            if a=='Lines for each sport': b='Such as skate, pass, shot, dribble, route, block, pitch or serve, in that sport’s usual diagram style. The table below lists them.'
            v=WATCH.get(t+'|'+a); w=''
            if v:
                sp,i=v.split('/'); w=f' <a class="watch" href="../../{sp}/tutorials/{i}-mac.mp4" target="_blank" rel="noopener" aria-label="Watch the video: {html.escape(vids[v])}">▶ Watch</a>'
            panels+=f'\n<li><strong>{e(a)}</strong><span class="d">{e(b)}{w}</span>{tags(tg)}</li>'
        panels+='</ul></section>'
    if id=='drills':
        panels+='\n<section class="cat by-sport"><h2>What each sport adds</h2><p class="lead">The parts that differ from one planner to the next.</p><table><thead><tr><th scope="col">Sport</th><th scope="col">Lines you can draw</th><th scope="col">Sizes and markings</th><th scope="col">Starter drills / practices</th><th scope="col">Playbook</th></tr></thead><tbody>'
        for r in sports: panels+=f'<tr><th scope="row">{e(r[0])}</th>'+''.join(f'<td data-label="{l}">{e(v)}</td>' for l,v in zip(['Lines','Sizes','Drills / practices','Playbook'],r[1:]))+'</tr>'
        panels+='</tbody></table></section>'
    panels+='</div>\n'
css='''
    .hero { padding: clamp(32px, 5vw, 60px) 24px clamp(32px, 5vw, 56px); }
    .hero h1 { font-size: clamp(2.1rem, 5vw, 3.4rem); }
    .hero .btn { margin-top: 22px; }
    .hero p.total { margin: 10px 0 12px; color: white; font-size: clamp(1.08rem, 2.4vw, 1.25rem); font-weight: 800; }
    .bar { position: sticky; top: 0; z-index: 5; background: white; border-bottom: 1px solid var(--line); box-shadow: 0 6px 18px rgba(11,31,58,.06); }
    .bar-in { display: flex; align-items: center; gap: 10px; max-width: 1240px; margin: 0 auto; padding: 10px 24px; }
    .tabs { display: flex; flex: 1; flex-wrap: wrap; gap: 2px; }
    .tabs a { display: flex; align-items: center; min-height: 44px; padding: 0 9px; border-radius: 999px; color: var(--navy); font-size: .88rem; font-weight: 700; text-decoration: none; white-space: nowrap; }
    .tabs a:hover { background: var(--paper); }
    .tabs a[aria-selected="true"] { background: var(--navy); color: white; }
    .find { display: none; width: 150px; min-height: 44px; padding: 0 14px; border: 1px solid #8a99aa; border-radius: 999px; background: white; color: var(--ink); font: inherit; font-size: 1rem; }
    .pick { display: none; min-width: 0; min-height: 44px; padding: 0 10px; border: 1px solid #8a99aa; border-radius: 12px; background: white; color: var(--navy); font: inherit; font-size: 1rem; font-weight: 700; }
    .js .find { display: block; }
    main { padding-top: 28px; }
    .legend { margin: 0 0 24px; color: var(--muted); font-size: .92rem; line-height: 1.7; }
    .js .panel { display: none; }
    .js .panel.on, .js.finding .panel { display: block; }
    .panel { scroll-margin-top: 80px; }
    [hidden] { display: none !important; }
    .cat { margin: 0 0 24px; padding: clamp(18px, 3vw, 32px); border: 1px solid var(--line); border-radius: 20px; background: white; }
    .cat h2 { margin: 0; color: var(--navy); font-size: clamp(1.35rem, 2.6vw, 1.7rem); letter-spacing: -.025em; line-height: 1.2; }
    .cat h2 small { color: var(--muted); font-size: .95rem; font-weight: 600; letter-spacing: 0; }
    .cat .lead { margin: 6px 0 12px; color: var(--muted); line-height: 1.55; }
    .cat ul { margin: 0; padding: 0; list-style: none; }
    .cat li { display: grid; grid-template-columns: 230px minmax(0, 1fr) 190px; gap: 4px 24px; padding: 13px 0; border-top: 1px solid var(--line); line-height: 1.5; }
    .cat li strong { color: var(--navy); }
    .tags { display: flex; flex-wrap: wrap; justify-content: flex-end; align-content: flex-start; gap: 5px; }
    .tag { padding: 2px 9px; border-radius: 999px; font-size: .78rem; font-weight: 700; line-height: 1.5; white-space: nowrap; }
    .t-h { background: #e8f3fa; color: #1f6f99; } .t-s { background: #e6f4ea; color: #1e7a3c; } .t-f { background: #f6ede2; color: #8a4b12; } .t-b { background: #fdeadb; color: #b4400a; } .t-l { background: #e6ecfb; color: #1e3a8a; } .t-v { background: #dcf5f1; color: #0f5e57; } .t-r { background: #fbe9e9; color: #991b1b; }
    .lv-coach { border: 1px solid #1d4ed8; color: #1d4ed8; } .lv-pro { border: 1px solid #6d28d9; color: #6d28d9; }
    .watch { display: inline-flex; align-items: center; min-height: 28px; margin-left: 4px; padding: 0 11px; border-radius: 999px; background: #fdecef; color: #a50e25; font-size: .84rem; font-weight: 700; text-decoration: none; white-space: nowrap; }
    .watch:hover { background: var(--red, #c8102e); color: white; }
    @media (max-width: 860px) { .watch { min-height: 36px; margin: 4px 0; } }
    .by-sport table { width: 100%; border-collapse: collapse; font-size: .94rem; line-height: 1.45; }
    .by-sport th, .by-sport td { padding: 11px 14px 11px 0; border-top: 1px solid var(--line); text-align: left; vertical-align: top; }
    .by-sport thead th { color: var(--muted); font-size: .84rem; }
    .by-sport tbody th { color: var(--navy); }
    .none { padding: 24px 0; color: var(--muted); }
    @media (max-width: 860px) {
      .cat li { grid-template-columns: 1fr; gap: 3px; } .tags { justify-content: flex-start; margin-top: 5px; }
    }
    @media (max-width: 1000px) {
      .js .tabs { display: none; } .js .pick { display: block; flex: 1.35; } .js .find { flex: 1; width: 0; min-width: 0; border-radius: 12px; }
    }
    @media (max-width: 720px) {
      .bar-in { gap: 8px; padding: 8px 12px; } main { padding: 20px 12px 56px; }
      .by-sport thead { display: none; } .by-sport table, .by-sport tbody, .by-sport tr, .by-sport td, .by-sport tbody th { display: block; padding: 0; border: 0; }
      .by-sport tr { padding: 12px 0; border-top: 1px solid var(--line); } .by-sport td { margin-top: 3px; } .by-sport td::before { content: attr(data-label) ": "; color: var(--muted); }
    }'''
js='''
    (function () {
      var root = document.documentElement, bar = document.querySelector(".bar"), list = document.querySelector(".tabs"), pick = document.querySelector(".pick"), find = document.querySelector(".find"), none = document.querySelector(".none");
      var tabs = [].slice.call(list.children), panels = [].slice.call(document.querySelectorAll(".panel")), items = [].slice.call(document.querySelectorAll(".cat li"));
      list.setAttribute("role", "tablist");
      tabs.forEach(function (t) { t.setAttribute("role", "tab"); t.setAttribute("aria-controls", t.hash.slice(1)); });
      panels.forEach(function (p) { p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", "tab-" + p.id); });
      function show(id) {
        if (!panels.some(function (p) { return p.id === id; })) id = panels[0].id;
        find.value = ""; search();
        panels.forEach(function (p) { p.classList.toggle("on", p.id === id); });
        tabs.forEach(function (t) { var on = t.hash === "#" + id; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
        pick.value = id;
      }
      function go(id) {
        history.replaceState(null, "", "#" + id); show(id);
        var top = bar.previousElementSibling.getBoundingClientRect().bottom + window.scrollY;
        if (window.scrollY > top) window.scrollTo({ top: top, behavior: "instant" });
      }
      // Search looks through every category at once; clearing it goes back to the open tab.
      function search() {
        var words = find.value.toLowerCase().split(/\\s+/).filter(Boolean), hits = 0;
        root.classList.toggle("finding", words.length > 0);
        items.forEach(function (li) {
          var text = (li.textContent + " " + li.closest(".cat").querySelector("h2").textContent).toLowerCase();
          var ok = words.every(function (w) { return text.indexOf(w) >= 0; });
          li.hidden = !ok; if (ok) hits++;
        });
        document.querySelectorAll(".cat").forEach(function (c) { c.hidden = words.length > 0 && !c.querySelector("li:not([hidden])"); });
        none.hidden = !words.length || hits > 0;
        document.querySelector(".hits").textContent = words.length ? hits + (hits === 1 ? " feature found" : " features found") : "";
      }
      tabs.forEach(function (t, i) {
        t.addEventListener("click", function (e) { e.preventDefault(); go(t.hash.slice(1)); });
        t.addEventListener("keydown", function (e) {
          if (e.key === " ") { e.preventDefault(); t.click(); return; }
          var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
          if (n === undefined) return;
          e.preventDefault(); n = tabs[(n + tabs.length) % tabs.length]; n.click(); n.focus({ preventScroll: true });
        });
      });
      pick.addEventListener("change", function () { go(pick.value); });
      find.addEventListener("input", function () {
        search();
        var top = bar.previousElementSibling.getBoundingClientRect().bottom + window.scrollY;
        if (window.scrollY > top) window.scrollTo({ top: top, behavior: "instant" });
      });
      window.addEventListener("hashchange", function () { show(location.hash.slice(1)); });
      // Phones get the upright cut of each video.
      if (window.matchMedia("(max-width: 699px)").matches) document.querySelectorAll("a.watch").forEach(function (a) { a.href = a.href.replace(/-mac\\.mp4$/, "-iphone.mp4"); });
      show(location.hash.slice(1));
    })();'''
src=open(R+'index.html').read()
head=re.search(r'(?s)<header class="site-header">.*?</header>',src).group(0)
foot=re.search(r'<footer>.*?</footer>',src).group(0)
page=f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>All features · Center Line Sports</title>
  <meta name="description" content="Every feature in the free Center Line Sports apps, by category: AI, drills, 3D, practice plans, playbooks, sharing, help, hockey officiating and golf.">
  <link rel="canonical" href="https://centerlinesports.app/features/all/">
  <link rel="icon" href="../../assets/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../../assets/apple-touch-icon.png">
  <meta name="theme-color" content="#0b1f3a">
  <link rel="stylesheet" href="../../blog/blog.css?v=5">
  <style>{css}
  </style>
  <script>document.documentElement.classList.add("js");</script>
  <script defer src="/assets/stats.js"></script>
</head>
<body>
  {head}
  <section class="hero"><div class="hero-inner">
    <div class="eyebrow">All features</div>
    <h1>Every feature, by category</h1>
    <p class="total">Total number of features =&nbsp;{total}</p>
    <p>Pick a category, or search for what you need. Every app is free, with no ads and no account.</p>
    <a class="btn ghost" href="../center-line-sports-features.pdf" target="_blank" rel="noopener">Download as a PDF</a>
  </div></section>
  <div class="bar"><div class="bar-in">
    <nav class="tabs" aria-label="Feature categories">
    {tabs.strip()}
    </nav>
    <select class="pick" aria-label="Category">{opts}</select>
    <input class="find" type="search" placeholder="Search" aria-label="Search all features" autocomplete="off">
  </div></div>
  <main>
    <p class="legend">Features with no badge show at every level, in all seven sports for a planner feature. <span class="tag lv-coach">Coach level</span> shows at Coach and Pro. <span class="tag lv-pro">Pro level</span> shows at Pro. A sport badge means only that sport has it. <strong>▶ Watch</strong> opens a short video, and {len(WATCH)} features have one.</p>
    <p class="hits" role="status"></p>
    <p class="none" hidden>No feature matches that. Try one word, such as roster, video or print.</p>
{panels}  </main>
  {foot}
  <script>document.getElementById("year").textContent = new Date().getFullYear();</script>
  <script>{js}
  </script>
</body>
</html>
'''
os.makedirs(R+'all',exist_ok=True); open(R+'all/index.html','w').write(page)
box=f'<!-- all-features: tools/features/build.sh writes this line --><div class="see-all"><div><strong>Want the whole list?</strong><span>Total number of features = {total}. By category, with search.</span></div><a class="btn" href="all/index.html" target="_blank" rel="noopener">See all {total} features</a></div>'
new,n=re.subn(r'<!-- all-features:.*',lambda m:box,src); assert n==1,'the all-features line is missing from features/index.html'
open(R+'index.html','w').write(new)
print('page:',total,'features')
