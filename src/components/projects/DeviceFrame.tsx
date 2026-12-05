/**
 * Device mockups for the project stage: a desktop window (traffic lights + address pill)
 * or a phone (rounded bezel + notch). Content goes in `children`, filling the screen.
 */
export function DeviceFrame({
  device,
  address,
  children,
  className = "",
}: {
  device: "desktop" | "phone" | "terminal";
  address?: string;
  children: React.ReactNode;
  className?: string;
}) {
  if (device === "phone") {
    return (
      <div
        className={`relative aspect-[9/19.5] overflow-hidden rounded-[2.4rem] border-[7px] border-[#0d0d10] bg-black shadow-[0_40px_120px_-30px_rgb(0_0_0/0.95),0_0_70px_-18px_var(--accent-glow)] ring-1 ring-white/10 ${className}`}
      >
        {children}
        {/* notch + glass glare */}
        <div aria-hidden className="absolute top-2 left-1/2 z-10 h-5 w-[34%] -translate-x-1/2 rounded-full bg-black" />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-br from-white/[0.07] via-transparent to-transparent" />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0e] shadow-[0_50px_140px_-40px_rgb(0_0_0/0.95),0_0_90px_-25px_var(--accent-glow)] ${className}`}
    >
      <div className="flex h-8 shrink-0 items-center gap-1.5 border-b border-white/5 bg-white/[0.03] px-3">
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-accent/70" />
        <span className="mx-auto max-w-[60%] truncate rounded-md bg-white/[0.05] px-3 py-0.5 font-mono text-[10px] text-muted">
          {device === "terminal" ? "ariqo@lab: ~" : address ?? "localhost"}
        </span>
        <span className="w-10" />
      </div>
      <div className="relative min-h-0 flex-1">{children}</div>
      <div aria-hidden className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-br from-white/[0.05] via-transparent to-transparent" />
    </div>
  );
}
