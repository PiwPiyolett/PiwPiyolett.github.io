"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { useHue } from "@/lib/hue";
import { useLang } from "@/lib/i18n";
import { useEngine } from "@/lib/engine";
import { HueWheel } from "./HueWheel";
import { Loader } from "./Loader";
import { SmoothScroll } from "./fx/SmoothScroll";
import { ScrollReveal } from "./fx/ScrollReveal";
import { Cursor } from "./fx/Cursor";
import { Ambient } from "./fx/Ambient";
import { SkyCanvas } from "./sky/SkyCanvas";
import { ScrollProgress } from "./fx/ScrollProgress";

// three.js only ever runs in the browser, and only when WebGL mode is chosen
const Stage = dynamic(() => import("./three/Stage"), { ssr: false });

/** Syncs client stores with what the boot script applied, and mounts global UI. */
export function Providers({ children }: { children: React.ReactNode }) {
  const mode = useEngine((s) => s.mode);

  useEffect(() => {
    useHue.getState().hydrate();
    useLang.getState().hydrate();
    useEngine.getState().init();
  }, []);

  return (
    <>
      {/* all fixed at z-0, DOM order = stacking: sky → grain/vignette → WebGL stage */}
      <SkyCanvas />
      <Ambient />
      {mode === "webgl" && <Stage />}
      <ScrollProgress />
      {children}
      <HueWheel />
      <Loader />
      <SmoothScroll />
      <ScrollReveal />
      <Cursor />
    </>
  );
}
