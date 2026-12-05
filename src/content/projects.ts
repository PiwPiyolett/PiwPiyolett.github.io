import type { Media, Project } from "./types";

const P = "/assets/projects";

const bwaShots: [string, string, string][] = [
  ["home-umum", "Halaman utama BWA (edisi umum)", "BWA home screen (general edition)"],
  ["home", "Halaman utama BWA (edisi SMK Telkom Purwokerto)", "BWA home screen (SMK Telkom Purwokerto edition)"],
  ["03-ide", "Tahap ide: arahan dan pilihan yang bisa diklik", "Idea stage: directions and clickable choices"],
  ["04-peta-fitur", "Peta fitur: modul, fitur, dan integrasi", "Feature map: modules, features and integrations"],
  ["05-brief", "Project brief yang dihasilkan", "Generated project brief"],
  ["07-task", "Papan tugas dengan progres dan aktivitas agen", "Task board with progress and agent activity"],
  ["09-prd", "Dokumen PRD", "PRD document"],
  ["10-website", "Pratinjau website hasil agen", "Previewing a website built by an agent"],
  ["12-desain", "BWADesain: kanvas desain dengan bantuan AI", "BWADesain: AI-assisted design canvas"],
  ["14-audit", "Audit proyek", "Project audit"],
];

// Curated from _source/Siperkasa.zip (04 = Expo Go error screen, excluded; near-duplicates dropped).
const siperkasaShots: Media[] = (
  [
    ["06", "Deteksi kecelakaan dengan hitung mundur SOS", "Crash detected, with SOS countdown"],
    ["09", "Layar pembuka SIGAP Guardian Driver", "SIGAP Guardian Driver splash screen"],
    ["05", "Perjalanan aktif: kecepatan, accelerometer, gyroscope", "Active trip: speed, accelerometer, gyroscope"],
    ["14", "Asisten AI SIGAP (Gemini)", "SIGAP AI assistant (Gemini)"],
    ["13", "Riwayat perjalanan dan skor berkendara", "Trip history and riding scores"],
    ["15", "Memilih kendaraan dan posisi perangkat", "Choosing vehicle and device placement"],
    ["03", "Halaman masuk", "Sign-in screen"],
    ["07", "Tanya SIGAP", "Ask SIGAP"],
    ["11", "Speedometer saat berkendara", "Speedometer while riding"],
    ["02", "Dashboard", "Dashboard"],
  ] as const
).map(([n, id, en]) => ({ src: `${P}/siperkasa/${n}.webp`, alt: { id, en }, device: "phone" as const }));

