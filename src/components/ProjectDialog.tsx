"use client";

import { useEffect, useState } from "react";
import type { Project } from "@/content/types";
import { useL, useT } from "@/lib/i18n";
import { Modal } from "./ui/Modal";
import { TagChip } from "./ui/TagChip";
import { ArrowUpRight, ChevronLeft, ChevronRight, Close, Download, GitHub, Globe } from "./ui/icons";

const linkIcon = { github: GitHub, live: Globe, download: Download, site: Globe } as const;

export function ProjectDialog({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const t = useT();
  const l = useL();
  const [i, setI] = useState(0);

  useEffect(() => setI(0), [project]);

  const media = project?.media ?? [];
  const current = media[i];
  const go = (d: number) => setI((v) => (v + d + media.length) % media.length);

  // arrow keys browse the gallery while the dialog is open
  useEffect(() => {
    if (!project || media.length < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, media.length]);

  return (
    <Modal open={!!project} onClose={onClose} label={project?.title ?? ""}>
      {project && (
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* gallery */}
          {current && (
            <div className="relative flex flex-col gap-4 bg-black p-4 md:p-6 lg:col-span-7">
              <div className="relative grid min-h-[40vh] flex-1 place-items-center lg:min-h-[70vh]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={current.src}
                  src={current.src}
                  alt={l(current.alt)}
                  className={
                    current.device === "phone"
                      ? "max-h-[62vh] rounded-[1.75rem] border-4 border-white/10 shadow-[0_0_60px_var(--accent-glow)]"
                      : "max-h-[62vh] w-full rounded-xl border border-line object-contain"
                  }
                />
                {media.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => go(-1)}
                      aria-label={t.projects.prev}
                      className="absolute left-1 grid size-10 place-items-center rounded-full border border-line bg-black/70 transition hover:border-accent"
                    >
                      <ChevronLeft className="size-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => go(1)}
                      aria-label={t.projects.next}
                      className="absolute right-1 grid size-10 place-items-center rounded-full border border-line bg-black/70 transition hover:border-accent"
                    >
                      <ChevronRight className="size-5" />
                    </button>
                  </>
                )}
              </div>
              <p className="text-center font-mono text-xs text-muted" aria-live="polite">
                {l(current.alt)} ·{" "}
                {t.projects.imageOf.replace("{n}", String(i + 1)).replace("{total}", String(media.length))}
              </p>
              {media.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {media.map((m, idx) => (
                    <button
                      key={m.src}
                      type="button"
                      onClick={() => setI(idx)}
                      aria-label={l(m.alt)}
                      aria-current={idx === i}
                      className={`shrink-0 overflow-hidden rounded-lg border-2 transition ${
                        idx === i ? "border-accent" : "border-transparent opacity-50 hover:opacity-100"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.src} alt="" loading="lazy" className="h-14 w-auto object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* info */}
          <div className={`relative p-6 md:p-10 ${current ? "lg:col-span-5" : "lg:col-span-12"}`}>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.projects.close}
              className="absolute top-4 right-4 grid size-10 place-items-center rounded-full border border-line transition hover:border-accent"
            >
              <Close className="size-5" />
            </button>
            <div className="flex flex-wrap gap-1.5 pr-12">
              {project.tags.map((tag) => (
                <TagChip key={tag}>{t.tags[tag]}</TagChip>
              ))}
            </div>
            <h3 className="mt-4 font-display text-3xl font-semibold uppercase">{project.title}</h3>
            <p className="mt-3 text-lg text-fg/90">{l(project.tagline)}</p>
            <div className="mt-6 space-y-4 text-muted">
              {project.description.map((d, idx) => (
                <p key={idx}>{l(d)}</p>
              ))}
            </div>

            {/* team projects: what the owner personally built */}
            {project.contributions && project.contributions.length > 0 && (
              <>
                <h4 className="mt-8 mb-3 font-mono text-xs tracking-[0.25em] text-muted uppercase">{t.projects.contributions}</h4>
                <ul className="space-y-2">
                  {project.contributions.map((c, idx) => (
                    <li key={idx} className="flex gap-3 text-sm text-fg/85">
                      <span className="mt-0.5 text-accent">✦</span>
                      <span>{l(c)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <h4 className="mt-8 mb-3 font-mono text-xs tracking-[0.25em] text-muted uppercase">{t.projects.stack}</h4>
            <div className="flex flex-wrap gap-1.5">
              {project.stack.map((s) => (
                <TagChip key={s} tone="plain">
                  {s}
                </TagChip>
              ))}
            </div>

            {project.links.length > 0 && (
              <>
                <h4 className="mt-8 mb-3 font-mono text-xs tracking-[0.25em] text-muted uppercase">{t.projects.links}</h4>
                <div className="flex flex-wrap gap-2">
                  {project.links.map((link) => {
                    const Icon = linkIcon[link.kind];
                    return (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm transition hover:border-accent hover:text-accent-bright"
                      >
                        <Icon className="size-4" />
                        {link.label}
                        <ArrowUpRight className="size-3.5 opacity-60" />
                      </a>
                    );
                  })}
                </div>
              </>
            )}

            {project.note && <p className="mt-6 font-mono text-[11px] leading-relaxed text-muted">{l(project.note)}</p>}
          </div>
        </div>
      )}
    </Modal>
  );
}
