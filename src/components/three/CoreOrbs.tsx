"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useHue } from "@/lib/hue";
import { useCores } from "@/lib/cores";
import { orbFragment, orbVertex } from "./orbShaders";

const KINDS = [
  { tag: "ai", kind: 0 },
  { tag: "cyber", kind: 1 },
] as const;

/**
 * Two orbs, each glued to its DOM anchor ([data-core-anchor="ai" | "cyber"]).
 * The quad is drawn 1.6× the anchor size so the halo can spill outside the box.
 */
export function CoreOrbs() {
  const { size } = useThree();
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const anchors = useRef<(HTMLElement | null)[]>([]);
  const state = useRef(KINDS.map(() => ({ hover: 0, intro: 0, seen: false })));

  const materials = useMemo(
    () =>
      KINDS.map(
        ({ kind }) =>
          new THREE.ShaderMaterial({
            vertexShader: orbVertex,
            fragmentShader: orbFragment,
            transparent: true,
            depthWrite: false,
            depthTest: false,
            blending: THREE.CustomBlending,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneMinusSrcAlphaFactor,
            uniforms: {
              uTime: { value: 0 },
              uKind: { value: kind },
              uHover: { value: 0 },
              uIntro: { value: 0 },
              uColor: { value: new THREE.Color() },
              uColorBright: { value: new THREE.Color() },
            },
          }),
      ),
    [],
  );
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  useEffect(
    () => () => {
      materials.forEach((m) => m.dispose());
      geometry.dispose();
    },
    [materials, geometry],
  );

  useFrame((s, delta) => {
    const dt = Math.min(delta, 1 / 20);
    const hovered = useCores.getState().hovered;
    const hue = useHue.getState().hue / 360;

    KINDS.forEach(({ tag }, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      anchors.current[i] ??= document.querySelector<HTMLElement>(`[data-core-anchor="${tag}"]`);
      const el = anchors.current[i];
      if (!el) return;
      const r = el.getBoundingClientRect();
      const visible = r.bottom > -r.height && r.top < size.height + r.height && r.width > 0;
      mesh.visible = visible;
      if (!visible) return;

      const st = state.current[i];
      if (r.top < size.height * 0.85) st.seen = true;
      st.intro += ((st.seen ? 1 : 0) - st.intro) * (1 - Math.exp(-dt * (2.2 + i * 0.4)));
      st.hover += ((hovered === tag ? 1 : 0) - st.hover) * (1 - Math.exp(-dt * 6));

      const d = Math.min(r.width, r.height) * 1.6;
      mesh.scale.set(d, d, 1);
      mesh.position.set(r.left + r.width / 2 - size.width / 2, size.height / 2 - (r.top + r.height / 2), 0);

      const u = materials[i].uniforms;
      u.uTime.value = s.clock.elapsedTime;
      u.uHover.value = st.hover;
      u.uIntro.value = st.intro;
      (u.uColor.value as THREE.Color).setHSL(hue, 0.86, 0.47, THREE.LinearSRGBColorSpace);
      (u.uColorBright.value as THREE.Color).setHSL(hue, 0.95, 0.66, THREE.LinearSRGBColorSpace);
    });
  });

  return (
    <>
      {KINDS.map(({ tag }, i) => (
        <mesh
          key={tag}
          ref={(m) => {
            meshes.current[i] = m;
          }}
          geometry={geometry}
          material={materials[i]}
          frustumCulled={false}
          visible={false}
        />
      ))}
    </>
  );
}
