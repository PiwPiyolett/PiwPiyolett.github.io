type Props = { children: React.ReactNode; tone?: "accent" | "plain" };

/**
 * accent: a HUD label, a thin accent outline with two cut corners (and a light that sweeps across
 *         it now and then); for categories like "AI" or "Cyber Security".
 * plain:  bare mono text; consecutive plain tags are joined by "/" (Node.js / Express / …).
 * Styles: `.hud-tag` / `.hud-plain` in globals.css.
 */
export function TagChip({ children, tone = "accent" }: Props) {
  return tone === "accent" ? (
    <span className="hud-tag relative inline-block px-2.5 py-[3px] font-mono text-[11px] uppercase leading-normal tracking-[0.12em] text-accent-bright">
      {children}
    </span>
  ) : (
    <span className="hud-plain inline-flex items-center font-mono text-[11px] leading-normal text-muted">{children}</span>
  );
}
