#!/usr/bin/env python3
"""Draws the phone, tablet and laptop pictures: assets/devices-wide.svg and assets/devices-tall.svg.

Run from the repo root after an app icon changes or an app is added:  python3 tools/devices/build.py
Needs Pillow. The frames are generic drawings on purpose: no Apple, Samsung or Google artwork.
An SVG shown with <img> can't load other files, so small copies of the icons are embedded.
Keep the app list in the same order as apps/index.html.
"""
import base64
import io
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
APPS = [(n, f"{n.lower()}/apple-touch-icon.png") for n in
        ("Hockey", "Soccer", "Football", "Basketball", "Lacrosse", "Baseball", "Volleyball", "Golf")]
APPS.insert(1, ("Officiating", "hockey/officials-180.png"))
APPS.append(("Zamboni", "zamboni-race/app/icons/icon-180.png"))
FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"


def icon_defs():
    out = ['<clipPath id="r"><rect width="100" height="100" rx="23"/></clipPath>',
           '<clipPath id="q"><rect width="100" height="100" rx="36"/></clipPath>']
    for i, (_, path) in enumerate(APPS):
        img = Image.open(ROOT / path).convert("RGB").resize((132, 132), Image.LANCZOS).quantize(96)
        buf = io.BytesIO()
        img.save(buf, "PNG")
        data = base64.b64encode(buf.getvalue()).decode()
        out.append(f'<image id="i{i}" width="100" height="100" href="data:image/png;base64,{data}"/>')
    return "".join(out)


def rect(x, y, w, h, r, fill, extra=""):
    return f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" rx="{r:g}" fill="{fill}" {extra}/>'


def text(x, y, size, s, fill="#fff", weight=600, anchor="middle"):
    return (f'<text x="{x:g}" y="{y:g}" font-size="{size:g}" fill="{fill}" font-weight="{weight}" '
            f'text-anchor="{anchor}">{s}</text>')


def icons(cx, y, size, dx, dy, clip="r", label=0, cols=3):
    """Every app, cols across, centered on cx. label = text size, 0 for no names."""
    out = []
    for i, (name, _) in enumerate(APPS):
        x = cx + (i % cols - (cols - 1) / 2) * dx - size / 2
        top = y + i // cols * dy
        out.append(f'<g transform="translate({x:g} {top:g}) scale({size / 100:g})" clip-path="url(#{clip})"><use href="#i{i}"/></g>')
        if label:
            out.append(text(x + size / 2, top + size + label * 1.25, label, name))
    return "".join(out)


