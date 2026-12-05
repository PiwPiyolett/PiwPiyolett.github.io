"use client";

import { useLang, useT } from "@/lib/i18n";
import type { Lang } from "@/content/types";

const LANGS: Lang[] = ["id", "en"];

export function LanguageToggle() {
  const t = useT();
  const { lang, setLang } = useLang();

  return (
    <div role="group" aria-label={t.lang.label} className="relative flex rounded-full border border-line p-1 font-mono text-xs">
      {/* sliding pill behind the active option */}
      <span
        aria-hidden
        className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-accent transition-transform duration-300"
        style={{ transform: lang === "id" ? "translateX(0)" : "translateX(100%)" }}
      />
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`relative z-10 w-10 rounded-full py-1 transition-colors ${lang === l ? "text-white" : "text-muted hover:text-fg"}`}
        >
          {t.lang[l]}
        </button>
      ))}
    </div>
  );
}
