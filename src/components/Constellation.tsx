"use client";

import { useEffect, useMemo, useRef } from "react";
import type { SkillGroup } from "@/content/types";
import { useL } from "@/lib/i18n";

type Node = { id: string; label: string; group: string; hub: boolean; x: number; y: number; z: number; hubIndex: number };
type Link = { a: number; b: number; group: string };

/** Hub positions per group (unit sphere-ish). AI and Cyber sit symmetrically on the same level. */
const HUBS: Record<string, [number, number, number]> = {
  ai: [-0.95, 0.12, 0.05],
  cyber: [0.95, 0.12, -0.05],
  dev: [0, -0.52, 0.4],
  soft: [0, 0.6, -0.5],
};

/** Even points on a sphere (Fibonacci lattice). */
function fibonacci(n: number, i: number) {
  const y = 1 - ((i + 0.5) / n) * 2;
  const r = Math.sqrt(1 - y * y);
  const t = Math.PI * (3 - Math.sqrt(5)) * i;
  return [Math.cos(t) * r, y, Math.sin(t) * r] as const;
}

const PAD = 10; // min gap between labels (px)

/**
 * 3D skill constellation: DOM labels + one SVG for links, signal pulses and orbit rings.
 * Each frame: rotate → perspective-project → resolve label overlaps in screen space →
 * glide the labels to their resolved spots → write transforms/attributes directly (no React renders).
 */
