"use client";

import { useState } from "react";
import { site } from "@/content/site";
import { useT } from "@/lib/i18n";
import { useEngine } from "@/lib/engine";
import { SectionHeader } from "../ui/SectionHeader";
import { ParticleTitle } from "../ParticleTitle";
import { Magnetic } from "../fx/Magnetic";
import { ArrowUpRight, Copy, Download, GitHub, Instagram, LinkedIn, Mail } from "../ui/icons";

export function Contact() {
  const t = useT();
  const reduced = useEngine((s) => s.reducedMotion);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.contact.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const socials = [
    { href: site.contact.linkedin, label: t.contact.linkedin, Icon: LinkedIn },
    { href: site.contact.github, label: t.contact.github, Icon: GitHub },
    { href: site.contact.instagram, label: t.contact.instagram, Icon: Instagram },
  ];

  return (
    <section id="contact" className="relative scroll-mt-16 overflow-hidden py-28 md:py-40">
      {/* slow pulse rings, like a signal going out */}
      <div aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 -z-10 -translate-1/2">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="absolute top-1/2 left-1/2 size-[60vmax] rounded-full border border-accent/20"
            style={{ animation: `pulse-ring 6s ${i * 2}s cubic-bezier(.2,.6,.3,1) infinite` }}
          />
        ))}
      </div>

      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <SectionHeader index="06" title={t.sections.contact} />

        {/* the heading itself is real text; the particle version is decoration on top of it */}
        <h3
          className={`max-w-5xl font-display text-[clamp(2.2rem,6.5vw,5.5rem)] leading-[1] font-bold tracking-tight uppercase ${
            reduced ? "" : "sr-only"
          }`}
        >
          {t.contact.title}
        </h3>
        {!reduced && <ParticleTitle key={t.contact.title} text={t.contact.title} className="max-w-5xl" />}

        <p data-animate className="mt-8 max-w-xl text-lg text-muted">
          {t.contact.body}
        </p>

        <div data-animate className="mt-12 flex flex-col gap-4 md:flex-row md:items-center">
          <Magnetic strength={0.25}>
            <a
              href={`mailto:${site.contact.email}`}
              className="group inline-flex items-center gap-3 rounded-full bg-accent px-6 py-4 text-base font-medium text-white shadow-[0_0_40px_var(--accent-glow)] transition hover:bg-accent-bright md:text-lg"
            >
              <Mail className="size-5" />
              {site.contact.email}
              <ArrowUpRight className="size-5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </Magnetic>
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-2 self-start rounded-full border border-line px-5 py-3 text-sm text-muted transition hover:border-accent hover:text-fg md:self-auto"
          >
            <Copy className="size-4" />
            <span aria-live="polite">{copied ? t.contact.copied : t.contact.copy}</span>
          </button>
        </div>

        <div data-animate style={{ "--d": "0.1s" } as React.CSSProperties} className="mt-6 flex flex-wrap gap-3">
          {socials.map(({ href, label, Icon }) => (
            <Magnetic key={href} strength={0.35}>
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm transition hover:border-accent hover:text-accent-bright"
              >
                <Icon className="size-4" />
                {label}
              </a>
            </Magnetic>
          ))}
          {site.cv && (
            <Magnetic strength={0.35}>
              <a
                href={site.cv}
                download
                className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm transition hover:border-accent hover:text-accent-bright"
              >
                <Download className="size-4" />
                {t.contact.cv}
              </a>
            </Magnetic>
          )}
        </div>
      </div>
    </section>
  );
}
