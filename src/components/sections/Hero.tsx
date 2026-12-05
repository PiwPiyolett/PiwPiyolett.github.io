"use client";

import { site } from "@/content/site";
import { projects } from "@/content/projects";
import { certificates } from "@/content/certificates";
import { useL, useT } from "@/lib/i18n";
import { CountUp } from "../fx/CountUp";
import { Magnetic } from "../fx/Magnetic";
import { LiquidName } from "../fx/LiquidName";
import { ArrowDown, ArrowUpRight } from "../ui/icons";

/**
 * Hero: centred name floating in deep space (the sky is SkyCanvas, behind the whole page;
 * the dot ocean moved to the bottom of the page, see Horizon).
 * Text items reveal one after another once the intro reaches "ready".
 */
const delay = (s: number) => ({ "--reveal-delay": `${s}s` }) as React.CSSProperties;

export function Hero() {
  const t = useT();
  const l = useL();
  const words = site.name.toUpperCase().split(" ");

  const stats = [
    { n: projects.length, label: t.hero.statProjects },
    { n: certificates.filter((c) => c.category !== "award").length, label: t.hero.statCerts },
    { n: certificates.filter((c) => c.category === "award").length, label: t.hero.statAwards },
  ];

  return (
    <section id="top" className="relative isolate flex min-h-dvh flex-col overflow-hidden">

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center px-6 pt-28 pb-[24vh] text-center md:px-10">
        <p
          data-reveal
          style={delay(0.05)}
          className="mb-7 inline-flex items-center gap-2.5 font-mono text-[11px] tracking-[0.3em] text-muted uppercase md:text-xs"
        >
          <span className="size-1.5 rounded-full bg-accent shadow-[0_0_10px_var(--accent-glow)]" />
          {t.hero.eyebrow}
        </p>

        {/* liquid-fill name: outlined letters that fill partway after the intro and slosh on scroll */}
        <h1
          aria-label={site.name}
          data-reveal
          style={delay(0.12)}
          className="font-display text-[clamp(2.4rem,7.2vw,7rem)] leading-[0.95] font-bold tracking-tight"
        >
          <LiquidName words={words} wordClassName="mx-[0.12em]" />
          <span aria-hidden className="text-accent [text-shadow:0_0_30px_var(--accent-glow)]">
            .
          </span>
        </h1>

        <p data-reveal style={delay(0.45)} className="mt-7 max-w-xl text-lg text-fg/80 md:text-xl [text-shadow:0_2px_20px_rgb(0_0_0/0.9)]">
          {t.hero.headline}
        </p>

        <div data-reveal style={delay(0.55)} className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Magnetic strength={0.25}>
            <a
              href="#projects"
              className="group inline-flex items-center gap-3 rounded-full bg-fg py-1.5 pr-1.5 pl-6 text-sm font-medium text-bg transition hover:bg-white"
            >
              {t.hero.ctaProjects}
              <span className="grid size-9 place-items-center rounded-full bg-accent text-white transition group-hover:rotate-45">
                <ArrowUpRight className="size-4" />
              </span>
            </a>
          </Magnetic>
          <Magnetic strength={0.25}>
            <a
              href="#contact"
              className="group inline-flex items-center gap-3 rounded-full border border-white/15 bg-black/40 py-1.5 pr-1.5 pl-6 text-sm font-medium text-fg backdrop-blur transition hover:border-accent"
            >
              {t.hero.ctaContact}
              <span className="grid size-9 place-items-center rounded-full bg-white/10 transition group-hover:rotate-45 group-hover:bg-accent">
                <ArrowUpRight className="size-4" />
              </span>
            </a>
          </Magnetic>
        </div>
      </div>

      {/* bottom bar: stats · scroll · location */}
      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-end gap-6 px-6 pb-8 md:grid-cols-3 md:px-10">
        {/* left-aligned on phones too, so the floating hue button never covers the last stat */}
        <dl data-reveal style={delay(0.7)} className="flex justify-start gap-6 md:gap-8">
          {stats.map((s) => (
            <div key={s.label} className="text-left">
              <dd className="font-display text-2xl text-fg">
                <CountUp value={s.n} />
                <span className="text-accent">+</span>
              </dd>
              <dt className="mt-1 font-mono text-[10px] tracking-[0.2em] text-muted uppercase">{s.label}</dt>
            </div>
          ))}
        </dl>

        <a
          href="#about"
          data-reveal
          style={delay(0.9)}
          className="hidden flex-col items-center gap-2 font-mono text-[11px] tracking-[0.25em] text-muted uppercase transition hover:text-fg md:flex"
        >
          {t.hero.scroll}
          <ArrowDown className="size-4 animate-bounce" />
        </a>

        <p
          data-reveal
          style={delay(0.8)}
          className="hidden text-right font-mono text-[11px] leading-relaxed tracking-[0.2em] text-muted uppercase md:block"
        >
          {site.school}
          <br />
          {l(site.location)}
        </p>
      </div>
    </section>
  );
}
