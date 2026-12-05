"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A terminal that types its session out line by line, holds, clears and loops.
 * Prompts ($) are accent-coloured, alerts glow, output is muted. Runs only while visible.
 */
export function TerminalLog({ lines }: { lines: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState<string[]>([]);
  const [typing, setTyping] = useState("");

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDone(lines);
      return;
    }
    let visible = false;
    let line = 0;
    let char = 0;
    let wait = 0;
    let timer = 0;
    const tick = () => {
      if (visible) {
        if (wait > 0) wait--;
        else if (line >= lines.length) {
          // finished: hold, then start over
          line = 0;
          char = 0;
          setDone([]);
          setTyping("");
        } else {
          const text = lines[line];
          // commands type out; output lines appear almost at once
          char += text.startsWith("$") ? 1 : 6;
          if (char >= text.length) {
            const finished = text;
            setDone((d) => [...d, finished]);
            setTyping("");
            line++;
            char = 0;
            wait = line >= lines.length ? 70 : text.startsWith("$") ? 10 : 4;
          } else setTyping(text.slice(0, char));
        }
      }
      timer = window.setTimeout(tick, 32);
    };
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    tick();
    return () => {
      clearTimeout(timer);
      io.disconnect();
    };
  }, [lines]);

  const style = (t: string) =>
    t.startsWith("$")
      ? "text-accent-bright"
      : t.startsWith("**")
        ? "text-white [text-shadow:0_0_12px_var(--accent-glow)]"
        : "text-muted";

  return (
    <div ref={box} aria-hidden className="absolute inset-0 overflow-hidden bg-[#07070a] p-4 font-mono text-[11px] leading-relaxed md:text-xs">
      {/* faint scanlines */}
      <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(transparent_0_3px,rgb(255_255_255/0.025)_3px_4px)]" />
      <div className="relative flex h-full flex-col justify-end">
        {done.map((t, i) => (
          <p key={i} className={`truncate ${style(t)}`}>
            {t}
          </p>
        ))}
        <p className={`truncate ${style(typing || "$")}`}>
          {typing}
          <span className="ml-0.5 inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] animate-pulse bg-accent-bright" />
        </p>
      </div>
    </div>
  );
}
