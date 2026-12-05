"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useEngine } from "@/lib/engine";
import { useHue } from "@/lib/hue";
import { sampleFace, type FaceSample } from "./faceSampler";
import { GLYPHS, makeGlyphAtlas, monoFontFamily } from "./glyphAtlas";
import { buildNetwork, mulberry32, type NetworkSample } from "./network";
import { fragmentShader, vertexShader } from "./shaders";

const FACE_SRC = "/assets/face/face-cutout.png";

type Built = { face: FaceSample; net: NetworkSample; atlas: THREE.Texture; netRadius: number };

/** Pointer in world px (origin = viewport centre, y up), smoothed in useFrame. */
const pointer = { x: 0, y: 0, tx: 0, ty: 0, active: 0, tActive: 0 };

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function FaceParticles({ cols }: { cols: number }) {
  const { size, gl } = useThree();
  const [built, setBuilt] = useState<Built | null>(null);
  const stageEl = useRef<HTMLElement | null>(null);
  const points = useRef<THREE.Points>(null);

  // 1. build data once: face sample + glyph atlas + network
  useEffect(() => {
    let alive = true;
    (async () => {
      await document.fonts.ready;
      const face = await sampleFace(FACE_SRC, cols);
      const atlas = makeGlyphAtlas(monoFontFamily());
      const netRadius = Math.min(window.innerWidth, window.innerHeight) * 0.46;
      const net = buildNetwork(face.count, netRadius);
      if (!alive) return atlas.dispose();
      setBuilt({ face, net, atlas, netRadius });
      useEngine.getState().setAssetsReady(true);
    })().catch(() => useEngine.getState().fallback());
    return () => {
      alive = false;
    };
  }, [cols]);

  // 2. pointer tracking (window-level, the canvas itself ignores pointer events)
  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.tx = e.clientX - window.innerWidth / 2;
      pointer.ty = window.innerHeight / 2 - e.clientY;
      pointer.tActive = 1;
    };
    const leave = () => (pointer.tActive = 0);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", leave);
    };
  }, []);

  const geometry = useMemo(() => {
    if (!built) return null;
    const { face, net } = built;
    const n = face.count;
    const rand = mulberry32(42);
    const data = new Float32Array(n * 4);
    // shuffle which network spot each face cell comes from, so the morph looks like a swarm
    const order = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const netPos = new Float32Array(n * 3);
    const delay = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const k = order[i];
      netPos.set(net.positions.subarray(k * 3, k * 3 + 3), i * 3);
      delay[i] = net.delay[k];
      const lum = face.luminance[i];
      data.set([lum, Math.min(GLYPHS.length - 1, Math.floor(lum * GLYPHS.length)), delay[i], rand()], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(face.positions, 3)); // required by three; shader ignores it
    g.setAttribute("aFace", new THREE.BufferAttribute(face.positions, 3));
    g.setAttribute("aNet", new THREE.BufferAttribute(netPos, 3));
    g.setAttribute("aData", new THREE.BufferAttribute(data, 4));
    return g;
  }, [built]);

  const material = useMemo(() => {
    if (!built) return null;
    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.CustomBlending, // premultiplied additive-ish: glows on black without blowing out
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        uTime: { value: 0 },
        uGrow: { value: 0 },
        uMorph: { value: 0 },
        uScatter: { value: 0 },
        uFade: { value: 1 },
        uNetScale: { value: 1 },
        uStage: { value: new THREE.Vector2() },
        uCell: { value: 6 },
        uDpr: { value: 1 },
        uMouse: { value: new THREE.Vector2(9999, 9999) },
        uMouseRadius: { value: 90 },
        uMouseActive: { value: 0 },
        uFlicker: { value: 0.025 },
        uHalfW: { value: 640 },
        uHalfCols: { value: built.face.cols / 2 },
        uAtlas: { value: built.atlas },
        uColor: { value: new THREE.Color() },
        uColorBright: { value: new THREE.Color() },
      },
    });
  }, [built]);

  useEffect(
    () => () => {
      geometry?.dispose();
      material?.dispose();
    },
    [geometry, material],
  );

  useFrame((state, delta) => {
    if (!material || !built) return;
    const u = material.uniforms;
    const engine = useEngine.getState();
    const dt = Math.min(delta, 1 / 20);

    u.uTime.value = state.clock.elapsedTime;
    u.uDpr.value = gl.getPixelRatio();
    u.uGrow.value = 1; // network "growth" was the old loader; particles are always fully present now
    u.uHalfW.value = size.width / 2;
    u.uNetScale.value = Math.min(size.width, size.height) * 0.46 / built.netRadius;

    // The opening sequence is a separate 2D overlay now, so these particles only live in About:
    // invisible until then, they assemble into the face as the portrait slot scrolls in and
    // scatter again once it has been scrolled past.
    const vh = size.height;
    let morph = 0;
    let scatter = 0;
    let fade = 0;

    stageEl.current ??= document.querySelector<HTMLElement>("[data-face-stage]");
    const r = stageEl.current?.getBoundingClientRect();

    if (engine.phase === "ready" && r) {
      // starts once the slot's top is ~15% into the viewport, so the side streams are on screen
      const assemble = Math.min(Math.max((vh * 0.85 - r.top) / (vh * 0.55), 0), 1);
      morph = easeInOutCubic(assemble);
      scatter = Math.min(Math.max((vh * 0.28 - r.bottom) / (vh * 0.5), 0), 1);
      fade = Math.min(assemble / 0.25, 1);
    }
    u.uMorph.value = morph;
    u.uScatter.value = scatter;
    u.uFade.value = fade;
    // invisible particles are skipped entirely so they never haze over other sections
    if (points.current) points.current.visible = fade > 0.002 && scatter < 0.995;

    // place the face inside the About portrait slot (contain, bottom-aligned)
    if (r) {
      const { cols: c, rows } = built.face;
      const cell = Math.min(r.width / c, r.height / rows);
      const h = rows * cell;
      u.uCell.value = cell;
      u.uMouseRadius.value = Math.max(48, cell * 11);
      (u.uStage.value as THREE.Vector2).set(r.left + r.width / 2 - size.width / 2, size.height / 2 - (r.bottom - h / 2));
    }

    // pointer, smoothed
    const k = 1 - Math.exp(-dt * 10);
    pointer.x += (pointer.tx - pointer.x) * k;
    pointer.y += (pointer.ty - pointer.y) * k;
    pointer.active += (pointer.tActive - pointer.active) * k;
    (u.uMouse.value as THREE.Vector2).set(pointer.x, pointer.y);
    u.uMouseActive.value = pointer.active;

    // accent follows the hue wheel (same HSL as the CSS tokens). No colour-space conversion:
    // this raw ShaderMaterial writes its output unconverted, so the values must already be sRGB.
    const hue = useHue.getState().hue / 360;
    (u.uColor.value as THREE.Color).setHSL(hue, 0.86, 0.47, THREE.LinearSRGBColorSpace);
    (u.uColorBright.value as THREE.Color).setHSL(hue, 0.95, 0.66, THREE.LinearSRGBColorSpace);
  });

  if (!geometry || !material) return null;
  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />;
}
