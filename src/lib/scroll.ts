"use client";

import type Lenis from "lenis";

/** The single Lenis instance (null when smooth scroll is off, e.g. reduced motion). */
let lenis: Lenis | null = null;

export const setLenis = (l: Lenis | null) => {
  lenis = l;
};
export const getLenis = () => lenis;

/** Pause / resume page scrolling (modals, intro). Works with or without Lenis. */
export function lockScroll(locked: boolean) {
  if (locked) lenis?.stop();
  else lenis?.start();
  document.documentElement.style.overflow = locked ? "hidden" : "";
}
