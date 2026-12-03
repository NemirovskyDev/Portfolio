import { describe, expect, it, vi, beforeEach } from 'vitest'
import { screen, fireEvent, within } from '@testing-library/react'
import { createProgress } from '../../lib/progress'
import { ChapterText } from './ChapterText'
import type { Chapter } from '../../lib/chapters'
import { projects, renderWithState, mockReducedMotion } from '../../test/utils'

const project = projects[0]
const projectChapter: Chapter = { id: project.id, kind: 'project', project }

beforeEach(() => mockReducedMotion(false))

describe('ChapterText', () => {
  it('renders a project chapter with h2, summary, meta, its facts in place of the tags and the details button', () => {
    const onOpen = vi.fn()
    renderWithState(
      <ChapterText chapter={projectChapter} index={1} progress={createProgress(1)} active onOpen={onOpen} />,
    )
    expect(screen.getByRole('heading', { level: 2, name: project.titulo.pt })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull()
    expect(screen.getByText(project.resumo.pt)).toBeInTheDocument()
    const facts = screen.getByRole('list', { name: 'Em números' })
    expect(within(facts).getAllByRole('listitem').map((li) => li.textContent)).toEqual(project.numeros!.map((n) => n.pt))
    expect(screen.queryByText(project.stack[0])).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /ver detalhes/i }))
    expect(onOpen).toHaveBeenCalledWith(project.id)
  })

  it('falls back to up to 4 stack tags when a project has no facts', () => {
    const plain = { ...project, numeros: undefined }
    renderWithState(<ChapterText chapter={{ ...projectChapter, project: plain }} index={1} progress={createProgress(1)} active onOpen={() => {}} />)
    expect(screen.queryByRole('list', { name: 'Em números' })).toBeNull()
    expect(screen.getAllByRole('listitem').length).toBe(Math.min(4, project.stack.length))
  })

  it('hides inactive chapters from keyboard and screen readers', () => {
    renderWithState(
      <ChapterText chapter={projectChapter} index={1} progress={createProgress(5)} active={false} onOpen={() => {}} />,
    )
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.getByText(project.resumo.pt)).not.toBeVisible()
  })

  it('drives the title with clip-path and transform from progress when motion is allowed', () => {
    renderWithState(
      <ChapterText chapter={projectChapter} index={3} progress={createProgress(2.7)} active onOpen={() => {}} />,
    )
    const h = screen.getByRole('heading', { level: 2 })
    expect(h.innerHTML).toMatch(/clip-path/)
    expect(h.innerHTML).toMatch(/transform/)
  })

  it('sets no inline transform, opacity or clip-path with reduced motion', () => {
    mockReducedMotion(true)
    const { container } = renderWithState(
      <ChapterText chapter={projectChapter} index={3} progress={createProgress(2.7)} active onOpen={() => {}} />,
    )
    const styled = [...container.querySelectorAll<HTMLElement>('[style]')]
    for (const el of styled) {
      expect(el.style.transform).toBe('')
      expect(el.style.opacity).toBe('')
      expect(el.style.clipPath).toBe('')
    }
  })
})
