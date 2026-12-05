"use client";

import { useRef } from "react";
import type { Project } from "@/content/types";
import { showcase } from "@/content/showcase";
import { useL, useT } from "@/lib/i18n";
import { TagChip } from "../ui/TagChip";
import { ArrowUpRight, GitHub } from "../ui/icons";
import { DeviceFrame } from "./DeviceFrame";
import { LiveGallery } from "./LiveGallery";
import { TerminalLog } from "./TerminalLog";

/** where the floating callouts sit around the device (desktop) */
const CALLOUT_SPOTS: React.CSSProperties[] = [
  { top: "6%", left: "-2%" },
  { top: "44%", right: "-4%" },
  { bottom: "6%", left: "8%" },
];

/**
 * One project as a cinematic stage (no card box):
 *   backdrop  — the project's own screenshot, blurred into an ambient colour wash
 *   device    — a desktop / phone / terminal mockup that tilts towards the cursor,
 *               with a live, cross-fading gallery on its screen
 *   callouts  — key facts floating around the device
 *   info      — index · year, title, tagline, platform, key features, stack, actions
 */
export function ProjectStage({
  project: p,
  index,
  total,
  onOpen,
  onLiquid,
}: {
  project: Project;
  index: number;
  total: number;
  onOpen: () => void;
  onLiquid?: (el: HTMLElement | null) => void;
}) {
  const t = useT();
  const l = useL();
  const s = showcase[p.slug];
  const tilt = useRef<HTMLDivElement>(null);
  const device = s?.device ?? (p.media[0]?.device === "phone" ? "phone" : "desktop");
  const cover = p.media[0]?.src;
  const github = p.links.find((k) => k.kind === "github");

  // tilt the device towards the cursor (CSS transition does the smoothing)
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !tilt.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    tilt.current.style.transform = `perspective(1400px) rotateY(${x * 14}deg) rotateX(${-y * 10}deg)`;
  };
  const leave = () => {
    if (tilt.current) tilt.current.style.transform = "perspective(1400px) rotateY(-6deg) rotateX(3deg)";
  };

  return (
    <article onPointerMove={move} onPointerLeave={leave} className="relative isolate h-full w-full">
      {/* ── backdrop: blurred screenshot wash + ghost number (all soft-edged, no box) ── */}
      <div aria-hidden className="pointer-events-none absolute -inset-[8%] -z-10">
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt=""
            className="absolute inset-0 size-full scale-110 object-cover opacity-35 blur-3xl saturate-150"
            style={{
              maskImage: "radial-gradient(ellipse 60% 55% at 38% 50%, #000 20%, transparent 75%)",
              WebkitMaskImage: "radial-gradient(ellipse 60% 55% at 38% 50%, #000 20%, transparent 75%)",
            }}
          />
        )}
        {!cover && <div className="absolute top-1/2 left-[38%] size-[60%] -translate-1/2 rounded-full bg-accent/20 blur-[100px]" />}
        <span className="absolute -top-[6%] right-[4%] bg-gradient-to-b from-white/[0.08] to-transparent bg-clip-text font-display text-[min(26vw,20rem)] leading-none font-bold text-transparent">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>

      <div className="grid h-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* ── device + callouts ── */}
        <div className="relative flex h-[46vh] items-center justify-center md:h-[54vh] lg:col-span-7 lg:h-full" data-parallax>
          <div
            ref={tilt}
            className="relative flex h-full w-full items-center justify-center transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] [transform-style:preserve-3d]"
            style={{ transform: "perspective(1400px) rotateY(-6deg) rotateX(3deg)" }}
          >
            {device === "phone" ? (
              // A definite box (height + the phone's own aspect ratio) so its width is exactly one
              // phone wide. Before, its width was derived from a %-height child and came out
              // too narrow: the live phone spilled right and the fan sat lopsided.
              <div className="relative aspect-[9/19.5] h-[88%]">
                {/* two phones fanned out behind the live one, placed from the exact centre */}
                {p.media.slice(1, 3).map((m, k) => {
                  const dir = k === 0 ? -1 : 1;
                  return (
                    <div
                      key={m.src}
                      className="absolute top-1/2 left-1/2 aspect-[9/19.5] h-[86%] opacity-50"
                      style={{ transform: `translate(${-50 + dir * 40}%, -50%) rotate(${dir * 7}deg)` }}
                    >
                      <DeviceFrame device="phone" className="size-full">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.src} alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-top" />
                      </DeviceFrame>
                    </div>
                  );
                })}
                <DeviceFrame device="phone" className="relative z-10 size-full">
                  <div className="absolute inset-0" onPointerEnter={(e) => onLiquid?.(e.currentTarget.querySelector("[data-liquid]"))}>
                    <LiveGallery media={p.media} liquid />
                  </div>
                </DeviceFrame>
              </div>
            ) : (
              <DeviceFrame device={device} address={s?.address} className="aspect-[16/10.6] w-full max-w-[760px]">
                {device === "terminal" ? (
                  <TerminalLog lines={s?.terminal ?? []} />
                ) : (
                  <div className="absolute inset-0" onPointerEnter={(e) => onLiquid?.(e.currentTarget.querySelector("[data-liquid]"))}>
                    <LiveGallery media={p.media} liquid />
                  </div>
                )}
              </DeviceFrame>
            )}
          </div>

          {/* floating callouts (desktop) */}
          {s?.callouts.map((c, k) => (
            <div
              key={k}
              data-animate
              style={{ ...CALLOUT_SPOTS[k % CALLOUT_SPOTS.length], "--d": `${0.25 + k * 0.15}s` } as React.CSSProperties}
              className="pointer-events-none absolute z-20 hidden lg:block"
            >
              <div
                className="flex items-center gap-2 rounded-full border border-white/10 bg-black/70 py-1.5 pr-3.5 pl-2.5 text-xs text-fg/90 shadow-[0_10px_40px_-10px_rgb(0_0_0/0.9)] backdrop-blur-md"
                style={{ animation: `callout-float ${5 + k}s ease-in-out ${k * -1.3}s infinite` }}
              >
                <span className="relative grid size-2 place-items-center">
                  <span className="absolute size-2 animate-ping rounded-full bg-accent/70" />
                  <span className="size-1.5 rounded-full bg-accent-bright" />
                </span>
                {l(c)}
              </div>
            </div>
          ))}
        </div>

        {/* ── info ── */}
        <div className="relative lg:col-span-5">
          <p className="font-mono text-xs tracking-[0.2em] text-accent-bright">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            {s?.year && <span className="text-muted"> · {s.year}</span>}
            {p.kind === "lab" && <span className="text-muted"> · {t.projects.lab}</span>}
          </p>
          <h3 className="mt-4 font-display text-3xl leading-[1.05] font-semibold uppercase md:text-4xl">{p.title}</h3>
          <p className="mt-4 text-lg text-fg/85">{l(p.tagline)}</p>

          {s && (
            <p className="mt-3 font-mono text-[11px] tracking-wider text-muted uppercase">
              {l(s.platform)}
              {s.role && <> · {l(s.role)}</>}
            </p>
          )}

          <ul className="mt-6 space-y-2.5">
            {p.description.map((d, k) => (
              <li key={k} data-animate style={{ "--d": `${0.1 + k * 0.12}s` } as React.CSSProperties} className="flex gap-3 text-sm text-muted">
                <span className="mt-0.5 text-accent">✦</span>
                <span>{l(d)}</span>
              </li>
            ))}
          </ul>

          {/* callouts as a list on smaller screens */}
          {s && (
            <div className="mt-5 flex flex-wrap gap-1.5 lg:hidden">
              {s.callouts.map((c, k) => (
                <span key={k} className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[11px] text-accent-bright">
                  {l(c)}
                </span>
              ))}
            </div>
          )}

          {/* categories as HUD tags, then the stack on its own line as one path: Node.js / Express / … */}
          <div className="mt-6 flex flex-wrap gap-1.5">
            {p.tags.map((tag) => (
              <TagChip key={tag}>{t.tags[tag]}</TagChip>
            ))}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-1.5 gap-y-1">
            {p.stack.map((st) => (
              <TagChip key={st} tone="plain">
                {st}
              </TagChip>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpen}
              data-cursor="grow"
              className="group inline-flex items-center gap-3 rounded-full bg-fg py-1.5 pr-1.5 pl-5 text-sm font-medium text-bg transition hover:bg-white"
            >
              {t.projects.details}
              <span className="grid size-8 place-items-center rounded-full bg-accent text-white transition group-hover:rotate-45">
                <ArrowUpRight className="size-4" />
              </span>
            </button>
            {github && (
              <a
                href={github.href}
                target="_blank"
                rel="noreferrer"
                aria-label={`${p.title} on GitHub`}
                className="grid size-11 place-items-center rounded-full border border-white/15 text-fg transition hover:border-accent hover:text-accent-bright"
              >
                <GitHub className="size-5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
