"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_HUE, useHue } from "@/lib/hue";
import { useT } from "@/lib/i18n";

const SIZE = 176; // dial diameter in px
const RING = 22; // ring thickness in px
const RADIUS = SIZE / 2 - RING / 2; // knob path radius

// conic-gradient starts at 12 o'clock and runs clockwise, same as our angle convention.
const SPECTRUM = `conic-gradient(${Array.from({ length: 13 }, (_, i) => `hsl(${i * 30} 86% 50%)`).join(",")})`;

/** Angle (deg, clockwise from 12 o'clock) of a pointer relative to an element's centre. */
function angleFrom(el: HTMLElement, x: number, y: number) {
  const r = el.getBoundingClientRect();
  const dx = x - (r.left + r.width / 2);
  const dy = y - (r.top + r.height / 2);
  return ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
}

export function HueWheel() {
  const t = useT();
  const { hue, setHue } = useHue();
  const [open, setOpen] = useState(false);
  const dialRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  // Close on Escape / outside click.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const onPointer = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.type === "pointerdown") {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      if (!dragging.current || !dialRef.current) return;
      setHue(angleFrom(dialRef.current, e.clientX, e.clientY));
    },
    [setHue],
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 30 : 5;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") setHue(hue + step);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") setHue(hue - step);
    else if (e.key === "Home") setHue(DEFAULT_HUE);
    else return;
    e.preventDefault();
  };

  const rad = (hue * Math.PI) / 180;
  const knobX = SIZE / 2 + RADIUS * Math.sin(rad);
  const knobY = SIZE / 2 - RADIUS * Math.cos(rad);

  return (
    <div ref={rootRef} data-reveal style={{ "--reveal-delay": "0.7s" } as React.CSSProperties} className="fixed right-5 bottom-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="rounded-3xl border border-line bg-raised/90 p-4 shadow-2xl backdrop-blur-md">
          <div
            ref={dialRef}
            role="slider"
            tabIndex={0}
            aria-label={t.hue.label}
            aria-valuemin={0}
            aria-valuemax={359}
            aria-valuenow={hue}
            aria-valuetext={`${hue}°`}
            onKeyDown={onKeyDown}
            onPointerDown={onPointer}
            onPointerMove={onPointer}
            onPointerUp={() => (dragging.current = false)}
            onPointerCancel={() => (dragging.current = false)}
            className="relative cursor-grab touch-none rounded-full select-none active:cursor-grabbing"
            style={{ width: SIZE, height: SIZE }}
          >
            {/* spectrum ring: a conic gradient masked to a donut */}
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background: SPECTRUM,
                mask: `radial-gradient(circle, transparent ${SIZE / 2 - RING}px, #000 ${SIZE / 2 - RING + 1}px)`,
                WebkitMask: `radial-gradient(circle, transparent ${SIZE / 2 - RING}px, #000 ${SIZE / 2 - RING + 1}px)`,
              }}
            />
            {/* centre preview */}
            <div className="absolute inset-[38px] flex flex-col items-center justify-center rounded-full bg-accent shadow-[0_0_40px_var(--accent-glow)]">
              <span className="font-mono text-xs text-white/90">{hue}°</span>
            </div>
            {/* knob */}
            <div
              className="pointer-events-none absolute size-6 -translate-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_1px_rgba(0,0,0,.6),0_2px_8px_rgba(0,0,0,.6)]"
              style={{ left: knobX, top: knobY, background: "var(--accent)" }}
            />
          </div>
          <button
            type="button"
            onClick={() => setHue(DEFAULT_HUE)}
            className="mt-3 w-full rounded-full border border-line py-1.5 font-mono text-xs text-muted transition hover:border-accent hover:text-fg"
          >
            {t.hue.reset}
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={t.hue.toggle}
        className="group relative size-12 rounded-full p-[3px] shadow-[0_0_24px_var(--accent-glow)] transition hover:scale-105"
        style={{ background: SPECTRUM }}
      >
        <span className="block size-full rounded-full border-2 border-black bg-accent" />
      </button>
    </div>
  );
}
