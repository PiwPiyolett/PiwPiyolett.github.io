import type { L10n } from "./types";

export const site = {
  name: "Ariqo Banyusila Abrar",
  shortName: "Ariqo",
  role: { id: "AI Engineer · Cyber Security", en: "AI Engineer · Cyber Security" } satisfies L10n,
  school: "SMK Telkom Purwokerto",
  location: { id: "Jawa Tengah, Indonesia", en: "Central Java, Indonesia" } satisfies L10n,
  // Phone number intentionally NOT included (decided in planning).
  contact: {
    email: "abanyusila@gmail.com",
    linkedin: "https://www.linkedin.com/in/ariqobanyusilaabrar",
    github: "https://github.com/PiwPiyolett",
    instagram: "https://www.instagram.com/banyusilaabrar_/",
  },
  /** Set once a public CV version is ready (see PLAN.md, open items). */
  cv: null as string | null,
  about: {
    id: "Siswa Cyber Security (TJKT) di SMK Telkom Purwokerto yang menekuni AI. Berangkat dari masalah nyata, lalu mengubah ide menjadi software yang berfungsi. Belajar dengan membangun, dan paling peduli pada software yang benar-benar berguna bagi penggunanya.",
    en: "A Cyber Security (TJKT) student at SMK Telkom Purwokerto who builds with AI. I start from real problems and turn ideas into working software. I learn by building, and care most about software that is genuinely useful to the people who use it.",
  } satisfies L10n,
};
