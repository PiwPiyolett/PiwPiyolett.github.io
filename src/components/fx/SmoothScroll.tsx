"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEngine } from "@/lib/engine";
import { getLenis, setLenis } from "@/lib/scroll";

gsap.registerPlugin(ScrollTrigger);

/**
 * Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger and Lenis share one clock.
 * Off for reduced-motion visitors (native scrolling is kept).
 */
export function SmoothScroll() {
  const reduced = useEngine((s) => s.reducedMotion);
  const mode = useEngine((s) => s.mode);
  const phase = useEngine((s) => s.phase);

  useEffect(() => {
    if (mode === "pending" || reduced) return;
    const lenis = new Lenis({
      lerp: 0.085, // a touch more glide
      wheelMultiplier: 0.95,
      anchors: true,
      // let modals and anything marked data-lenis-prevent scroll natively
      prevent: (node) => !!(node as HTMLElement).closest?.("dialog, [data-lenis-prevent]"),
    });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    // stay paused during the intro; resume the moment the store says "ready"
    if (useEngine.getState().phase !== "ready") lenis.stop();
    const unsub = useEngine.subscribe((s, prev) => {
      if (s.phase === "ready" && prev.phase !== "ready") lenis.start();
    });
    return () => {
      unsub();
      gsap.ticker.remove(raf);
      lenis.destroy();
      setLenis(null);
    };
  }, [mode, reduced]);

  // once the intro is done the page can be measured for real: re-compute every ScrollTrigger
  useEffect(() => {
    if (phase !== "ready") return;
    getLenis()?.start();
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [phase]);

  return null;
}