export const projects: Project[] = [
  {
    // facts from github.com/PiwPiyolett/portal-lssm-showcase (screenshots use fictional data)
    slug: "portal-lssm",
    title: "Portal LSSM",
    tagline: {
      id: "Pra-audit ISO/IEC 27001 dengan AI lokal yang wajib menunjukkan buktinya.",
      en: "ISO/IEC 27001 pre-audit with a local AI that must show its evidence.",
    },
    description: [
      {
        id: "AI lokal (Qwen 3 4B via Ollama) membaca dokumen sistem manajemen klien per halaman, menilai 14 butir checklist ISO/IEC 27001, dan wajib menyertakan kutipan kalimat persis beserta nomor halamannya.",
        en: "A local AI (Qwen 3 4B via Ollama) reads a client's management-system documents page by page, rates 14 ISO/IEC 27001 checklist items, and must cite the exact sentence and page for every conclusion.",
      },
      {
        id: "Validator mencocokkan setiap kutipan ke teks asli; auditor tetap memegang keputusan akhir. Berjalan sebagai appliance lokal tanpa internet, tahan prompt injection. 97,4% kutipan lolos verifikasi; 103 test lulus di CI.",
        en: "A validator checks every quote against the source text and the auditor keeps the final say. Runs as an offline on-premise appliance, hardened against prompt injection. 97.4% of quotes pass verification; 103 tests pass in CI.",
      },
    ],
    tags: ["ai", "cyber"],
    stack: ["Node.js", "Express", "Ollama", "Qwen 3 4B", "Nginx", "systemd", "Ed25519"],
    links: [{ kind: "github", label: "Showcase", href: "https://github.com/PiwPiyolett/portal-lssm-showcase" }],
    media: (
      [
        ["a1-pusat-kendali", "Pusat kendali admin", "Admin control centre"],
        ["k2-pra-audit", "Pra-audit mandiri: unggah dokumen ke AI lokal", "Self pre-audit: documents go to the local AI"],
        ["k5-hasil-skor", "Hasil asesmen: skor indikatif dan sebaran status", "Assessment result: indicative score and status spread"],
        ["k6-hasil-bukti", "Alasan AI dengan kutipan bukti dan nomor halaman", "AI reasoning with quoted evidence and page numbers"],
        ["u4-form-keputusan", "Tinjauan auditor: setujui, ubah, atau tolak", "Auditor review: approve, change, or reject"],
        ["u9-ringkasan-tinjauan", "Setelah ditinjau: skor memakai keputusan auditor", "After review: the score uses the auditor's decisions"],
        ["p1-tampilan-suara", "Tampilan & suara untuk pengguna senior", "Display & sound settings for senior users"],
        ["00-login", "Halaman masuk", "Sign-in page"],
      ] as const
    ).map(([f, id, en]) => ({ src: `${P}/portal-lssm/${f}.webp`, alt: { id, en }, device: "desktop" as const })),
    featured: true,
    kind: "project",
    contributions: [
      {
        id: "Integrasi aplikasi: unggah dokumen, antrean asesmen AI lokal, tinjauan auditor, laporan HTML/CSV/JSON",
        en: "App integration: document upload, local-AI assessment queue, auditor review, HTML/CSV/JSON reports",
      },
      {
        id: "Keamanan per pengguna: login, peran, cek kepemilikan data, CSRF, penguncian login",
        en: "Per-user security: sign-in, roles, ownership checks, CSRF, login lockout",
      },
      {
        id: "Deployment appliance (systemd, Nginx, Ollama, firewall) dan migrasi ke PC GPU, termasuk evaluasi ulang model",
        en: "Appliance deployment (systemd, Nginx, Ollama, firewall) and the move to a GPU PC, including re-evaluating the model",
      },
      { id: "Prototipe lisensi bertanda tangan digital (Ed25519)", en: "A digitally signed licence prototype (Ed25519)" },
      { id: "Redesain UI, audit aksesibilitas, dan video demo", en: "UI redesign, accessibility audit, and the demo video" },
    ],
    note: {
      id: "Kode sumber privat milik tim proyek ISO Harness AI (Enklav). Repo berisi etalase: screenshot, video, dan hasil evaluasi.",
      en: "The source code is private to the ISO Harness AI project team (Enklav). The repo is a showcase: screenshots, video and evaluation results.",
    },
  },
  {
    // facts from github.com/PiwPiyolett/CekHalal (screenshots: demo mode, fictional business)
    slug: "cekhalal",
    title: "CekHalal",
    tagline: {
      id: "Pra-asesmen halal: AI memeriksa dokumen, auditor yang memutuskan.",
      en: "Halal pre-assessment: the AI checks the documents, the auditor decides.",
    },
    description: [
      {
        id: "Dibangun untuk LPH YHTB (lembaga pemeriksa halal). Pelaku usaha mengunggah dokumen, AI (Qwen) memeriksanya terhadap persyaratan sertifikasi halal per butir, lengkap dengan temuan, dokumen bukti, dan penanda bahan kritis seperti gelatin atau alkohol.",
        en: "Built for LPH YHTB, a halal inspection body. Businesses upload their documents and an AI (Qwen) checks them item by item against the halal certification requirements, with a finding, the evidence documents, and flags for critical ingredients such as gelatin or alcohol.",
      },
      {
        id: "Auditor memverifikasi setiap butir lalu menerbitkan laporan bernomor yang tidak bisa diubah. Fitur Tanya AI memakai RAG + BM25 atas pustaka referensi, dan rantai provider berpindah otomatis jika model gagal atau jawabannya tidak valid.",
        en: "Auditors verify every item and publish a numbered, immutable report. Ask AI runs RAG + BM25 over the reference library, and the provider chain fails over automatically when a model errors or returns invalid output.",
      },
    ],
    tags: ["ai", "dev"],
    stack: ["Node.js", "Express", "Qwen", "Ollama", "RAG · BM25", "Nginx", "systemd"],
    links: [{ kind: "github", label: "GitHub", href: "https://github.com/PiwPiyolett/CekHalal" }],
    media: (
      [
        ["03-client-ai-result", "Hasil pra-asesmen AI: status, temuan, dan bukti per butir", "AI pre-assessment: status, finding and evidence per item"],
        ["05-auditor-review", "Auditor memverifikasi setiap butir", "The auditor verifies every item"],
        ["06-report", "Laporan pra-asesmen bernomor, siap dicetak ke PDF", "Numbered pre-assessment report, printable to PDF"],
        ["04-auditor-queue", "Antrean pra-asesmen auditor dengan skor AI", "Auditor queue with AI scores"],
        ["02-client-submit", "Klien memilih skema dan mengunggah dokumen", "Client picks a scheme and uploads documents"],
        ["07-admin-references", "Admin mengelola pustaka referensi AI", "Admin manages the AI's reference library"],
        ["01-login", "Halaman masuk", "Sign-in page"],
      ] as const
    ).map(([f, id, en]) => ({ src: `${P}/cekhalal/${f}.webp`, alt: { id, en }, device: "desktop" as const })),
    featured: true,
    kind: "project",
    contributions: [
      {
        id: "AI router: prompt, rantai provider Qwen → Claude/OpenAI dengan fallback, dan validasi setiap respons",
        en: "AI router: prompts, the Qwen → Claude/OpenAI provider chain with fallback, and validation of every response",
      },
      {
        id: "Alur kerja dan UI: peran admin/auditor/klien, pengajuan, tinjauan auditor, laporan bernomor",
        en: "Workflow and UI: admin/auditor/client roles, submissions, auditor review, numbered reports",
      },
      {
        id: "Deployment Ubuntu (systemd + Nginx), server AI tiruan untuk demo offline, dan smoke test end-to-end",
        en: "Ubuntu deployment (systemd + Nginx), a mock AI server for offline demos, and an end-to-end smoke test",
      },
    ],
    note: {
      id: "Screenshot diambil dari mode demo dengan data usaha fiktif. Hasil AI adalah alat bantu auditor, bukan sertifikat halal.",
      en: "Screenshots come from demo mode with a fictional business. The AI output supports auditors; it is not a halal certificate.",
    },
  },
  {
    slug: "bwa",
    title: "Build With Agent (BWA)",
    tagline: {
      id: "Dari satu kalimat ide menjadi PRD dan tugas yang dikerjakan agen AI.",
      en: "From a one-sentence idea to a PRD and tasks that AI agents carry out.",
    },
    description: [
      {
        id: "Aplikasi desktop yang mengubah satu kalimat ide menjadi project brief, topologi fitur, daftar tugas, atau PRD (.md).",
        en: "A desktop app that turns a single sentence into a project brief, feature topology, task list, or PRD (.md).",
      },
      {
        id: "Agen coding (Claude Code, Codex, Cursor) terhubung lewat MCP, mengerjakan tugas di repositori pengguna, dan mencentangnya langsung. Installer Windows, macOS, Linux; CI membangun di ketiganya; lisensi MIT.",
        en: "Coding agents (Claude Code, Codex, Cursor) connect over MCP, work through tasks in the user's repository, and tick them off live. Installers for Windows, macOS and Linux; CI builds on all three; MIT licensed.",
      },
    ],
    tags: ["ai", "dev"],
    stack: ["TypeScript", "Electron", "MCP"],
    links: [
      { kind: "github", label: "GitHub", href: "https://github.com/PiwPiyolett/build-with-agent" },
      { kind: "download", label: "Releases", href: "https://github.com/PiwPiyolett/build-with-agent/releases" },
    ],
    media: bwaShots.map(([f, id, en]) => ({ src: `${P}/bwa/${f}.webp`, alt: { id, en }, device: "desktop" })),
    featured: true,
    kind: "project",
  },
  {
    slug: "siperkasa",
    title: "SIPERKASA",
    tagline: {
      id: "Ekosistem aplikasi keselamatan berkendara untuk siswa, keluarga, dan sekolah.",
      en: "A riding-safety app ecosystem for students, families and schools.",
    },
    description: [
      {
        id: "Tiga aplikasi (siswa, keluarga, sekolah). Aplikasi siswa mendeteksi kecelakaan dari accelerometer dan gyroscope, lalu mengirim SOS WhatsApp otomatis beserta lokasi.",
        en: "Three apps (student, family, school). The student app detects crashes from the accelerometer and gyroscope, then sends an automatic WhatsApp SOS with the location.",
      },
      {
        id: "Pelacakan perjalanan GPS, skor berkendara, dan notifikasi.",
        en: "GPS trip tracking, riding scores, and notifications.",
      },
    ],
    tags: ["ai", "dev"],
    stack: ["Expo", "React Native", "TypeScript", "Firebase", "Gemini"],
    links: [
      { kind: "github", label: "SIGAP Siswa", href: "https://github.com/PiwPiyolett/SIGAP-Siswa" },
      { kind: "github", label: "SIGAP Family", href: "https://github.com/PiwPiyolett/SIGAP-Family" },
      { kind: "github", label: "SIGAP Sekolah", href: "https://github.com/PiwPiyolett/SIGAP-Sekolah" },
    ],
    media: siperkasaShots,
    featured: true,
    kind: "project",
  },
  {
    slug: "icegirl",
    title: "IceGirl",
    tagline: {
      id: "Asisten suara AI dengan avatar Live2D yang berekspresi.",
      en: "An AI voice assistant with an expressive Live2D avatar.",
    },
    description: [
      {
        id: "Mendengarkan, menjawab dengan suara, menyinkronkan bibir avatar Live2D, dan menampilkan ekspresi sesuai emosi jawaban.",
        en: "Listens, answers out loud, lip-syncs a Live2D avatar, and shows expressions that match the emotion of each answer.",
      },
      {
        id: "Dwibahasa (ID/EN); model bisa diganti: Claude, Gemini, atau OpenAI.",
        en: "Bilingual (ID/EN); the model is swappable: Claude, Gemini or OpenAI.",
      },
    ],
    tags: ["ai"],
    stack: ["Node.js", "Express", "Live2D", "Claude API"],
    links: [{ kind: "github", label: "GitHub", href: "https://github.com/PiwPiyolett/3D-Model-AI-Assistant" }],
    media: [
      { src: `${P}/icegirl/shot-2026-09-02-134128.webp`, alt: { id: "Antarmuka IceGirl", en: "IceGirl interface" }, device: "desktop" },
      { src: `${P}/icegirl/01.webp`, alt: { id: "Model Live2D IceGirl", en: "IceGirl Live2D model" } },
    ],
    featured: true,
    kind: "project",
  },
  {
    slug: "autonotes",
    title: "AutoNotes",
    tagline: {
      id: "Aplikasi catatan offline yang memperbaiki salah ketik saat kamu mengetik.",
      en: "An offline notes app that fixes typos as you type.",
    },
    description: [
      {
        id: "Aplikasi catatan desktop offline; mengoreksi salah ketik bahasa Indonesia dan Inggris saat mengetik (model bigram).",
        en: "An offline desktop notes app that corrects Indonesian and English typos while you type (bigram model).",
      },
      {
        id: "Penyimpanan Markdown dengan pencarian teks penuh SQLite; jembatan perintah Rust ⇄ React.",
        en: "Markdown storage with SQLite full-text search; a Rust ⇄ React command bridge.",
      },
    ],
    tags: ["dev"],
    stack: ["Tauri 2", "Rust", "React", "TypeScript", "SQLite FTS5"],
    links: [{ kind: "github", label: "GitHub", href: "https://github.com/PiwPiyolett/AutoNotes" }],
    media: ["140400", "140508", "140524", "140533"].map((s, i) => ({
      src: `${P}/autonotes/shot-2026-09-02-${s}.webp`,
      alt: { id: `Tangkapan layar AutoNotes ${i + 1}`, en: `AutoNotes screenshot ${i + 1}` },
      device: "desktop" as const,
    })),
    featured: true,
    kind: "project",
  },
  {
    slug: "jurnal-trading",
    title: "Jurnal Trading for Scalper",
    tagline: {
      id: "Jurnal harian berbasis web, dirancang khusus untuk trader scalper.",
      en: "A web-based daily journal built specifically for scalp traders.",
    },
    description: [
      {
        id: "Catat banyak posisi dalam satu hari dengan cepat; multi-user dengan autentikasi email dan sinkronisasi cloud lewat Supabase.",
        en: "Log many positions in a day, fast; multi-user with email auth and cloud sync through Supabase.",
      },
      {
        id: "Single page app tanpa framework dan tanpa build step, seluruh aplikasi ± 50 KB, live di Vercel.",
        en: "A framework-free, build-free single page app, about 50 KB in total, live on Vercel.",
      },
    ],
    tags: ["dev"],
    stack: ["JavaScript", "Supabase", "Vercel"],
    links: [
      { kind: "live", label: "Live", href: "https://jurnal-scalper.vercel.app" },
      { kind: "github", label: "GitHub", href: "https://github.com/PiwPiyolett/Jurnal-Trading-For-Scalper" },
    ],
    media: ["140712", "140806"].map((s, i) => ({
      src: `${P}/jurnal/shot-2026-09-02-${s}.webp`,
      alt: { id: `Tangkapan layar Jurnal Trading ${i + 1}`, en: `Trading journal screenshot ${i + 1}` },
      device: "desktop" as const,
    })),
    featured: true,
    kind: "project",
  },
  {
    slug: "vidownab",
    title: "VidownAB",
    tagline: { id: "Pengunduh video YouTube & TikTok.", en: "A YouTube & TikTok video downloader." },
    description: [
      { id: "Aplikasi Windows untuk mengunduh video, dibangun di atas yt-dlp dan FFmpeg.", en: "A Windows app for downloading videos, built on yt-dlp and FFmpeg." },
    ],
    tags: ["dev"],
    stack: ["Python", "yt-dlp", "FFmpeg"],
    links: [{ kind: "github", label: "GitHub", href: "https://github.com/PiwPiyolett/VidownAB" }],
    media: [{ src: `${P}/vidownab/shot-2026-09-02-133030.webp`, alt: { id: "Antarmuka VidownAB", en: "VidownAB interface" }, device: "desktop" }],
    featured: false,
    kind: "project",
  },
  {
    slug: "security-lab",
    title: "Security Lab",
    tagline: {
      id: "Lab keamanan jaringan: monitoring SIEM, router, dan pentest.",
      en: "A network security lab: SIEM monitoring, routing, and pentesting.",
    },
    description: [
      {
        id: "Membangun lab Wazuh (SIEM) untuk memantau dan membaca log keamanan, mengonfigurasi MikroTik, dan bekerja di Linux.",
        en: "Building a Wazuh (SIEM) lab to monitor and read security logs, configuring MikroTik, and working in Linux.",
      },
      {
        id: "Diperkuat bootcamp Cyber Security Penetration Testing (ID-Networkers) dan Cisco Introduction to Cybersecurity.",
        en: "Backed by the Cyber Security Penetration Testing bootcamp (ID-Networkers) and Cisco's Introduction to Cybersecurity.",
      },
    ],
    tags: ["cyber"],
    stack: ["Wazuh", "MikroTik", "Linux", "Pentesting"],
    links: [],
    media: [],
    featured: false,
    kind: "lab",
  },
];
