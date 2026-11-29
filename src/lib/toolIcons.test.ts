import { describe, expect, it } from 'vitest'
import { SKILL_GROUPS } from './skills'
import { BRAND_ICONS, GROUP_GLYPHS, toolIcon } from './toolIcons'

const allSkills = SKILL_GROUPS.flatMap((g) => g.itens.map((it) => ({ group: g.id, id: it.id, pt: it.pt })))

describe('toolIcons', () => {
  it('only maps logos to skills that exist (a rename in skills.json must not drop a logo silently)', () => {
    const known = new Set(allSkills.map((s) => s.id))
    for (const id of BRAND_ICONS.keys()) expect(known.has(id), id).toBe(true)
  })

  it('gives every skill a mark: its logo or the glyph of its group', () => {
    for (const s of allSkills) {
      const icon = toolIcon(s.group, s.id)
      expect(icon.path.length, s.id).toBeGreaterThan(10)
    }
  })

  it('has a glyph for every group, so a tool without a logo still has a mark', () => {
    for (const g of SKILL_GROUPS) expect(GROUP_GLYPHS[g.id], g.id).toBeTruthy()
  })

  it('falls back to a plain glyph for a group it does not know', () => {
    expect(toolIcon('novo', 'novo-x')).toMatchObject({ kind: 'glyph' })
  })

  it('draws a logo (not a glyph) for the tools that have one', () => {
    const react = allSkills.find((s) => s.pt === 'React')!
    expect(toolIcon(react.group, react.id)).toMatchObject({ kind: 'brand', title: 'React' })
  })
})
