import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockReducedMotion, renderWithState } from '../../test/utils'
import { SKILL_GROUPS, skillId } from '../../lib/skills'
import { projects } from '../../data/projects'
import { AppStateProvider } from '../../state/AppState'
import { LangToggle } from '../LangToggle'
import { About } from './About'

vi.mock('../../lib/useMediaQuery', async (orig) => ({ ...(await orig<object>()), useIsCompact: vi.fn(() => false) }))
import { useIsCompact } from '../../lib/useMediaQuery'

const title = (id: string) => projects.find((p) => p.id === id)!.titulo.pt

beforeEach(() => {
  localStorage.clear() // a language chosen in one test must not leak into the next
  mockReducedMotion(true)
})

function setup() {
  const onOpenProject = vi.fn()
  const view = renderWithState(<About animated={false} onOpenProject={onOpenProject} />)
  return { onOpenProject, ...view }
}

describe('About words', () => {
  it('splits every text into one box per word, and the accessible names keep their spaces', () => {
    setup()
    const heading = screen.getByRole('heading', { level: 2, name: 'Sobre mim' })
    expect([...heading.querySelectorAll('.w')].map((w) => w.textContent)).toEqual(['Sobre', 'mim'])
    // a multi-word skill is read as one name, not as separate words glued together
    const skill = screen.getByRole('button', { name: 'Prompt engineering' })
    expect(skill.querySelectorAll('.w')).toHaveLength(2)
  })

  it('renders the same words in English after a language change', () => {
    render(
      <AppStateProvider>
        <LangToggle />
        <About animated={false} onOpenProject={() => {}} />
      </AppStateProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: /mudar idioma para inglês/ }))
    expect(screen.getByRole('heading', { level: 2, name: 'About me' }).querySelectorAll('.w')).toHaveLength(2)
  })
})

describe('About skills', () => {
  it('opens "Usado em" with the right projects below the clicked skill', () => {
    setup()
    const btn = screen.getByRole('button', { name: 'Claude Code' })
    expect(btn).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(btn)
    expect(btn).toHaveAttribute('aria-expanded', 'true')
    const panel = document.getElementById(btn.getAttribute('aria-controls')!)!
    expect(panel).toHaveTextContent('Usado em:')
    for (const id of ['orquestrador', 'jarvis', 'chat-amigos']) {
      expect(panel).toContainElement(screen.getByRole('button', { name: title(id) }))
    }
  })

  it('keeps one open at a time', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Claude Code' }))
    fireEvent.click(screen.getByRole('button', { name: 'Prompt engineering' }))
    expect(screen.getByRole('button', { name: 'Claude Code' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getAllByRole('group', { name: 'Usado em' })).toHaveLength(1)
  })

  it('a chip calls onOpenProject with the id and returns focus to the skill', () => {
    const { onOpenProject } = setup()
    const btn = screen.getByRole('button', { name: 'Scrum' })
    fireEvent.click(btn)
    fireEvent.click(screen.getByRole('button', { name: title('ap2') }))
    expect(onOpenProject).toHaveBeenCalledWith('ap2')
    expect(btn).toHaveAttribute('aria-expanded', 'false')
    expect(btn).toHaveFocus()
  })

  it('Esc closes and gives focus back to the skill', () => {
    setup()
    const btn = screen.getByRole('button', { name: 'Scrum' })
    fireEvent.click(btn)
    screen.getByRole('button', { name: title('ap2') }).focus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(btn).toHaveAttribute('aria-expanded', 'false')
    expect(btn).toHaveFocus()
  })

  it('a press outside closes it', () => {
    setup()
    const btn = screen.getByRole('button', { name: 'Scrum' })
    fireEvent.click(btn)
    fireEvent.pointerDown(document.body)
    expect(btn).toHaveAttribute('aria-expanded', 'false')
  })

  it('focusSkill opens that skill and focuses it, and a new request n opens it again', async () => {
    const id = skillId('entrega', 'pytest')
    expect(SKILL_GROUPS.flatMap((g) => g.itens).some((i) => i.id === id)).toBe(true)
    const onOpenProject = vi.fn()
    const { rerender } = renderWithState(<About animated={false} onOpenProject={onOpenProject} focusSkill={{ id, n: 1 }} />)
    const btn = screen.getByRole('button', { name: 'pytest' })
    await waitFor(() => expect(btn).toHaveAttribute('aria-expanded', 'true'))
    await waitFor(() => expect(btn).toHaveFocus())
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(btn).toHaveAttribute('aria-expanded', 'false')
    rerender(
      <AppStateProvider>
        <About animated={false} onOpenProject={onOpenProject} focusSkill={{ id, n: 2 }} />
      </AppStateProvider>,
    )
    await waitFor(() => expect(btn).toHaveAttribute('aria-expanded', 'true'))
  })
})

describe('About on phones (accordion)', () => {
  it('starts with every group closed, opens one on tap and says how many tools it holds', async () => {
    vi.mocked(useIsCompact).mockReturnValue(true)
    renderWithState(<About animated={false} onOpenProject={() => {}} />)
    const first = SKILL_GROUPS[0]
    const toggle = screen.getByRole('button', { name: `${first.grupo.pt}, ${first.itens.length} ferramentas` })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: first.itens[0].pt })).toBeNull() // hidden list: not reachable
    await userEvent.setup().click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: first.itens[0].pt })).toBeInTheDocument()
    vi.mocked(useIsCompact).mockReturnValue(false)
  })

  it('a request from the search opens the closed group of that tool before focusing it', async () => {
    vi.mocked(useIsCompact).mockReturnValue(true)
    const id = skillId('entrega', 'pytest')
    renderWithState(<About animated={false} onOpenProject={() => {}} focusSkill={{ id, n: 1 }} />)
    // two animation frames and a re-render: on a loaded test machine that takes longer than waitFor's default second
    await waitFor(() => expect(screen.getByRole('button', { name: 'pytest' })).toHaveFocus(), { timeout: 4000 })
    vi.mocked(useIsCompact).mockReturnValue(false)
  })
})
