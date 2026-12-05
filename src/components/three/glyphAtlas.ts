import * as THREE from "three";

/**
 * Digits ordered from visually lightest to densest (for a monospace face).
 * Glyph index in the atlas == density rank, so a cell's luminance maps straight to an index.
 */
export const GLYPHS = ["1", "7", "4", "3", "2", "5", "9", "6", "0", "8"];

/** One row of 10 square cells, white digits on black (shader reads the red channel). */
export function makeGlyphAtlas(fontFamily: string, cell = 64): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = cell * GLYPHS.length;
  canvas.height = cell;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.font = `700 ${Math.round(cell * 0.82)}px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  GLYPHS.forEach((g, i) => ctx.fillText(g, i * cell + cell / 2, cell / 2 + cell * 0.04));

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** The monospace family next/font registered (falls back to the generic family). */
export function monoFontFamily() {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains-mono").trim();
  return v || "monospace";
}
