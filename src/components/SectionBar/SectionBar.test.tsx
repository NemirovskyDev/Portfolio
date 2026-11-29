import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithState } from '../../test/utils'
import { SectionBar } from './SectionBar'

vi.mock('../../lib/useSmoothScroll', () => ({ scrollToTarget: vi.fn() }))
import { scrollToTarget } from '../../lib/useSmoothScroll'

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void
let fire: Callback = () => {}
class FakeObserver {
  constructor(cb: Callback) {
    fire = cb
  }
  observe() {}
  disconnect() {}
}

function addSections() {
  for (const id of ['sobre', 'projetos', 'contato']) {
    const el = document.createElement('section')
    el.id = id
    document.body.appendChild(el)
  }
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

describe('SectionBar', () => {
  it('starts hidden (first screen) and marks the section under the middle of the window', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    addSections()
    renderWithState(<SectionBar />)
    const bar = document.querySelector('.section-bar')
    expect(bar).toHaveAttribute('data-visible', 'false')

    act(() => fire([{ target: document.getElementById('projetos')!, isIntersecting: true }]))
    expect(bar).toHaveAttribute('data-visible', 'true')
    expect(screen.getByRole('button', { name: 'Projetos' })).toHaveAttribute('aria-current', 'location')
    expect(screen.getByRole('button', { name: 'Sobre' })).not.toHaveAttribute('aria-current')

    act(() => fire([{ target: document.getElementById('projetos')!, isIntersecting: false }]))
    expect(bar).toHaveAttribute('data-visible', 'false')
  })

  it('scrolls to the section that is tapped', async () => {
    addSections()
    renderWithState(<SectionBar />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Contato' }))
    expect(scrollToTarget).toHaveBeenCalledWith(document.getElementById('contato'))
  })
})
