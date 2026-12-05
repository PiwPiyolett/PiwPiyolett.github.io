# Rencana Website Portofolio: Ariqo Banyusila Abrar

> Status: **M1–M6 selesai** (2 Des 2026). **Live** sejak 5 Des 2026 di https://piwpiyolett.github.io (GitHub Pages, lihat §12).
> Dibuat: 2 Desember 2026, hasil 5 ronde wawancara.

---

## 1. Ringkasan

| Aspek | Keputusan |
|---|---|
| Pemilik | Ariqo Banyusila Abrar, pelajar SMK Telkom Purwokerto (TJKT, fokus Cyber Security), calon AI Engineer |
| Tujuan | Personal branding |
| Konsep | **Neural Core**: situs terasa seperti masuk ke dalam "otak AI" yang hidup |
| Identitas | **AI dan Cyber Security setara**, tidak ada narasi "perjalanan dari A ke B" |
| Format | Satu halaman, scroll panjang, efek **berbeda dan unik di tiap bagian** |
| Bahasa | ID / EN, otomatis mengikuti browser, bisa diganti manual (diingat) |
| Hosting | **GitHub Pages** (gratis), situs statis di https://piwpiyolett.github.io *(5 Des 2026, menggantikan rencana Vercel)* |

---

## 2. Identitas Visual

### Warna
- **Latar** *(diubah 5 Des 2026)*: **langit malam biru pekat** yang menjadi perjalanan turun saat scroll. `SkyCanvas` adalah satu fragment shader WebGL2 layar penuh, terpisah dari canvas R3F, di belakang semua konten. Story `depth` 0..3 dipetakan dari scroll:
  - **0 (Hero → About)**: luar angkasa, banyak bintang dengan 3 lapisan parallax yang berkelip, nebula tipis bernuansa hue aksen.
  - **1 (Projects)**: masuk lapisan awan fbm.
  - **2 (Skills → Journey)**: langit malam, awan turun ke bawah.
  - **3 (Awards → Contact)**: bulan terbit di kanan. Horizon laut muncul tepat di bawah tautan Contact.
  - **Laut realistis** (5 Des 2026, menggantikan ombak titik): ombak di ruang dunia dengan dispersi air dalam dan kamera setinggi 3 m. Air memantulkan seluruh langit (bulan, bintang, awan, bintang jatuh) lewat sinar pantul yang diproyeksikan kembali ke `skyAt()`, ditambah Fresnel dan kilau jalur bulan. Kursor meninggalkan riak, dan klik di air membuat cincin cipratan (bukan bintang jatuh).
  - **Kehidupan laut** (5 Des 2026): paus dan ikan sesekali melompat dari laut, digambar di shader yang sama (tanpa model 3D).
    - Empat jenis: paus bungkuk melompat (breach) di jalur bulan, kawanan 3–4 lumba-lumba, 3–5 ikan terbang meluncur rendah, dan paus di kejauhan yang menyembur napas lalu mengangkat ekor untuk menyelam.
    - Gaya "campuran": badan berupa siluet gelap bertepi cahaya bulan (melingkar penuh bila tepat di depan bulan), ikan terbang keperakan. Cipratan dan tetesan menyala dengan warna aksen (ikut roda hue). Ada kabut semburan, buih di air, riak, dan pantulan di laut.
    - Jadwal (diperbarui 6 Des 2026): lompatan pertama 2–4 detik setelah laut terlihat (selalu breach), lalu tiap 5–10 detik. Jenis yang sama tidak pernah muncul dua kali berturut-turut, dan dua paus juga tidak (agar tidak berebut jalur bulan).
    - Ukuran (diperbarui 6 Des 2026, ±2× dari versi pertama): paus dan lumba-lumba didekatkan setengah jarak (breach 30–48 m, semburan 40–65 m, lumba-lumba 9–16 m), sedangkan ikan terbang badannya yang diperbesar 2× pada jarak yang sama (didekatkan, ia akan melesat menyeberangi layar dalam sekejap tepat di atas footer). Di layar 1280×720: paus ±270–330 px, lumba-lumba ±115–230 px, ikan terbang ±40–50 px. Di layar sempit ukurannya dibatasi (paus ≤60% lebar layar, lumba-lumba ≤35%) dan paus selalu utuh di dalam layar. Lumba-lumba dan ikan terbang kini di tengah layar (di bawah horizon tidak ada teks).
    - Cara kerja: JS (`SkyCanvas`) menentukan posisi awal (meter di atas laut), kecepatan, dan cipratan. Shader menggerakkan dan menggambarnya; tiap hewan berdiri di bidang tegak pada jarak Z dan diuji dari mata (langsung) maupun dari titik air (pantulan).
    - Performa: JS hanya mengirim slot yang sedang hidup plus pita kolom layar yang bisa terkena, sehingga di luar lompatan biayanya nol. Slot (16 hewan, 32 cipratan) diisi ke yang kosong dulu, jadi kejadian yang tumpang tindih tidak saling memotong; cipratan kecil melepas slotnya begitu buihnya hilang. Tambahan biaya GPU saat ada hewan: median ~0,2 ms, terburuk ~1,4 ms per frame (kawanan lumba-lumba + banyak cipratan; diukur 6 Des 2026 di GPU laptop ini, 1280×720).
  - Bintang jatuh muncul acak (lebih sering di luar angkasa) dan saat klik di area kosong. Klik pada tombol, link, seleksi teks, atau drag tidak memicunya.
  - Parallax mengikuti kursor (mouse saja).
  - Reduced motion: langit statis, tanpa meteor, tanpa hewan laut.
  - Tanpa WebGL2: fallback gradien dengan bintang CSS.
  - `lib/sky.ts` berisi posisi bulan per depth. Horizon adalah tepi atas blok `Horizon` (`[data-sea-anchor]`).
