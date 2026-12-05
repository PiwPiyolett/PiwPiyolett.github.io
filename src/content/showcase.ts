import type { L10n, Showcase } from "./types";

/** Built solo (confirmed by the owner) — every project except Portal LSSM and CekHalal, team projects. */
const SOLO: L10n = { id: "Solo developer", en: "Solo developer" };

/**
 * Presentation data for the cinematic project stage, keyed by project slug.
 * Facts come from the CV and the repos' READMEs. `year` is the repo's GitHub year.
 */
export const showcase: Record<string, Showcase> = {
  "portal-lssm": {
    year: "2026",
    role: { id: "Proyek tim · Enklav", en: "Team project · Enklav" },
    platform: { id: "Appliance lokal · Web", en: "On-premise appliance · Web" },
    device: "desktop",
    address: "portal-lssm.local",
    callouts: [
      { id: "Setiap kesimpulan AI + kutipan & nomor halaman", en: "Every AI conclusion cites its quote & page" },
      { id: "97,4% kutipan lolos validator", en: "97.4% of quotes pass the validator" },
      { id: "AI lokal, tanpa internet: Qwen 3 4B", en: "Local AI, no internet: Qwen 3 4B" },
    ],
  },
  cekhalal: {
    year: "2026",
    role: { id: "Proyek tim · Enklav", en: "Team project · Enklav" },
    platform: { id: "Web · Node.js", en: "Web · Node.js" },
    device: "desktop",
    address: "cekhalal.local",
    callouts: [
      { id: "AI menilai, auditor memutuskan", en: "AI assesses, the auditor decides" },
      { id: "Fallback otomatis: Qwen → Claude/OpenAI", en: "Automatic fallback: Qwen → Claude/OpenAI" },
      { id: "Tanya AI: RAG + BM25 dengan sumber", en: "Ask AI: RAG + BM25 with sources" },
    ],
  },
  bwa: {
    year: "2026",
    role: SOLO,
    platform: { id: "Desktop · Windows, macOS, Linux", en: "Desktop · Windows, macOS, Linux" },
    device: "desktop",
    address: "build-with-agent",
    callouts: [
      { id: "Ide → PRD → tugas", en: "Idea → PRD → tasks" },
      { id: "Agen via MCP: Claude Code, Codex, Cursor", en: "Agents via MCP: Claude Code, Codex, Cursor" },
      { id: "CI membangun di 3 OS", en: "CI builds on 3 OSes" },
    ],
  },
  siperkasa: {
    year: "2026",
    role: SOLO,
    platform: { id: "Mobile · Expo (React Native)", en: "Mobile · Expo (React Native)" },
    device: "phone",
    callouts: [
      { id: "Deteksi kecelakaan: accelerometer + gyroscope", en: "Crash detection: accelerometer + gyroscope" },
      { id: "SOS WhatsApp otomatis + lokasi", en: "Automatic WhatsApp SOS + location" },
      { id: "3 aplikasi: siswa · keluarga · sekolah", en: "3 apps: student · family · school" },
    ],
  },
  icegirl: {
    year: "2026",
    role: SOLO,
    platform: { id: "Web · Node.js", en: "Web · Node.js" },
    device: "desktop",
    address: "icegirl.local",
    callouts: [
      { id: "Suara masuk, suara keluar", en: "Voice in, voice out" },
      { id: "Live2D: sinkron bibir + ekspresi emosi", en: "Live2D lip-sync + emotional expressions" },
      { id: "Model bisa diganti: Claude · Gemini · OpenAI", en: "Swappable model: Claude · Gemini · OpenAI" },
    ],
  },
  autonotes: {
    year: "2026",
    role: SOLO,
    platform: { id: "Desktop · Tauri (Rust + React)", en: "Desktop · Tauri (Rust + React)" },
    device: "desktop",
    address: "autonotes",
    callouts: [
      { id: "Koreksi typo saat mengetik (bigram)", en: "Fixes typos as you type (bigram)" },
      { id: "Pencarian teks penuh SQLite FTS5", en: "SQLite FTS5 full-text search" },
      { id: "100% offline", en: "100% offline" },
    ],
  },
  "jurnal-trading": {
    year: "2026",
    role: SOLO,
    platform: { id: "Web · Supabase · Vercel", en: "Web · Supabase · Vercel" },
    device: "desktop",
    address: "jurnal-scalper.vercel.app",
    callouts: [
      { id: "Multi-user + sinkronisasi cloud", en: "Multi-user + cloud sync" },
      { id: "Seluruh aplikasi ± 50 KB", en: "The whole app is ~50 KB" },
      { id: "Live di Vercel", en: "Live on Vercel" },
    ],
  },
  "security-lab": {
    year: "2026",
    role: SOLO,
    platform: { id: "Lab · Jaringan & SIEM", en: "Lab · Network & SIEM" },
    device: "terminal",
    callouts: [
      { id: "Monitoring Wazuh (SIEM)", en: "Wazuh (SIEM) monitoring" },
      { id: "Konfigurasi MikroTik", en: "MikroTik configuration" },
      { id: "Bootcamp penetration testing", en: "Penetration testing bootcamp" },
    ],
    // illustrative lab session (generic commands, no real hosts or data)
    terminal: [
      "$ systemctl status wazuh-manager",
      "● wazuh-manager.service - Wazuh manager",
      "Active: active (running)",
      "$ tail -f /var/ossec/logs/alerts/alerts.log",
      "** Alert: Rule 5710 (level 5) -> 'sshd: Attempt to login using a non-existent user'",
      "** Alert: Rule 5712 (level 10) -> 'sshd: brute force trying to get access to the system'",
      "** Alert: Rule 31101 (level 5) -> 'Web server 400 error code.'",
      "$ /ip firewall filter print count-only",
      "12",
      "$ nmap -sV 10.0.0.0/24 --open",
      "Nmap done: 256 IP addresses (6 hosts up)",
    ],
  },
};
