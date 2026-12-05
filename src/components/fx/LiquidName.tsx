"use client";

import { useEffect, useId, useRef } from "react";
import { useEngine } from "@/lib/engine";
import { FlipFluid } from "@/lib/flip";

/*
 * Liquid-fill heading with a real particle fluid inside the letters.
 *
 * Each word is a small water tank simulated with FLIP (src/lib/flip.ts):
 *   - after the intro opens, water is poured in from above until it fills ~`level` of the letters
 *   - scrolling moves the tank, and the tank's acceleration is felt by the water as extra
 *     gravity (stop scrolling abruptly → the water is flung upwards and crashes back down)
 *   - the cursor stirs the water it passes through
 * The particles are drawn white on a canvas behind the outline, then cut to the letter shapes
 * (`destination-in` + fillText at the exact glyph positions read from the DOM).
 */

const GRAVITY = -13; // sim units (1 unit = cap height) per s²
const STEP = 1 / 60;
const FILL_SECONDS = 1.5;
const FILL_DELAY = 0.35; // after the intro opens
const HEADROOM = 1.9; // tank height in cap heights (room for splashes)

type Tank = {
  box: HTMLElement;
  text: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  fluid: FlipFluid | null;
  target: number; // particles when full
  side: number; // which way this word sloshes sideways (±1)
  delay: number;
  // layout (px, relative to the box)
  w: number;
  boxH: number;
  baseline: number;
  ppu: number; // px per sim unit (= cap height)
  font: string;
  glyphs: { ch: string; x: number }[];
  /** the letters, pre-rendered once per layout: used as a single destination-in mask */
  mask: HTMLCanvasElement;
};

