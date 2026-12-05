import type { Certificate, L10n } from "./types";

const img = (n: number) => {
  const f = `cert-${String(n).padStart(2, "0")}.webp`;
  return { full: `/assets/certificates/${f}`, thumb: `/assets/certificates/thumb/${f}` };
};

/** Page numbers refer to _source/Sertifikat.pdf (rendered by scripts/process_assets.py). */
export const certificates: Certificate[] = [
  // ── Awards ──────────────────────────────────────────
  {
    id: "creathon-juara-2",
    title: { id: "Juara 2, Creathon CBP Rupiah 2026", en: "2nd Place, Creathon CBP Rupiah 2026" },
    issuer: "Bank Indonesia Purwokerto",
    date: "2026",
    category: "award",
    tags: ["dev"],
    image: img(1),
  },
  {
    id: "creathon-harapan-1",
    title: { id: "Juara Harapan 1, Grand Final Festival Karya Creathon", en: "Honourable Mention 1, Creathon Festival Karya Grand Final" },
    issuer: "Bank Indonesia Purwokerto",
    date: "Sep 2026",
    category: "award",
    tags: ["dev"],
    image: img(2),
  },
  {
    id: "pelopor-banyumas",
    title: { id: "Juara 1 (Banyumas), Seleksi Pelajar Pelopor Keselamatan Lalu Lintas", en: "1st Place (Banyumas), Student Pioneer of Road Safety Selection" },
    issuer: "Dinas Perhubungan",
    category: "award",
    tags: [],
    // text-only: no certificate scan available
  },
  {
    id: "pelopor-jateng",
    title: { id: "Peserta Tingkat Provinsi, Pelajar Pelopor Keselamatan LLAJ Jawa Tengah 2026", en: "Provincial Finalist, Central Java Student Pioneer of Road Safety 2026" },
    issuer: "Dinas Perhubungan Provinsi Jawa Tengah",
    date: "Jul 2026",
    category: "award",
    tags: [],
    image: img(3),
  },

  // ── AI ──────────────────────────────────────────────
  {
    id: "ai-ignition",
    title: { id: "AI Ignition Training", en: "AI Ignition Training" },
    issuer: "KUMPUL × AI Opportunity Fund (Google.org)",
    date: "Aug 2026",
    category: "ai",
    tags: ["ai"],
    image: img(5),
    back: img(6),
  },
  {
    id: "ai-ready-asean",
    title: { id: "AI Ready ASEAN", en: "AI Ready ASEAN" },
    issuer: "ASEAN Foundation",
    date: "Sep 2026",
    category: "ai",
    tags: ["ai"],
    image: img(7),
    back: img(8),
  },
  {
    id: "telkom-ai-team",
    title: { id: "Level Up Your Team Performance with AI", en: "Level Up Your Team Performance with AI" },
    issuer: "PT Telkom Prima Cipta Certifia",
    date: "Feb 2026",
    category: "ai",
    tags: ["ai"],
    image: img(9),
  },
  {
    id: "azure-ai-900-prep",
    title: { id: "Preparation Course for Azure AI Fundamentals", en: "Preparation Course for Azure AI Fundamentals" },
    issuer: "Online course",
    category: "ai",
    tags: ["ai"],
    image: img(10),
  },

  // ── Cyber Security ──────────────────────────────────
  {
    id: "idn-pentest",
    title: { id: "Bootcamp Cyber Security Penetration Testing", en: "Cyber Security Penetration Testing Bootcamp" },
    issuer: "ID-Networkers",
    category: "cyber",
    tags: ["cyber"],
    image: img(4),
  },
  {
    id: "cisco-intro-cyber",
    title: { id: "Introduction to Cybersecurity", en: "Introduction to Cybersecurity" },
    issuer: "Cisco Networking Academy",
    category: "cyber",
    tags: ["cyber"],
    image: img(12),
  },
  {
    id: "bypass-windows",
    title: { id: "Sharing Session: How Hackers Bypass Windows", en: "Sharing Session: How Hackers Bypass Windows" },
    issuer: "Sharing session",
    category: "cyber",
    tags: ["cyber"],
    image: img(14),
  },
  {
    id: "vibe-pentesting",
    title: { id: "Webinar: How Hackers \"Vibe Pentesting\" Using AI", en: "Webinar: How Hackers \"Vibe Pentesting\" Using AI" },
    issuer: "Webinar",
    date: "Jun 2026",
    category: "cyber",
    tags: ["cyber", "ai"],
    image: img(15),
  },

  // ── Foundations ─────────────────────────────────────
  {
    id: "cisco-python-1",
    title: { id: "Python Essentials 1", en: "Python Essentials 1" },
    issuer: "Cisco Networking Academy × Digitalent Kominfo",
    category: "foundation",
    tags: ["dev"],
    image: img(11),
  },
  {
    id: "linux-fundamental",
    title: { id: "Linux Fundamental", en: "Linux Fundamentals" },
    issuer: "Online course",
    date: "Apr 2025",
    category: "foundation",
    tags: ["cyber"],
    image: img(13),
  },
];

/**
 * Hall of Fame podium, left to right (classic podium order: 3rd · 1st · 2nd · 4th).
 * `fill` is how full the liquid in the rank mark is (1 = brim), `height` the pedestal height in rem.
 */
export type PodiumSpot = { id: string; mark: string; label: L10n; fill: number; height: number };

export const podium: PodiumSpot[] = [
  { id: "creathon-harapan-1", mark: "H1", label: { id: "Juara Harapan 1", en: "Honourable Mention" }, fill: 0.56, height: 10.5 },
  { id: "pelopor-banyumas", mark: "1", label: { id: "Juara 1 · Kabupaten", en: "1st Place · Regency" }, fill: 0.76, height: 16 },
  { id: "creathon-juara-2", mark: "2", label: { id: "Juara 2", en: "2nd Place" }, fill: 0.66, height: 13 },
  { id: "pelopor-jateng", mark: "FIN", label: { id: "Finalis Provinsi", en: "Provincial Finalist" }, fill: 0.5, height: 8.5 },
];
