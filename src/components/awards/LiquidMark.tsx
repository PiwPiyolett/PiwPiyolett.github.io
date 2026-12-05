"use client";

import { useEffect, useId, useRef } from "react";

const W = 240;
const H = 140;
const PERIOD = 120; // must match the `wave-x` keyframes in globals.css
const AMP = 7;

/** A wave surface at y=0 that fills downwards, wide enough to survive sloshing and scrolling. */
function wavePath(phase: number) {
  let d = `M${-PERIOD * 2} ${phase}`;
  for (let x = -PERIOD * 2; x < W + PERIOD * 2; x += PERIOD) {
    d += ` q${PERIOD / 4} ${-AMP} ${PERIOD / 2} 0 t${PERIOD / 2} 0`;
  }
  return `${d} V${H * 2} H${-PERIOD * 2} Z`;
}

/**
 * A rank mark ("1", "2", "H1"…) drawn as an outline and filled with liquid, echoing the hero name.
 * The level rises when `active` turns on; moving the pointer across `[data-slosh]` makes it slosh.
 * Lighter than the hero's FLIP fluid on purpose: four of these share the screen.
 */
export function LiquidMark({ mark, fill, active, className = "" }: { mark: string; fill: number; active: boolean; className?: string }) {
  const id = "lm" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const sloshRef = useRef<SVGGElement>(null);
  const fontSize = mark.length <= 1 ? 128 : mark.length === 2 ? 108 : 80;

  // slosh: pointer velocity kicks a damped spring that tilts the surface
  useEffect(() => {
    const svg = svgRef.current;
    const g = sloshRef.current;
    const host = svg?.closest<HTMLElement>("[data-slosh]");
    if (!svg || !g || !host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tilt = 0;
    let vel = 0;
    let lastX: number | null = null;
    let raf = 0;
    let prev = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05) * 60; // frame-rate independent (1 = one 60 Hz frame)
      prev = now;
      vel += -tilt * 0.06 * dt;
      vel *= Math.pow(0.9, dt);
      tilt += vel * dt;
      g.style.transform = `rotate(${tilt.toFixed(2)}deg)`;
      if (Math.abs(tilt) < 0.03 && Math.abs(vel) < 0.03) {
        g.style.transform = "";
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      if (lastX !== null) vel += Math.max(-1.6, Math.min(1.6, (e.clientX - lastX) * 0.05));
      lastX = e.clientX;
      if (!raf) {
        prev = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };
    const leave = () => (lastX = null);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, []);

  const text = (props: React.SVGProps<SVGTextElement>) => (
    <text
      x={W / 2}
      y={H / 2}
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={fontSize}
      fontWeight={700}
      className="font-display"
      {...props}
    >
      {mark}
    </text>
  );

  return (
    <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden>
      <defs>
        <clipPath id={`${id}c`}>{text({})}</clipPath>
        {/* outline via erode: text-stroke would show the variable font's overlapping contours */}
        <filter id={`${id}o`}>
          <feMorphology in="SourceAlpha" operator="erode" radius="1.6" result="in" />
          <feComposite in="SourceGraphic" in2="in" operator="out" />
        </filter>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#bdbdbd" />
        </linearGradient>
      </defs>

      {text({ fill: "#fff", opacity: 0.45, filter: `url(#${id}o)` })}

      <g clipPath={`url(#${id}c)`}>
        <g
          style={{
            transform: `translateY(${active ? H * (1 - fill) : H + AMP * 2}px)`,
            transition: "transform 2.6s cubic-bezier(.22,.9,.24,1)",
          }}
        >
          <g ref={sloshRef} style={{ transformOrigin: `${W / 2}px 0px` }}>
            <path d={wavePath(-6)} className="fill-accent-bright/70 animate-[wave-x_3.4s_linear_infinite]" />
            <path d={wavePath(1)} fill={`url(#${id}g)`} className="animate-[wave-x_2.2s_linear_infinite_reverse]" />
          </g>
        </g>
      </g>
    </svg>
  );
}
