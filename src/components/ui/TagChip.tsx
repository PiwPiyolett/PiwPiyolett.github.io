type Props = { children: React.ReactNode; tone?: "accent" | "plain" };

export function TagChip({ children, tone = "accent" }: Props) {
  return (
    <span
      className={
        tone === "accent"
          ? "rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 font-mono text-[11px] text-accent-bright"
          : "rounded-full border border-line px-2.5 py-0.5 font-mono text-[11px] text-muted"
      }
    >
      {children}
    </span>
  );
}