- **Aksen default**: merah crimson **`#E0112B`** (hue ≈ 353°).
- **Roda hue**: pengunjung bisa memutar warna aksen. Semua elemen milik situs (partikel, glow, teks aksen, garis) ikut berubah secara real-time. Pilihan disimpan di `localStorage`.
  - Tombol bulat mengambang di pojok kanan bawah.
  - Cincin hue interaktif di hero sebagai kejutan pertama.
- **Pengecualian**: logo Enklav tetap berwarna aslinya (putih + oranye), tidak ikut hue.

### Tipografi
- Judul: **Space Grotesk** atau **Unbounded** (tebal, geometris).
- Teks kode, label, angka: **JetBrains Mono**.

### Motif berulang
Titik + garis sinyal (neuron), karakter angka/biner, denyut cahaya. Ini benang merah yang menyatukan efek-efek yang berbeda.

### Animasi masuk diputar ulang *(5 Des 2026)*
Setiap animasi masuk diputar **setiap kali** elemennya didatangi, baik saat scroll turun maupun naik. Yang termasuk: reveal `[data-animate]`, decrypt `ScrambleText`, angka `CountUp`, podium `HallOfFame`, deck sertifikat, partikel judul Contact, dan bloom konstelasi Skills.
- Elemen di-reset hanya saat sudah **benar-benar di luar layar** (hook `lib/useReplayInView.ts`), jadi konten tidak pernah terlihat menghilang.
- Arah masuk mengikuti arah scroll: elemen yang keluar lewat atas akan turun dari atas saat didatangi lagi (`data-from="above"`). Partikel judul Contact juga jatuh dari atas.
- Reduced motion: semuanya tampil statis seperti biasa.

---

## 3. Stack Teknologi

