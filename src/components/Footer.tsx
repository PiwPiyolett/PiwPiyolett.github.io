"use client";

import { site } from "@/content/site";
import { useT } from "@/lib/i18n";

export function Footer() {
  const t = useT();
  return (
    <footer className="relative z-10 border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-8 font-mono text-xs text-muted md:flex-row md:items-center md:justify-between md:px-10">
        <p>
          © 2026 {site.name}. {t.footer.rights}
        </p>
        <p>{t.footer.built}</p>
      </div>
    </footer>
  );
}
