/**
 * Story depth and moon placement for the page-wide sky (SkyCanvas).
 *
 * `depth` is the story position of the scroll, piecewise-linear between sections:
 *   0 = top of the page (deep space) · 1 = Projects (entering the clouds)
 *   2 = Journey (night sky, the moon starts to rise) · 3 = the very bottom (moon over the sea)
 */

const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1);

/** Where the moon is on screen (CSS px from the top-left) for a story depth and viewport size. */
export function moonAt(depth: number, w: number, h: number) {
  // The moon rises late (Awards → bottom), over the right edge where the content thins out,
  // so its bright disc does not sit behind body text. Its glow shows from below a bit earlier.
  const k = clamp01((depth - 2.45) / 0.55);
  const e = 1 - Math.pow(1 - k, 3); // ease-out: rises quickly, settles slowly
  const r = Math.min(Math.max(Math.min(w, h) * 0.072, 28), 74);
  return {
    x: w * (w < 768 ? 0.74 : w < 1100 ? 0.82 : 0.86),
    y: h + r * 1.6 + (h * 0.2 - (h + r * 1.6)) * e,
    r,
    vis: clamp01((depth - 2.2) / 0.25),
  };
}
