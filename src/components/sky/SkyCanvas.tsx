"use client";

import { useEffect, useRef, useState } from "react";
import { useEngine } from "@/lib/engine";
import { useHue } from "@/lib/hue";
import { moonAt } from "@/lib/sky";
import { skyFragment, skyVertex } from "./skyShader";

const METEORS = 12; // slots: enough for a shower of 5 plus a few strays and clicks
const TRAIL_RIPPLES = 8; // left by the moving cursor
const SPLASHES = 4; // left by clicks (kept apart so a moving cursor cannot overwrite them)
// clicks on these never launch a shooting star
const INTERACTIVE = "a, button, input, textarea, select, label, summary, dialog, [role='button'], [role='tab'], [data-no-meteor]";

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

/** Story keypoints in scroll px: top, Projects, Journey, bottom (see lib/sky.ts). */
function keypoints() {
  const h = window.innerHeight;
  const max = Math.max(document.documentElement.scrollHeight - h, 1);
  const at = (sel: string, fallback: number) => {
    const el = document.querySelector(sel);
    if (!el) return fallback;
    return Math.min(Math.max(el.getBoundingClientRect().top + window.scrollY - h * 0.6, 1), max - 1);
  };
  const k1 = at("#projects", max * 0.3);
  const k2 = Math.max(at("#journey", max * 0.65), k1 + 1);
  return [0, k1, k2, Math.max(max, k2 + 1)];
}

function depthFor(y: number, k: number[]) {
  for (let i = 0; i < 3; i++) if (y <= k[i + 1]) return i + (y - k[i]) / (k[i + 1] - k[i]);
  return 3;
}

/**
 * Fixed full-screen night sky behind the whole page. Scrolling down is a descent:
 * deep space → through the clouds → moonlit night over a sea that reflects it all.
 * Shooting stars fall on their own and wherever you click on empty sky;
 * the cursor leaves ripples on the water, and a click there makes a bigger ring.
 */
