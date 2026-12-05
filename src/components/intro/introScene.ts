/*
 * The opening sequence, drawn on a Canvas 2D overlay. Four words, one at a time, each falling
 * into place and then falling away (in and out both move DOWN while fading), then a single
 * horizontal slash cuts "Welcome" and the screen in half, and the halves part to show the site.
 *
 *   0.10  Build.
 *   0.72  Everything.
 *   1.34  You Want.          (held longer: the sentence lands before the welcome)
 *   2.51  Welcome            (stays)
 *   3.17  the slash crosses the screen, cutting through "Welcome"
 *   3.41  the screen splits: top half up, bottom half down
 *   4.02  done
 *
 * Time advances by accumulated (clamped) frame deltas, so a hidden tab resumes where it paused.
 */

/** `hold`: how long the word rests between falling in and falling away (default HOLD) */
const WORDS: { text: string; at: number; hold?: number; stays?: boolean }[] = [
  { text: "Build.", at: 0.1 },
  { text: "Everything.", at: 0.72 },
  { text: "You Want.", at: 1.34, hold: 0.75 },
  { text: "Welcome", at: 2.51, stays: true },
];
const IN = 0.26; // a word falls in…
const HOLD = 0.2; // …rests…
const OUT = 0.2; // …and falls away
const DROP = 0.32; // how far (in font sizes) a word travels while fading in or out

const BIG_START = 3.17;
const BIG_CUT = 3.31;
const SPLIT_START = 3.41;
const SPLIT_END = 3.97;
const END = 4.02;
const SKIP_TO = 2.95; // skipping lands on a settled "Welcome", just before the slash

const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1);
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);
const easeIn = (k: number) => k * k * k;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export type IntroOptions = {
  /** current accent colour (CSS colour string) for the full stops and the slash glow */
  accent: () => string;
  onSlash?: (big: boolean) => void;
  /** the slash has landed: reveal the site behind the overlay */
  onOpen: () => void;
  onDone: () => void;
  /** dev aid: render the sequence frozen at this time (seconds) */
  freezeAt?: number;
};