| Teknologi | Alasan |
|---|---|
| **Next.js** (React, TypeScript) | Dibangun sebagai static export (`output: "export"`) untuk GitHub Pages. Konsekuensinya tidak ada API route atau server, jadi chatbot nanti butuh backend terpisah |
| **React Three Fiber + Three.js** | 3D dan sistem partikel di dalam React |
| **Custom GLSL shaders** | Partikel ribuan titik, distorsi "cairan", efek holografik |
| **GSAP + ScrollTrigger** | Animasi yang dikendalikan scroll (pin, scrub, timeline) |
| **Lenis** | Smooth scroll |
| **Howler.js** (atau Web Audio) | Efek suara, mati secara default |
| **Tailwind CSS** | Styling cepat dengan CSS variable `--hue` |

Arsitektur penting: **satu `<canvas>` WebGL untuk seluruh halaman**. Scene 3D berganti mengikuti posisi scroll, sehingga browser tidak menyalakan banyak konteks 3D sekaligus. Satu-satunya pengecualian adalah `SkyCanvas` (latar langit): konteks WebGL2 kedua yang ringan, hanya satu segitiga layar penuh tanpa tekstur. Dibuat terpisah agar latar tetap tergambar di setiap scroll, sedangkan render canvas R3F hanya jalan saat ada anchor yang terlihat.

---

## 4. Struktur Halaman & Efek per Bagian

### 0. Intro *(diganti 5 Des 2026: versi kata-kata yang lebih sederhana)*
Layar hitam → "Build." → "Everything." → "You Want." (ditahan lebih lama) → "Welcome". Tiap kata jatuh masuk dari atas dan keluar ke bawah sambil memudar; titiknya berwarna aksen. Lalu satu tebasan horizontal memotong "Welcome", dan layar terbelah atas-bawah memperlihatkan situs. Total ±4 detik, Canvas 2D (`intro/introScene.ts`). Bisa dilewati (tombol / Esc / Enter / Spasi); pengunjung *reduced motion* tidak melihat intro.

### 1. Hero *(diubah 2 Des 2026: ombak titik, wajah pindah ke About; 5 Des 2026: ombak pindah ke paling bawah)*
- Latar hero kini **luar angkasa** (lihat Identitas Visual → Latar).
- Ombak titik sudah dihapus (5 Des 2026). Penutup halaman kini **laut realistis** di blok `Horizon` setelah Contact, digambar oleh `SkyCanvas` (lihat Identitas Visual → Latar).
- Tata letak terpusat: eyebrow, nama besar dengan titik aksen, kalimat, 2 tombol pil; statistik (proyek, sertifikat, penghargaan) kiri bawah; sekolah & lokasi kanan bawah.
- **Wajah ASCII** (Foto 1 → partikel angka) kini ada di **About**: partikel berkumpul membentuk wajah saat About di-scroll masuk, kursor menyebarkan angka, dan pecah lagi setelah dilewati.
- Nama lengkap: **ARIQO BANYUSILA ABRAR**
- Kalimat utama: sudah final (opsi 1) di `i18n/id.json` & `i18n/en.json`.
- Sub: *AI Engineer · Cyber Security · SMK Telkom Purwokerto*
- Cincin hue di sekitar/di dekat wajah.
- Saat scroll: wajah pecah kembali menjadi jaringan, kamera masuk ke dalamnya.

### 2. About: *Dual Core*
- Teks bio muncul dengan efek **decrypt** (huruf acak lalu terbaca).
- Dua **orb bercahaya** WebGL sama besar, berdampingan: **AI Core** (serabut energi bergerak) dan **Cyber Core** (kisi heksagon + pita scan), dihubungkan jembatan sinyal.
- Hover salah satu core → skill, proyek, dan sertifikat dengan tag itu ikut menyala.
- Keduanya tetap terpisah dan setara (tidak menyatu).

### 3. Projects
- Kamera terbang masuk ke jaringan; scroll horizontal ter-*pin*.
- Tiap proyek = neuron yang menyala; warna titiknya mengikuti tag (AI / Cyber / Dev).
- Screenshot terdistorsi seperti "cairan" saat di-hover.
- Klik → **overlay** detail (deskripsi, tech stack, galeri, link GitHub), tanpa meninggalkan scene 3D.