export function LiquidName({
  words,
  level = 0.42,
  className = "",
  wordClassName = "",
}: {
  words: string[];
  /** how full the letters get (0..1 of cap height) */
  level?: number;
  className?: string;
  wordClassName?: string;
}) {
  const root = useRef<HTMLSpanElement>(null);
  const erode = useRef<SVGFEMorphologyElement>(null);
  const filterId = `liquid-outline-${useId().replace(/:/g, "")}`;
  // a fresh array arrives on every render; key the simulation on the text so it never resets needlessly
  const key = words.join(" ");

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const high = useEngine.getState().tier === "high";
    const cellsPerCap = high ? 17 : 11;
    const pressureIters = high ? 40 : 24;
    const meter = document.createElement("canvas").getContext("2d")!;

    const tanks: Tank[] = Array.from(el.querySelectorAll<HTMLElement>("[data-liquid-word]")).map((box, i) => {
      const canvas = box.querySelector<HTMLCanvasElement>("canvas")!;
      return {
        box,
        text: box.querySelector<HTMLElement>("[data-liquid-text]")!,
        canvas,
        ctx: canvas.getContext("2d")!,
        fluid: null,
        target: 0,
        side: i % 2 ? -1 : 1,
        delay: i * 0.18,
        w: 0,
        boxH: 0,
        baseline: 0,
        ppu: 1,
        font: "",
        glyphs: [],
        mask: document.createElement("canvas"),
      };
    });

    let poured = false; // has the opening pour happened (resize then refills instantly)

    /** (Re)build one tank from the current layout. */
    const build = (t: Tank, settled: boolean) => {
      const cs = getComputedStyle(t.box);
      t.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      meter.font = t.font;
      const m = meter.measureText("H");
      t.w = t.box.offsetWidth;
      t.boxH = t.box.offsetHeight;
      t.baseline = (t.boxH - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      t.ppu = Math.max(m.actualBoundingBoxAscent, 8);

      // exact glyph x positions from the DOM, so the canvas mask lines up with the HTML text
      const node = t.text.firstChild;
      const boxLeft = t.box.getBoundingClientRect().left;
      t.glyphs = [];
      if (node && node.nodeType === Node.TEXT_NODE) {
        const range = document.createRange();
        const txt = node.textContent ?? "";
        for (let i = 0; i < txt.length; i++) {
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          t.glyphs.push({ ch: txt[i], x: range.getBoundingClientRect().left - boxLeft });
        }
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      t.canvas.width = Math.round(t.w * dpr);
      t.canvas.height = Math.round(t.boxH * dpr);
      t.canvas.style.width = `${t.w}px`;
      t.canvas.style.height = `${t.boxH}px`;
      t.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // letter mask (one canvas with every glyph). It must be applied as ONE destination-in draw:
      // per-glyph destination-in calls would each erase everything outside that single glyph.
      t.mask.width = t.canvas.width;
      t.mask.height = t.canvas.height;
      const mctx = t.mask.getContext("2d")!;
      mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mctx.clearRect(0, 0, t.w, t.boxH);
      mctx.fillStyle = "#fff";
      mctx.font = t.font;
      mctx.textBaseline = "alphabetic";
      for (const g of t.glyphs) mctx.fillText(g.ch, g.x, t.baseline);

      // tank in sim units: 1 unit = cap height; floor at the baseline; walls at the box edges
      const spacing = 1 / cellsPerCap;
      const width = t.w / t.ppu + 2 * spacing;
      const r = 0.3 * spacing;
      const dx = 2 * r;
      const dy = Math.sqrt(3) * r;
      const fillH = level;
      const cols = Math.floor((width - 2 * spacing - 2 * r) / dx);
      const rows = Math.floor(fillH / dy);
      t.target = cols * rows;
      const fluid = new FlipFluid(1000, width, HEADROOM, spacing, r, Math.ceil(t.target * 1.05));
      // rest density of a hexagonal packing (particles per cell), used for drift compensation
      fluid.particleRestDensity = (fluid.h * fluid.h) / (dx * dy);
      if (settled) {
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            fluid.addParticle(fluid.h + r + i * dx + (j % 2 ? r : 0), fluid.h + r + j * dy);
          }
        }
      }
      t.fluid = fluid;
    };

    const rebuildAll = () => tanks.forEach((t) => build(t, poured || reduced));
    rebuildAll();
    document.fonts.ready.then(rebuildAll);
    let lastW = el.offsetWidth;
    const ro = new ResizeObserver(() => {
      if (Math.abs(el.offsetWidth - lastW) < 1) return;
      lastW = el.offsetWidth;
      rebuildAll();
    });
    ro.observe(el);

    // ── input: cursor stirring ──────────────────────────────────────────
    const pointer = { x: 0, y: 0, vx: 0, vy: 0, t: 0, active: false };
    const onMove = (e: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max((now - pointer.t) / 1000, 1 / 240);
      pointer.vx = (e.clientX - pointer.x) / dt;
      pointer.vy = (e.clientY - pointer.y) / dt;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.t = now;
      pointer.active = true;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // ── render ───────────────────────────────────────────────────────────
    const draw = (t: Tank, fillFraction: number) => {
      const { ctx, fluid } = t;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, t.w, t.boxH);
      if (!fluid) return;

      if (reduced) {
        // still water: a flat fill
        ctx.fillStyle = "#fff";
        const top = t.baseline - level * t.ppu * fillFraction;
        ctx.fillRect(0, top, t.w, t.boxH - top);
      } else {
        const h = fluid.h;
        const size = fluid.particleRadius * 2.5 * t.ppu;
        const half = size / 2;
        const pos = fluid.particlePos;
        const vel = fluid.particleVel;
        // calm water slightly soft white, fast-moving water (spray, crests) bright white
        for (const fast of [false, true]) {
          ctx.fillStyle = fast ? "#ffffff" : "rgba(236,236,240,0.9)";
          for (let i = 0; i < fluid.numParticles; i++) {
            const sp = vel[2 * i] * vel[2 * i] + vel[2 * i + 1] * vel[2 * i + 1];
            if (sp > 1.4 !== fast) continue;
            const x = (pos[2 * i] - h) * t.ppu;
            const y = t.baseline - (pos[2 * i + 1] - h) * t.ppu;
            ctx.fillRect(x - half, y - half, size, size);
          }
        }
      }

      // keep only what is inside the letters
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(t.mask, 0, 0, t.w, t.boxH);
      ctx.globalCompositeOperation = "source-over";
    };

    // ── loop ─────────────────────────────────────────────────────────────
    let raf = 0;
    let visible = true;
    let last = performance.now();
    let acc = 0;
    let clock = 0;
    let openAt: number | null = null;
    let lastY = window.scrollY;
    let vel = 0;
    let shake = 0; // smoothed scroll acceleration (px/s²)

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      clock += dt;
      if (openAt === null && useEngine.getState().phase === "ready") openAt = clock;
      const since = openAt === null ? -1 : clock - openAt - FILL_DELAY;

      // tank acceleration from scrolling (the word moves up as scrollY grows)
      const y = window.scrollY;
      const newVel = dt > 0 ? (y - lastY) / dt : 0;
      const accel = dt > 0 ? (newVel - vel) / dt : 0;
      vel = newVel;
      lastY = y;
      shake += (accel - shake) * Math.min(1, dt * 18);

      for (const t of tanks) {
        const fluid = t.fluid;
        if (!fluid) continue;
        const progress = since < 0 ? 0 : Math.min(Math.max((since - t.delay) / FILL_SECONDS, 0), 1);

        if (!reduced) {
          // pour: rain particles in from above the letters until the tank holds its target
          if (progress > 0 && !poured) {
            const want = Math.floor(t.target * progress);
            const h = fluid.h;
            const top = Math.min(1.25, HEADROOM - 2 * h);
            while (fluid.numParticles < want) {
              const x = h + fluid.particleRadius + Math.random() * (t.w / t.ppu - 2 * fluid.particleRadius);
              if (!fluid.addParticle(x, top - Math.random() * 0.15, (Math.random() - 0.5) * 0.6, -1.8 - Math.random())) break;
            }
          }

          // pseudo-gravity: g − a_tank (scaled down: real scroll accelerations are huge)
          // strong enough that an abrupt stop can briefly flip gravity and fling the water up
          const a = Math.max(-30, Math.min(30, (shake / t.ppu) * 0.25));
          const gy = GRAVITY - a;
          const gx = -a * 0.32 * t.side;

          // cursor stirring (screen px → sim units, y up)
          if (pointer.active && performance.now() - pointer.t < 80) {
            const r = t.box.getBoundingClientRect();
            const sx = (pointer.x - r.left) / t.ppu + fluid.h;
            const sy = (r.top + t.baseline - pointer.y) / t.ppu + fluid.h;
            if (sx > -0.3 && sx < t.w / t.ppu + 0.3 && sy > -0.3 && sy < HEADROOM) {
              const cap = 14;
              fluid.stir(sx, sy, 0.45, Math.max(-cap, Math.min(cap, pointer.vx / t.ppu)), Math.max(-cap, Math.min(cap, -pointer.vy / t.ppu)), 0.35);
            }
          }

          if (progress > 0) {
            let steps = 0;
            const local = acc + dt;
            let rem = local;
            while (rem >= STEP && steps < 2) {
              fluid.simulate(STEP, gx, gy, { pressureIters });
              rem -= STEP;
              steps++;
            }
          }
        }
        draw(t, reduced ? (since >= 0 ? 1 : 0) : progress);
      }
      // shared fixed-step accumulator (max 2 steps per frame so a slow frame can't snowball)
      acc += dt;
      acc = Math.min(acc % STEP, STEP);
      if (!poured && since > FILL_SECONDS + tanks.length * 0.2) poured = true;

      if (visible) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(el);

    // outline thickness follows the font size (~2.2% of the em)
    const fs = parseFloat(getComputedStyle(el).fontSize) || 64;
    erode.current?.setAttribute("radius", String(Math.max(1, fs * 0.022)));

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, level]);

  return (
    <span ref={root} className={className}>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} data-liquid-word className={`relative isolate inline-block ${wordClassName}`}>
          {/* the water: white particles, masked to the letters */}
          <canvas aria-hidden className="pointer-events-none absolute top-0 left-0 -z-10" />
          {/* outline: solid text through the SVG "inner ring" filter; also sets the layout */}
          <span data-liquid-text className="text-fg [text-shadow:none]" style={{ filter: `url(#${filterId})` }}>
            {w}
          </span>
        </span>
      ))}
      {/*
        Outline filter: glyph alpha minus an eroded copy = a ring just inside the glyph edge.
        Unlike -webkit-text-stroke it works on the rendered shape, so the font's overlapping
        contours (variable fonts) never show up as stray lines inside the letters.
      */}
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id={filterId} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feMorphology ref={erode} in="SourceAlpha" operator="erode" radius="2" result="inner" />
          <feComposite in="SourceGraphic" in2="inner" operator="out" />
        </filter>
      </svg>
    </span>
  );
}
