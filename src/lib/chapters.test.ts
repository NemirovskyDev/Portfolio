import { describe, it, expect } from 'vitest'
import { projects } from '../test/utils'
import type { Project } from './types'
import { CATEGORY_ORDER, activeIndex, buildChapters, snapTarget, dragTarget } from './chapters'

const ids = (list: ReturnType<typeof buildChapters>) => list.map((c) => c.id)
const make = (id: string, categoria: string): Project => ({ ...projects[0], id, categoria })

describe('buildChapters', () => {
  it('keeps the category order constant', () => {
    expect(CATEGORY_ORDER).toEqual(['IA e Agentes', 'Sites', 'Hackathons', 'Hardware', 'Universidade', 'Ferramentas'])
  })

  it('holds one chapter per project and nothing else (the hero and contact live outside the stage)', () => {
    const list = buildChapters(projects)
    expect(list).toHaveLength(projects.length)
    expect(list.every((c) => c.kind === 'project')).toBe(true)
  })

  it('orders seed projects by category, then by data order', () => {
    const order = ids(buildChapters(projects))
    expect(order).toEqual([
      'orquestrador', 'companion', 'jarvis', 'reveste', 'pkz', 'chat-amigos', 'zenkai', 'festejo',
      'tabbit', 'to-saindo', 'bombas', 'ap2', 'b3', 'tradingbot',
    ])
    expect(order.indexOf('reveste')).toBeLessThan(order.indexOf('tabbit'))
    expect(order.indexOf('pkz')).toBeLessThan(order.indexOf('tabbit'))
  })

  it('puts an unknown category after the known ones, in data order', () => {
    const list = [make('x', 'Mistério'), make('y', 'Ferramentas'), make('z', 'Outro'), make('w', 'Sites')]
    expect(ids(buildChapters(list))).toEqual(['w', 'y', 'x', 'z'])
  })

  it('does not mutate its input', () => {
    const input = [make('a', 'Ferramentas'), make('b', 'Sites')]
    const snapshot = [...input]
    buildChapters(input)
    expect(input).toEqual(snapshot)
  })

  it('handles an empty list', () => {
    expect(buildChapters([])).toEqual([])
  })
})

describe('activeIndex', () => {
  it.each([
    [-3, 0],
    [0, 0],
    [6.4, 6],
    [6.5, 7],
    [99, 11],
    [Infinity, 11],
    [-Infinity, 0],
    [NaN, 0],
  ])('activeIndex(%s, 12) is %i', (f, expected) => {
    expect(activeIndex(f, 12)).toBe(expected)
  })

  it('returns 0 for an empty or single chapter list', () => {
    expect(activeIndex(5, 0)).toBe(0)
    expect(activeIndex(5, 1)).toBe(0)
  })
})

describe('snapTarget', () => {
  // stage at 1000, 4 chapters over 3000 px of travel: rest points at 1000, 2000, 3000, 4000
  it('settles on the nearest chapter', () => {
    expect(snapTarget(1400, 1000, 3000, 4)).toBe(1000)
    expect(snapTarget(1600, 1000, 3000, 4)).toBe(2000)
    expect(snapTarget(3700, 1000, 3000, 4)).toBe(4000)
  })
  it('leaves the scroll alone at and beyond the two ends, so the visitor can enter and leave the stage', () => {
    expect(snapTarget(1000, 1000, 3000, 4)).toBeNull()
    expect(snapTarget(900, 1000, 3000, 4)).toBeNull()
    expect(snapTarget(4000, 1000, 3000, 4)).toBeNull()
    expect(snapTarget(4500, 1000, 3000, 4)).toBeNull()
  })
  it('does nothing when already at a rest point, or with nothing to travel between', () => {
    expect(snapTarget(2003, 1000, 3000, 4)).toBeNull()
    expect(snapTarget(1500, 1000, 3000, 1)).toBeNull()
    expect(snapTarget(1500, 1000, 0, 4)).toBeNull()
    expect(snapTarget(Number.NaN, 1000, 3000, 4)).toBeNull()
  })
})

describe('dragTarget', () => {
  it('a slow drag lands on the nearest project to where the finger let go', () => {
    expect(dragTarget(2, 0.4, 0.1, 13)).toBe(2)
    expect(dragTarget(2, 0.6, 0.1, 13)).toBe(3)
    expect(dragTarget(2, -1.7, 0.1, 13)).toBe(0)
  })
  it('a quick flick moves one project in its direction, even when short', () => {
    expect(dragTarget(2, 0.1, 0.8, 13)).toBe(3)
    expect(dragTarget(2, -0.1, 0.8, 13)).toBe(1)
  })
  it('never leaves the first and last projects, and survives bad numbers', () => {
    expect(dragTarget(12, 0.2, 0.9, 13)).toBe(12)
    expect(dragTarget(0, -0.2, 0.9, 13)).toBe(0)
    expect(dragTarget(Number.NaN, 1, 0, 13)).toBe(0)
    expect(dragTarget(3, Number.NaN, 0, 13)).toBe(3)
  })
})
