"use client";

import { useEffect } from "react";

/**
 * Global scroll-reveal: any element with [data-animate] fades/slides in whenever it enters
 * the viewport, scrolling down or back up (CSS in globals.css; --d sets a stagger delay).
 *
 * - `show` marks it [data-inview] once it is properly on screen;
 * - `hide` removes the mark only when it is completely off screen, and remembers which side it
 *   left by ([data-from="above"|"below"]), so it comes back in from the direction you scroll from.
 * A MutationObserver picks up elements rendered later (filters, dialogs, language switch).
 */
export function ScrollReveal() {
  useEffect(() => {
    const show = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) (e.target as HTMLElement).dataset.inview = "";
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    const hide = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        el.dataset.from = e.boundingClientRect.bottom <= 0 ? "above" : "below";
        delete el.dataset.inview;
      }
    });
    const watched = new WeakSet<Element>();
    const scan = () =>
      document.querySelectorAll<HTMLElement>("[data-animate]").forEach((el) => {
        if (watched.has(el)) return;
        watched.add(el);
        show.observe(el);
        hide.observe(el);
      });
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      show.disconnect();
      hide.disconnect();
      mo.disconnect();
    };
  }, []);
  return null;
}
