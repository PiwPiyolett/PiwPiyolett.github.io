/* Small inline SVG icon set (stroke = currentColor, so they follow text colour / accent). */
type P = React.SVGProps<SVGSVGElement>;

const base = (p: P) => ({
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...p,
});

export const ArrowUpRight = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);
export const ArrowDown = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <path d="M12 5v14M6 13l6 6 6-6" />
  </svg>
);
export const ChevronLeft = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <path d="m15 18-6-6 6-6" />
  </svg>
);
export const ChevronRight = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <path d="m9 6 6 6-6 6" />
  </svg>
);
export const Close = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const Menu = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <path d="M4 8h16M4 16h16" />
  </svg>
);
export const Mail = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m4 7 8 6 8-6" />
  </svg>
);
export const Copy = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a2 2 0 0 1 2-2h8" />
  </svg>
);
export const Download = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  </svg>
);
export const Trophy = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M9 17h6" />
  </svg>
);
export const GitHub = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <path d="M9 19c-4 1.3-4-2-6-2.5m12 4.5v-3.4a3 3 0 0 0-.8-2.3c2.8-.3 5.8-1.4 5.8-6.2a4.8 4.8 0 0 0-1.3-3.3 4.5 4.5 0 0 0-.1-3.3s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6.2 0C6.6 2.2 5.6 2.5 5.6 2.5a4.5 4.5 0 0 0-.1 3.3 4.8 4.8 0 0 0-1.3 3.3c0 4.8 3 5.9 5.8 6.2a3 3 0 0 0-.8 2.3V21" />
  </svg>
);
export const LinkedIn = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7" />
  </svg>
);
export const Instagram = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <path d="M17.5 6.5v.01" />
  </svg>
);
export const Globe = (p: P) => (
  <svg viewBox="0 0 24 24" {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </svg>
);

/** AI core emblem: a small neural network. */
export const NeuralEmblem = (p: P) => (
  <svg viewBox="0 0 120 120" {...base({ strokeWidth: 1.2, ...p })}>
    {[
      [20, 30, 60, 20], [20, 30, 60, 60], [20, 60, 60, 20], [20, 60, 60, 60], [20, 60, 60, 100],
      [20, 90, 60, 60], [20, 90, 60, 100], [60, 20, 100, 45], [60, 60, 100, 45], [60, 60, 100, 80],
      [60, 100, 100, 80], [60, 20, 100, 80],
    ].map(([a, b, c, d], i) => (
      <line key={i} x1={a} y1={b} x2={c} y2={d} opacity={0.55} />
    ))}
    {[[20, 30], [20, 60], [20, 90], [60, 20], [60, 60], [60, 100], [100, 45], [100, 80]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={5} fill="currentColor" fillOpacity={0.15} />
    ))}
  </svg>
);

/** Cyber core emblem: a hexagonal lattice shield. */
export const ShieldEmblem = (p: P) => (
  <svg viewBox="0 0 120 120" {...base({ strokeWidth: 1.2, ...p })}>
    <path d="M60 8 102 24v34c0 26-18 44-42 54C36 102 18 84 18 58V24L60 8Z" />
    {[
      [60, 40], [44, 49], [76, 49], [60, 58], [44, 67], [76, 67], [60, 76],
    ].map(([x, y], i) => (
      <path
        key={i}
        opacity={0.6}
        d={`M${x} ${y - 9} l7.8 4.5 v9 l-7.8 4.5 l-7.8 -4.5 v-9 Z`}
        fill="currentColor"
        fillOpacity={i === 3 ? 0.25 : 0.06}
      />
    ))}
  </svg>
);