export function createIntro(cv: HTMLCanvasElement, o: IntroOptions) {
  const ctx = cv.getContext("2d")!;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let cx = 0;
  let cy = 0;
  let t = 0;
  let raf = 0;
  let last = performance.now();
  let started = false;
  let bigDone = false;
  let opened = false;
  let finished = false;
  let shake = 0;
  let flash = 0;
  let accent = o.accent() || "#ff3355";

  // the site's display face (Unbounded via next/font); the canvas needs the real family name
  const family =
    getComputedStyle(document.documentElement).getPropertyValue("--font-unbounded").trim() ||
    "ui-sans-serif, system-ui, sans-serif";
  const font = (px: number) => `700 ${px}px ${family}`;
  let size = 64; // one size for every word, so they read as one sentence

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    cv.style.width = `${w}px`;
    cv.style.height = `${h}px`;
    cx = w / 2;
    cy = h / 2;
    // as big as fits: the longest word ("Everything.") spans at most 84% of the width
    ctx.font = font(100);
    const widest = Math.max(...WORDS.map((wd) => ctx.measureText(wd.text).width)) / 100;
    size = Math.min((w * 0.84) / widest, h * 0.14, 112);
  };
  resize();
  window.addEventListener("resize", resize);

  // ── update ──────────────────────────────────────────────────────────────
  const update = (dt: number) => {
    if (!bigDone && t >= BIG_CUT) {
      bigDone = true;
      shake = 1.4;
      flash = 0.55;
      accent = o.accent() || accent;
      o.onSlash?.(true);
    }
    if (!opened && t >= BIG_CUT + 0.02) {
      opened = true;
      o.onOpen();
    }
    shake *= Math.exp(-dt * 11);
    flash *= Math.exp(-dt * 7);
  };

  // ── drawing ─────────────────────────────────────────────────────────────
  /** A word, with its full stop in the accent colour (like the "ABRAR." on the hero). */
  const word = (text: string, y: number, alpha: number, blur: number) => {
    if (alpha <= 0.002) return;
    ctx.save();
    ctx.font = font(size);
    ctx.textBaseline = "middle";
    ctx.globalAlpha = alpha;
    if (blur > 0.3) ctx.filter = `blur(${blur.toFixed(1)}px)`;
    const dot = text.endsWith(".");
    const body = dot ? text.slice(0, -1) : text;
    const bw = ctx.measureText(body).width;
    const total = ctx.measureText(text).width;
    const x = cx - total / 2;
    ctx.shadowBlur = 28;
    ctx.shadowColor = "rgba(255,255,255,0.18)";
    ctx.fillStyle = "#fff";
    ctx.fillText(body, x, y);
    if (dot) {
      ctx.shadowColor = accent;
      ctx.fillStyle = accent;
      ctx.fillText(".", x + bw, y);
    }
    ctx.restore();
  };

  const streak = (ax: number, ay: number, bx: number, by: number, p: number, fade: number) => {
    if (p <= 0 || fade <= 0) return;
    const ex = ax + (bx - ax) * p;
    const ey = ay + (by - ay) * p;
    // tapered streak: wide accent glow, white core, brighter towards the blade tip
    const g = ctx.createLinearGradient(ax, ay, ex, ey);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.7, `rgba(255,255,255,${0.75 * fade})`);
    g.addColorStop(1, `rgba(255,255,255,${fade})`);
    ctx.save();
    ctx.shadowBlur = 40;
    ctx.shadowColor = accent;
    ctx.strokeStyle = g;
    ctx.lineCap = "round";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = `rgba(255,255,255,${fade})`;
    ctx.stroke();
    ctx.restore();
  };

  /** the whole frame; drawn once, or twice (clipped) while the screen splits */
  const scene = () => {
    ctx.fillStyle = "#000";
    ctx.fillRect(-20, -20, w + 40, h + 40);
    ctx.save();
    if (shake > 0.01) ctx.translate((Math.random() - 0.5) * 8 * shake, (Math.random() - 0.5) * 8 * shake);

    for (const wd of WORDS) {
      const kin = easeOut(seg(t, wd.at, wd.at + IN));
      const outAt = wd.at + IN + (wd.hold ?? HOLD);
      const kout = wd.stays ? 0 : easeIn(seg(t, outAt, outAt + OUT));
      if (kin <= 0 || kout >= 1) continue;
      // in: from above, falling into place; out: carrying on down as it fades
      const y = cy - (1 - kin) * DROP * size + kout * DROP * size;
      word(wd.text, y, kin * (1 - kout), (1 - kin) * 6 + kout * 6);
    }

    if (t >= BIG_START && t < BIG_CUT + 0.45) {
      streak(-40, cy, w + 40, cy, easeIn(seg(t, BIG_START, BIG_CUT)), 1 - seg(t, BIG_CUT + 0.05, BIG_CUT + 0.45));
    }
    ctx.restore();

    if (flash > 0.005) {
      ctx.fillStyle = `rgba(255,255,255,${flash * 0.45})`;
      ctx.fillRect(0, 0, w, h);
    }
  };

  // ── render: whole scene, or two halves sliding apart ───────────────────
  const render = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const s = easeInOut(seg(t, SPLIT_START, SPLIT_END));
    if (s <= 0) {
      scene();
      return;
    }
    const off = s * (h / 2 + 80);
    for (const dir of [-1, 1]) {
      ctx.save();
      // move first, THEN clip: the clip window must travel with its half of the scene
      ctx.translate(0, dir * off);
      ctx.beginPath();
      if (dir < 0) ctx.rect(-20, -h, w + 40, cy + h);
      else ctx.rect(-20, cy, w + 40, h * 2);
      ctx.clip();
      scene();
      ctx.restore();
      // glowing cut edge on each half
      const ey = cy + dir * off;
      ctx.save();
      ctx.shadowBlur = 24;
      ctx.shadowColor = accent;
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - s)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, ey);
      ctx.lineTo(w, ey);
      ctx.stroke();
      ctx.restore();
    }
  };

  const frame = (now: number) => {
    // clamped so a hidden tab resumes where it paused; loose enough that a few janky frames
    // while the page hydrates do not stretch the ~4 s sequence
    const dt = Math.min((now - last) / 1000, 1 / 8);
    last = now;
    if (o.freezeAt !== undefined) {
      while (t < o.freezeAt) {
        const step = Math.min(1 / 60, o.freezeAt - t);
        t += step;
        update(step);
      }
      render();
      raf = requestAnimationFrame(frame);
      return;
    }
    t += dt;
    update(dt);
    render();
    if (t >= END) {
      if (!finished) {
        finished = true;
        o.onDone();
      }
      return;
    }
    raf = requestAnimationFrame(frame);
  };

  // Black at once (the page behind must not flash), words only once the display font is in:
  // otherwise the first word would show in a fallback face and visibly swap. Waits ≤ 0.5 s.
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  const start = () => {
    if (started) return;
    started = true;
    resize(); // re-measure with the real font
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  Promise.race([document.fonts.load(font(64), "BuildEverythingYouWantWelcome."), new Promise((r) => setTimeout(r, 500))]).then(
    start,
    start,
  );

  return {
    /** Jump to a settled "Welcome", just before the slash. */
    skip() {
      if (t >= SKIP_TO) return;
      t = SKIP_TO;
      start();
    },
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      started = true; // a late font promise must not start a destroyed intro
    },
  };
}
