"use client";

import { create } from "zustand";
import { LANG_KEY } from "./boot-script";
import type { L10n, Lang } from "@/content/types";
import id from "@/i18n/id.json";
import en from "@/i18n/en.json";

export type Dict = typeof en;
const dicts: Record<Lang, Dict> = { id, en };

type LangState = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** Read the language the boot script already chose (saved choice or browser language). */
  hydrate: () => void;
};

/**
 * The server renders English; on mount we switch to whatever the boot script picked.
 * The (M3) loader covers the page during that first moment, so the swap is never seen.
 */
export const useLang = create<LangState>((set) => ({
  lang: "en",
  setLang: (lang) => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {}
    set({ lang });
  },
  hydrate: () => {
    const l = document.documentElement.lang;
    if (l === "id" || l === "en") set({ lang: l });
  },
}));

/** UI strings for the current language. */
export const useT = () => dicts[useLang((s) => s.lang)];

/** Picker for bilingual content fields: const l = useL(); l(project.tagline) */
export const useL = () => {
  const lang = useLang((s) => s.lang);
  return (v: L10n) => v[lang];
};
