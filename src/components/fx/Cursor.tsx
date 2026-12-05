"use client";

import { useEffect, useRef } from "react";
import { useEngine } from "@/lib/engine";

/**
 * Custom cursor: a precise dot + a lagging ring that grows over interactive elements.
 * Only for fine pointers (mouse/trackpad) and when motion is allowed.
 */
export function Cursor() {
  const reduced = useEngine((s) => s.reducedMotion);
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced || !window.matchMedia("(pointer: fine)").matches) return;
    document.documentElement.dataset.cursor = "on";
    const p = { x: -100, y: -100, rx: -100, ry: -100, s: 1, ts: 1, o: 0 };
    let raf = 0;
    let last = performance.now();

    const move = (e: PointerEvent) => {
      p.x = e.clientX;
      p.y = e.clientY;
      p.o = 1;
      const t = e.target as HTMLElement;
      p.ts = t.closest?.("a, button, [role=slider], [data-cursor=grow]") ? 2.4 : 1;
    };
    const leave = () => (p.o = 0);
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const k = 1 - Math.exp(-dt * 14);
      p.rx += (p.x - p.rx) * k;
      p.ry += (p.y - p.ry) * k;
      p.s += (p.ts - p.s) * (1 - Math.exp(-dt * 12));
      if (dot.current) {
        dot.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
        dot.current.style.opacity = String(p.o);
      }
      if (ring.current) {
        ring.current.style.transform = `translate3d(${p.rx}px, ${p.ry}px, 0) scale(${p.s})`;
        ring.current.style.opacity = String(p.o * 0.9);
      }
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      delete document.documentElement.dataset.cursor;
    };
  }, [reduced]);

  return (
    <div aria-hidden className="cursor-layer pointer-events-none fixed inset-0 z-[90] hidden">
      <div
        ref={ring}
        className="absolute -top-4 -left-4 size-8 rounded-full border border-accent-bright/70 opacity-0 mix-blend-screen"
      />
      <div ref={dot} className="absolute -top-[3px] -left-[3px] size-1.5 rounded-full bg-accent-bright opacity-0" />
    </div>
  );
}