| # | Proyek | Tag | Media |
|---|---|---|---|
| 1 | **Build With Agent (BWA)**: TypeScript, Electron, MCP | AI, Dev | 7+ screenshot dari repo |
| 2 | **SIPERKASA / SIGAP** (Siswa, Family, Sekolah): Expo, React Native, Firebase, Gemini | AI, Dev | 15 screenshot (`Siperkasa.zip`), dalam bingkai HP 3D |
| 3 | **IceGirl** AI voice assistant: Node.js, Live2D, Claude API | AI | 1 screenshot + model Live2D |
| 4 | **AutoNotes**: Tauri 2, Rust, React, SQLite FTS5 | Dev | 4 screenshot |
| 5 | **Security Lab** (kartu kecil, tanpa screenshot): Wazuh SIEM lab, MikroTik, bootcamp pentest | Cyber | ikon / animasi sederhana |
| - | *Lainnya (kecil)*: **VidownAB** (Python, yt-dlp), **Jurnal Trading for Scalper** (Supabase, live di Vercel) | Dev | 1 + 2 screenshot |

Tidak ditampilkan: `PAS-Project-2026` (dilewati), `hub` (fork privat), repo profil.

### 4. Skills: *Icon Rows* *(diganti 5 Des 2026, sebelumnya Constellation 3D lalu Star Chart)*
Satu baris per grup: nama grup di kiri, garis pemisah vertikal, lalu semua skill sebagai ikon dengan
namanya di bawah. Semua terlihat tanpa klik. Ikon merek dari Simple Icons (CC0) dengan warna asli;
warna yang kontrasnya < 3:1 di langit gelap otomatis putih. OpenAI = path Simple Icons lama (≤ v11),
Wazuh = glyph "W" + titik biru dari SVG resmi wazuh.com, skill non-produk = ikon Lucide. Gerak: garis
pemisah tergambar, ikon naik dari blur berurutan (diulang tiap kali dicapai), kilau menyapu ikon
berkala, hover mengangkat ikon dan menyalakan warna mereknya. Reduced motion: semua tampil diam.
Kode: `SkillRows.tsx`, `content/skillIcons.tsx`. Dikelompokkan:
- **AI & LLM**: AI agent, MCP, prompt engineering, Claude / Gemini / OpenAI API, Claude Code / Codex / Cursor
- **Development**: TypeScript, React / React Native, Node.js, Electron, Tauri, Firebase, Supabase, SQLite, Git
- **Security & Network**: cybersecurity, MikroTik, Linux, Wazuh (SIEM), dasar penetration testing
- **Soft skills**: kepemimpinan & mengajar, teamwork, problem solving, learning by building

### 5. Journey: *Axon Timeline*
Denyut cahaya berjalan di sepanjang garis "akson" mengikuti scroll dan menyalakan tiap peristiwa:
- 2020–2024: Program Intensif SMP Masyithoh Kroya (Boarding), angkatan pertama kelas Tahfidz
- 2022–2023: Ketua Ekstrakurikuler Multimedia
- 2024–sekarang: SMK Telkom Purwokerto, TJKT fokus Cyber Security
- Nov 2026–sekarang: **Co-Founder (AI & Software), Enklav Cybernetics**, dengan logo + link ke `enklav-cybernetics.com`
- Des 2026–Apr 2027: **AI Software Engineer Intern, PT Matoaka Inti Teknologi** (IoT, Malang), dengan logo + link ke `matoaka.tech`

### 6. Awards & Certificates: *Holo Cards*
Tumpukan **kartu flip 3D** dengan filter kategori. Penghargaan mendapat sorotan + kilau holografik.

