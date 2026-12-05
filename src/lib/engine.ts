"use client";

import { create } from "zustand";

/**
 * mode:  how the hero is rendered.
 *   pending  = not decided yet (first client frame)
 *   webgl    = particle engine
 *   fallback = duotone image (no WebGL, or reduced motion)
 * tier:  quality level for the particle engine.
 * phase: intro timeline. Mirrored to <html data-phase> so CSS can hide/reveal content
 *        without React re-rendering the whole page.
 *   loading → morph → ready
 */
export type Mode = "pending" | "webgl" | "fallback";
export type Tier = "high" | "low";
export type Phase = "loading" | "morph" | "ready";

type EngineState = {
  mode: Mode;
  tier: Tier;
  reducedMotion: boolean;
  phase: Phase;
  /** 0..1, loader progress (drives network growth). */
  progress: number;
  /** particle data (face sample, glyph atlas) is built. */
  assetsReady: boolean;
  init: () => void;
  setPhase: (p: Phase) => void;
  setProgress: (p: number) => void;
  setAssetsReady: (v: boolean) => void;
  fallback: () => void;
};

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function detectTier(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowCpu = (nav.hardwareConcurrency ?? 8) <= 4;
  const lowMem = (nav.deviceMemory ?? 8) <= 4;
  const small = window.innerWidth < 768;
  return lowCpu || lowMem || small ? "low" : "high";
}

export const useEngine = create<EngineState>((set, get) => ({
  mode: "pending",
  tier: "high",
  reducedMotion: false,
  phase: "loading",
  progress: 0,
  assetsReady: false,

  init: () => {
    if (get().mode !== "pending") return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mode: Mode = !reducedMotion && hasWebGL() ? "webgl" : "fallback";
    const phase = (document.documentElement.dataset.phase as Phase) || "ready";
    set({ mode, reducedMotion, tier: detectTier(), phase });
  },

  setPhase: (phase) => {
    document.documentElement.dataset.phase = phase;
    set({ phase });
  },

  setProgress: (progress) => set({ progress }),
  setAssetsReady: (assetsReady) => set({ assetsReady }),

  /** WebGL failed at runtime: drop to the image hero and finish the intro. */
  fallback: () => {
    set({ mode: "fallback" });
    get().setPhase("ready");
  },
}));
