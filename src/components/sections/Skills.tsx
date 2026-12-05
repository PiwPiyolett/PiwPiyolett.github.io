"use client";

import { skillGroups } from "@/content/skills";
import { useT } from "@/lib/i18n";
import { SectionHeader } from "../ui/SectionHeader";
import { SkillRows } from "../SkillRows";

export function Skills() {
  const t = useT();

  return (
    <section id="skills" className="scroll-mt-16 py-28 md:py-36">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <SectionHeader index="03" title={t.sections.skills} intro={t.skills.intro} />

        {/* one row per group: name | every skill as an icon with its name; all visible at a glance */}
        <SkillRows groups={skillGroups} />
      </div>
    </section>
  );
}
