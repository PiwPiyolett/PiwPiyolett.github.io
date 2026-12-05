"use client";

import { useEffect } from "react";
import { sfx, useSound } from "@/lib/sound";
import { useT } from "@/lib/i18n";

/** Speaker toggle with a live equaliser icon; also wires global hover/click sounds. */
export function SoundToggle() {
  const t = useT();
  const { on, toggle } = useSound();

  useEffect(() => {
    useSound.getState().hydrate();
    const over = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest?.("a, button, [role=slider]");
      if (el && !(e.relatedTarget as HTMLElement | null)?.closest?.("a, button, [role=slider]")) sfx.hover();
    };
    const click = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest?.("a, button")) sfx.click();
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("click", click, true);
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("click", click, true);
    };
  }, []);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? t.sound.off : t.sound.on}
      title={on ? t.sound.off : t.sound.on}
      className={`flex h-10 items-center gap-[3px] rounded-full border px-3 transition ${on ? "border-accent/60" : "border-line"}`}
    >
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={`w-[2px] rounded-full ${on ? "bg-accent-bright" : "bg-muted"}`}
          style={{
            height: on ? undefined : "4px",
            animation: on ? `eq 0.9s ${i * 0.15}s ease-in-out infinite alternate` : undefined,
          }}
        />
      ))}
    </button>
  );
}
