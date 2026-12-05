"use client";

import { useEffect, useRef, useState } from "react";
import { useEngine } from "@/lib/engine";
import { useT } from "@/lib/i18n";
import { sfx } from "@/lib/sound";
import { createIntro } from "./intro/introScene";

/**
 * Opening sequence overlay (see intro/introScene.ts): "Build." → "Everything." → "You Want." →
 * "Welcome", each falling in and away, then one horizontal slash and the screen splits open
 * (~4 s). Pure Canvas 2D, so it also runs on devices without WebGL. Reduced-motion visitors skip it.
 */
export function Loader() {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  const [opening, setOpening] = useState(false);
  const skipRef = useRef<() => void>(() => {});

  useEffect(() => {
    // the boot script already marked reduced-motion visitors as "ready": no intro for them
    if (document.documentElement.dataset.phase === "ready") {
      setDone(true);
      return;
    }
    const engine = useEngine.getState();
    engine.setProgress(1);

    // dev-only: ?intro-t=2.2 freezes the sequence at that second for frame-by-frame review
    const freeze =
      process.env.NODE_ENV !== "production" ? new URLSearchParams(location.search).get("intro-t") : null;

    const intro = createIntro(canvas.current!, {
      freezeAt: freeze !== null ? Number(freeze) : undefined,
      accent: () => getComputedStyle(document.documentElement).getPropertyValue("--accent-bright").trim(),
      onSlash: (big) => sfx.slash(big),
      onOpen: () => {
        setOpening(true);
        useEngine.getState().setPhase("ready");
      },
      onDone: () => setDone(true),
    });
    skipRef.current = intro.skip;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") intro.skip();
    };
    window.addEventListener("keydown", onKey);

    // Failsafe (mirrors the boot script, through the store so React agrees)
    const failsafe =
      freeze === null
        ? setTimeout(() => {
            if (useEngine.getState().phase !== "ready") useEngine.getState().setPhase("ready");
            setDone(true);
          }, 8000)
        : undefined;

    return () => {
      intro.destroy();
      clearTimeout(failsafe);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (done) return null;

  return (
    <div role="status" aria-label={t.loader.label} className="pointer-events-none fixed inset-0 z-[70]">
      <canvas ref={canvas} className="absolute inset-0 block" />
      {!opening && (
        <button
          type="button"
          onClick={() => skipRef.current()}
          className="pointer-events-auto absolute right-6 bottom-6 rounded-full border border-white/15 px-4 py-2 font-mono text-[11px] tracking-[0.25em] text-white/50 uppercase transition hover:border-white/40 hover:text-white md:right-10 md:bottom-10"
        >
          {t.loader.skip} →
        </button>
      )}
    </div>
  );
}
