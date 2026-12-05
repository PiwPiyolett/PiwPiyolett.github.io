"use client";

import { useEffect, useRef } from "react";

/**
 * Giant ghost-text ribbon between sections. It drifts on its own, speeds up with scroll
 * velocity, follows the scroll direction, and leans (skew) into fast scrolls.
 * Decorative only (aria-hidden); runs only while on screen.
 */
export function Marquee({ items, direction = 1, tilt = 0 }: { items: string[]; direction?: 1 | -1; tilt?: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const tr = track.current;
    if (!el || !tr) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let x = 0;
    let last = performance.now();
    let lastY = window.scrollY;
    let vel = 0;
    let skew = 0;
    let dir = direction;
    let visible = false;

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const y = window.scrollY;
      const v = dt > 0 ? (y - lastY) / dt : 0;
      lastY = y;
      vel += (v - vel) * Math.min(1, dt * 8);
      if (Math.abs(vel) > 40) dir = (Math.sign(vel) * direction) as 1 | -1;

      const half = tr.scrollWidth / 2; // the content is rendered twice for a seamless loop
      const speed = 60 + Math.min(Math.abs(vel), 3000) * 0.35;
      x -= dir * speed * dt;
      if (half > 0) {
        if (x <= -half) x += half;
        if (x > 0) x -= half;
      }
      const targetSkew = Math.max(-12, Math.min(12, -vel * 0.006 * direction));
      skew += (targetSkew - skew) * Math.min(1, dt * 6);
      tr.style.transform = `translate3d(${x}px, 0, 0) skewX(${skew}deg)`;
      if (visible) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !reduced;
      cancelAnimationFrame(raf);
      if (visible) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [direction]);

  const row = (
    <>
      {items.map((t, i) => (
        <span key={i} className="flex items-center">
          <span className={i % 2 ? "text-white/[0.07]" : "bg-gradient-to-b from-white/[0.14] to-white/[0.03] bg-clip-text text-transparent"}>
            {t}
          </span>
          <span className="mx-[0.35em] text-[0.45em] text-accent/70">✦</span>
        </span>
      ))}
    </>
  );

  return (
    // outer box clips (and is never rotated, so it can't widen the page); the inner band is
    // tilted and over-wide so its rotated ends never show
    <div ref={wrap} aria-hidden className="relative z-10 overflow-hidden py-8 select-none md:py-14">
      <div className="-mx-[5%]" style={{ transform: tilt ? `rotate(${tilt}deg)` : undefined }}>
        <div
          ref={track}
          className="flex w-max font-display text-[clamp(3.5rem,11vw,10rem)] leading-none font-bold tracking-tight whitespace-nowrap uppercase will-change-transform"
        >
          {row}
          {row}
        </div>
      </div>
    </div>
  );
}
