"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * "Is this element in view?" for animations that should play every time it is reached,
 * scrolling down or back up.
 *
 * Two observers, on purpose:
 * - `enter` decides when to PLAY, with the component's own threshold / rootMargin
 *   (e.g. "35% visible", or "its top passed 75% of the screen");
 * - `leave` decides when to RESET, and only fires once the element is completely off screen,
 *   so a visitor never sees content vanish just to be animated in again.
 */
export function useReplayInView<T extends Element>(
  ref: RefObject<T | null>,
  { threshold = 0, rootMargin = "0px", enabled = true }: { threshold?: number; rootMargin?: string; enabled?: boolean } = {},
) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const enter = new IntersectionObserver(
      ([e]) => {
        // the callback also fires when the ratio drops back under the threshold: ignore that
        if (e.isIntersecting && e.intersectionRatio >= threshold * 0.999) setInView(true);
      },
      { threshold, rootMargin },
    );
    const leave = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) setInView(false);
    });
    enter.observe(el);
    leave.observe(el);
    return () => {
      enter.disconnect();
      leave.disconnect();
    };
  }, [ref, threshold, rootMargin, enabled]);

  return inView;
}
