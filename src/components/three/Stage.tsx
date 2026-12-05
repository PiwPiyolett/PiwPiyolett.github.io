"use client";

import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { useEngine } from "@/lib/engine";
import { FaceParticles } from "./FaceParticles";
import { CoreOrbs } from "./CoreOrbs";

/**
 * The single, page-wide WebGL canvas (fixed behind the content).
 * Orthographic camera with zoom 1 → 1 world unit = 1 CSS pixel, origin at the viewport centre,
 * which makes lining things up with DOM "anchors" ([data-gl-anchor]) trivial.
 * The canvas only renders while at least one anchor is on screen.
 */
export default function Stage() {
  const tier = useEngine((s) => s.tier);
  const phase = useEngine((s) => s.phase);
  const [active, setActive] = useState(true);

  useEffect(() => {
    const visible = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target);
          else visible.delete(e.target);
        }
        setActive(visible.size > 0);
      },
      { rootMargin: "25% 0px 25% 0px" },
    );
    document.querySelectorAll("[data-gl-anchor]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const high = tier === "high";
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
      <Canvas
        orthographic
        camera={{ zoom: 1, position: [0, 0, 500], near: 0.1, far: 2000 }}
        dpr={high ? [1, 2] : [1, 1.25]}
        frameloop={active || phase !== "ready" ? "always" : "never"}
        gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.setClearColor(new THREE.Color(0, 0, 0), 0);
          gl.domElement.addEventListener("webglcontextlost", () => useEngine.getState().fallback());
        }}
      >
        {/* ~6px digits on desktop: big enough to read as numbers, small enough to read as a face */}
        <FaceParticles cols={high ? 84 : 56} />
        <CoreOrbs />
      </Canvas>
    </div>
  );
}
