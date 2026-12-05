"use client";

import { skillGroups } from "@/content/skills";
import { useL, useT } from "@/lib/i18n";
import { SectionHeader } from "../ui/SectionHeader";
import { Constellation } from "../Constellation";

export function Skills() {
  const t = useT();
  const l = useL();

  return (
    <section id="skills" className="scroll-mt-16 py-28 md:py-36">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <SectionHeader index="03" title={t.sections.skills} intro={t.skills.intro} />

        {/* tablet & desktop: draggable 3D constellation */}
        <div data-animate className="hidden md:block">
          <Constellation groups={skillGroups} hint={t.skills.hint} />
        </div>

        {/* phones: grouped list (40 floating labels would not fit a narrow screen) */}
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-line bg-line md:hidden">
          {skillGroups.map((g, gi) => (
            <div key={g.id} data-animate style={{ "--d": `${gi * 0.08}s` } as React.CSSProperties} className="bg-bg p-7">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold uppercase">{l(g.title)}</h3>
                <span className="font-mono text-xs text-accent-bright">{String(g.skills.length).padStart(2, "0")}</span>
              </div>
              <ul className="flex flex-wrap gap-2">
                {g.skills.map((s) => (
                  <li key={s} className="rounded-full border border-line px-3 py-1.5 text-sm text-fg/90">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
