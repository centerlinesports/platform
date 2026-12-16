// Shareable results cards, drawn on a canvas (no three.js, so phones can use it too).
// shareCanvas() uses the share sheet where the browser can share files
// (iPhone, iPad, Android, Mac Safari) and downloads a PNG everywhere else.
import { TEAMS } from './race.js';

const W = 1080;
const H = 1350;
const NAVY = '#0b1f3a';
const GOLD = '#ffd23f';
const SITE = 'centerlinesports.app/zamboni-race';

function base(title) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#12305a');
  grad.addColorStop(1, NAVY);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // Ice stripe across the top, like a freshly cleaned sheet.
  g.fillStyle = '#e6f3fc';
  g.fillRect(0, 0, W, 150);
  g.fillStyle = NAVY;
  g.font = '900 76px -apple-system, system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('ZAMBONI RACE', W / 2, 80);
  g.fillStyle = GOLD;
  g.font = '800 54px -apple-system, system-ui, sans-serif';
  g.fillText(title, W / 2, 225);
  return { c, g };
}

function badge(g, x, y, r, num, color) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
  g.lineWidth = r * 0.14;
  g.strokeStyle = '#fff';
  g.stroke();
  g.fillStyle = '#fff';
  g.font = `900 ${Math.round(r * 1.1)}px -apple-system, system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(num), x, y + r * 0.06);
}

function footer(g, line) {
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.font = '600 34px -apple-system, system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(line, W / 2, H - 110);
  g.fillStyle = GOLD;
  g.font = '800 36px -apple-system, system-ui, sans-serif';
  g.fillText(SITE, W / 2, H - 55);
}

function fit(g, text, max) {
  let t = String(text);
  while (g.measureText(t).width > max && t.length > 2) t = t.slice(0, -2) + '…';
  return t;
}

const ORD = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

// The whole race: { results, mode, trackName, colorFor, teamScore, photo (an image or canvas), margin }.
export function drawResultsCard({ results, mode, trackName, colorFor, teamScore = null, photo = null, margin = null }) {
  const clean = mode === 'clean';
  const { c, g } = base(clean ? 'CLEAN THE ICE · RESULTS' : 'RACE RESULTS');
  let y = 290;
  g.fillStyle = 'rgba(255,255,255,0.8)';
  g.font = '600 36px -apple-system, system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(`${trackName} · ${new Date().toLocaleDateString()}`, W / 2, y);
  y += 60;
  if (teamScore) {
    const t = teamScore.winner === 'tie' ? null : TEAMS[teamScore.winner];
    g.fillStyle = t ? t.color : '#fff';
    g.font = '900 52px -apple-system, system-ui, sans-serif';
    g.fillText(t ? `${t.emoji} ${t.name.toUpperCase()} WINS` : 'TEAMS TIED', W / 2, y + 10);
    g.fillStyle = '#fff';
    g.font = '700 38px -apple-system, system-ui, sans-serif';
    g.fillText(`❄️ ${teamScore.frost} ${teamScore.unit}  ·  🔥 ${teamScore.blaze} ${teamScore.unit}`, W / 2, y + 70);
    y += 130;
  }
  if (photo) {
    const pw = 640;
    const ph = Math.round((pw * photo.height) / photo.width);
    g.save();
    g.beginPath();
    g.roundRect((W - pw) / 2, y, pw, ph, 24);
    g.clip();
    g.drawImage(photo, (W - pw) / 2, y, pw, ph);
    g.restore();
    g.fillStyle = GOLD;
    g.font = '900 40px -apple-system, system-ui, sans-serif';
    g.fillText(`📸 PHOTO FINISH${margin != null ? ` · by ${margin.toFixed(2)} s` : ''}`, W / 2, y + ph + 45);
    y += ph + 85;
  }
  const rows = results.slice(0, photo ? Math.min(results.length, teamScore ? 3 : 4) : 8);
  const rowH = Math.min(100, (H - 150 - y) / Math.max(1, rows.length));
  for (const r of rows) {
    const cy = y + rowH / 2;
    g.fillStyle = r.place === 1 ? 'rgba(255,210,63,0.18)' : 'rgba(255,255,255,0.06)';
    g.beginPath();
    g.roundRect(90, y + 6, W - 180, rowH - 12, 18);
    g.fill();
    g.fillStyle = r.place === 1 ? GOLD : '#fff';
    g.font = '900 44px -apple-system, system-ui, sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(ORD(r.place), 120, cy);
    badge(g, 270, cy, rowH * 0.32, r.num, colorFor(r.num));
    g.fillStyle = '#fff';
    g.font = '800 44px -apple-system, system-ui, sans-serif';
    g.textAlign = 'left';
    const team = r.team ? `${TEAMS[r.team].emoji} ` : '';
    g.fillText(fit(g, `${team}${r.name}${r.bot ? ' (CPU)' : ''}`, 440), 325, cy);
    g.textAlign = 'right';
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.font = '700 40px -apple-system, system-ui, sans-serif';
    g.fillText(clean ? `${r.cleaned}%` : r.time != null ? `${r.time.toFixed(1)} s` : 'DNF', W - 120, cy);
    y += rowH;
  }
  footer(g, 'One big screen, everyone steers from their phone.');
  return c;
}

// One driver's result, for their phone: { place, count, name, num, color, mode, trackName, time, cleaned, points, season, team, teamScore }.
export function drawPlayerCard(r) {
  const clean = r.mode === 'clean';
  const dnf = !clean && r.time == null;
  const { c, g } = base(r.place === 1 ? 'I WON!' : dnf ? 'MY ZAMBONI RACE' : `I FINISHED ${ORD(r.place).toUpperCase()}`);
  g.textAlign = 'center';
  badge(g, W / 2, 520, 190, r.num, r.color);
  g.fillStyle = '#fff';
  g.font = '900 84px -apple-system, system-ui, sans-serif';
  g.fillText(fit(g, r.name, W - 160), W / 2, 800);
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.font = '700 46px -apple-system, system-ui, sans-serif';
  const stat = clean ? `Cleaned ${r.cleaned}% of the ice` : r.time != null ? `Time ${r.time.toFixed(1)} s` : "Didn't finish";
  g.fillText(`${ORD(r.place)} of ${r.count} · ${stat}`, W / 2, 890);
  g.fillText(`${r.trackName} · +${r.points} pts · ${r.season} this season`, W / 2, 960);
  if (r.team && r.teamScore) {
    const t = TEAMS[r.team];
    const won = r.teamScore.winner === r.team;
    g.fillStyle = t.color;
    g.font = '900 52px -apple-system, system-ui, sans-serif';
    g.fillText(`${t.emoji} ${t.name}${r.teamScore.winner === 'tie' ? ' tied' : won ? ' won!' : ''}`, W / 2, 1060);
  }
  footer(g, new Date().toLocaleDateString());
  return c;
}

// Share the card, or download it where sharing files isn't possible.
export async function shareCanvas(canvas, filename, text) {
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Zamboni Race', text });
      return 'shared';
    } catch (e) {
      if (e.name === 'AbortError') return 'cancelled';
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return 'downloaded';
}
