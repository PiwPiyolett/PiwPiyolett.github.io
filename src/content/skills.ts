import type { SkillGroup } from "./types";

export const skillGroups: SkillGroup[] = [
  {
    id: "ai",
    title: { id: "AI & LLM", en: "AI & LLM" },
    tags: ["ai"],
    skills: ["AI agents", "MCP", "Prompt engineering", "Claude API", "Gemini API", "OpenAI API", "Claude Code", "Codex", "Cursor"],
  },
  {
    id: "cyber",
    title: { id: "Keamanan & Jaringan", en: "Security & Network" },
    tags: ["cyber"],
    skills: ["Cybersecurity fundamentals", "Wazuh (SIEM)", "MikroTik", "Linux", "Penetration testing basics"],
  },
  {
    id: "dev",
    title: { id: "Pengembangan", en: "Development" },
    tags: ["dev"],
    skills: ["TypeScript", "React", "React Native", "Node.js", "Electron", "Tauri", "Firebase", "Supabase", "SQLite", "Git / GitHub"],
  },
  {
    id: "soft",
    title: { id: "Soft Skills", en: "Soft Skills" },
    tags: [],
    skills: ["Leadership & teaching", "Teamwork", "Problem solving", "Learning by building"],
  },
];
