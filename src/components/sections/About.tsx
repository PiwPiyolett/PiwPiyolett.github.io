"use client";

import { site } from "@/content/site";
import { projects } from "@/content/projects";
import { certificates } from "@/content/certificates";
import { skillGroups } from "@/content/skills";
import type { Tag } from "@/content/types";
import { useL, useT } from "@/lib/i18n";
import { useEngine } from "@/lib/engine";
import { useCores } from "@/lib/cores";
import { SectionHeader } from "../ui/SectionHeader";
import { CountUp } from "../fx/CountUp";

/** Counts are derived from the content tags, so they stay correct as content grows. */
function statsFor(tag: Tag) {
  return {
    projects: projects.filter((p) => p.tags.includes(tag)).length,
    certs: certificates.filter((c) => c.tags.includes(tag)).length,
    skills: skillGroups.filter((g) => g.tags.includes(tag)).reduce((a, g) => a + g.skills.length, 0),
  };
}

/** Duotone portrait for visitors without WebGL / with reduced motion (the particle face's stand-in). */
function Portrait({ alt }: { alt: string }) {
  const mask = {
    maskImage: "url(/assets/face/face-cutout.png)",
    maskSize: "contain",
    maskPosition: "bottom center",
    maskRepeat: "no-repeat",
    WebkitMaskImage: "url(/assets/face/face-cutout.png)",
    WebkitMaskSize: "contain",
    WebkitMaskPosition: "bottom center",
    WebkitMaskRepeat: "no-repeat",
  } as const;
  return (
    <div
      className="relative h-full w-full"
      style={{ maskImage: "linear-gradient(to bottom, #000 72%, transparent)", WebkitMaskImage: "linear-gradient(to bottom, #000 72%, transparent)" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/face/face-cutout.png"
        alt={alt}
        className="absolute inset-0 h-full w-full object-contain object-bottom"
        style={{ filter: "grayscale(1) contrast(1.15) drop-shadow(0 0 28px var(--accent-glow))" }}
      />
      <div aria-hidden className="absolute inset-0 bg-accent mix-blend-color" style={mask} />
    </div>
  );
}

/** CSS-only orb for visitors without WebGL / with reduced motion. */
function CssOrb({ kind }: { kind: Tag }) {
  return (
    <div className="absolute inset-[18%] animate-[orb-breathe_5s_ease-in-out_infinite] rounded-full">
      <div className="absolute -inset-[30%] rounded-full bg-accent/30 blur-3xl" />
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background:
            kind === "ai"
              ? "radial-gradient(circle at 40% 35%, #fff 0%, var(--accent-bright) 18%, var(--accent) 45%, var(--accent-deep) 75%, #000 100%)"
              : "radial-gradient(circle at 60% 35%, #fff 0%, var(--accent-bright) 15%, var(--accent) 40%, var(--accent-deep) 72%, #000 100%)",
          boxShadow: "0 0 80px var(--accent-glow), inset 0 0 40px var(--accent-bright)",
        }}
      />
    </div>
  );
}

