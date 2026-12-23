// Turns HOW-TO-USE.md into how-to.html, a styled page the app opens in a new tab
// (⋯ → How to use). No dependencies: it handles the Markdown the guide uses
// (headings, rules, paragraphs, nested lists, tables, bold, italic, code, links).
// build.mjs calls it, so how-to.html is rebuilt and checked with the app.

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// GitHub's heading ids, so links like #9-animation keep working.
export const slugOf = t => t.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-');

function inline(s) {
  const code = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => { code.push(c); return `\u0000${code.length - 1}\u0000`; });
  s = esc(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`)
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,])/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^\w*])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<i>$2</i>')
    .replace(/(^|[^\w])_([^_\s][^_]*?)_(?!\w)/g, '$1<i>$2</i>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(code[+i])}</code>`);
}

const cells = row => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => inline(c.trim().replace(/\\\|/g, '|')));

export function mdToHtml(md) {
  const lines = md.replace(/\r/g, '').split('\n'), out = [];
  let i = 0;
  const listAt = (indent) => {               // a list whose items start at this indent
    const ordered = /^\s*\d+\.\s/.test(lines[i]);
    const items = [];
    while (i < lines.length) {
      const m = lines[i].match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
      if (!m || m[1].length !== indent) break;
      let body = inline(m[3]); i++;
      while (i < lines.length && /^\s+\S/.test(lines[i]) && !/^\s*([-*]|\d+\.)\s/.test(lines[i])) { body += ' ' + inline(lines[i].trim()); i++; }
      const sub = i < lines.length && lines[i].match(/^(\s*)([-*]|\d+\.)\s/);
      if (sub && sub[1].length > indent) body += listAt(sub[1].length);
      items.push(`<li>${body}</li>`);
      if (i < lines.length && lines[i].trim() === '' && /^\s*([-*]|\d+\.)\s/.test(lines[i + 1] || '') && (lines[i + 1].match(/^\s*/)[0].length === indent)) i++;
    }
    return ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`;
  };
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,6})\s+(.*)$/))) { const n = m[1].length; out.push(`<h${n} id="${slugOf(m[2])}">${inline(m[2])}</h${n}>`); i++; continue; }
    if (/^-{3,}\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    // @video tutorials/create-drill  → the narrated tutorial (tools/tutorials/record.mjs): portrait iPhone cut on phones, Mac cut elsewhere
    if ((m = l.match(/^@video\s+(\S+)\s*$/))) { const b = esc(m[1]); out.push(`<video class="tut" controls playsinline preload="metadata" poster="${b}-mac.jpg"><source src="${b}-iphone.mp4" media="(max-width: 699px)"><source src="${b}-mac.mp4"><track kind="captions" srclang="en" label="English" src="${b}-mac.vtt"></video>`); i++; continue; }
    if (/^\s*([-*]|\d+\.)\s/.test(l)) { out.push(listAt(l.match(/^\s*/)[0].length)); continue; }
    if (/^\|/.test(l) && /^\|?\s*:?-{2,}/.test(lines[i + 1] || '')) {
      const head = cells(l); i += 2; const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(cells(lines[i++]));
      out.push(`<div class="tw"><table><thead><tr>${head.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|-{3,}\s*$|\s*([-*]|\d+\.)\s|\|)/.test(lines[i])) para.push(lines[i++].trim());
    if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`); else out.push(`<p>${inline(lines[i++])}</p>`);
  }
  return out.join('\n');
}

export function howtoPage({ md, title, app, accent }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex" data-prelaunch>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<!-- Built from HOW-TO-USE.md by build.mjs. Edit the .md file, then run: node build.mjs -->
<style>
:root{--navy:#0b1f3a;--accent:${accent};--line:#e2e8f0}
*{box-sizing:border-box}
body{margin:0;font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Helvetica,Arial,sans-serif;color:#0f172a;background:#f8fafc;-webkit-text-size-adjust:100%}
header{position:sticky;top:0;z-index:2;background:var(--navy);color:#fff;padding:10px max(16px,env(safe-area-inset-left));display:flex;align-items:center;gap:12px}
header b{font-size:17px;margin-right:auto}
header a{color:#fff;text-decoration:none;font-weight:600;border:1px solid #ffffff55;border-radius:9px;padding:6px 12px;font-size:15px;white-space:nowrap}
main{max-width:860px;margin:0 auto;padding:16px max(18px,env(safe-area-inset-right)) 60px max(18px,env(safe-area-inset-left));background:#fff;min-height:100vh}
h1{font-size:28px;line-height:1.25;margin:.6em 0 .3em}
h2{font-size:22px;margin:1.6em 0 .4em;padding-top:.3em;scroll-margin-top:64px;color:var(--navy)}
h3{font-size:18px;margin:1.3em 0 .3em;scroll-margin-top:64px}
h4{font-size:16px;margin:1.1em 0 .2em}
a{color:var(--accent)}
hr{border:0;border-top:1px solid var(--line);margin:22px 0}
code{background:#f1f5f9;border-radius:5px;padding:1px 5px;font-size:.92em}
ul,ol{padding-left:1.4em}li{margin:.25em 0}
.tw{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:10px 0}
table{border-collapse:collapse;width:100%;font-size:15px}
th,td{border:1px solid var(--line);padding:7px 9px;text-align:left;vertical-align:top}
th{background:#f1f5f9}
video.tut{display:block;width:100%;max-width:760px;margin:10px auto 16px;border-radius:12px;background:#0b1f3a}
@media (max-width:699px){video.tut{width:auto;max-width:100%;max-height:78vh}}
@media print{header{display:none}main{max-width:none}}
</style>
</head>
<body>
<header><b>${esc(title)}</b><a href="./${app}">Open the app</a></header>
<main>
${mdToHtml(md)}
</main>
</body>
</html>
`;
}
