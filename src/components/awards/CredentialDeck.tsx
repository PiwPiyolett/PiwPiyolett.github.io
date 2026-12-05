"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { certificates } from "@/content/certificates";
import type { CertCategory, Certificate } from "@/content/types";
import { useL, useT } from "@/lib/i18n";
import { useEngine } from "@/lib/engine";
import { sfx } from "@/lib/sound";
import { HoloCard } from "../HoloCard";
import { ScrambleText } from "../fx/ScrambleText";

type DeckFilter = "all" | Exclude<CertCategory, "award">;
const FILTERS: DeckFilter[] = ["all", "ai", "cyber", "foundation"];
// awards live on the podium; the deck holds the rest
const POOL = certificates.filter((c) => c.category !== "award");
const pick = (f: DeckFilter) => (f === "all" ? POOL : POOL.filter((c) => c.category === f));

/** Stable pseudo-random number in [0, 1) per string (same on server and client). */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}
const restTilt = (id: string) => (hash(id) - 0.5) * 5; // a dealt card lies slightly crooked, ±2.5°
const pileTilt = (id: string) => (hash(id + "~") - 0.5) * 14;

/** The ink stamp that slams onto a card once it lands (animation lives in globals.css). */
function Stamp({ label, sub }: { label: string; sub: string }) {
  return (
    <span
      aria-hidden
      className="stamp pointer-events-none absolute right-3 bottom-3 rounded-md border-2 border-accent-bright px-2 py-1 text-center font-mono leading-none text-accent-bright"
    >
      <span className="block text-[11px] font-bold tracking-[0.28em]">{label}</span>
      <span className="mt-1 block text-[8px] tracking-[0.3em] uppercase opacity-80">{sub}</span>
    </span>
  );
}

/** The face-down side shown while a card sits in the pile or travels. */
function CardBack() {
  return (
    <div
      aria-hidden
      className="backface-hidden absolute inset-0 [transform:rotateY(180deg)] overflow-hidden rounded-2xl border border-accent/40 bg-raised/85 backdrop-blur-md bg-[repeating-linear-gradient(45deg,rgb(255_255_255/0.035)_0_2px,transparent_2px_11px)]"
    >
      <div className="absolute inset-2 rounded-xl border border-accent/20" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--accent-glow),transparent_55%)] opacity-40" />
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-full border border-accent/60 font-display text-base font-semibold text-accent-bright shadow-[0_0_30px_var(--accent-glow)]">
            AB
          </div>
          <p className="mt-3 font-mono text-[10px] tracking-[0.35em] text-muted uppercase">Credential</p>
        </div>
      </div>
    </div>
  );
}

function DeckCard({ cert, landed, onOpen }: { cert: Certificate; landed: boolean; onOpen: (side: "front" | "back") => void }) {
  const t = useT();
  const l = useL();
  const [flipped, setFlipped] = useState(false);
  if (!cert.image) return null;
  const category = t.certCategories[cert.category];

  return (
    <HoloCard>
      <div
        className={`relative h-full transition-transform duration-700 [transform-style:preserve-3d] ${flipped ? "[transform:rotateY(180deg)]" : ""}`}
      >
        {/* front */}
        <button
          type="button"
          onClick={() => onOpen("front")}
          aria-label={`${t.awards.view}: ${l(cert.title)}`}
          data-cursor="grow"
          className="deal-body backface-hidden flex h-full w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-raised/20 shadow-[inset_0_1px_0_rgb(255_255_255/0.07),0_14px_30px_-14px_rgb(0_0_0/0.9)] backdrop-blur-[2px] text-left transition-colors hover:border-accent/60"
        >
          <div className="relative aspect-[4/3] overflow-hidden bg-black/15">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cert.image.thumb} alt="" loading="lazy" className="h-full w-full object-contain p-2" />
            <Stamp label={t.awards.verified} sub={category} />
          </div>
          <div className="flex flex-1 flex-col p-4">
            <p className="font-mono text-[10px] tracking-wider text-accent-bright uppercase">{category}</p>
            <ScrambleText as="h3" text={l(cert.title)} active={landed} duration={1100} className="mt-2 text-sm leading-snug font-semibold" />
            <p className="mt-auto pt-3 text-xs text-muted">
              {cert.issuer}
              {cert.date && ` · ${cert.date}`}
            </p>
          </div>
        </button>

        {/* back: module list */}
        {cert.back && (
          <button
            type="button"
            onClick={() => onOpen("back")}
            aria-label={`${t.awards.back}: ${l(cert.title)}`}
            tabIndex={flipped ? 0 : -1}
            className="backface-hidden absolute inset-0 flex [transform:rotateY(180deg)] flex-col overflow-hidden rounded-2xl border border-accent/50 bg-raised/20 text-left shadow-[inset_0_1px_0_rgb(255_255_255/0.07)] backdrop-blur-[2px]"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-black/15">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cert.back.thumb} alt="" loading="lazy" className="h-full w-full object-contain p-2" />
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] tracking-wider text-accent-bright uppercase">{t.awards.back}</p>
              <h3 className="mt-2 text-sm leading-snug font-semibold">{l(cert.title)}</h3>
            </div>
          </button>
        )}
      </div>

      {cert.back && (
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          aria-pressed={flipped}
          className="absolute top-2.5 right-2.5 z-10 rounded-full border border-line bg-black/70 px-3 py-1 font-mono text-[10px] text-fg backdrop-blur transition hover:border-accent hover:text-accent-bright [transform:translateZ(40px)]"
        >
          {flipped ? t.awards.front : t.awards.flip}
        </button>
      )}
    </HoloCard>
  );
}

