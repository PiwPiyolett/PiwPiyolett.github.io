"use client";

import { useEffect, useRef, useState } from "react";
import type { Media } from "@/content/types";
import { useL } from "@/lib/i18n";

/**
 * A screen that is alive: screenshots cross-fade on a timer with a slow Ken Burns zoom.
 * With a mouse, hovering pauses the timer and moving left↔right scrubs through the shots.
 * Only runs while on screen.
 */
export function LiveGallery({
  media,
  interval = 3400,
  className = "",
  liquid = false,
}: {
  media: Media[];
  interval?: number;
  className?: string;
  /** mark as the target of the liquid-ripple hover filter */
  liquid?: boolean;
}) {
  const l = useL();
  const [index, setIndex] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const hovering = useRef(false);
  const visible = useRef(false);
  const n = media.length;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    if (n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => io.disconnect();
    const id = setInterval(() => {
      if (!hovering.current && visible.current && !document.hidden) setIndex((v) => (v + 1) % n);
    }, interval);
    return () => {
      clearInterval(id);
      io.disconnect();
    };
  }, [n, interval]);

  const scrub = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || n < 2) return;
    const r = e.currentTarget.getBoundingClientRect();
    setIndex(Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * n))));
  };

  return (
    <div
      ref={box}
      data-liquid={liquid ? "" : undefined}
      onPointerEnter={() => (hovering.current = true)}
      onPointerLeave={() => (hovering.current = false)}
      onPointerMove={scrub}
      className={`absolute inset-0 overflow-hidden bg-black ${className}`}
    >
      {media.map((m, k) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={m.src}
          src={m.src}
          alt={l(m.alt)}
          aria-hidden={k !== index}
          loading={k === 0 ? "eager" : "lazy"}
          className={`absolute inset-0 size-full object-cover object-top transition-opacity duration-[1100ms] ease-out ${
            k === index ? "opacity-100" : "opacity-0"
          }`}
          // the zoom restarts each time a shot becomes the active one
          style={{ animation: k === index ? `kenburns ${interval * 1.6}ms ease-out both` : undefined }}
        />
      ))}

      {n > 1 && (
        <div aria-hidden className="absolute inset-x-0 bottom-2 z-10 flex justify-center gap-1">
          {media.map((m, k) => (
            <span
              key={m.src}
              className={`h-[3px] rounded-full transition-all duration-500 ${k === index ? "w-5 bg-white" : "w-1.5 bg-white/35"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
