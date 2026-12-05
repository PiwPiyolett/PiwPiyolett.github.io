"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";
import { LanguageToggle } from "./LanguageToggle";
import { SoundToggle } from "./SoundToggle";
import { Close, Menu } from "./ui/icons";

export const SECTION_IDS = ["about", "projects", "skills", "journey", "awards", "contact"] as const;
type SectionId = (typeof SECTION_IDS)[number];

/** Which section is currently in the middle band of the viewport. */
function useActiveSection() {
  const [active, setActive] = useState<SectionId | null>(null);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id as SectionId);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);
  return active;
}

export function Nav() {
  const t = useT();
  const active = useActiveSection();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  // glass background once scrolled; slide away while scrolling down, back on the way up
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (y > 240 && y > lastY + 6) setHidden(true);
      else if (y < lastY - 6 || y < 240) setHidden(false);
      lastY = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header
        data-reveal
        // inline transition: the global [data-reveal] rule would otherwise override Tailwind's
        style={{
          translate: hidden && !open ? "0 -110%" : "0 0",
          transition:
            "translate .6s cubic-bezier(.2,.8,.2,1), opacity .9s cubic-bezier(.2,.8,.2,1), transform .9s cubic-bezier(.2,.8,.2,1), background-color .4s, border-color .4s, backdrop-filter .4s",
        }}
        className={`fixed inset-x-0 top-0 z-40 ${
          scrolled || open ? "border-b border-line bg-black/60 backdrop-blur-md" : "border-b border-transparent"
        }`}
      >
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 md:px-10">
          <a href="#top" aria-label={t.nav.home} className="font-mono text-sm tracking-[0.3em] text-fg">
            ARIQO<span className="text-accent">.</span>
          </a>

          <ul className="hidden items-center gap-1 lg:flex">
            {SECTION_IDS.map((id) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  aria-current={active === id ? "true" : undefined}
                  className={`relative rounded-full px-3 py-1.5 text-sm transition-colors ${
                    active === id ? "text-fg" : "text-muted hover:text-fg"
                  }`}
                >
                  {t.nav[id]}
                  <span
                    className={`absolute inset-x-3 -bottom-0.5 h-px bg-accent transition-transform duration-300 ${
                      active === id ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2 md:gap-3">
            <SoundToggle />
            <LanguageToggle />
            <button
              type="button"
              className="grid size-10 place-items-center rounded-full border border-line lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? t.nav.close : t.nav.menu}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <Close className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </nav>
      </header>

      {/* mobile menu */}
      <div
        id="mobile-menu"
        className={`fixed inset-0 z-30 bg-black/95 pt-24 backdrop-blur-md transition-opacity duration-300 lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!open}
      >
        <ul className="flex flex-col gap-2 px-6">
          {SECTION_IDS.map((id, i) => (
            <li key={id}>
              <a
                href={`#${id}`}
                tabIndex={open ? 0 : -1}
                onClick={() => setOpen(false)}
                className="flex items-baseline gap-4 border-b border-line py-4 font-display text-2xl uppercase"
              >
                <span className="font-mono text-xs text-accent-bright">0{i + 1}</span>
                {t.nav[id]}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