**Penghargaan**
- Juara 2, Creathon CBP Rupiah 2026 (Bank Indonesia)
- Juara Harapan 1, Grand Final Lomba Festival Karya Creathon (Bank Indonesia)
- Juara 1 (Banyumas), Seleksi Pelajar Pelopor Keselamatan Lalu Lintas (Dinas Perhubungan), **teks saja** karena tidak ada sertifikatnya
- Peserta tingkat Provinsi Jawa Tengah 2026, Pelajar Pelopor Keselamatan LLAJ (Dishub Jateng)

**AI**
- AI Ignition Training (KUMPUL × Google.org), sisi belakang kartu: daftar modul
- AI Ready ASEAN (ASEAN Foundation), sisi belakang kartu: daftar modul
- Level Up Your Team Performance with AI (Telkom Certifia)
- Preparation Course for Azure AI Fundamentals

**Cyber Security**
- Bootcamp Cyber Security Penetration Testing (ID-Networkers)
- Introduction to Cybersecurity (Cisco Networking Academy)
- Sharing Session: How Hackers Bypass Windows
- Webinar: How Hackers "Vibe Pentesting" Using AI

**Fondasi**
- Python Essentials 1 (Cisco × Digitalent Kominfo)
- Linux Fundamental

### 7. Contact
- Teks besar "magnetik" yang mengikuti kursor; partikel berkumpul membentuk pesan penutup.
- Ditampilkan: **email**, **LinkedIn**, **GitHub**, tombol **download CV**.
- **Tidak** ditampilkan: nomor HP.

### Global
Kursor kustom · smooth scroll · transisi *glitch* tipis antar bagian · tombol bahasa ID/EN · roda hue mengambang · tombol suara 🔊 (default mati; hover, klik, dengung jaringan).

---

## 5. Pengelolaan Konten

Semua isi dipisah dari kode animasi, di folder `content/`:
- `projects.ts`, `skills.ts`, `journey.ts`, `certificates.ts`: data + **tag** (`ai`, `cyber`, `dev`)
- `i18n/id.json`, `i18n/en.json`: semua teks dua bahasa

Menambah proyek atau sertifikat cukup dengan menambah satu entri data; efek 3D otomatis mengikutinya.

---

## 6. Performa & Aksesibilitas
- **Adaptif**: jumlah partikel dan kualitas efek turun otomatis di HP/perangkat lemah (deteksi GPU + FPS).
- **`prefers-reduced-motion`**: versi tenang dengan animasi minimal, konten tetap utuh.
- Gambar dikompres ke **WebP**, dimuat malas (*lazy load*).
- Konten teks tetap ada di HTML (bukan hanya di canvas), sehingga terbaca mesin pencari dan screen reader.

---

## 7. Aset & Pemrosesan

| Aset | Sumber | Pemrosesan |
|---|---|---|
| Foto wajah | `Foto 1.jpeg` | Hapus latar bunga dengan tool penghapus latar berbasis AI (diunduh, sudah diizinkan) → peta kecerahan untuk partikel ASCII |
| Sertifikat | `Sertifikat.pdf` (15 halaman) | Ekstrak tiap halaman → WebP |
| SIPERKASA | `Siperkasa.zip` (15 gambar) | Ekstrak → WebP |
| Screenshot proyek lain | Repo GitHub `PiwPiyolett/*` | Unduh dari repo → WebP |
| Logo Enklav | `Logo Enklav.jpg` | Dipakai di atas latar hitam (idealnya nanti ada versi SVG/PNG transparan) |
| CV | `CV-Ariqo-...-ID.pdf` | Untuk tombol download |

---

## 8. Ditunda (bukan bagian versi pertama)
- Chatbot "Tanya AI-nya Ariqo"
- Terminal easter egg
- Domain sendiri (situs sudah live di GitHub Pages, lihat §12)
- Blog

---

## 9. Tahapan Pengerjaan

