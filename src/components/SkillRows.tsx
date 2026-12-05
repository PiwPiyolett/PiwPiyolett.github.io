"use client";

import { useRef } from "react";
import type { SkillGroup } from "@/content/types";
import { SKILL_ICONS, type SkillIcon } from "@/content/skillIcons";
import { useL } from "@/lib/i18n";
import { useReplayInView } from "@/lib/useReplayInView";

/*
 * Skills as rows: the group on the left, a divider line, then every skill in it as an icon with
 * its name underneath. Everything is visible at once, nothing to click.
 *
 * Motion (every time a row is reached, scrolling either way): the divider draws itself, the group
 * name slides in, the icons rise out of a blur one after another. While on screen a soft light
 * sweeps across the icons now and then; hovering one lifts it and lights it in its brand colour.
 */

const STEP = 0.055; // seconds between one icon and the next

function Glyph({ icon }: { icon: SkillIcon }) {
  if (icon.kind === "generic") {
    const { Icon } = icon;
    return <Icon aria-hidden strokeWidth={1.6} className="h-full w-full" />;
  }
  return (
    <svg aria-hidden viewBox={icon.kind === "custom" ? icon.viewBox : "0 0 24 24"} className="h-full w-full" fill={icon.color}>
      {icon.kind === "custom" ? icon.svg : <path d={icon.path} />}
    </svg>
  );
}

function Row({ group }: { group: SkillGroup }) {
  const l = useL();
  const ref = useRef<HTMLDivElement>(null);
  const on = useReplayInView(ref, { threshold: 0.25 });

  return (
    <div
      ref={ref}
      data-on={on ? "" : undefined}
      className="skillrow relative grid grid-cols-1 gap-6 border-b border-line py-9 md:grid-cols-[17rem_1fr] md:gap-0 md:py-12"
    >
      {/* group */}
      <div className="sr-title flex items-baseline justify-between gap-4 md:flex-col md:justify-start md:gap-3 md:pr-8">
        <h3 className="font-display text-lg font-semibold uppercase leading-tight md:text-2xl">{l(group.title)}</h3>
        <span className="font-mono text-xs text-accent-bright">
          {String(group.skills.length).padStart(2, "0")}
        </span>
      </div>

      {/* the divider: a line under the title on phones, the vertical "|" between the columns from md up */}
      <span aria-hidden className="sr-divider-h -mt-2 block h-px bg-gradient-to-r from-accent/70 via-line to-transparent md:hidden" />
      <span aria-hidden className="sr-divider-v pointer-events-none absolute bottom-12 left-[17rem] top-12 hidden w-px bg-gradient-to-b from-accent/70 via-line to-transparent md:block" />

      {/* skills */}
      <ul className="grid grid-cols-3 gap-x-3 gap-y-8 sm:grid-cols-4 md:pl-10 lg:grid-cols-5">
        {group.skills.map((skill, i) => {
          const icons = SKILL_ICONS[skill] ?? [];
          const color = icons[0] && icons[0].kind !== "generic" ? icons[0].color : "var(--accent-bright)";
          return (
            <li
              key={skill}
              className="sr-item group flex flex-col items-center gap-3 text-center"
              style={{ "--d": `${0.2 + i * STEP}s`, "--sweep": `${i * 0.12}s`, "--c": color } as React.CSSProperties}
            >
              <span className="sr-icon flex h-9 items-center justify-center gap-2 text-fg/90 md:h-10">
                {icons.map((ic, k) => (
                  <span key={k} className="block h-full w-9 md:w-10">
                    <Glyph icon={ic} />
                  </span>
                ))}
              </span>
              <span className="sr-label max-w-[9rem] text-xs leading-snug text-fg/75 transition-colors duration-300 group-hover:text-fg md:text-sm">
                {skill}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function SkillRows({ groups }: { groups: SkillGroup[] }) {
  return (
    <div className="border-t border-line">
      {groups.map((g) => (
        <Row key={g.id} group={g} />
      ))}
    </div>
  );
}
