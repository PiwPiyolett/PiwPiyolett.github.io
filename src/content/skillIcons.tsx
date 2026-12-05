import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Bot, Crosshair, Hammer, MessageSquareCode, Presentation, Puzzle, ShieldCheck, Users } from "lucide-react";
import {
  siClaude,
  siClaudecode,
  siCursor,
  siElectron,
  siFirebase,
  siGit,
  siGithub,
  siGooglegemini,
  siLinux,
  siMikrotik,
  siModelcontextprotocol,
  siNodedotjs,
  siReact,
  siSqlite,
  siSupabase,
  siTauri,
  siTypescript,
} from "simple-icons";

/*
 * One (or two) icons per skill.
 * - Brand logos come from Simple Icons (CC0), in the brand's own colour.
 * - OpenAI is no longer in Simple Icons; its mark below is the path Simple Icons shipped (≤ v11).
 * - Wazuh has no square mark, only the "wazuh." wordmark: its "W" glyph and blue dot are taken
 *   from the official SVG in the header of wazuh.com.
 * - Skills that are not a product get a generic Lucide icon.
 */

export type SkillIcon =
  | { kind: "brand"; title: string; path: string; color: string; viewBox?: string }
  | { kind: "custom"; title: string; color: string; svg: ReactNode; viewBox: string }
  | { kind: "generic"; Icon: LucideIcon };

/** Relative luminance (WCAG) of a "#rrggbb" / "rrggbb" colour. */
function luminance(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** The night sky behind the section is about this bright (≈ #14182a). */
const BG_LUMINANCE = 0.012;

/**
 * The brand colour when it reads on the night sky (contrast ≥ 3:1, the WCAG minimum for
 * graphics); otherwise white, which is what dark brands use on dark backgrounds anyway.
 */
export function readable(hex: string) {
  const contrast = (luminance(hex) + 0.05) / (BG_LUMINANCE + 0.05);
  return contrast >= 3 ? `#${hex.replace("#", "")}` : "#ffffff";
}

const brand = (i: { title: string; path: string; hex: string }): SkillIcon => ({
  kind: "brand",
  title: i.title,
  path: i.path,
  color: readable(i.hex),
});

const OPENAI: SkillIcon = {
  kind: "brand",
  title: "OpenAI",
  color: readable("000000"),
  path: "M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z",
};

const WAZUH: SkillIcon = {
  kind: "custom",
  title: "Wazuh",
  color: "#3585F9",
  // the W spans x −242…242, y −174…174 in the wordmark's own units; the dot sits on its baseline
  viewBox: "-250 -300 640 600",
  svg: (
    <>
      <polygon
        fill="#ffffff"
        points="102.79,64.95 29.21,-174.21 -28.88,-174.21 -102.48,64.95 -175.41,-174.37 -242.23,-174.37 -135.72,174.37 -81.5,174.37 0.17,-78.03 81.5,174.37 135.72,174.37 242.23,-174.21 175.74,-174.21"
      />
      <circle fill="#3585F9" cx="325" cy="119" r="55" />
    </>
  ),
};

export const SKILL_ICONS: Record<string, SkillIcon[]> = {
  // AI & LLM
  "AI agents": [{ kind: "generic", Icon: Bot }],
  MCP: [brand(siModelcontextprotocol)],
  "Prompt engineering": [{ kind: "generic", Icon: MessageSquareCode }],
  "Claude API": [brand(siClaude)],
  "Gemini API": [brand(siGooglegemini)],
  "OpenAI API": [OPENAI],
  "Claude Code": [brand(siClaudecode)],
  Codex: [OPENAI],
  Cursor: [brand(siCursor)],
  // Security & Network
  "Cybersecurity fundamentals": [{ kind: "generic", Icon: ShieldCheck }],
  "Wazuh (SIEM)": [WAZUH],
  MikroTik: [brand(siMikrotik)],
  Linux: [brand(siLinux)],
  "Penetration testing basics": [{ kind: "generic", Icon: Crosshair }],
  // Development
  TypeScript: [brand(siTypescript)],
  React: [brand(siReact)],
  "React Native": [brand(siReact)],
  "Node.js": [brand(siNodedotjs)],
  Electron: [brand(siElectron)],
  Tauri: [brand(siTauri)],
  Firebase: [brand(siFirebase)],
  Supabase: [brand(siSupabase)],
  SQLite: [brand(siSqlite)],
  "Git / GitHub": [brand(siGit), brand(siGithub)],
  // Soft skills
  "Leadership & teaching": [{ kind: "generic", Icon: Presentation }],
  Teamwork: [{ kind: "generic", Icon: Users }],
  "Problem solving": [{ kind: "generic", Icon: Puzzle }],
  "Learning by building": [{ kind: "generic", Icon: Hammer }],
};