| Tahap | Isi | Hasil yang bisa dilihat |
|---|---|---|
| **M1. Fondasi** | Setup Next.js, design token, sistem hue, i18n, file konten, olah aset | Halaman kosong berwarna, roda hue berfungsi, bahasa bisa diganti |
| **M2. Layout statis** | Semua bagian tanpa 3D, responsif | Semua isi terbaca di desktop & HP |
| **M3. Mesin partikel** | Intro → hero wajah ASCII | "Wow moment" pertama |
| **M4. Efek per bagian** | Dual Core, Projects, Constellation, Axon, Holo Cards, Contact | Pengalaman penuh |
| **M5. Polish** | Suara, transisi, mode adaptif, reduced motion | Halus di berbagai perangkat |
| **M6. Uji lokal** | Cek di browser (desktop + ukuran HP), perbaikan | Live di GitHub Pages (5 Des 2026) |

Setiap akhir tahap, hasilnya ditunjukkan dulu untuk kamu periksa sebelum lanjut.

---

## 10. Keputusan Terakhir (2 Des 2026)
1. **About**: Dual Core saja, tanpa fusi.
2. **Kalimat hero**: teks dummy dulu.
3. **Latar Foto 1**: dihapus dengan tool AI yang diunduh.

## 11. Masih Terbuka
- Teks final kalimat hero.
- (Opsional) Logo Enklav versi SVG/PNG transparan.

---

## 12. Deploy *(5 Des 2026)*

| Aspek | Keputusan |
|---|---|
| Alamat | https://piwpiyolett.github.io |
| Repo | `PiwPiyolett/PiwPiyolett.github.io`, **publik** (syarat GitHub Pages gratis). Tidak ada nomor HP, PDF, atau isi `_source/` dan `_work/` di git. |
| Build | `next.config.ts`: `output: "export"` + `images.unoptimized`, hasilnya folder `out/`. |
| Deploy | `.github/workflows/deploy.yml`: setiap push ke `main` menjalankan `npm ci`, `typecheck`, `build`, lalu menerbitkan `out/`. Kalau typecheck gagal, versi lama tetap tayang. |

Cara update: commit lalu `git push`. Situs berubah sekitar 1 sampai 2 menit kemudian (progres di tab *Actions*).

**Batasan yang perlu diingat**
- Nama repo `<username>.github.io` membuat situs tampil di root domain, jadi path `/assets/...` di `content/*.ts` tetap jalan tanpa `basePath`. Kalau pindah ke repo dengan nama lain, path itu harus diberi awalan.
- GitHub Pages tidak bisa mengatur HTTP header sendiri. Security header (CSP dan lainnya) hanya bisa lewat `<meta>`. HSTS sudah otomatis dari GitHub.
- Tidak ada server: API route, `next/image` optimizer, dan rendering per request tidak tersedia.

**Favicon & preview link**
- `src/app/icon.svg`, `favicon.ico`, `apple-icon.png`, `opengraph-image.jpg` (+ `.alt.txt`) dibuat oleh `scripts/make_meta_images.py`, dijalankan setelah `npm run build` karena membaca font dari `.next/static/media`. Next menulis tag `<head>` sendiri berdasarkan nama file.
- Favicon: huruf "A" putih + titik crimson `#E0112B` di atas hitam, meniru logo "ARIQO." di navbar.
- Preview link 1200×630: langit malam, nama (Unbounded Bold), tagline, URL, dan wajah ASCII dari angka (algoritma sama dengan `faceSampler.ts`). Foto asli sengaja tidak dipakai.
- `layout.tsx` berisi `metadataBase`, `canonical`, Open Graph (`en_US` + alternatif `id_ID`), dan kartu Twitter `summary_large_image`.
- **WhatsApp mengabaikan gambar preview di atas ±300 KB**, jadi gambarnya JPEG (±130 KB), bukan PNG (317 KB). WhatsApp juga menyimpan preview yang gagal di cache per link: tunggu kartu preview muncul di kolom ketik sebelum mengirim, dan untuk mengetes ulang pakai link baru seperti `?v=5`.
