"use client";

import { useEffect, useRef, useState } from "react";
import { useEngine } from "@/lib/engine";
import { useReplayInView } from "@/lib/useReplayInView";

/** Counts from 0 to `value` every time it scrolls into view (and back to 0 once it is off screen). */
export function CountUp({ value, duration = 1200 }: { value: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(value);
  const reduced = useEngine((s) => s.reducedMotion);
  const inView = useReplayInView(ref, { threshold: 0.5, enabled: !reduced });

  useEffect(() => {
    if (reduced) {
      setN(value);
      return;
    }
    if (!inView) {
      setN(0); // off screen: ready to count again
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduced, value, duration]);

  return <span ref={ref}>{n}</span>;
}
