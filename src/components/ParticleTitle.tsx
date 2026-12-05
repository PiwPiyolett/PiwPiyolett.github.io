"use client";

import { useEffect, useRef } from "react";

type P = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; s: number };

/**
 * The closing line drawn as particles that swarm into the letters when the section
 * comes into view, and scatter away from the cursor (an echo of the hero face).
 * The real heading stays in the DOM for screen readers and as the reduced-motion fallback.
 */
export function ParticleTitle({ text, className = "" }: { text: string; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = wrap.current;
    const cv = canvas.current;
    if (!box || !cv) return;
    const ctx = cv.getContext("2d")!;
    let parts: P[] = [];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let visible = false;
    let formed = false;
    let color = "#e0112b";
    const mouse = { x: -9999, y: -9999 };
    // Set on cleanup. layout() is async (it waits for fonts), so it can finish AFTER this effect
    // was torn down (React StrictMode mounts effects twice in dev; a fast remount does the same).
    // Without this guard that stale instance re-attached its observer and ran a second loop on the
    // same canvas with no pointer listener: whichever loop drew last each frame won, so the title
    // only sometimes reacted to the cursor.
    let disposed = false;

    const readColor = () => {
      color = getComputedStyle(document.documentElement).getPropertyValue("--accent-bright").trim() || color;
    };

    const layout = async () => {
      await document.fonts.ready;
      if (disposed) return;
      const family = getComputedStyle(document.documentElement).getPropertyValue("--font-unbounded").trim() || "sans-serif";
      w = box.clientWidth;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = Math.max(34, Math.min(w * 0.085, 92));
      const lineH = size * 1.02;

      // wrap words into lines that fit the width
      const m = document.createElement("canvas").getContext("2d")!;
      m.font = `700 ${size}px ${family}`;
      const words = text.toUpperCase().split(" ");
      const lines: string[] = [];
      let cur = "";
      for (const word of words) {
        const next = cur ? `${cur} ${word}` : word;
        if (m.measureText(next).width > w && cur) {
          lines.push(cur);
          cur = word;
        } else cur = next;
      }
      if (cur) lines.push(cur);
      h = Math.ceil(lines.length * lineH + size * 0.2);

      cv.width = w * dpr;
      cv.height = h * dpr;
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;

      // render the text offscreen and sample it on a grid
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const o = off.getContext("2d")!;
      o.fillStyle = "#fff";
      o.font = `700 ${size}px ${family}`;
      o.textBaseline = "top";
      lines.forEach((line, i) => o.fillText(line, 0, i * lineH));
      const data = o.getImageData(0, 0, w, h).data;
      const step = Math.max(3, Math.round(size / 20));
      const targets: [number, number][] = [];
      for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (data[(y * w + x) * 4 + 3] > 128) targets.push([x, y]);

      parts = targets.map(([tx, ty], i) => {
        const old = parts[i];
        return {
          x: old?.x ?? Math.random() * w,
          y: old?.y ?? h + Math.random() * h * 1.5,
          vx: 0,
          vy: 0,
          tx,
          ty,
          s: step * 0.82,
        };
      });
      readColor();
    };

    // Off screen again: undo the title so it assembles anew next time. The particles wait on the
    // side the visitor will come back from: above it if it left the top of the screen (they will
    // scroll back up into it and the letters rain down), below it otherwise (they rise, as at first).
    const scatter = (fromAbove: boolean) => {
      formed = false;
      for (const p of parts) {
        p.x = Math.random() * w;
        p.y = fromAbove ? -p.s - Math.random() * h * 1.5 : h + Math.random() * h * 1.5;
        p.vx = p.vy = 0;
      }
    };

    let last = performance.now();
    const R = 95; // cursor influence radius (px)

    const step = (dt: number) => {
      // The cursor is kept in SCREEN space and converted here, every frame: with smooth scrolling
      // the canvas keeps gliding after the last pointermove, so a canvas-space position would go stale.
      const r = cv.getBoundingClientRect();
      const mx = mouse.x - r.left;
      const my = mouse.y - r.top;
      // frame-rate independent spring/damping (tuned at 60 fps)
      const k = dt * 60;
      const spring = 0.06 * k;
      const damp = Math.pow(0.82, k);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const hot: P[] = [];
      ctx.fillStyle = color;
      for (const p of parts) {
        const tx = formed ? p.tx : p.x;
        const ty = formed ? p.ty : p.y;
        p.vx += (tx - p.x) * spring;
        p.vy += (ty - p.y) * spring;
        const dx = p.x - mx;
        const dy = p.y - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) || 1;
          const f = (1 - d / R) * 7 * k;
          // push outwards with a little swirl so the hole looks like stirred liquid, not a cut-out
          p.vx += (dx / d) * f - (dy / d) * f * 0.35;
          p.vy += (dy / d) * f + (dx / d) * f * 0.35;
        }
        p.vx *= damp;
        p.vy *= damp;
        p.x += p.vx * k;
        p.y += p.vy * k;
        // particles that are displaced (by the cursor) glow white
        if (Math.abs(p.x - p.tx) + Math.abs(p.y - p.ty) > 6) hot.push(p);
        else ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      if (hot.length) {
        ctx.fillStyle = "#fff";
        for (const p of hot) ctx.fillRect(p.x, p.y, p.s, p.s);
      }
    };

    const frame = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      try {
        step(dt);
      } catch {
        // never let one bad frame kill the loop (the effect would silently freeze)
      }
      if (visible) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (!visible && formed && !disposed) scatter(e.boundingClientRect.bottom <= 0);
        if (visible && !disposed) {
          formed = true;
          readColor();
          cancelAnimationFrame(raf);
          last = performance.now();
          raf = requestAnimationFrame(frame);
        }
      },
      { threshold: 0.05 },
    );

    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX; // screen space; converted per frame in step()
      mouse.y = e.clientY;
    };
    const onLeave = () => {
      mouse.x = mouse.y = -9999;
    };
    const ro = new ResizeObserver(() => layout());

    layout().then(() => {
      if (!disposed) io.observe(cv);
    });
    ro.observe(box);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    const huePoll = setInterval(readColor, 500); // follows the hue wheel without coupling to its store
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      clearInterval(huePoll);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [text]);

  return (
    <div ref={wrap} className={className} aria-hidden>
      <canvas ref={canvas} className="block" />
    </div>
  );
}
