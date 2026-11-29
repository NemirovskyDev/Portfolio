import {
  siArduino, siClaude, siExpress, siFigma, siGit, siGithubactions, siGreensock, siHtml5, siMaplibre, siNextdotjs,
  siNodedotjs, siNotion, siObsidian, siPandas, siPostgresql, siPwa, siPython, siPytest, siReact, siRust, siSocketdotio,
  siSupabase, siTailwindcss, siThreedotjs, siTypescript, siVercel, siVite, siVitest, siWebrtc, siZod, type SimpleIcon,
} from 'simple-icons'
import { skillId } from './skills'

/** What to draw beside a tool: a brand mark (filled, from Simple Icons, CC0) or the group's generic glyph (outlined). */
export type ToolIcon = { kind: 'brand'; title: string; path: string } | { kind: 'glyph'; path: string }

const brand = (i: SimpleIcon): ToolIcon => ({ kind: 'brand', title: i.title, path: i.path })

// [group id, Portuguese name as written in skills.json, mark]. One mark per skill; a skill that names two tools shows the more representative one.
// A name that no longer exists in skills.json is caught by toolIcons.test.ts, so a rename cannot silently drop a logo.
const BRANDS: [string, string, SimpleIcon][] = [
  ['ia', 'Claude Code', siClaude],
  ['ia', 'Memória em notas (Obsidian)', siObsidian],
  ['ia', 'Agentes com ferramentas próprias (Claude Haiku e pi)', siClaude],
  ['front', 'React', siReact],
  ['front', 'TypeScript', siTypescript],
  ['front', 'Next.js', siNextdotjs],
  ['front', 'Vite', siVite],
  ['front', 'Tailwind CSS', siTailwindcss],
  ['front', 'three.js e React Three Fiber', siThreedotjs],
  ['front', 'GSAP', siGreensock],
  ['front', 'HTML, CSS e JavaScript puro', siHtml5],
  ['front', 'PWA', siPwa],
  ['front', 'Figma', siFigma],
  ['front', 'MapLibre GL', siMaplibre],
  ['back', 'Node.js', siNodedotjs],
  ['back', 'Express', siExpress],
  ['back', 'Socket.io', siSocketdotio],
  ['back', 'WebRTC', siWebrtc],
  ['back', 'Python', siPython],
  ['back', 'pandas', siPandas],
  ['back', 'Postgres (Neon)', siPostgresql],
  ['back', 'Rust e Anchor (Solana)', siRust],
  ['back', 'Supabase (Postgres, Auth, Realtime)', siSupabase],
  ['back', 'zod (validação de dados)', siZod],
  ['hardware', 'Arduino (C/C++)', siArduino],
  ['entrega', 'Vitest e Testing Library', siVitest],
  ['entrega', 'pytest', siPytest],
  ['entrega', 'GitHub Actions (CI)', siGithubactions],
  ['entrega', 'GitHub Pages e Vercel', siVercel],
  ['entrega', 'Git e GitHub', siGit],
  ['entrega', 'Notion e Miro', siNotion],
]

/** The marks keyed by skill id. */
export const BRAND_ICONS: ReadonlyMap<string, ToolIcon> = new Map(BRANDS.map(([group, pt, icon]) => [skillId(group, pt), brand(icon)]))

// 24x24 outlines for tools that have no logo (concepts, small open-source libraries): one per group, so a row always has a mark.
export const GROUP_GLYPHS: Readonly<Record<string, string>> = {
  ia: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z',
  front: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
  back: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  hardware: 'M7 7h10v10H7zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4',
  entrega: 'M12 3a9 9 0 100 18 9 9 0 000-18zM8 12.5l3 3 5-6',
}
const FALLBACK_GLYPH = 'M12 4l8 4.5v7L12 20l-8-4.5v-7z' // a plain box, for a group added later without a glyph

/** The mark for one skill: its logo when it has one, otherwise the glyph of its group. */
export function toolIcon(groupId: string, id: string): ToolIcon {
  return BRAND_ICONS.get(id) ?? { kind: 'glyph', path: GROUP_GLYPHS[groupId] ?? FALLBACK_GLYPH }
}