export function SkyCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const tier = useEngine((s) => s.tier);
  const reduced = useEngine((s) => s.reducedMotion);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const gl = cv.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) {
      setFailed(true);
      return;
    }

    // ── program ──
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    let prog: WebGLProgram;
    try {
      prog = gl.createProgram()!;
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, skyVertex));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, skyFragment));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    } catch (err) {
      console.error("[sky]", err);
      setFailed(true);
      return;
    }
    gl.useProgram(prog);
    gl.bindVertexArray(gl.createVertexArray());
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = {
      res: U("uRes"), dpr: U("uDpr"), time: U("uTime"), depth: U("uDepth"), scroll: U("uScroll"),
      mouse: U("uMouse"), accent: U("uAccent"), moon: U("uMoon"), met: U("uMet"), metB: U("uMetB"), high: U("uHigh"), horizon: U("uHorizon"), rip: U("uRip"),
    };

    // ── size ──
    const high = tier === "high";
    let w = 0;
    let h = 0;
    let dpr = 1;
    let keys = keypoints();
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      // the clouds are soft, so a reduced render scale costs little; stars stay ≥ 1 px
      dpr = Math.min(window.devicePixelRatio || 1, high ? 1.5 : 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      keys = keypoints();
      dirty = true;
    };
    let dirty = true;
    resize();
    window.addEventListener("resize", resize);
    // sections change height as images and fonts load: refresh the story keypoints now and then
    const keyTimer = setInterval(() => {
      keys = keypoints();
    }, 1500);

    // ── input ──
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    // water ripples, stored as (x, depth below the horizon, start time, strength in metres):
    // relative to the horizon, so a ring stays put on the water while the page scrolls
    const rip = new Float32Array((TRAIL_RIPPLES + SPLASHES) * 4);
    let trailSlot = 0;
    let splashSlot = 0;
    let horizonNow = 1e5;
    const trail = { x: 0, y: 0, t: 0 };
    const ripple = (x: number, y: number, strength: number, splash: boolean) => {
      const i = splash ? TRAIL_RIPPLES + (splashSlot++ % SPLASHES) : trailSlot++ % TRAIL_RIPPLES;
      rip.set([x, y - horizonNow, now(), strength], i * 4);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.tx = (e.clientX / w) * 2 - 1;
      mouse.ty = (e.clientY / h) * 2 - 1;
      // over the sea: drop a ripple every so often while the cursor travels
      if (reduced || e.clientY < horizonNow + 3) return;
      const t = now();
      const moved = Math.hypot(e.clientX - trail.x, e.clientY - trail.y);
      if (moved > 14 && t - trail.t > 0.12) {
        trail.x = e.clientX;
        trail.y = e.clientY;
        trail.t = t;
        ripple(e.clientX, e.clientY, Math.min(0.018 + moved * 0.0003, 0.034), false);
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // ── shooting stars ──
    const met = new Float32Array(METEORS * 4);
    const metB = new Float32Array(METEORS * 2);
    let slot = 0;
    const clock0 = performance.now();
    const now = () => (performance.now() - clock0) / 1000;
    const launch = (x: number, y: number, angle: number, speed: number, len: number, delay = 0) => {
      const i = slot++ % METEORS;
      met.set([x, y, angle, now() + delay], i * 4);
      metB.set([speed, len], i * 2);
    };
    const randomMeteor = () => {
      const left = Math.random() < 0.5;
      // falls down and sideways, towards the centre of the screen
      const angle = (left ? 0.18 : Math.PI - 0.18) + (Math.random() * 0.5 + 0.25) * (left ? 1 : -1);
      const x = w * (left ? 0.05 + Math.random() * 0.5 : 0.45 + Math.random() * 0.5);
      const y = h * Math.random() * 0.45;
      if (Math.random() > 0.3) {
        launch(x, y, angle, 900 + Math.random() * 600, 140 + Math.random() * 180);
        return;
      }
      // a shower: 3–5 near-parallel streaks from the same radiant, side by side, a beat apart
      const n = 3 + Math.floor(Math.random() * 3);
      const nx = -Math.sin(angle);
      const ny = Math.cos(angle);
      const speed = 950 + Math.random() * 400;
      for (let k = 0; k < n; k++) {
        const off = (k - (n - 1) / 2) * (35 + Math.random() * 45);
        const back = Math.random() * 120; // not lined up like soldiers
        launch(
          x + nx * off - Math.cos(angle) * back,
          y + ny * off - Math.sin(angle) * back,
          angle + (Math.random() - 0.5) * 0.06,
          speed * (0.9 + Math.random() * 0.2),
          110 + Math.random() * 150,
          k * 0.07 + Math.random() * 0.18,
        );
      }
    };
    let nextAuto = 2.5;
    const down = { x: 0, y: 0, t: 0 };
    const onDown = (e: PointerEvent) => {
      down.x = e.clientX;
      down.y = e.clientY;
      down.t = performance.now();
    };
    const onClick = (e: MouseEvent) => {
      if (reduced) return;
      const target = e.target as Element | null;
      if (target?.closest(INTERACTIVE)) return;
      if (window.getSelection()?.toString()) return; // the user was selecting text
      // a drag (e.g. selecting or swiping) is not a click on the sky
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 500) return;
      // on the water a click is a splash, not a falling star
      if (e.clientY > horizonNow + 3) {
        ripple(e.clientX, e.clientY, 0.11, true);
        return;
      }
      const angle = e.clientX < w / 2 ? 0.55 + Math.random() * 0.35 : Math.PI - 0.55 - Math.random() * 0.35;
      launch(e.clientX, e.clientY, angle, 1100 + Math.random() * 300, 220 + Math.random() * 80);
    };
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("click", onClick);

    // ── loop ──
    let raf = 0;
    let last = performance.now();
    let depth = depthFor(window.scrollY, keys);
    let lastDrawnDepth = -1;
    let lastHue = -1;
    let lastHorizon = -1;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const tNow = performance.now();
      const dt = Math.min((tNow - last) / 1000, 0.05);
      last = tNow;

      const target = depthFor(window.scrollY, keys);
      depth = reduced ? target : depth + (target - depth) * (1 - Math.exp(-dt * 6));
      if (!reduced) {
        const k = 1 - Math.exp(-dt * 3);
        mouse.x += (mouse.tx - mouse.x) * k;
        mouse.y += (mouse.ty - mouse.y) * k;
      }
      const t = now();

      // auto shooting stars: frequent in deep space, rarer lower down
      if (!reduced && t > nextAuto) {
        randomMeteor();
        const spaceness = Math.max(0.25, 1 - Math.max(depth - 0.6, 0) * 0.45);
        nextAuto = t + (1.5 + Math.random() * 3.3) / spaceness;
      }

      const moon = moonAt(depth, w, h);

      // sea horizon: the top edge of the [data-sea-anchor] block (Horizon); the water runs
      // on under the footer, so only "is the horizon above the bottom of the screen" matters
      const sea = document.querySelector<HTMLElement>("[data-sea-anchor]")?.getBoundingClientRect();
      const horizon = sea && sea.top < h ? sea.top : 1e5;
      horizonNow = horizon;

      const hue = useHue.getState().hue;
      // reduced motion: draw only when something actually changed
      if (reduced && !dirty && Math.abs(depth - lastDrawnDepth) < 0.0005 && hue === lastHue && horizon === lastHorizon) return;
      lastHorizon = horizon;
      dirty = false;
      lastDrawnDepth = depth;
      lastHue = hue;

      gl.uniform2f(u.res, w, h);
      gl.uniform1f(u.dpr, cv.width / w);
      gl.uniform1f(u.time, reduced ? 0 : t);
      gl.uniform1f(u.depth, depth);
      gl.uniform1f(u.scroll, window.scrollY);
      gl.uniform2f(u.mouse, mouse.x, mouse.y);
      gl.uniform3f(u.accent, ...hslToRgb(hue, 0.95, 0.62));
      gl.uniform4f(u.moon, moon.x, moon.y, moon.r, moon.vis);
      gl.uniform4fv(u.met, met);
      gl.uniform2fv(u.metB, metB);
      gl.uniform1f(u.high, high ? 1 : 0);
      gl.uniform1f(u.horizon, horizon);
      gl.uniform4fv(u.rip, rip);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    raf = requestAnimationFrame(frame);

    const onLost = (e: Event) => {
      e.preventDefault();
      setFailed(true);
    };
    cv.addEventListener("webglcontextlost", onLost);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(keyTimer);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("click", onClick);
      cv.removeEventListener("webglcontextlost", onLost);
    };
  }, [tier, reduced]);

  // lets the CSS stand-ins elsewhere (the sea in Horizon) know the shader is not drawing
  useEffect(() => {
    if (!failed) return;
    document.documentElement.dataset.sky = "css";
    return () => {
      delete document.documentElement.dataset.sky;
    };
  }, [failed]);

  if (failed) {
    // no WebGL2: a static gradient with CSS stars
    return (
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(to_bottom,#010207,#050b1c_55%,#0e1b38)]">
        <div className="absolute inset-0 opacity-70 [background-image:radial-gradient(1px_1px_at_20%_30%,#fff,transparent),radial-gradient(1px_1px_at_70%_15%,#dde6ff,transparent),radial-gradient(1.5px_1.5px_at_45%_60%,#fff,transparent),radial-gradient(1px_1px_at_85%_45%,#ffe9d6,transparent)] [background-size:240px_240px]" />
      </div>
    );
  }
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0 block size-full" />;
}
