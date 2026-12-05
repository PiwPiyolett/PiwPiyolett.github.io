"""
Generate the favicon set and the link-preview (Open Graph) image into src/app/,
where Next.js picks them up by file name and writes the <head> tags itself.

Run from the project root AFTER `npm run build` (the fonts are read from .next/static/media):
    python -I scripts/make_meta_images.py

Outputs (all committed, so CI never runs this):
    src/app/icon.svg            favicon for modern browsers
    src/app/favicon.ico         16/32/48 px fallback
    src/app/apple-icon.png      180 px, iOS home screen
    src/app/opengraph-image.jpg 1200x630 link preview (keep it well under 300 KB for WhatsApp)

Requires: pillow, numpy
"""
from __future__ import annotations

import colorsys
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "src" / "app"
MEDIA = ROOT / ".next" / "static" / "media"
FACE = ROOT / "public" / "assets" / "face" / "face-cutout.png"

SITE_URL = "piwpiyolett.github.io"


def hsl(h: float, s: float, l: float) -> tuple[int, int, int]:
    r, g, b = colorsys.hls_to_rgb(h / 360, l, s)
    return round(r * 255), round(g * 255), round(b * 255)


# Same tokens as globals.css (default hue). The icon uses the exact brand crimson.
HUE = 352
CRIMSON = (0xE0, 0x11, 0x2B)
ACCENT_BRIGHT = hsl(HUE, 0.95, 0.62)
ACCENT_DEEP = hsl(HUE, 0.82, 0.28)
FG = (0xED, 0xED, 0xF0)
MUTED = (0x8A, 0x8A, 0x96)


# ---------------------------------------------------------------- fonts

def font(family: str, size: int, weight: int | None = None) -> ImageFont.FreeTypeFont:
    """The site's own next/font files. `.p.` marks the preloaded latin subset."""
    for path in sorted(MEDIA.glob("*.p.*.woff2")):
        f = ImageFont.truetype(str(path), size)
        if f.getname()[0].startswith(family):
            if weight is not None:
                f.set_variation_by_axes([weight])
            return f
    raise SystemExit(f"Font {family!r} not found in {MEDIA}. Run `npm run build` first.")


# ---------------------------------------------------------------- icon

# The "A." mark on a 32-unit grid, shared by the SVG and every raster size.
DX = -0.7  # optical centring: the dot makes the mark heavier on the right
A_OUTER = [(4, 25), (10.6, 7), (15.4, 7), (22, 25), (17.6, 25), (16.3, 21), (9.7, 21), (8.4, 25)]
A_COUNTER = [(10.9, 17.4), (15.1, 17.4), (13, 10.9)]
DOT = (26.5, 22.1, 2.9)  # cx, cy, r: sits on the baseline like a full stop
RADIUS = 7


def shift(pts):
    return [(x + DX, y) for x, y in pts]


def icon_svg() -> str:
    def d(pts):
        head, *rest = shift(pts)
        return f"M{head[0]:g} {head[1]:g}" + "".join(f"L{x:g} {y:g}" for x, y in rest) + "Z"

    cx, cy, r = DOT
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'
        f'<rect width="32" height="32" rx="{RADIUS}" fill="#000"/>'
        f'<path fill="#fff" fill-rule="evenodd" d="{d(A_OUTER)}{d(A_COUNTER)}"/>'
        f'<circle cx="{cx + DX:g}" cy="{cy:g}" r="{r:g}" fill="#E0112B"/>'
        "</svg>\n"
    )


def icon_png(size: int, rounded: bool) -> Image.Image:
    """Supersampled 8x, then downscaled, so small sizes stay crisp but smooth."""
    ss = 8
    s = size * ss / 32
    big = Image.new("RGBA", (size * ss, size * ss), (0, 0, 0, 0))
    g = ImageDraw.Draw(big)
    if rounded:
        g.rounded_rectangle([0, 0, size * ss - 1, size * ss - 1], radius=RADIUS * s, fill=(0, 0, 0, 255))
    else:
        g.rectangle([0, 0, size * ss, size * ss], fill=(0, 0, 0, 255))
    g.polygon([(x * s, y * s) for x, y in shift(A_OUTER)], fill=(255, 255, 255, 255))
    g.polygon([(x * s, y * s) for x, y in shift(A_COUNTER)], fill=(0, 0, 0, 255))
    cx, cy, r = DOT
    cx += DX
    g.ellipse([(cx - r) * s, (cy - r) * s, (cx + r) * s, (cy + r) * s], fill=(*CRIMSON, 255))
    return big.resize((size, size), Image.LANCZOS)


