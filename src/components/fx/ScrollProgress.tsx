"use client";

import { useEffect, useRef } from "react";

/** A thin accent line along the top edge that fills as you scroll the page (eased, not stepped). */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    let p = 0;
    const loop = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const target = max > 0 ? window.scrollY / max : 0;
      p += (target - p) * 0.15;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px]">
      <div
        ref={bar}
        className="h-full origin-left scale-x-0 bg-gradient-to-r from-accent-deep via-accent to-accent-bright shadow-[0_0_12px_var(--accent-glow)]"
      />
    </div>
  );
}
