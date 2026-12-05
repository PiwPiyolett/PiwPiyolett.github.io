"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { journey } from "@/content/journey";
import { useL, useT } from "@/lib/i18n";
import { SectionHeader } from "../ui/SectionHeader";
import { TagChip } from "../ui/TagChip";
import { ArrowUpRight } from "../ui/icons";

gsap.registerPlugin(ScrollTrigger);

/**
 * "Axon" timeline: the line fills with light as you scroll, a bright pulse rides the tip,
 * and each event's node fires when the signal reaches it.
 */
export function Journey() {
  const t = useT();
  const l = useL();
  const listRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current!;
    const items = Array.from(list.querySelectorAll<HTMLElement>("li"));
    const set = (p: number) => {
      fillRef.current!.style.transform = `scaleY(${p})`;
      headRef.current!.style.top = `${p * 100}%`;
      const h = list.offsetHeight;
      items.forEach((li) => li.toggleAttribute("data-lit", li.offsetTop / h <= p + 0.01));
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      set(1);
      return;
    }
    set(0);
    const st = ScrollTrigger.create({
      trigger: list,
      start: "top 70%",
      end: "bottom 60%",
      scrub: 0.6,
      onUpdate: (s) => set(s.progress),
    });
    return () => st.kill();
  }, []);

  return (
    <section id="journey" className="scroll-mt-16 py-28 md:py-36">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <SectionHeader index="04" title={t.sections.journey} intro={t.journey.intro} />

        <div ref={listRef} className="relative ml-2 md:ml-[11rem]">
          {/* the axon: dim base line, light-filled part, travelling pulses, glowing tip */}
          <div aria-hidden className="absolute top-0 bottom-0 left-0 w-px bg-line" />
          <div
            ref={fillRef}
            aria-hidden
            className="absolute top-0 bottom-0 left-0 w-px origin-top scale-y-0 bg-accent shadow-[0_0_12px_var(--accent-glow)]"
          >
            <div
              className="absolute inset-0"
              style={{
                background: "linear-gradient(transparent, var(--accent-bright) 50%, transparent) 0 0 / 100% 30% no-repeat",
                animation: "signal-travel 2.2s linear infinite",
              }}
            />
          </div>
          <div
            ref={headRef}
            aria-hidden
            className="absolute -left-[5px] size-[11px] -translate-y-1/2 rounded-full bg-accent-bright shadow-[0_0_20px_4px_var(--accent-glow)]"
          />

          <ol>
          {journey.map((item) => (
            <li key={item.id} className="group relative pb-16 pl-8 last:pb-0 md:pl-12">
              {/* node: fires when the signal reaches it */}
              <span className="absolute top-1.5 -left-[7px] size-3.5 rounded-full border-2 border-line bg-bg transition duration-500 group-data-[lit]:scale-125 group-data-[lit]:border-accent group-data-[lit]:shadow-[0_0_18px_var(--accent-glow)]" />
              <p className="mb-2 font-mono text-xs tracking-wider text-muted transition-colors duration-500 group-data-[lit]:text-accent-bright md:absolute md:top-1 md:-left-[13rem] md:w-44 md:text-right">
                {l(item.period)}
              </p>

              <div className="flex flex-wrap items-start gap-5 opacity-40 transition duration-700 group-data-[lit]:translate-x-0 group-data-[lit]:opacity-100 md:-translate-x-2">
                {item.logo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.logo}
                    alt={item.place}
                    className="size-16 object-contain"
                    style={item.logoGlow ? { filter: `drop-shadow(0 0 14px ${item.logoGlow})` } : undefined}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-xl font-semibold uppercase">{l(item.title)}</h3>
                  <p className="mt-1 text-fg/80">{item.place}</p>
                  <p className="mt-3 max-w-2xl text-muted">{l(item.description)}</p>
                  {(item.tags.length > 0 || item.href) && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {item.tags.map((tag) => (
                        <TagChip key={tag}>{t.tags[tag]}</TagChip>
                      ))}
                      {item.href && (
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm text-fg transition hover:text-accent-bright"
                        >
                          {t.journey.visit}
                          <ArrowUpRight className="size-4" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
