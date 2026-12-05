"use client";

/**
 * Film grain and an edge vignette over the sky (SkyCanvas sits underneath).
 * The vignette also keeps text at the screen edges readable over bright clouds.
 */
export function Ambient() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="ambient-grain absolute inset-[-50%] opacity-[0.05] mix-blend-screen" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgb(0_0_0/0.6)_100%)]" />
    </div>
  );
}