# ---------------------------------------------------------------- ASCII face

GLYPHS = "1743259608"  # same digits as the particle atlas (glyphAtlas.ts)


def face_cells(cols: int, box: tuple[float, float, float, float]):
    """Port of faceSampler.ts: alpha = body mask, local contrast, then histogram equalisation.
    `box` is the crop as fractions (left, top, right, bottom) of the cutout."""
    img = Image.open(FACE).convert("RGBA")
    l, t, r_, b = (round(v * s) for v, s in zip(box, (img.width, img.height) * 2))
    img = img.crop((l, t, r_, b))
    rows = round(cols * img.height / img.width)
    small = np.asarray(img.resize((cols, rows), Image.BOX), dtype=np.float32)
    lum = (0.2126 * small[..., 0] + 0.7152 * small[..., 1] + 0.0722 * small[..., 2]) / 255
    mask = small[..., 3] >= 140

    R, AMOUNT = 2, 2.4
    cells, raw = [], []
    for r in range(rows):
        for c in range(cols):
            if not mask[r, c]:
                continue
            r0, r1, c0, c1 = max(r - R, 0), min(r + R + 1, rows), max(c - R, 0), min(c + R + 1, cols)
            win, m = lum[r0:r1, c0:c1], mask[r0:r1, c0:c1]
            mean = float(win[m].mean())
            v = float(lum[r, c])
            cells.append((c, r))
            raw.append(mean * 0.6 + v * 0.4 + (v - mean) * AMOUNT)

    order = np.argsort(raw, kind="stable")
    eq = np.empty(len(raw))
    eq[order] = (np.arange(len(raw)) / max(len(raw) - 1, 1)) ** 1.35
    return rows, [(c, r, float(e)) for (c, r), e in zip(cells, eq)]


# ---------------------------------------------------------------- Open Graph image

W, H = 1200, 630


