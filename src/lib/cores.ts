"use client";

import { create } from "zustand";
import type { Tag } from "@/content/types";

/** Which About core the visitor is hovering (the WebGL orbs read this every frame). */
export const useCores = create<{ hovered: Tag | null; setHovered: (t: Tag | null) => void }>((set) => ({
  hovered: null,
  setHovered: (hovered) => set({ hovered }),
}));
