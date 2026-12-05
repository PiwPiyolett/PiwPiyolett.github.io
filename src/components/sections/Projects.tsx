"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects } from "@/content/projects";
import type { Project } from "@/content/types";
import { useL, useT } from "@/lib/i18n";
import { ProjectDialog } from "../ProjectDialog";
import { SectionHeader } from "../ui/SectionHeader";
import { ProjectStage } from "../projects/ProjectStage";
import { ArrowUpRight, ShieldEmblem } from "../ui/icons";

gsap.registerPlugin(ScrollTrigger);

/**
 * "Liquid" hover: an SVG turbulence map displaces the cover image. The filter is only
 * attached while the ripple plays, so idle cards cost nothing.
 */
function useLiquid(id: string) {
  const disp = useRef<SVGFEDisplacementMapElement>(null);
  const turb = useRef<SVGFETurbulenceElement>(null);
  const target = useRef<HTMLElement | null>(null);

  const play = (el: HTMLElement | null) => {
    if (!el || !disp.current || !turb.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    target.current = el;
    el.style.filter = `url(#${id})`;
    const o = { s: 70, f: 0.02 };
    gsap.killTweensOf(o);
    gsap.to(o, {
      s: 0,
      f: 0.006,
      duration: 1.3,
      ease: "power3.out",
      onUpdate: () => {
        disp.current?.setAttribute("scale", String(o.s));
        turb.current?.setAttribute("baseFrequency", `${o.f} ${o.f * 2.2}`);
      },
      onComplete: () => {
        if (target.current) target.current.style.filter = "";
      },
    });
  };

  const filter = (
    <svg aria-hidden className="pointer-events-none absolute size-0">
      <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence ref={turb} type="fractalNoise" baseFrequency="0.02 0.044" numOctaves={2} seed={4} result="n" />
        <feDisplacementMap ref={disp} in="SourceGraphic" in2="n" scale={0} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
  return { play, filter };
}

export function Projects() {
  const t = useT();
  const l = useL();
  const [open, setOpen] = useState<Project | null>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLOListElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const dotsRef = useRef<HTMLDivElement>(null);
  const { play, filter } = useLiquid("liquid-projects");

  const featured = projects.filter((p) => p.featured);
  const others = projects.filter((p) => !p.featured);

  // desktop: pin the section and slide the cards sideways as you scroll down
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const pin = pinRef.current!;
      const track = trackRef.current!;
      const distance = () => track.scrollWidth - pin.clientWidth;
      const dots = Array.from(dotsRef.current?.children ?? []) as HTMLElement[];

      const tween = gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: pin,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
          onUpdate: (st) => {
            if (fillRef.current) fillRef.current.style.transform = `scaleX(${st.progress})`;
            dots.forEach((d, i) => d.toggleAttribute("data-lit", st.progress >= i / Math.max(dots.length - 1, 1) - 0.02));
          },
        },
      });

      // inner parallax: devices drift gently against the slide direction (kept small so a
      // device never drifts into the neighbouring slide)
      track.querySelectorAll<HTMLElement>("[data-parallax]").forEach((img) => {
        gsap.fromTo(
          img,
          { xPercent: -3 },
          {
            xPercent: 3,
            ease: "none",
            scrollTrigger: {
              trigger: img.closest("li"),
              containerAnimation: tween,
              start: "left right",
              end: "right left",
              scrub: true,
            },
          },
        );
      });

      // focus: the slide crossing the middle of the screen is at full strength, its neighbours
      // fade and shrink — a cinematic carousel, and no text ever fights with another slide
      track.querySelectorAll<HTMLElement>(":scope > li").forEach((li) => {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: li,
              containerAnimation: tween,
              start: "left right",
              end: "right left",
              scrub: 0.4,
            },
          })
          .fromTo(li, { opacity: 0.15, scale: 0.88 }, { opacity: 1, scale: 1, ease: "power2.out", duration: 1 })
          .to(li, { opacity: 0.15, scale: 0.88, ease: "power2.in", duration: 1 });
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section id="projects" className="scroll-mt-16">
      {filter}
      {/* the header scrolls normally; the pinned stage below then gets the whole viewport */}
      <div className="mx-auto w-full max-w-7xl px-6 pt-28 md:px-10 md:pt-36">
        <SectionHeader index="02" title={t.sections.projects} intro={t.projects.intro} />
      </div>

      <div ref={pinRef} className="flex flex-col justify-center overflow-hidden pb-20 lg:h-dvh lg:pb-0">
        <ol
          ref={trackRef}
          className="mx-auto flex w-full max-w-7xl flex-col gap-28 px-6 md:px-10 lg:mx-0 lg:w-max lg:max-w-none lg:flex-row lg:gap-[14vw] lg:pr-[12vw] lg:pl-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))]"
        >
          {featured.map((p, idx) => (
            <li key={p.slug} className="lg:h-[min(76vh,700px)] lg:w-[min(1200px,86vw)] lg:shrink-0">
              <ProjectStage project={p} index={idx} total={featured.length} onOpen={() => setOpen(p)} onLiquid={play} />
            </li>
          ))}
        </ol>

        {/* axon progress: one neuron per project, lit as the track slides past (desktop) */}
        <div className="mx-auto mt-10 hidden w-full max-w-7xl px-10 lg:block" aria-hidden>
          <div className="relative h-px bg-line">
            <div ref={fillRef} className="absolute inset-0 origin-left scale-x-0 bg-accent shadow-[0_0_10px_var(--accent-glow)]" />
            <div ref={dotsRef} className="absolute inset-x-0 -top-1.5 flex justify-between">
              {featured.map((p) => (
                <span
                  key={p.slug}
                  className="size-3 rounded-full border border-line bg-bg transition duration-500 data-[lit]:border-accent-bright data-[lit]:bg-accent data-[lit]:shadow-[0_0_14px_var(--accent-glow)]"
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 pb-28 md:px-10 md:pb-36 lg:pt-24">
        <h3 data-animate className="mb-6 font-mono text-xs tracking-[0.25em] text-muted uppercase">
          {t.sections.otherProjects}
        </h3>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {others.map((p, i) => (
            <li key={p.slug} data-animate style={{ "--d": `${i * 0.1}s` } as React.CSSProperties}>
              <button
                type="button"
                onClick={() => setOpen(p)}
                className="group flex w-full items-center gap-5 rounded-2xl border border-line bg-raised p-4 text-left transition hover:-translate-y-0.5 hover:border-accent/60"
              >
                {p.media[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.media[0].src} alt="" loading="lazy" className="size-20 shrink-0 rounded-xl object-cover object-top" />
                ) : (
                  // no screenshots (e.g. Security Lab): a slowly turning lattice shield instead
                  <span className="grid size-20 shrink-0 place-items-center rounded-xl bg-[radial-gradient(circle_at_center,var(--accent-glow),transparent_70%)]">
                    <ShieldEmblem className="size-12 animate-[spin_30s_linear_infinite] text-accent-bright" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <h4 className="font-semibold">{p.title}</h4>
                  <p className="mt-1 truncate text-sm text-muted">{l(p.tagline)}</p>
                  <p className="mt-2 font-mono text-[11px] text-muted">{p.stack.join(" · ")}</p>
                </div>
                <ArrowUpRight className="size-5 shrink-0 text-muted transition group-hover:rotate-45 group-hover:text-accent-bright" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <ProjectDialog project={open} onClose={() => setOpen(null)} />
    </section>
  );
}
