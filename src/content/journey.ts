import type { JourneyItem } from "./types";

/** Chronological, oldest first. */
export const journey: JourneyItem[] = [
  {
    id: "smp",
    period: { id: "2020 – 2024", en: "2020 – 2024" },
    title: { id: "Program Intensif (Boarding School)", en: "Intensive Program (Boarding School)" },
    place: "SMP Masyithoh Kroya",
    description: {
      id: "Angkatan pertama kelas khusus Tahfidz (menghafal Al-Qur'an).",
      en: "First cohort of the special Tahfidz class (Qur'an memorisation).",
    },
    tags: [],
  },
  {
    id: "multimedia",
    period: { id: "2022 – 2023", en: "2022 – 2023" },
    title: { id: "Ketua Ekstrakurikuler Multimedia", en: "Head of the Multimedia Club" },
    place: "SMP Masyithoh Kroya",
    description: {
      id: "Mengatur anggota, membagi materi, dan mengajar dasar hardware/software, desain grafis, dan editing video.",
      en: "Organised members, planned lessons, and taught hardware/software basics, graphic design and video editing.",
    },
    tags: [],
  },
  {
    id: "smk",
    period: { id: "2024 – sekarang", en: "2024 – present" },
    title: { id: "TJKT, fokus Cyber Security", en: "Network & Telecom Engineering (TJKT), Cyber Security focus" },
    place: "SMK Telkom Purwokerto",
    description: {
      id: "Mendalami jaringan dan keamanan siber sambil membangun proyek AI.",
      en: "Studying networking and cybersecurity while building AI projects.",
    },
    tags: ["cyber", "ai"],
  },
  {
    id: "enklav",
    period: { id: "Nov 2026 – sekarang", en: "Nov 2026 – present" },
    title: { id: "Co-Founder (AI & Software)", en: "Co-Founder (AI & Software)" },
    place: "Enklav Cybernetics",
    description: {
      id: "Startup tahap awal di bidang AI dan cybersecurity, juga menerima pembuatan tools dan web app. Bertanggung jawab atas pengembangan AI dan software.",
      en: "An early-stage AI and cybersecurity startup that also builds tools and web apps. Responsible for AI and software development.",
    },
    tags: ["ai", "cyber"],
    logo: "/assets/brand/enklav-logo.webp",
    logoGlow: "rgb(255 106 1 / 0.22)",
    href: "https://enklav-cybernetics.com",
  },
  {
    id: "matoaka",
    period: { id: "Des 2026 – Apr 2027", en: "Dec 2026 – Apr 2027" },
    title: { id: "AI Software Engineer Intern", en: "AI Software Engineer Intern" },
    place: "PT Matoaka Inti Teknologi",
    description: {
      id: "Magang di perusahaan IoT di Malang yang merancang perangkat terhubung, membangun server dan AI lab, serta menulis software di baliknya.",
      en: "Internship at an IoT company in Malang that designs connected devices, deploys servers and AI labs, and writes the software behind them.",
    },
    tags: ["ai", "dev"],
    logo: "/assets/brand/matoaka-logo.webp",
    logoGlow: "rgb(70 120 220 / 0.3)",
    href: "https://matoaka.tech",
  },
];
