"use client";

import { create } from "zustand";
import { HUE_KEY } from "./boot-script";

/** Default accent: #E0112B (crimson) ≈ hue 352. */
export const DEFAULT_HUE = 352;

const normalize = (h: number) => ((Math.round(h) % 360) + 360) % 360;

type HueState = {
  hue: number;
  setHue: (hue: number) => void;
  reset: () => void;
  /** Read the value the boot script already applied to <html>. */
  hydrate: () => void;
};

/**
 * Single source of truth for the accent hue.
 * DOM side: writes the --hue CSS variable (all CSS tokens follow).
 * 3D side (later): WebGL materials subscribe with useHue.subscribe(...).
 */
export const useHue = create<HueState>((set, get) => ({
  hue: DEFAULT_HUE,
  setHue: (raw) => {
    const hue = normalize(raw);
    if (hue === get().hue) return;
    document.documentElement.style.setProperty("--hue", String(hue));
    try {
      localStorage.setItem(HUE_KEY, String(hue));
    } catch {}
    set({ hue });
  },
  reset: () => get().setHue(DEFAULT_HUE),
  hydrate: () => {
    const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hue"));
    if (!Number.isNaN(v)) set({ hue: normalize(v) });
  },
}));
