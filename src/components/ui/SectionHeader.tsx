"use client";

import { ScrambleText } from "../fx/ScrambleText";

type Props = {
  index: string;
  title: string;
  intro?: string;
};

/**
 * "01 / About" eyebrow + big display title (decrypts in on scroll) + optional intro line,
 * with the section number as a giant ghost numeral behind it.
 */
export function SectionHeader({ index, title, intro }: Props) {
  return (
    <header className="relative mb-12 md:mb-16">
      <span
        aria-hidden
        data-animate
        style={{ "--d": "0.1s" } as React.CSSProperties}
        // a faint gradient fill (not text-stroke: this variable font's overlapping contours would show)
        className="pointer-events-none absolute -top-[0.38em] right-0 -z-10 bg-gradient-to-b from-white/[0.07] to-transparent bg-clip-text font-display text-[min(30vw,15rem)] leading-none font-bold tracking-tighter text-transparent select-none md:right-[4%]"
      >
        {index}
      </span>
      <p data-animate className="mb-4 flex items-center gap-3 font-mono text-xs tracking-[0.25em] text-muted uppercase">
        <span className="text-accent-bright">{index}</span>
        <span className="h-px w-10 origin-left bg-accent/60" />
        {title}
      </p>
      <ScrambleText
        as="h2"
        text={title}
        className="font-display text-3xl leading-tight font-semibold tracking-tight uppercase md:text-5xl"
      />
      {intro && (
        <p data-animate style={{ "--d": "0.15s" } as React.CSSProperties} className="mt-5 max-w-2xl text-lg text-muted">
          {intro}
        </p>
      )}
    </header>
  );
}
