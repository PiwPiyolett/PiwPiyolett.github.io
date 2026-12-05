"use client";

import { useEffect, useRef, useState } from "react";
import { useEngine } from "@/lib/engine";
import { useReplayInView } from "@/lib/useReplayInView";

const CHARS = "01<>/#%&*+=?ABCDEFXZ";

/**
 * "Decrypt" effect: every time the element scrolls into view (down or back up), characters
 * cycle through random glyphs and lock into place left to right. Screen readers always get the real text.
 */
export function ScrambleText({
  text,
  className,
  as: Tag = "span",
  duration = 900,
  active,
}: {
  text: string;
  className?: string;
  as?: "span" | "p" | "h2" | "h3";
  duration?: number;
  /** When given, the parent decides when to decrypt (e.g. when a card lands) instead of scrolling into view. */
  active?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const [out, setOut] = useState(text);
  const reduced = useEngine((s) => s.reducedMotion);
  const controlled = active !== undefined;
  const seen = useReplayInView(ref, { threshold: 0.3, enabled: !controlled });
  const play = controlled ? active : seen;

  useEffect(() => {
    if (!play || reduced) {
      setOut(text);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const locked = Math.floor(p * text.length);
      let s = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        s += i < locked || ch === " " ? ch : CHARS[(Math.random() * CHARS.length) | 0];
      }
      setOut(s);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [play, text, duration, reduced]);

  return (
    <Tag ref={ref as never} className={className} aria-label={text}>
      <span aria-hidden>{play || reduced ? out : text}</span>
    </Tag>
  );
}
