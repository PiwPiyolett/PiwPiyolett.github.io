"""
Process raw source files (_source/, _work/gh/) into web-ready assets in public/assets/.

Run from the project root:
    python -I scripts/process_assets.py            # everything
    python -I scripts/process_assets.py face certs # only some steps

Steps: face, certs, siperkasa, github, logo
Requires: pymupdf, pillow, rembg[cpu]
"""
from __future__ import annotations

import sys
import zipfile
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "_source"
WORK = ROOT / "_work"
OUT = ROOT / "public" / "assets"

WEBP_QUALITY = 82


def save_webp(img: Image.Image, dest: Path, max_side: int) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    img = ImageOps.exif_transpose(img)
    img.thumbnail((max_side, max_side), Image.LANCZOS)
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGB")
    img.save(dest, "WEBP", quality=WEBP_QUALITY, method=6)
    print(f"  {dest.relative_to(ROOT)}  {img.width}x{img.height}")


def step_face() -> None:
    """Remove the background of Foto 1 and save a tight RGBA cutout for the particle sampler."""
    from rembg import remove  # heavy import, only when needed

    print("face:")
    src = ImageOps.exif_transpose(Image.open(SRC / "Foto 1.jpeg")).convert("RGB")
    cut = remove(src)  # RGBA, transparent background
    bbox = cut.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox()
    if bbox:
        cut = cut.crop(bbox)
    dest = OUT / "face" / "face-cutout.png"
    dest.parent.mkdir(parents=True, exist_ok=True)
    cut.thumbnail((1400, 1400), Image.LANCZOS)
    cut.save(dest, "PNG", optimize=True)
    print(f"  {dest.relative_to(ROOT)}  {cut.width}x{cut.height}")


def step_certs() -> None:
    """Render every page of Sertifikat.pdf to a full image + a thumbnail."""
    import pymupdf

    print("certs:")
    doc = pymupdf.open(SRC / "Sertifikat.pdf")
    for i, page in enumerate(doc, start=1):
        pix = page.get_pixmap(dpi=150)
        img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        save_webp(img, OUT / "certificates" / f"cert-{i:02d}.webp", 1800)
        save_webp(img.copy(), OUT / "certificates" / "thumb" / f"cert-{i:02d}.webp", 520)


def step_siperkasa() -> None:
    """Extract the SIPERKASA screenshots zip into its own folder and convert to webp."""
    print("siperkasa:")
    extract = WORK / "siperkasa"
    extract.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(SRC / "Siperkasa.zip") as z:
        for info in z.infolist():
            name = Path(info.filename).name
            if not name.lower().endswith((".jpg", ".jpeg", ".png")):
                continue
            (extract / name).write_bytes(z.read(info))  # flat, never trust paths inside the zip
    for n, f in enumerate(sorted(extract.iterdir()), start=1):
        save_webp(Image.open(f), OUT / "projects" / "siperkasa" / f"{n:02d}.webp", 1400)


def step_github() -> None:
    """Convert screenshots downloaded from the GitHub repos (_work/gh/<project>/)."""
    print("github:")
    gh = WORK / "gh"
    for project_dir in sorted(p for p in gh.iterdir() if p.is_dir()):
        for f in sorted(project_dir.iterdir()):
            stem = f.stem.lower().replace("screenshot_", "shot-").replace("_", "-")
            save_webp(Image.open(f), OUT / "projects" / project_dir.name / f"{stem}.webp", 1800)


def step_logo() -> None:
    """Crop the Enklav logo to its mark (it sits on a large black canvas)."""
    print("logo:")
    img = Image.open(SRC / "Logo Enklav.jpg").convert("RGB")
    mask = img.convert("L").point(lambda v: 255 if v > 40 else 0)
    bbox = mask.getbbox()
    if bbox:
        pad = int(max(img.size) * 0.04)
        l, t, r, b = bbox
        img = img.crop((max(l - pad, 0), max(t - pad, 0), min(r + pad, img.width), min(b + pad, img.height)))
    save_webp(img, OUT / "brand" / "enklav-logo.webp", 512)


STEPS = {
    "face": step_face,
    "certs": step_certs,
    "siperkasa": step_siperkasa,
    "github": step_github,
    "logo": step_logo,
}

if __name__ == "__main__":
    wanted = sys.argv[1:] or list(STEPS)
    for name in wanted:
        STEPS[name]()
