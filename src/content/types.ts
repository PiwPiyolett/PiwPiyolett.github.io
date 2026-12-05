export type Lang = "id" | "en";

/** A bilingual string. */
export type L10n = { id: string; en: string };

/** Identity tags. AI and Cyber are deliberately equal; Dev covers general software work. */
export type Tag = "ai" | "cyber" | "dev";

export type Link = { kind: "github" | "live" | "download" | "site"; label: string; href: string };

export type Media = {
  src: string;
  alt: L10n;
  /** "phone" shots get a phone frame, "desktop" shots a window frame. */
  device?: "phone" | "desktop";
};

export type Project = {
  slug: string;
  title: string;
  tagline: L10n;
  description: L10n[];
  tags: Tag[];
  stack: string[];
  links: Link[];
  media: Media[];
  /** featured = big card in the main flow; otherwise listed under "other projects". */
  featured: boolean;
  /** "lab" = a card without screenshots (e.g. Security Lab). */
  kind: "project" | "lab";
  /** for team projects: what the owner personally did (shown in the details dialog) */
  contributions?: L10n[];
  /** shown under the links, e.g. "source code is private" */
  note?: L10n;
};

/** Extra presentation data for the cinematic project stage (src/content/showcase.ts). */
export type Showcase = {
  year: string;
  platform: L10n;
  /** optional: shown only when filled in */
  role?: L10n;
  /** short facts floating around the device mockup (2–3) */
  callouts: L10n[];
  /** which frame the media gets */
  device: "desktop" | "phone" | "terminal";
  /** the URL-bar text shown on desktop frames */
  address?: string;
  /** for the terminal device: log lines that type out */
  terminal?: string[];
};

export type SkillGroup = {
  id: string;
  title: L10n;
  tags: Tag[];
  skills: string[];
};

export type JourneyItem = {
  id: string;
  period: L10n;
  title: L10n;
  place: string;
  description: L10n;
  tags: Tag[];
  logo?: string;
  /** colour of the soft glow around the logo (the brand's own accent) */
  logoGlow?: string;
  href?: string;
};

export type CertCategory = "award" | "ai" | "cyber" | "foundation";

export type Certificate = {
  id: string;
  title: L10n;
  issuer: string;
  date?: string;
  category: CertCategory;
  tags: Tag[];
  /** Front image (full + thumbnail). Absent for text-only awards. */
  image?: { full: string; thumb: string };
  /** Optional back side, e.g. a module list page. */
  back?: { full: string; thumb: string };
};