/**
 * Certificates as a deck of cards. They wait face down in a pile until the deck scrolls into
 * view, then get dealt to their slots one by one, turning face up in flight. As each lands its
 * title decrypts and a VERIFIED stamp slams down. Changing the filter gathers the cards back,
 * riffles the pile and deals the new hand. Once the deck is completely off screen the cards
 * quietly go back to the pile, so they are dealt again when you come back (from either side).
 */
export function CredentialDeck({ onOpen }: { onOpen: (cert: Certificate, side: "front" | "back") => void }) {
  const t = useT();
  const reduced = useEngine((s) => s.reducedMotion);
  const [filter, setFilter] = useState<DeckFilter>("all");
  const [shown, setShown] = useState(POOL);
  const [landed, setLanded] = useState<ReadonlySet<string>>(() => new Set());
  const listRef = useRef<HTMLUListElement>(null);
  const dealt = useRef(false);
  const busy = useRef(false);
  // a running filter change: its timeline, and the hand it is about to deal
  const reshuffle = useRef<{ tl: gsap.core.Timeline; next: Certificate[] } | null>(null);

  const cards = () => Array.from(listRef.current?.children ?? []) as HTMLElement[];

  /** Offset from a card's slot to its place in the pile (top centre of the deck area). */
  const pileOffset = (li: HTMLElement, i: number) => {
    const ul = listRef.current!;
    const px = ul.clientWidth / 2;
    const py = li.offsetHeight / 2 + 8;
    return { x: px - (li.offsetLeft + li.offsetWidth / 2) + i * 0.5, y: py - (li.offsetTop + li.offsetHeight / 2) - i * 1.6 };
  };

  const toPile = useCallback(() => {
    const lis = cards();
    lis.forEach((li, i) => {
      const o = pileOffset(li, i);
      gsap.set(li, { ...o, rotation: pileTilt(li.dataset.id!), rotationY: 180, scale: 0.94, zIndex: lis.length - i, transformPerspective: 1100 });
    });
  }, []);

  const deal = useCallback(() => {
    const lis = cards();
    if (!lis.length) return;
    busy.current = true;
    lis.forEach((li, i) => {
      const id = li.dataset.id!;
      gsap.to(li, {
        x: 0,
        y: 0,
        rotation: restTilt(id),
        rotationY: 0,
        scale: 1,
        duration: 0.9,
        ease: "power3.out",
        delay: 0.15 + i * 0.12,
        onComplete: () => {
          gsap.set(li, { zIndex: 1 });
          setLanded((prev) => new Set(prev).add(id));
          window.setTimeout(() => sfx.stamp(), 640); // in time with the stamp-slam keyframes
          if (i === lis.length - 1) busy.current = false;
        },
      });
    });
  }, []);

  // every new hand starts in the pile; after the first deal, a new hand is dealt straight away
  useLayoutEffect(() => {
    if (reduced) return;
    toPile();
    if (dealt.current) deal();
  }, [shown, reduced, toPile, deal]);

  // deal when the deck scrolls into view; keep the pile centred until then
  useEffect(() => {
    if (reduced) return;
    const ul = listRef.current;
    if (!ul) return;
    const enter = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !dealt.current) {
          dealt.current = true;
          deal();
        }
      },
      // not a visibility ratio: on phones the one-column deck is taller than the screen,
      // so "20% visible" would never happen. Deal once its top passes 75% of the viewport.
      { threshold: 0, rootMargin: "0px 0px -25% 0px" },
    );
    // completely off screen: gather everything back into the pile, unseen, for the next deal
    const leave = new IntersectionObserver(([e]) => {
      if (e.isIntersecting || !dealt.current) return;
      dealt.current = false;
      busy.current = false;
      gsap.killTweensOf(cards());
      setLanded(new Set());
      const pending = reshuffle.current;
      reshuffle.current = null;
      if (pending) {
        // a filter change was mid-way: skip to its new hand (it starts in the pile, see above)
        pending.tl.kill();
        setShown(pending.next);
      } else toPile();
    });
    enter.observe(ul);
    leave.observe(ul);
    const onResize = () => {
      if (!dealt.current) toPile();
    };
    window.addEventListener("resize", onResize);
    return () => {
      enter.disconnect();
      leave.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [reduced, deal, toPile]);

  const choose = (f: DeckFilter) => {
    if (f === filter || busy.current) return;
    setFilter(f);
    if (reduced || !dealt.current) {
      setShown(pick(f));
      return;
    }
    busy.current = true;
    const lis = cards();
    const n = lis.length;
    const next = pick(f);
    const tl = gsap.timeline({
      onComplete: () => {
        reshuffle.current = null;
        setLanded(new Set());
        setShown(next);
      },
    });
    reshuffle.current = { tl, next };
    // gather: the last card dealt is the first picked up
    lis.forEach((li, i) => {
      const o = pileOffset(li, i);
      const at = (n - 1 - i) * 0.045;
      tl.set(li, { zIndex: n - i }, at);
      tl.to(li, { ...o, rotation: pileTilt(li.dataset.id!), rotationY: 180, scale: 0.94, duration: 0.55, ease: "power3.inOut" }, at);
    });
    // riffle the gathered pile
    tl.to(lis, {
      keyframes: [
        { x: "+=9", duration: 0.07 },
        { x: "-=18", duration: 0.1 },
        { x: "+=9", duration: 0.07 },
      ],
      ease: "none",
      stagger: 0.012,
    });
  };

  // a landed card straightens up and lifts when hovered
  const lift = (li: HTMLElement, up: boolean) => {
    if (busy.current || reduced || !landed.has(li.dataset.id!)) return;
    gsap.to(li, { rotation: up ? 0 : restTilt(li.dataset.id!), y: up ? -8 : 0, duration: up ? 0.35 : 0.5, ease: "power2.out", overwrite: "auto" });
  };

  return (
    <div>
      <div className="mb-8 flex items-baseline gap-4">
        <h3 className="font-display text-xl font-semibold uppercase md:text-2xl">{t.awards.deck}</h3>
        <span className="h-px flex-1 bg-gradient-to-r from-line to-transparent" />
        <span className="font-mono text-xs text-muted">{String(POOL.length).padStart(2, "0")}</span>
      </div>

      <div role="group" className="mb-10 flex flex-wrap gap-2">
        {FILTERS.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={filter === c}
            onClick={() => choose(c)}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              filter === c ? "border-accent bg-accent text-white shadow-[0_0_24px_var(--accent-glow)]" : "border-line text-muted hover:border-accent/60 hover:text-fg"
            }`}
          >
            {c === "all" ? t.awards.all : t.certCategories[c]}
            <span className="ml-2 font-mono text-[11px] opacity-70">{pick(c).length}</span>
          </button>
        ))}
      </div>

      <ul ref={listRef} className="relative grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {shown.map((c) => {
          const isLanded = reduced || landed.has(c.id);
          return (
            <li
              key={c.id}
              data-id={c.id}
              data-landed={isLanded ? "" : undefined}
              className="relative [transform-style:preserve-3d]"
              onPointerEnter={(e) => lift(e.currentTarget, true)}
              onPointerLeave={(e) => lift(e.currentTarget, false)}
            >
              <div className="backface-hidden h-full">
                <DeckCard cert={c} landed={isLanded} onOpen={(side) => onOpen(c, side)} />
              </div>
              {!reduced && <CardBack />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
