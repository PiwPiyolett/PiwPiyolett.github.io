"use client";

import { useRef } from "react";
import { certificates, podium } from "@/content/certificates";
import type { Certificate } from "@/content/types";
import { useL, useT } from "@/lib/i18n";
import { useEngine } from "@/lib/engine";
import { useReplayInView } from "@/lib/useReplayInView";
import { HoloCard } from "../HoloCard";
import { Trophy } from "../ui/icons";
import { LiquidMark } from "./LiquidMark";

// a few motes drifting up from the winners' pedestals (fixed values: no hydration mismatch)
const MOTES = [
  { left: "18%", delay: "0s", dur: "5.5s", size: 3 },
  { left: "34%", delay: "1.8s", dur: "6.5s", size: 2 },
  { left: "52%", delay: "0.9s", dur: "5s", size: 4 },
  { left: "67%", delay: "2.6s", dur: "7s", size: 2 },
  { left: "82%", delay: "1.3s", dur: "6s", size: 3 },
];

/**
 * The awards stand on a podium. Every time it scrolls into view the pedestals rise from the
 * lowest to the tallest (a small drumroll), each certificate drops onto its pedestal,
 * a spotlight fades in and the rank mark fills with liquid.
 */
export function HallOfFame({ onOpen }: { onOpen: (cert: Certificate) => void }) {
  const t = useT();
  const l = useL();
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useEngine((s) => s.reducedMotion);
  // drops back down once it is off screen, so the drumroll plays again on the way back up
  const inView = useReplayInView(ref, { threshold: 0.35 });
  const on = inView || reduced;

  // rise order: shortest pedestal first, tallest last
  const order = [...podium].sort((a, b) => a.height - b.height).map((p) => p.id);

  return (
    <div ref={ref} data-on={on ? "" : undefined} className="group/hall relative">
      <div className="mb-14 flex items-baseline gap-4">
        <h3 className="font-display text-xl font-semibold uppercase md:text-2xl">{t.awards.hall}</h3>
        <span className="h-px flex-1 bg-gradient-to-r from-line to-transparent" />
        <span className="font-mono text-xs text-muted">{String(podium.length).padStart(2, "0")}</span>
      </div>

      {/* floor glow under the podium */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-[-10%] bottom-[-3rem] h-56 bg-[radial-gradient(ellipse_45%_55%_at_50%_70%,var(--accent-glow),transparent_70%)] opacity-0 blur-2xl transition-opacity duration-[2s] [transition-delay:1.2s] group-data-[on]/hall:opacity-50"
      />

      <ol className="relative grid grid-cols-2 items-end gap-x-4 gap-y-14 md:grid-cols-4 md:gap-x-6">
        {podium.map((spot) => {
          const cert = certificates.find((c) => c.id === spot.id);
          if (!cert) return null;
          const delay = order.indexOf(spot.id) * 0.28;
          const winner = spot.mark === "1" || spot.mark === "2";
          return (
            <li
              key={spot.id}
              data-slosh
              className="relative flex flex-col"
              style={{ "--delay": `${delay}s`, "--h": `${spot.height}rem` } as React.CSSProperties}
            >
              {/* spotlight from above */}
              <div
                aria-hidden
                className="pointer-events-none absolute -top-16 left-1/2 h-[calc(100%-var(--h)+4rem)] w-[150%] -translate-x-1/2 bg-[radial-gradient(ellipse_30%_85%_at_50%_0%,rgb(255_255_255/0.10),transparent_100%)] [mask-image:linear-gradient(to_bottom,transparent,black_35%,black_70%,transparent)] opacity-0 transition-opacity duration-1000 [transition-delay:calc(var(--delay)+0.7s)] group-data-[on]/hall:opacity-100"
              />

              {/* the certificate drops onto its pedestal */}
              <div className="relative mx-auto w-[90%] -translate-y-16 opacity-0 transition-[translate,opacity] duration-700 ease-[cubic-bezier(.34,1.56,.64,1)] [transition-delay:calc(var(--delay)+0.6s)] group-data-[on]/hall:translate-y-0 group-data-[on]/hall:opacity-100">
                <HoloCard strong>
                  {cert.image ? (
                    <button
                      type="button"
                      onClick={() => onOpen(cert)}
                      aria-label={`${t.awards.view}: ${l(cert.title)}`}
                      data-cursor="grow"
                      className="block w-full overflow-hidden rounded-2xl border border-accent/40 bg-black/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.07),0_18px_40px_-12px_rgb(0_0_0/0.9)] backdrop-blur-[2px] transition hover:border-accent"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={cert.image.thumb} alt="" loading="lazy" className="aspect-[4/3] w-full object-contain p-2" />
                    </button>
                  ) : (
                    <div className="grid aspect-[4/3] place-items-center rounded-2xl border border-accent/40 bg-[radial-gradient(circle_at_center,var(--accent-glow),transparent_70%)]">
                      <Trophy className="size-14 animate-[orb-breathe_4s_ease-in-out_infinite] text-accent-bright" />
                      <span className="sr-only">{t.awards.textOnly}</span>
                    </div>
                  )}
                </HoloCard>
                <p className="mt-3 line-clamp-2 min-h-[2.5em] text-center text-xs leading-snug text-fg/80 md:text-sm">{l(cert.title)}</p>
              </div>

              {/* pedestal */}
              <div
                // narrow screens: a shorter podium, but tall enough for the mark and its label
                className="relative mt-3 h-[max(calc(var(--h)*0.6),7rem)] origin-bottom scale-y-0 transition-transform duration-[900ms] ease-[cubic-bezier(.2,.9,.2,1)] [transition-delay:var(--delay)] group-data-[on]/hall:scale-y-100 md:h-[var(--h)]"
              >
                <div className="absolute inset-0 rounded-t-2xl bg-gradient-to-b from-white/[0.08] via-white/[0.025] to-transparent" />
                <div className="absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-accent-bright to-transparent shadow-[0_0_18px_var(--accent-glow)]" />

                {winner && on && (
                  <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-2 h-40 -translate-y-full overflow-hidden">
                    {MOTES.map((m, k) => (
                      <span
                        key={k}
                        className="absolute bottom-0 rounded-full bg-accent-bright opacity-0 shadow-[0_0_8px_var(--accent-glow)] motion-safe:animate-[mote-rise_var(--dur)_ease-out_infinite]"
                        style={{ left: m.left, width: m.size, height: m.size, animationDelay: `calc(${m.delay} + 2s)`, "--dur": m.dur } as React.CSSProperties}
                      />
                    ))}
                  </div>
                )}

                <LiquidMark mark={spot.mark} fill={spot.fill} active={on} className="absolute inset-x-1 top-3 h-[min(52%,6.5rem)] w-[calc(100%-0.5rem)]" />
                <div className="absolute inset-x-0 bottom-3 px-2 text-center">
                  <p className="font-mono text-[10px] tracking-[0.2em] text-accent-bright uppercase md:text-[11px]">{l(spot.label)}</p>
                  <p className="mt-1 truncate text-[11px] text-muted">{cert.issuer}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {/* the stage floor */}
      <div aria-hidden className="h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
    </div>
  );
}