export function About() {
  const t = useT();
  const l = useL();
  const webgl = useEngine((s) => s.mode === "webgl");
  const setHovered = useCores((s) => s.setHovered);
  const hovered = useCores((s) => s.hovered);

  const cores = [
    { tag: "ai" as const, title: t.about.aiTitle, body: t.about.aiBody },
    { tag: "cyber" as const, title: t.about.cyberTitle, body: t.about.cyberBody },
  ];

  return (
    <section id="about" className="scroll-mt-16 py-28 md:py-36">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionHeader index="01" title={t.sections.about} />
            <p data-animate className="max-w-3xl text-xl leading-relaxed text-fg/90 md:text-2xl">
              {l(site.about)}
            </p>
            <dl data-animate style={{ "--d": "0.15s" } as React.CSSProperties} className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-line pt-8">
              {(
                [
                  [t.about.factBase, l(site.location)],
                  [t.about.factSchool, site.school],
                  [t.about.factFocus, "AI · Cyber Security"],
                  [t.about.factBuilding, "Enklav Cybernetics"],
                ] as const
              ).map(([k, v]) => (
                <div key={k}>
                  <dt className="font-mono text-[11px] tracking-[0.2em] text-muted uppercase">{k}</dt>
                  <dd className="mt-1.5 text-fg">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* the ASCII face assembles here (FaceParticles measures [data-face-stage]) */}
          <div
            data-face-stage
            data-gl-anchor
            className="relative mx-auto h-[62vh] w-full max-w-md lg:col-span-5 lg:h-[78vh] lg:max-w-none"
          >
            {!webgl && <Portrait alt={t.hero.faceAlt} />}
          </div>
        </div>

        <p data-animate className="mt-20 mb-8 text-center font-mono text-xs tracking-[0.3em] text-muted uppercase">
          {t.about.eyebrow}
        </p>

        {/* Dual Core: two equal glowing orbs, joined by a signal bridge */}
        <div className="relative grid grid-cols-1 gap-6 md:grid-cols-2">
          <div
            aria-hidden
            className="pointer-events-none absolute right-1/4 left-1/4 hidden h-px md:top-[160px] md:block lg:top-[190px]"
            style={{
              background:
                "linear-gradient(90deg, transparent, var(--accent-bright) 50%, transparent) 0 0 / 40% 100% no-repeat, linear-gradient(90deg, transparent, var(--accent) 20%, var(--accent) 80%, transparent)",
              animation: "signal-travel-x 2.6s linear infinite",
              opacity: 0.8,
            }}
          />

          {cores.map(({ tag, title, body }, i) => {
            const s = statsFor(tag);
            const active = hovered === tag;
            return (
              <article
                key={tag}
                data-animate
                data-cursor="grow"
                style={{ "--d": `${i * 0.15}s` } as React.CSSProperties}
                onPointerEnter={() => setHovered(tag)}
                onPointerLeave={() => setHovered(null)}
                onFocus={() => setHovered(tag)}
                onBlur={() => setHovered(null)}
                tabIndex={0}
                // no card: just the orb floating above its text (no border, no background, no hover box)
                className="group relative px-6 py-8 text-center outline-none md:p-10"
              >
                {/* fixed sizes so the bridge line above can sit exactly at the orbs' centre line;
                    the wrapper floats gently, the inner anchor swells on hover (the WebGL orb follows it) */}
                <div
                  className="mx-auto w-fit animate-[orb-float_7s_ease-in-out_infinite]"
                  style={{ animationDelay: `${i * -3.5}s` }}
                >
                  <div
                    data-core-anchor={tag}
                    data-gl-anchor
                    className={`relative size-[240px] transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] lg:size-[300px] ${
                      active ? "scale-[1.06]" : "scale-100"
                    }`}
                  >
                    {!webgl && <CssOrb kind={tag} />}
                  </div>
                </div>

                <p className="mt-2 font-mono text-[11px] tracking-[0.3em] text-accent-bright uppercase">
                  {tag === "ai" ? "// neural" : "// lattice"}
                </p>
                <h3
                  className={`mt-3 font-display text-2xl font-semibold uppercase transition-colors duration-500 md:text-3xl ${
                    active ? "text-accent-bright" : "text-fg"
                  }`}
                >
                  {title}
                </h3>
                <p className="mx-auto mt-4 max-w-md text-muted">{body}</p>
                <dl className="relative mx-auto mt-8 grid max-w-md grid-cols-3 gap-4 pt-6 before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/15 before:to-transparent">
                  {(
                    [
                      [s.projects, t.about.projects],
                      [s.certs, t.about.certs],
                      [s.skills, t.about.skills],
                    ] as const
                  ).map(([n, label]) => (
                    <div key={label}>
                      <dt className="sr-only">{label}</dt>
                      <dd className="font-display text-3xl text-accent">
                        <CountUp value={n} />
                      </dd>
                      <dd className="mt-1 font-mono text-[11px] tracking-wider text-muted uppercase">{label}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