def folder(cx, y, size, dx, dy, title, label=0, cols=3):
    """The open app folder from apps/index.html: title, glass panel, icons. y = top of the panel."""
    rows = -(-len(APPS) // cols)
    w = dx * (cols - 1) + size + size * .62
    pad = size * .34
    h = pad * 2 + dy * (rows - 1) + size + (label * 1.4 if label else 0)
    x = cx - w / 2
    name = (f'<text x="{cx:g}" y="{y - title * .6:g}" font-size="{title:g}" font-weight="800" fill="#fff" '
            f'text-anchor="middle">Center <tspan fill="#c8102e">|</tspan> Line Sports</text>')
    return name + rect(x, y, w, h, size * .55, "#fff", 'fill-opacity=".2" stroke="#fff" stroke-opacity=".6"') + \
        icons(cx, y + pad, size, dx, dy, label=label, cols=cols)


def phone(x, y, w, h, kind, cap):
    b = w * .042
    ix, iy, iw, ih = x + b, y + b, w - 2 * b, h - 2 * b
    cx = x + w / 2
    r = w * (.17 if kind == "iphone" else .12)
    s = [rect(x + w - 1, y + h * .27, 3.5, h * .13, 1.5, "#33475f"),
         rect(x, y, w, h, r, "#142337", 'stroke="#51657d" stroke-width="1.5"'),
         rect(ix, iy, iw, ih, r - b, "url(#wall)" if kind == "iphone" else "url(#wall2)")]
    if kind == "iphone":
        s.append(rect(cx - w * .13, iy + w * .045, w * .26, w * .07, w * .035, "#0b1522"))
        s.append(folder(cx, y + h * .23, w * .205, w * .262, w * .32, w * .077, label=w * .047))
        s.append(rect(cx - w * .16, y + h - b - w * .05, w * .32, 2.5, 1.2, "#fff", 'opacity=".85"'))
    else:
        s.append(f'<circle cx="{cx:g}" cy="{iy + w * .07:g}" r="{w * .027:g}" fill="#0b1522"/>')
        s.append(text(cx, y + h * .185, w * .19, "7:00", weight=300))
        s.append(text(cx, y + h * .23, w * .062, "Practice tonight", weight=500))
        size = w * .2
        s.append(icons(cx, y + h * .272, size, w * .29, w * .285, "q", label=w * .05))
        s.append(rect(ix + iw * .09, y + h * .845, iw * .82, w * .15, w * .075, "#fff", 'opacity=".22"'))
        s.append(f'<circle cx="{ix + iw * .09 + w * .075:g}" cy="{y + h * .845 + w * .075:g}" r="{w * .028:g}" fill="none" stroke="#fff" stroke-width="1.6"/>')
        s.append(rect(cx - w * .11, y + h - b - w * .045, w * .22, 2.5, 1.2, "#fff", 'opacity=".85"'))
    return "".join(s) + cap(cx, "iPhone" if kind == "iphone" else "Android")


def tablet(x, y, w, h, cap):
    b = w * .045
    cx = x + w / 2
    size = w * .122
    return (rect(x, y, w, h, w * .07, "#142337", 'stroke="#51657d" stroke-width="1.5"')
            + rect(x + b, y + b, w - 2 * b, h - 2 * b, w * .035, "url(#wall)")
            + f'<circle cx="{cx:g}" cy="{y + b / 2:g}" r="{w * .008:g}" fill="#51657d"/>'
            + folder(cx, y + h * .36, size, w * .162, w * .205, w * .072, label=w * .027, cols=5)
            + cap(cx, "iPad"))


def laptop(x, y, w, h, cap):
    """w includes the base; the lid is narrower. h = lid + base."""
    base = w * .034
    lx, lw, lh = x + w * .085, w * .83, h - base
    b = w * .014
    sx, sy, sw, sh = lx + b, y + b, lw - 2 * b, lh - b
    cx = x + w / 2
    bar = w * .046
    s = [rect(lx, y, lw, lh + 4, w * .022, "#142337", 'stroke="#51657d" stroke-width="1.5"'),
         rect(sx, sy, sw, sh, w * .01, "url(#wall)"),
         # A plain browser window: tab bar and address.
         rect(sx, sy, sw, bar, w * .01, "#eef3f8"),
         rect(cx - sw * .24, sy + bar * .2, sw * .48, bar * .6, bar * .3, "#fff"),
         text(cx, sy + bar * .66, bar * .44, "centerlinesports.app", "#3b4d63", 600)]
    s += [f'<circle cx="{sx + bar * (.6 + i * .5):g}" cy="{sy + bar / 2:g}" r="{bar * .13:g}" fill="#b7c3cf"/>' for i in range(3)]
    size = w * .088
    s.append(folder(cx, sy + bar + sh * .24, size, w * .122, w * .135, w * .036, label=w * .0195, cols=5))
    by = y + lh
    s.append(f'<path d="M{x:g} {by:g} H{x + w:g} V{by + base * .35:g} Q{x + w:g} {by + base:g} {x + w - base * 1.4:g} {by + base:g} H{x + base * 1.4:g} Q{x:g} {by + base:g} {x:g} {by + base * .35:g} Z" fill="#c4d0dc" stroke="#8fa1b4" stroke-width="1"/>')
    s.append(rect(cx - w * .07, by, w * .14, base * .32, base * .16, "#8fa1b4"))
    return "".join(s) + cap(cx, "Mac and PC")


def shadow(cx, y, w):
    return f'<ellipse cx="{cx:g}" cy="{y:g}" rx="{w / 2:g}" ry="5" fill="#0b1f3a" opacity=".13"/>'


def caption(y, size):
    return lambda cx, s: text(cx, y, size, s, "#0b1f3a", 700)


def svg(w, h, body, defs, top=0):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {top} {w} {h}" width="{w}" height="{h}" font-family="{FONT}">'
            '<title>Center Line Sports apps on an iPhone, an iPad, an Android phone and a laptop</title><defs>'
            '<linearGradient id="wall" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#3f7fb5"/><stop offset=".5" stop-color="#6fa9cf"/><stop offset="1" stop-color="#28466c"/></linearGradient>'
            '<linearGradient id="wall2" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="#0b1f3a"/><stop offset=".6" stop-color="#1f5f8b"/><stop offset="1" stop-color="#4fa8d8"/></linearGradient>'
            f'{defs}</defs>{body}</svg>\n')


def main():
    defs = icon_defs()
    # Computer and tablet widths: everything in one row on one floor line.
    c, f = caption(386, 19), 352
    wide = (shadow(227, f, 455) + shadow(583, f, 215) + shadow(790, f, 155) + shadow(966, f, 155)
            + laptop(2, f - 308, 450, 308, c) + tablet(476, f - 286, 214, 286, c)
            + phone(714, f - 324, 152, 324, "iphone", c) + phone(890, f - 324, 152, 324, "android", c))
    # Phones and narrow columns: the two phones big on top, tablet and laptop below.
    c1, c2 = caption(368, 17), caption(566, 17)
    tall = (shadow(88, 342, 165) + shadow(272, 342, 165) + shadow(62, 540, 118) + shadow(246, 540, 226)
            + phone(6, 4, 164, 338, "iphone", c1) + phone(190, 4, 164, 338, "android", c1)
            + tablet(4, 386, 116, 154, c2) + laptop(134, 386, 224, 154, c2))
    for name, w, h, body in (("wide", 1050, 370, wide), ("tall", 360, 576, tall)):
        out = ROOT / "assets" / f"devices-{name}.svg"
        out.write_text(svg(w, h, body, defs, 24 if name == "wide" else 0), encoding="utf-8")
        print(out.relative_to(ROOT), out.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