def mix(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def draw_spaced(g: ImageDraw.ImageDraw, xy, text: str, f, fill, tracking: float) -> float:
    """Letter-spaced text (CSS tracking), returns the end x."""
    x, y = xy
    for ch in text:
        g.text((x, y), ch, font=f, fill=fill)
        x += f.getlength(ch) + tracking
    return x


def og_image() -> Image.Image:
    rng = random.Random(7)

    # night sky: deep blue gradient, like SkyCanvas at depth 0
    top, bottom = np.array([3, 4, 12], np.float32), np.array([11, 15, 34], np.float32)
    t = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    sky = np.broadcast_to(top + (bottom - top) * t, (H, W, 3)).copy()
    im = Image.fromarray(sky.astype(np.uint8), "RGB").convert("RGBA")

    # soft accent nebula behind the face
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gg = ImageDraw.Draw(glow)
    gg.ellipse([700, 40, 1180, 640], fill=(*ACCENT_DEEP, 90))
    gg.ellipse([-260, -320, 520, 260], fill=(40, 60, 140, 40))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(120)))

    # stars
    stars = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sg = ImageDraw.Draw(stars)
    for _ in range(260):
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        r = rng.choice([0.6, 0.6, 0.8, 1.0, 1.4])
        a = rng.randint(60, 230)
        sg.ellipse([x - r, y - r, x + r, y + r], fill=(220, 226, 255, a))
    im.alpha_composite(stars)

    # ASCII face, right side
    # head and shoulders only, so the features get enough cells to read
    cell = 8
    cols = 60
    rows, cells = face_cells(cols, (0.08, 0.0, 0.92, 0.42))
    ox = 1165 - cols * cell
    oy = H - rows * cell + 4  # shoulders run off the bottom edge
    digits = font("JetBrains Mono", 10, 700)
    face = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fg_ = ImageDraw.Draw(face)
    fade_from = rows * 0.78
    for c, r, lum in cells:
        fade = 1.0 if r < fade_from else max(0.0, 1 - (r - fade_from) / (rows - fade_from))
        col = mix(ACCENT_DEEP, (255, 255, 255), min(1.0, 0.15 + lum * 0.95))
        alpha = round(255 * (0.35 + 0.65 * lum) * fade)
        if alpha < 8:
            continue
        x, y = ox + c * cell + cell / 2, oy + r * cell + cell / 2
        fg_.text((x, y), rng.choice(GLYPHS), font=digits, fill=(*col, alpha), anchor="mm")
    # a faint bloom so the face reads at thumbnail size
    im.alpha_composite(face.filter(ImageFilter.GaussianBlur(6)))
    im.alpha_composite(face)

    g = ImageDraw.Draw(im)
    left = 72

    # eyebrow
    mono = font("JetBrains Mono", 19, 500)
    g.ellipse([left, 92, left + 10, 102], fill=(*ACCENT_BRIGHT, 255))
    draw_spaced(g, (left + 24, 86), "AI ENGINEER · CYBER SECURITY", mono, (*ACCENT_BRIGHT, 255), 4.2)

    # name: Unbounded Bold, sized so the longest line fits the left column
    col_w = 620
    probe = font("Unbounded", 100, 700)
    size = int(100 * col_w / probe.getlength("BANYUSILA"))
    name = font("Unbounded", size, 700)
    y = 140
    lines = ["ARIQO", "BANYUSILA", "ABRAR"]
    for i, line in enumerate(lines):
        g.text((left, y), line, font=name, fill=(*FG, 255))
        if i == len(lines) - 1:
            end = left + name.getlength(line)
            r = size * 0.085
            base = y + name.getmetrics()[0]  # ascent = baseline for the default "la" anchor
            g.ellipse([end + size * 0.08, base - 2 * r, end + size * 0.08 + 2 * r, base], fill=(*CRIMSON, 255))
        y += round(size * 1.04)

    # tagline, wrapped to the column
    sans = font("Space Grotesk", 29, 400)
    words = "Building AI you can trust, because it has to show its evidence.".split()
    line, ty = "", y + 22
    for word in words:
        test = f"{line} {word}".strip()
        if sans.getlength(test) > 560 and line:
            g.text((left, ty), line, font=sans, fill=(*mix(FG, MUTED, 0.25), 255))
            line, ty = word, ty + 40
        else:
            line = test
    g.text((left, ty), line, font=sans, fill=(*mix(FG, MUTED, 0.25), 255))

    # footer: accent rule + url
    g.line([(left, 548), (left + 44, 548)], fill=(*CRIMSON, 255), width=3)
    draw_spaced(g, (left, 562), SITE_URL, font("JetBrains Mono", 19, 400), (*MUTED, 255), 1.5)

    return im.convert("RGB")


# ---------------------------------------------------------------- main

def main() -> None:
    (APP / "icon.svg").write_text(icon_svg(), encoding="utf-8")
    # each size rendered on its own (not one image shrunk by the ICO writer)
    icon_png(48, rounded=True).save(
        APP / "favicon.ico",
        sizes=[(16, 16), (32, 32), (48, 48)],
        append_images=[icon_png(16, rounded=True), icon_png(32, rounded=True)],
    )
    icon_png(180, rounded=False).save(APP / "apple-icon.png", optimize=True)
    # JPEG, not PNG: WhatsApp silently drops preview images over ~300 KB (the PNG was 317 KB)
    og_image().save(APP / "opengraph-image.jpg", quality=86, optimize=True, progressive=True, subsampling=0)
    for name in ("icon.svg", "favicon.ico", "apple-icon.png", "opengraph-image.jpg"):
        p = APP / name
        print(f"  {p.relative_to(ROOT)}  {p.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
