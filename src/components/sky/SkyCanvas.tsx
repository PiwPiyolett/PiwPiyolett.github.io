"use client";

import { useEffect, useRef, useState } from "react";
import { useEngine } from "@/lib/engine";
import { useHue } from "@/lib/hue";
import { moonAt } from "@/lib/sky";
import { skyFragment, skyVertex } from "./skyShader";

const METEORS = 12; // slots: enough for a shower of 5 plus a few strays and clicks
const TRAIL_RIPPLES = 8; // left by the moving cursor
const SPLASHES = 4; // left by clicks (kept apart so a moving cursor cannot overwrite them)
const LIFE_RIPPLES = 8; // left by leaping animals (their own slots, after the two above)
// sea life: with a leap every 5–10 s, two or three overlap (a pod of dolphins alone takes 8 + 16)
const ACTORS = 16; // one slot per animal per leap (see skyShader.ts, uAct)
const LIFE_SPLASHES = 32; // spray + foam where an animal breaks the surface (uSpl)
const CAM_H = 3; // camera height over the sea, metres: must match the shader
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
 * Once the sea is in view, whales and fish leap out of it now and then (none for reduced motion).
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
      act: U("uAct"), actB: U("uActB"), spl: U("uSpl"), life: U("uLife"), lifeN: U("uLifeN"), lifeX: U("uLifeX"),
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
    const rip = new Float32Array((TRAIL_RIPPLES + SPLASHES + LIFE_RIPPLES) * 4);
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

    // ── sea life ──
    // Whales and fish leap out of the sea now and then while it is on screen. This side decides
    // where, when and how fast each one starts, and where the water breaks; the shader moves and
    // draws them (see lifeRay in skyShader.ts). Positions are metres on the sea, so a leap stays
    // in place while the page scrolls.
    const act = new Float32Array(ACTORS * 4);
    const actB = new Float32Array(ACTORS * 4);
    const actEnd = new Float64Array(ACTORS); // when each slot's animal is done (s)
    const spl = new Float32Array(LIFE_SPLASHES * 4);
    const splEnd = new Float64Array(LIFE_SPLASHES); // when each slot's spray and foam are gone (s)
    // what the shader gets each frame: only the live ones, packed to the front (see the loop)
    const actU = new Float32Array(ACTORS * 4);
    const actBU = new Float32Array(ACTORS * 4);
    const splU = new Float32Array(LIFE_SPLASHES * 4);
    let lifeRipSlot = 0;
    let lifeUntil = -1;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const side = () => (Math.random() < 0.5 ? -1 : 1);
    const focal = () => Math.max(h, w * 0.55) * 1.05; // as focal() in the shader
    /** The sideways position (m) at distance Z that shows at screen x (CSS px). */
    const worldX = (sx: number, Z: number) => ((sx - w / 2) * Z) / focal();
    /** The nearest distance whose water line is still well inside the screen. */
    const nearest = () => (focal() * CAM_H) / Math.max(h - horizonNow - 60, 20);
    /**
     * The nearest distance at which a body L metres long spans no more than `frac` of the screen's
     * width. Only narrow screens hit it: their focal length follows the height, so up close a whale
     * would fill a phone from edge to edge.
     */
    const fit = (L: number, frac: number) => (L * focal()) / (frac * w);
    /**
     * Where on screen a leap happens. The whales in the moon's path on the water, where they show
     * up backlit. Dolphins and flying fish stay below the horizon, where there is no text, so they
     * get the middle of the screen: their paths are centred on the spot and run wide up close.
     */
    const spot = (whale: boolean) => {
      if (w < 768) return w * (whale ? rnd(0.45, 0.8) : rnd(0.2, 0.8));
      if (whale) return Math.min(Math.max(moonAt(3, w, h).x + rnd(-0.07, 0.05) * w, w * 0.55), w * 0.93);
      return w * rnd(0.35, 0.65);
    };
    /** Where a whale L metres long at distance Z leaps (m): in the moon's path, but whole on screen. */
    const whaleX = (L: number, Z: number) => {
      const edge = (0.55 * L * focal()) / Z + 16; // half a body, and a little air
      return worldX(Math.min(Math.max(spot(true), edge), w - edge), Z);
    };
    /** A slot that is free now, else the one that frees up soonest (so a live one is never cut short). */
    const freeSlot = (ends: Float64Array) => {
      const t = now();
      let best = 0;
      for (let i = 0; i < ends.length; i++) {
        if (ends[i] <= t) return i;
        if (ends[i] < ends[best]) best = i;
      }
      return best;
    };
    const actor = (X: number, Z: number, t0: number, kind: number, vx: number, vy: number, L: number, p: number, end: number) => {
      const i = freeSlot(actEnd);
      act.set([X, Z, t0, kind], i * 4);
      actB.set([vx, vy, L, p], i * 4);
      actEnd[i] = end;
      lifeUntil = Math.max(lifeUntil, end);
    };
    const splash = (X: number, Z: number, t0: number, v: number) => {
      const i = freeSlot(splEnd);
      spl.set([X, Z, t0, v], i * 4);
      // the foam outlives the spray; it fades as exp(-age / (0.8 + 0.22 v)) and is gone (< 2 %)
      // after four of those, so a small splash frees its slot long before the shader's 7 s cap
      splEnd[i] = t0 + Math.min(7, 4 * (0.8 + 0.22 * v));
      lifeUntil = Math.max(lifeUntil, splEnd[i]);
      // up close the splash also rings the water, like a click does (far away the rings are too fine to see)
      const f = focal();
      const j = TRAIL_RIPPLES + SPLASHES + (lifeRipSlot++ % LIFE_RIPPLES);
      rip.set([w / 2 + (f * X) / Z, (f * CAM_H) / Z, t0, Math.min(0.02 + v * 0.009, 0.12)], j * 4);
    };

    /** A humpback throws itself out of the water, turns over in the air and crashes back. */
    const breach = (t0: number) => {
      const L = rnd(12.5, 15);
      const Z = Math.max(rnd(30, 48), nearest(), fit(L, 0.6));
      const X = whaleX(L, Z);
      const vy = rnd(8.2, 9.6);
      const T = (2 * vy) / 9.81;
      const omega = Math.random() < 0.5 ? (2.75 - 1.3) / T : (0.12 - 1.3) / T; // lands on its back or its belly
      const vx = rnd(0.6, 1.4) * side();
      actor(X, Z, t0, 1, vx, vy, L, omega, t0 + T + 2);
      splash(X, Z, t0 - 0.45, 6.5);
      splash(X, Z, t0 + 0.15, 4.5);
      const xl = X + vx * T;
      splash(xl, Z, t0 + T - 0.1, 11);
      splash(xl + 0.28 * L, Z, t0 + T - 0.05, 9.5);
      splash(xl - 0.28 * L, Z, t0 + T, 9.5);
      splash(xl, Z, t0 + T + 0.45, 5);
    };
    /** A pod of 3–4 dolphins leaping in a loose line, most of them twice. */
    const dolphins = (t0: number) => {
      const Z0 = Math.max(rnd(9, 16), nearest(), fit(2.6, 0.35));
      const dir = side();
      // the stragglers start up to ~6 m behind the leader and the pod swims up to ~15 m on:
      // start a little back so the whole run is centred on the spot
      const X0 = worldX(spot(false), Z0) - dir * 3.5;
      const n = 3 + Math.floor(Math.random() * 2);
      for (let k = 0; k < n; k++) {
        const Z = Z0 + rnd(-3, 3);
        const L = rnd(2.1, 2.6);
        const sp = rnd(6.8, 8);
        const a = rnd(0.62, 0.8);
        const vx = Math.cos(a) * sp * dir;
        const vy = Math.sin(a) * sp;
        const T = (2 * vy) / 9.81;
        let x = X0 - dir * k * rnd(1.6, 2.4);
        let t = t0 + k * rnd(0.25, 0.4);
        const arcs = Math.random() < 0.65 ? 2 : 1;
        for (let j = 0; j < arcs; j++) {
          actor(x, Z, t, 2, vx, vy, L, 0, t + T + 1);
          splash(x, Z, t - 0.05, 2.4);
          splash(x + vx * T, Z, t + T - 0.03, 3.2);
          const under = rnd(0.5, 0.75);
          x += vx * (T + under);
          t += T + under;
        }
      }
    };
    /**
     * A few flying fish skimming low over the water, each tapping it once with its tail. They
     * come close (a fish far off is a speck), are drawn twice the size of the real thing (closer
     * still, they would cross the whole screen in a blink, low over the footer) and fly slower
     * than it, so the flight stays on screen.
     */
    const flyingFish = (t0: number) => {
      const Z0 = Math.max(rnd(11, 17), nearest(), fit(0.88, 0.2));
      const dir = side();
      const n = 3 + Math.floor(Math.random() * 3);
      const cx = worldX(spot(false), Z0);
      for (let k = 0; k < n; k++) {
        const Z = Z0 + rnd(-1, 2.5);
        const vx = rnd(7.5, 9.5) * dir;
        const T1 = rnd(0.85, 1.15);
        const T2 = 0.7 * T1;
        const x = cx - (vx * (T1 + T2)) / 2 + rnd(-1.5, 1.5); // the flight is centred on the spot
        const t = t0 + rnd(0, 0.6);
        actor(x, Z, t, 3, vx, rnd(1, 1.5), rnd(0.72, 0.88), T1, t + T1 + T2 + 1.5);
        splash(x, Z, t - 0.02, 1.8);
        splash(x + vx * T1, Z, t + T1, 1.3);
        splash(x + vx * (T1 + T2), Z, t + T1 + T2, 2);
      }
    };
    /** Far off, a whale surfaces and blows, arches its back and lifts its flukes to dive. */
    const blow = (t0: number) => {
      const L = rnd(12.5, 14.5);
      const Z = Math.max(rnd(40, 65), nearest(), fit(L, 0.6));
      const X = whaleX(L, Z);
      const vx = rnd(0.8, 1.5) * side();
      actor(X, Z, t0, 4, vx, 0, L, Math.random() * 10, t0 + 11);
      splash(X + vx * 9.9 - Math.sign(vx) * 0.42 * L, Z, t0 + 9.9, 2.2); // the flukes slip under
    };
    const kinds = [breach, dolphins, flyingFish, blow];
    const isWhale = (k: number) => k === 1 || k === 4;
    let lastKind = 0;
    const spawnLife = () => {
      let k = 1; // the first one is the big moment
      // then never the same thing twice running, and never two whales running: at one leap
      // every 5–10 s the second would still share the moon's path with the first
      if (lastKind) {
        do {
          const r = Math.random();
          k = r < 0.34 ? 2 : r < 0.6 ? 3 : r < 0.82 ? 4 : 1;
        } while (k === lastKind || (isWhale(k) && isWhale(lastKind)));
      }
      lastKind = k;
      kinds[k - 1](now() + 0.6);
    };
    let lifeNext = Infinity;
    let lastLife = -100;
    let seaWasUp = false;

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

      // sea life: the first leap soon after the sea comes into view, then one every 5–10 s
      if (!reduced) {
        const seaUp = horizon < h * 0.8;
        if (seaUp && !seaWasUp) lifeNext = Math.max(t + rnd(2, 4), lastLife + 5);
        seaWasUp = seaUp;
        if (seaUp && t > lifeNext) {
          spawnLife();
          lastLife = t;
          lifeNext = t + rnd(5, 10);
        }
      }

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
      // sea life: the shader loops over every slot for every pixel, which costs more than the
      // drawing itself, so it gets only what is alive right now, packed to the front, and the band
      // of screen columns that can show any of it (reflections lean a little, hence the margin)
      let nAct = 0;
      let nSpl = 0;
      let x0 = Infinity;
      let x1 = -Infinity;
      if (t < lifeUntil) {
        const f = focal();
        const reach = (X: number, Z: number, half: number) => {
          x0 = Math.min(x0, w / 2 + (f * (X - half)) / Z);
          x1 = Math.max(x1, w / 2 + (f * (X + half)) / Z);
        };
        for (let i = 0; i < ACTORS; i++) {
          const j = i * 4;
          const kind = act[j + 3];
          const start = act[j + 2];
          if (kind < 0.5 || t < start - 1.5 || t > actEnd[i]) continue;
          const vx = actB[j];
          const L = actB[j + 2];
          const X = act[j] + vx * Math.min(Math.max(t - start, -1.5), actEnd[i] - start);
          reach(X, act[j + 1], kind === 3 ? Math.abs(vx) * 0.4 + 1 : kind === 2 ? 0.8 * L + 1.5 : L + 4);
          for (let k = 0; k < 4; k++) {
            actU[nAct * 4 + k] = act[j + k];
            actBU[nAct * 4 + k] = actB[j + k];
          }
          nAct++;
        }
        for (let i = 0; i < LIFE_SPLASHES; i++) {
          const j = i * 4;
          const v = spl[j + 3];
          const age = t - spl[j + 2];
          if (v <= 0 || age < 0 || t > splEnd[i]) continue;
          reach(spl[j], spl[j + 1], 0.11 * v * v + 1 + (0.25 + 0.11 * v) * (0.5 + 1.1 * Math.sqrt(age)) * 1.3);
          for (let k = 0; k < 4; k++) splU[nSpl * 4 + k] = spl[j + k];
          nSpl++;
        }
      }
      const lifeOn = nAct + nSpl > 0;
      gl.uniform1f(u.life, lifeOn ? 1 : 0);
      if (lifeOn) {
        gl.uniform4fv(u.act, actU);
        gl.uniform4fv(u.actB, actBU);
        gl.uniform4fv(u.spl, splU);
        gl.uniform2i(u.lifeN, nAct, nSpl);
        gl.uniform2f(u.lifeX, x0 - 48, x1 + 48);
      }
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