export function Constellation({ groups, hint }: { groups: SkillGroup[]; hint: string }) {
  const l = useL();
  const box = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const lines = useRef<(SVGLineElement | null)[]>([]);
  const pulses = useRef<(SVGCircleElement | null)[]>([]);

  const { nodes, links } = useMemo(() => {
    const nodes: Node[] = [];
    const links: Link[] = [];
    const hubIndex: Record<string, number> = {};
    for (const g of groups) {
      const [hx, hy, hz] = HUBS[g.id] ?? [0, 0, 0];
      hubIndex[g.id] = nodes.length;
      nodes.push({ id: `hub-${g.id}`, label: l(g.title), group: g.id, hub: true, x: hx, y: hy, z: hz, hubIndex: nodes.length });
      g.skills.forEach((s, i) => {
        const [fx, fy, fz] = fibonacci(g.skills.length, i);
        const k = 0.36 + (g.skills.length > 6 ? 0.1 : 0);
        nodes.push({ id: `${g.id}-${s}`, label: s, group: g.id, hub: false, x: hx + fx * k, y: hy + fy * k, z: hz + fz * k, hubIndex: hubIndex[g.id] });
        links.push({ a: hubIndex[g.id], b: nodes.length - 1, group: g.id });
      });
    }
    // the hubs talk to each other: AI ⇄ Cyber, both ⇄ Dev, soft skills ⇄ everything
    const pairs: [string, string][] = [["ai", "cyber"], ["ai", "dev"], ["cyber", "dev"], ["soft", "ai"], ["soft", "cyber"], ["soft", "dev"]];
    for (const [a, b] of pairs) if (a in hubIndex && b in hubIndex) links.push({ a: hubIndex[a], b: hubIndex[b], group: "bridge" });
    return { nodes, links };
  }, [groups, l]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = nodes.length;
    const st = { ry: -0.35, rx: 0.18, vy: 0, vx: 0, drag: false, lx: 0, ly: 0, visible: false, expand: reduced ? 1 : 0, seen: false, tiltX: 0, tiltY: 0 };
    const pointer = { x: 0, y: 0, inside: false };
    let raf = 0;
    let last = performance.now();
    let time = 0;

    // label sizes (unscaled), measured once and on resize
    const size = new Float32Array(n * 2);
    const measure = () => {
      labels.current.forEach((lab, i) => {
        const span = lab?.firstElementChild as HTMLElement | null;
        size[i * 2] = span?.offsetWidth ?? 60;
        size[i * 2 + 1] = span?.offsetHeight ?? 24;
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);

    const proj = new Float32Array(n * 3); // projected x, y, depth
    const pos = new Float32Array(n * 2); // resolved (non-overlapping) x, y
    const shown = new Float32Array(n * 2); // what is on screen (glides towards pos)
    const scale = new Float32Array(n);
    let first = true;

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      time += dt;
      const k = dt * 60;

      // intro: the skills bloom out of their hubs whenever the constellation comes into view
      if (st.seen && st.expand < 1) st.expand = Math.min(1, st.expand + dt / 1.6);
      const ex = 1 - Math.pow(1 - st.expand, 3);

      if (!st.drag) {
        st.ry += st.vy * k + (reduced ? 0 : dt * 0.1);
        st.rx += st.vx * k;
        st.vy *= Math.pow(0.94, k);
        st.vx *= Math.pow(0.94, k);
      }
      st.rx = Math.max(-0.7, Math.min(0.7, st.rx));
      // gentle lean towards the cursor
      const w = el.clientWidth;
      const h = el.clientHeight;
      const tx = pointer.inside && !reduced ? ((pointer.y / h) - 0.5) * 0.35 : 0;
      const ty = pointer.inside && !reduced ? ((pointer.x / w) - 0.5) * 0.45 : 0;
      st.tiltX += (tx - st.tiltX) * Math.min(1, dt * 3);
      st.tiltY += (ty - st.tiltY) * Math.min(1, dt * 3);

      const R = Math.min(w * 0.37, h * 0.48); // overlap resolution + clamping keep labels inside
      const ry = st.ry + st.tiltY;
      const rx = st.rx + st.tiltX;
      const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);

      // 1. rotate + project
      for (let i = 0; i < n; i++) {
        const node = nodes[i];
        const hub = nodes[node.hubIndex];
        const x = hub.x + (node.x - hub.x) * ex;
        const y = hub.y + (node.y - hub.y) * ex;
        const z = hub.z + (node.z - hub.z) * ex;
        const x1 = x * cy + z * sy;
        const z1 = -x * sy + z * cy;
        const y1 = y * cx - z1 * sx;
        const z2 = y * sx + z1 * cx;
        const p = 2.8 / (2.8 - z2);
        const depth = Math.min(Math.max((z2 + 1.1) / 2.2, 0), 1);
        proj[i * 3] = w / 2 + x1 * R * p;
        proj[i * 3 + 1] = h / 2 - y1 * R * p;
        proj[i * 3 + 2] = depth;
        scale[i] = (node.hub ? 0.95 : 0.78) + depth * 0.3;
        pos[i * 2] = proj[i * 3];
        pos[i * 2 + 1] = proj[i * 3 + 1];
      }

      // 2. resolve label overlaps in screen space (a few relaxation passes; hubs barely move)
      for (let pass = 0; pass < 6; pass++) {
        for (let i = 0; i < n; i++) {
          const wi = size[i * 2] * scale[i];
          const hi = size[i * 2 + 1] * scale[i];
          for (let j = i + 1; j < n; j++) {
            const wj = size[j * 2] * scale[j];
            const hj = size[j * 2 + 1] * scale[j];
            const dx = pos[j * 2] - pos[i * 2];
            const dy = pos[j * 2 + 1] - pos[i * 2 + 1];
            const ox = (wi + wj) / 2 + PAD - Math.abs(dx);
            const oy = (hi + hj) / 2 + PAD * 0.5 - Math.abs(dy);
            if (ox <= 0 || oy <= 0) continue;
            const wa = nodes[i].hub ? 0.15 : nodes[j].hub ? 0.85 : 0.5;
            // labels are wide: separating vertically is usually the cheaper move
            if (oy < ox) {
              const s = (dy >= 0 ? 1 : -1) * oy;
              pos[i * 2 + 1] -= s * wa;
              pos[j * 2 + 1] += s * (1 - wa);
            } else {
              const s = (dx >= 0 ? 1 : -1) * ox;
              pos[i * 2] -= s * wa;
              pos[j * 2] += s * (1 - wa);
            }
          }
        }
        // keep everything inside the stage
        for (let i = 0; i < n; i++) {
          const hw = (size[i * 2] * scale[i]) / 2 + 6;
          const hh = (size[i * 2 + 1] * scale[i]) / 2 + 6;
          pos[i * 2] = Math.max(hw, Math.min(w - hw, pos[i * 2]));
          pos[i * 2 + 1] = Math.max(hh, Math.min(h - hh, pos[i * 2 + 1]));
        }
      }

      // 3. glide what is shown towards the resolved spots (no jitter)
      const g = first ? 1 : 1 - Math.pow(1 - 0.22, k);
      first = false;
      for (let i = 0; i < n * 2; i++) shown[i] += (pos[i] - shown[i]) * g;

      // 4. write labels
      for (let i = 0; i < n; i++) {
        const lab = labels.current[i];
        if (!lab) continue;
        const depth = proj[i * 3 + 2];
        const appear = nodes[i].hub ? 1 : Math.min(1, Math.max(0, (ex - 0.25 - (i % 7) * 0.05) / 0.4));
        lab.style.transform = `translate3d(${shown[i * 2]}px, ${shown[i * 2 + 1]}px, 0) translate(-50%, -50%) scale(${scale[i] * (0.6 + 0.4 * appear)})`;
        lab.style.opacity = String((0.3 + depth * 0.7) * appear);
        lab.style.zIndex = String(Math.round(depth * 100) + (nodes[i].hub ? 100 : 0));
      }

      // 5. links + travelling signal pulses (hub → skill, and along the hub bridges)
      links.forEach((link, i) => {
        const ax = shown[link.a * 2];
        const ay = shown[link.a * 2 + 1];
        const bx = shown[link.b * 2];
        const by = shown[link.b * 2 + 1];
        const depth = (proj[link.a * 3 + 2] + proj[link.b * 3 + 2]) / 2;
        const line = lines.current[i];
        if (line) {
          line.setAttribute("x1", ax.toFixed(1));
          line.setAttribute("y1", ay.toFixed(1));
          line.setAttribute("x2", bx.toFixed(1));
          line.setAttribute("y2", by.toFixed(1));
          line.style.strokeOpacity = String((0.2 + depth * 0.55) * ex);
        }
        const dot = pulses.current[i];
        if (dot) {
          const speed = link.group === "bridge" ? 0.22 : 0.4;
          const t = (time * speed + i * 0.137) % 1;
          dot.setAttribute("cx", (ax + (bx - ax) * t).toFixed(1));
          dot.setAttribute("cy", (ay + (by - ay) * t).toFixed(1));
          dot.style.opacity = String(Math.sin(t * Math.PI) * (0.35 + depth * 0.65) * ex);
        }
      });

      if (st.visible) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        st.visible = e.isIntersecting;
        if (e.isIntersecting) st.seen = true;
        else if (st.seen && !reduced) {
          // completely off screen: fold the skills back into their hubs (laid out once, unseen,
          // snapping instead of gliding) so they bloom again on the way back
          st.seen = false;
          st.expand = 0;
          first = true;
          frame(performance.now());
        }
        cancelAnimationFrame(raf);
        if (st.visible) {
          last = performance.now();
          raf = requestAnimationFrame(frame);
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    frame(performance.now()); // lay out once even before it is visible

    const down = (e: PointerEvent) => {
      st.drag = true;
      st.lx = e.clientX;
      st.ly = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.inside = true;
      if (!st.drag) return;
      const dx = e.clientX - st.lx;
      const dy = e.clientY - st.ly;
      st.lx = e.clientX;
      st.ly = e.clientY;
      st.ry += dx * 0.006;
      st.rx += dy * 0.004;
      st.vy = dx * 0.006;
      st.vx = dy * 0.004;
    };
    const up = () => (st.drag = false);
    const leave = () => (pointer.inside = false);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerleave", leave);
    };
  }, [nodes, links]);

  const hover = (g: string | null) => {
    if (!box.current) return;
    if (g) box.current.dataset.hover = g;
    else delete box.current.dataset.hover;
  };

  return (
    <div>
      <div
        ref={box}
        className="constellation relative h-[72vh] max-h-[720px] min-h-[540px] cursor-grab touch-pan-y select-none active:cursor-grabbing"
      >
        {/* backdrop: a soft core glow + slowly turning orbit rings (no box) */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute top-1/2 left-1/2 size-[70%] -translate-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--accent)_16%,transparent),transparent_65%)] blur-2xl" />
          <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
            <g className="origin-center animate-[spin_90s_linear_infinite]" style={{ transformBox: "fill-box" }}>
              <ellipse cx="50" cy="50" rx="46" ry="30" fill="none" stroke="var(--accent)" strokeOpacity="0.14" strokeWidth="0.15" strokeDasharray="0.6 1.4" />
            </g>
            <g className="origin-center animate-[spin_140s_linear_infinite_reverse]" style={{ transformBox: "fill-box" }}>
              <ellipse cx="50" cy="50" rx="34" ry="44" fill="none" stroke="white" strokeOpacity="0.06" strokeWidth="0.12" strokeDasharray="0.3 1.2" />
            </g>
          </svg>
        </div>

        <svg aria-hidden className="pointer-events-none absolute inset-0 size-full">
          {links.map((k, i) => (
            <line
              key={i}
              ref={(e) => {
                lines.current[i] = e;
              }}
              data-group={k.group}
              stroke={k.group === "bridge" ? "var(--accent-bright)" : "var(--accent)"}
              strokeWidth={k.group === "bridge" ? 1.2 : 0.9}
              strokeDasharray={k.group === "bridge" ? "3 6" : undefined}
              className={k.group === "bridge" ? "animate-[dash_1.6s_linear_infinite]" : ""}
            />
          ))}
          {links.map((k, i) => (
            <circle
              key={`p${i}`}
              ref={(e) => {
                pulses.current[i] = e;
              }}
              data-group={k.group}
              r={k.group === "bridge" ? 2.6 : 2}
              fill={k.group === "bridge" ? "#fff" : "var(--accent-bright)"}
              style={{ filter: "drop-shadow(0 0 4px var(--accent))" }}
            />
          ))}
        </svg>

        {nodes.map((n, i) => (
          <div
            key={n.id}
            ref={(e) => {
              labels.current[i] = e;
            }}
            data-group={n.group}
            onPointerEnter={() => hover(n.group)}
            onPointerLeave={() => hover(null)}
            className="absolute top-0 left-0 will-change-transform"
          >
            <span
              className={
                n.hub
                  ? "relative block rounded-full border border-accent bg-accent px-4 py-1.5 font-display text-xs font-semibold tracking-wide whitespace-nowrap text-white uppercase shadow-[0_0_30px_var(--accent-glow)] before:absolute before:inset-0 before:-z-10 before:animate-[hub-pulse_2.8s_ease-out_infinite] before:rounded-full before:border before:border-accent-bright"
                  : "block rounded-full border border-white/10 bg-black/75 px-3 py-1 text-xs whitespace-nowrap text-fg/90 backdrop-blur-sm transition-[opacity,border-color,color,transform] duration-300 hover:scale-110 hover:border-accent hover:text-white"
              }
            >
              {n.label}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-4 flex items-center justify-center gap-3 font-mono text-[11px] tracking-[0.25em] text-muted uppercase">
        <span className="h-px w-8 bg-gradient-to-r from-transparent to-accent/60" />
        {hint}
        <span className="h-px w-8 bg-gradient-to-l from-transparent to-accent/60" />
      </p>
    </div>
  );
}
