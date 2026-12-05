"use client";

import { useState } from "react";
import type { Certificate } from "@/content/types";
import { useL, useT } from "@/lib/i18n";
import { Modal } from "../ui/Modal";
import { SectionHeader } from "../ui/SectionHeader";
import { Close } from "../ui/icons";
import { HallOfFame } from "../awards/HallOfFame";
import { CredentialDeck } from "../awards/CredentialDeck";

function CertViewer({ cert, side: initial, onClose }: { cert: Certificate | null; side: "front" | "back"; onClose: () => void }) {
  const t = useT();
  const l = useL();
  const [side, setSide] = useState<"front" | "back">(initial);
  const [lastCert, setLastCert] = useState(cert);
  if (cert !== lastCert) {
    // new certificate opened: start on the side it was opened from
    setLastCert(cert);
    setSide(initial);
  }
  const img = cert && (side === "back" && cert.back ? cert.back : cert.image);

  return (
    <Modal open={!!cert} onClose={onClose} label={cert ? l(cert.title) : ""}>
      {cert && (
        <div className="p-4 md:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold uppercase md:text-xl">{l(cert.title)}</h3>
              <p className="mt-1 text-sm text-muted">
                {cert.issuer}
                {cert.date && ` · ${cert.date}`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.awards.close}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-line transition hover:border-accent"
            >
              <Close className="size-5" />
            </button>
          </div>

          {cert.back && (
            <div role="tablist" className="mb-4 inline-flex rounded-full border border-line p-1 text-sm">
              {(["front", "back"] as const).map((s) => (
                <button
                  key={s}
                  role="tab"
                  type="button"
                  aria-selected={side === s}
                  onClick={() => setSide(s)}
                  className={`rounded-full px-4 py-1 transition ${side === s ? "bg-accent text-white" : "text-muted hover:text-fg"}`}
                >
                  {s === "front" ? t.awards.front : t.awards.back}
                </button>
              ))}
            </div>
          )}

          {img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={img.full} src={img.full} alt={l(cert.title)} className="mx-auto max-h-[72vh] w-auto animate-[dialog-in_.4s_ease-out] rounded-xl" />
          )}
        </div>
      )}
    </Modal>
  );
}

export function Awards() {
  const t = useT();
  const [open, setOpen] = useState<{ cert: Certificate; side: "front" | "back" } | null>(null);

  return (
    <section id="awards" className="scroll-mt-16 overflow-x-clip py-28 md:py-36">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <SectionHeader index="05" title={t.sections.awards} intro={t.awards.intro} />

        {/* 1 · the awards stand on a podium */}
        <HallOfFame onOpen={(cert) => setOpen({ cert, side: "front" })} />

        {/* 2 · everything else is a deck of cards, dealt and stamped */}
        <div className="mt-28 md:mt-36">
          <CredentialDeck onOpen={(cert, side) => setOpen({ cert, side })} />
        </div>
      </div>

      <CertViewer cert={open?.cert ?? null} side={open?.side ?? "front"} onClose={() => setOpen(null)} />
    </section>
  );
}
