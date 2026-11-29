import type { Project } from './types'

// The stage holds the projects only: the hero opens the page before it and the contact section closes it after.
export type Chapter = { id: string; kind: 'project'; project: Project }

export const CATEGORY_ORDER: readonly string[] = [
  'IA e Agentes',
  'Sites',
  'Hackathons',
  'Hardware',
  'Universidade',
  'Ferramentas',
]

// Unknown categories sort after every known one; Array.sort is stable, so data order is kept.
const rank = (categoria: string): number => {
  const i = CATEGORY_ORDER.indexOf(categoria)
  return i === -1 ? CATEGORY_ORDER.length : i
}

export function buildChapters(projects: Project[]): Chapter[] {
  return [...projects]
    .sort((a, b) => rank(a.categoria) - rank(b.categoria))
    .map((project): Chapter => ({ id: project.id, kind: 'project', project }))
}

/** Chapter nearest to the continuous progress `f`; NaN and +-Infinity cannot leave the range. */
export function activeIndex(f: number, count: number): number {
  const last = Math.max(count - 1, 0)
  if (Number.isNaN(f)) return 0
  return Math.min(Math.max(Math.round(f), 0), last)
}

/** Under this many pixels from a chapter's rest point the scroll is already there; snapping would only jitter. */
export const SNAP_TOLERANCE_PX = 4

/**
 * Where the scroll should settle so one project sits whole on screen, or null to leave it where it is.
 * `y` is the window's scroll, `top` the stage's page offset and `travel` how far the stage scrolls (its height minus
 * the window). Only strictly inside the stage: at its two ends the visitor is entering or leaving, and must not be
 * pulled back.
 */
export function snapTarget(y: number, top: number, travel: number, count: number): number | null {
  const last = count - 1
  if (last < 1 || travel <= 0 || !Number.isFinite(y) || y <= top || y >= top + travel) return null
  const step = travel / last
  const index = Math.round((y - top) / step)
  const target = top + index * step
  return Math.abs(target - y) <= SNAP_TOLERANCE_PX ? null : target
}
