import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useState } from 'react'
import { act, fireEvent, renderHook, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProjectModal, shareUrl } from './ProjectModal'
import { useHashProject } from '../../lib/useHashProject'
import { AppStateProvider } from '../../state/AppState'
import { setCoverOrigin, takeCoverOrigin } from '../../lib/coverOrigin'
import { mockReducedMotion, projects, renderWithState } from '../../test/utils'

const reveste = projects.find((p) => p.id === 'reveste')!

beforeEach(() => {
  localStorage.clear()
  window.history.replaceState(null, '', '/')
  mockReducedMotion(true)
})

describe('useHashProject', () => {
  it('opens from #/p/reveste', () => {
    window.location.hash = '#/p/reveste'
    const { result } = renderHook(() => useHashProject(projects))
    expect(result.current.project?.id).toBe('reveste')
  })

  it('unknown id yields no project and no error', () => {
    window.location.hash = '#/p/nao-existe'
    const { result } = renderHook(() => useHashProject(projects))
    expect(result.current.project).toBeNull()
  })

  it('open() sets the hash and close() clears it', () => {
    const { result } = renderHook(() => useHashProject(projects))
    act(() => result.current.open('tabbit'))
    expect(window.location.hash).toBe('#/p/tabbit')
    expect(result.current.project?.id).toBe('tabbit')
    act(() => result.current.close())
    expect(window.location.hash).toBe('')
    expect(result.current.project).toBeNull()
  })

  it('reacts to hashchange from the browser', () => {
    const { result } = renderHook(() => useHashProject(projects))
    act(() => {
      window.location.hash = '#/p/b3'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(result.current.project?.id).toBe('b3')
  })
})

function Harness() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>opener</button>
      {open && <ProjectModal project={reveste} onClose={() => setOpen(false)} />}
    </>
  )
}

describe('ProjectModal', () => {
  it('renders stack tags, status, papel, purpose and links', () => {
    renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    const dialog = screen.getByRole('dialog', { name: 'Reveste' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveTextContent('No ar')
    expect(dialog).toHaveTextContent('Next.js')
    expect(dialog).toHaveTextContent(reveste.papel.pt)
    expect(dialog).toHaveTextContent(reveste.proposito.pt)
    const link = screen.getByRole('link', { name: /Ver site/ })
    expect(link).toHaveAttribute('href', 'https://nemirovskydev.github.io/Reveste/')
    expect(screen.getByRole('link', { name: /Ver código/ })).toHaveAttribute('href', 'https://github.com/NemirovskyDev/Reveste')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('renders features, challenges and gallery when the project has them', () => {
    const rich = {
      ...reveste,
      funcionalidades: [{ pt: 'Calculadora de medidas', en: 'Size calculator' }, { pt: 'Doação de peças', en: 'Clothing donation' }],
      desafios: { pt: 'Regras de preço complicadas', en: 'Tricky pricing rules' },
      galeria: [{ src: 'projetos/reveste/shot-1.webp', alt: { pt: 'Página inicial do Reveste', en: 'Reveste home page' } }],
    }
    renderWithState(<ProjectModal project={rich} onClose={() => {}} />)
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Funcionalidades' })).toBeInTheDocument()
    expect(within(dialog).getAllByRole('listitem').map((li) => li.textContent)).toEqual(
      expect.arrayContaining(['Calculadora de medidas', 'Doação de peças']),
    )
    expect(within(dialog).getByRole('heading', { name: 'Desafios e aprendizados' })).toBeInTheDocument()
    expect(dialog).toHaveTextContent('Regras de preço complicadas')
    expect(within(dialog).getByRole('img', { name: 'Página inicial do Reveste' })).toHaveAttribute('loading', 'lazy')
  })

  it('a gallery print enlarges in place, with arrows, a caption, and Esc closes only the print', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const rich = {
      ...reveste,
      galeria: [
        { src: 'projetos/reveste/shot-1.webp', alt: { pt: 'Página inicial do Reveste', en: 'Home' } },
        { src: 'projetos/reveste/shot-2.webp', alt: { pt: 'Catálogo com filtros', en: 'Catalog' } },
      ],
    }
    renderWithState(<ProjectModal project={rich} onClose={onClose} />)
    expect(screen.queryByRole('link', { name: /Página inicial/ })).toBeNull() // prints are buttons, no new page
    const thumb = screen.getByRole('button', { name: /Página inicial do Reveste.*ampliar imagem/ })
    await user.click(thumb)

    const box = screen.getByRole('dialog', { name: 'Página inicial do Reveste' })
    expect(within(box).getByRole('img')).toHaveAttribute('src', expect.stringMatching(/shot-1\.webp$/))
    expect(box).toHaveTextContent('1 / 2')

    await user.click(within(box).getByRole('button', { name: 'Próxima imagem' }))
    expect(screen.getByRole('dialog', { name: 'Catálogo com filtros' })).toHaveTextContent('2 / 2')
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('dialog', { name: 'Página inicial do Reveste' })).toBeInTheDocument() // wraps around

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Página inicial do Reveste' })).toBeNull()
    expect(onClose).not.toHaveBeenCalled() // the project dialog stays open
    expect(thumb).toHaveFocus()
  })

  it('clicking outside the enlarged print closes it', async () => {
    const user = userEvent.setup()
    const rich = { ...reveste, galeria: [{ src: 'projetos/reveste/shot-1.webp', alt: { pt: 'Uma tela', en: 'A screen' } }] }
    renderWithState(<ProjectModal project={rich} onClose={() => {}} />)
    await user.click(screen.getByRole('button', { name: /Uma tela/ }))
    expect(screen.queryByRole('button', { name: 'Próxima imagem' })).toBeNull() // a single print has no arrows
    await user.click(screen.getByTestId('lightbox-backdrop'))
    expect(screen.queryByRole('dialog', { name: 'Uma tela' })).toBeNull()
  })

  it('external links announce the new tab and use a drawn icon instead of a glyph', () => {
    renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    const link = screen.getByRole('link', { name: /Ver site.*abre em nova aba/ })
    expect(link.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
    expect(screen.getByRole('dialog')).not.toHaveTextContent('↗')
  })

  it('a downloadable file is a download link in place, not a new tab', () => {
    const app = { ...reveste, links: [{ label: 'Baixar', url: 'downloads/validador.html' }] }
    renderWithState(<ProjectModal project={app} onClose={() => {}} />)
    const link = screen.getByRole('link', { name: /Baixar o app/ })
    expect(link.getAttribute('href')).toMatch(/downloads\/validador\.html$/)
    expect(link).toHaveAttribute('download')
    expect(link).not.toHaveAttribute('target')
  })

  describe('demo', () => {
    const site = { ...reveste, demo: { tipo: 'site' as const, url: 'https://example.com/app/' } }
    const wide = (matches: boolean) => {
      window.matchMedia = ((q: string) => ({
        matches: matches || q.includes('reduce'),
        media: q,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
        onchange: null,
      })) as typeof window.matchMedia
    }

    it('shows nothing when the project has no demo', () => {
      renderWithState(<ProjectModal project={{ ...reveste, demo: undefined }} onClose={() => {}} />)
      expect(screen.queryByRole('heading', { name: 'Demonstração' })).toBeNull()
    })

    it('loads nothing until the visitor asks, then mounts a titled, sandboxed frame', async () => {
      wide(true)
      const user = userEvent.setup()
      renderWithState(<ProjectModal project={site} onClose={() => {}} />)
      expect(document.querySelector('iframe')).toBeNull()
      await user.click(screen.getByRole('button', { name: 'Testar o site aqui' }))
      const frame = document.querySelector('iframe')!
      expect(frame).toHaveAttribute('src', 'https://example.com/app/')
      expect(frame).toHaveAttribute('title', `Demonstração de ${reveste.titulo.pt}`)
      expect(frame.getAttribute('sandbox')).toContain('allow-scripts')
      expect(frame.getAttribute('sandbox')).not.toContain('allow-top-navigation')
      expect(screen.getByRole('link', { name: 'Abrir em nova aba' })).toHaveAttribute('target', '_blank')
    })

    it('a shield keeps the wheel on the window until the visitor clicks, and comes back when the pointer moves outside the frame', async () => {
      wide(true)
      const user = userEvent.setup()
      renderWithState(<ProjectModal project={site} onClose={() => {}} />)
      await user.click(screen.getByRole('button', { name: 'Testar o site aqui' }))
      const shield = () => screen.queryByRole('button', { name: 'Clique para usar o site' })
      expect(shield()).not.toBeNull() // a site with its own smooth scroll would otherwise swallow the wheel and trap the window
      await user.click(shield()!)
      expect(shield()).toBeNull()
      // the frame swallows pointer events: one that reaches this page is the pointer outside the frame
      await new Promise((r) => setTimeout(r, 300))
      fireEvent.pointerMove(document.body)
      expect(shield()).not.toBeNull()
    })

    it('switching to another project resets the demo: it is not started for the new one', async () => {
      wide(true)
      const user = userEvent.setup()
      const other = { ...projects.find((p) => p.id === 'tabbit')!, demo: { tipo: 'site' as const, url: 'https://example.org/' } }
      const { rerender } = renderWithState(<ProjectModal project={site} onClose={() => {}} />)
      await user.click(screen.getByRole('button', { name: 'Testar o site aqui' }))
      expect(document.querySelector('iframe')).not.toBeNull()
      rerender(
        <AppStateProvider>
          <ProjectModal project={other} onClose={() => {}} />
        </AppStateProvider>,
      )
      expect(document.querySelector('iframe')).toBeNull()
    })

    it('on a narrow screen offers only a link to open it', () => {
      wide(false)
      renderWithState(<ProjectModal project={site} onClose={() => {}} />)
      expect(screen.queryByRole('button', { name: 'Testar o site aqui' })).toBeNull()
      expect(document.querySelector('iframe')).toBeNull()
      expect(screen.getByRole('link', { name: 'Abrir em nova aba' })).toHaveAttribute('href', 'https://example.com/app/')
    })

    it('a video waits for play: no autoplay, nothing preloaded, caption shown', () => {
      const video = { ...reveste, demo: { tipo: 'video' as const, src: 'projetos/x/demo.mp4', poster: 'projetos/x/demo.webp', legenda: { pt: 'O que o vídeo mostra', en: 'What it shows' } } }
      renderWithState(<ProjectModal project={video} onClose={() => {}} />)
      const el = document.querySelector('video')!
      expect(el).toHaveAttribute('preload', 'none')
      expect(el).not.toHaveAttribute('autoplay')
      expect(el).toHaveProperty('muted', true)
      expect(el).toHaveAttribute('controls')
      expect(screen.getByText('O que o vídeo mostra')).toBeInTheDocument()
      expect(el.querySelector('track')).toBeNull()
    })

    it('a narrated video plays with sound and carries its Portuguese captions track', () => {
      const demo = { tipo: 'video' as const, src: 'projetos/x/demo.mp4', poster: 'projetos/x/demo.webp', legendas: 'projetos/x/demo.vtt', legenda: { pt: 'Com voz', en: 'With voice' } }
      renderWithState(<ProjectModal project={{ ...reveste, demo }} onClose={() => {}} />)
      const el = document.querySelector('video')!
      expect(el).toHaveProperty('muted', false)
      const track = el.querySelector('track')!
      expect(track).toHaveAttribute('kind', 'captions')
      expect(track).toHaveAttribute('srclang', 'pt')
      expect(track.getAttribute('src')).toContain('projetos/x/demo.vtt')
    })

    it('a video with captions drawn into the picture plays with sound and adds no second track', () => {
      const demo = { tipo: 'video' as const, src: 'projetos/x/demo.mp4', poster: 'projetos/x/demo.webp', legendasNoVideo: true as const, legenda: { pt: 'Com voz', en: 'With voice' } }
      renderWithState(<ProjectModal project={{ ...reveste, demo }} onClose={() => {}} />)
      const el = document.querySelector('video')!
      expect(el).toHaveProperty('muted', false)
      expect(el.querySelector('track')).toBeNull()
    })
  })

  it('omits the new sections when the project has no detail fields', () => {
    const plain = { ...reveste, funcionalidades: undefined, ferramentas: undefined, metodologia: undefined, desafios: undefined, galeria: undefined }
    renderWithState(<ProjectModal project={plain} onClose={() => {}} />)
    expect(screen.queryByRole('heading', { name: 'Funcionalidades' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Ferramentas utilizadas' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Metodologia e práticas' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Desafios e aprendizados' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Capturas de tela' })).toBeNull()
  })

  it('shows grouped tools and the methodology list, in English too', () => {
    const rich = {
      ...reveste,
      ferramentas: [{ grupo: { pt: 'Testes', en: 'Testing' }, itens: ['vitest', 'Playwright'] }],
      metodologia: [{ pt: 'Testes primeiro', en: 'Test-first' }],
    }
    const { unmount } = renderWithState(<ProjectModal project={rich} onClose={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Ferramentas utilizadas' })).toBeInTheDocument()
    expect(screen.getByText('Testes')).toBeInTheDocument()
    expect(screen.getByText('vitest, Playwright')).toBeInTheDocument()
    expect(screen.getByText('Testes primeiro')).toBeInTheDocument()
    unmount()
    localStorage.setItem('lang', 'en')
    renderWithState(<ProjectModal project={rich} onClose={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Tools used' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Methodology and practices' })).toBeInTheDocument()
    expect(screen.getByText('Test-first')).toBeInTheDocument()
  })

  it('shows the detail labels in English', () => {
    localStorage.setItem('lang', 'en')
    const rich = { ...reveste, funcionalidades: [{ pt: 'a', en: 'Feature one' }], desafios: { pt: 'b', en: 'A challenge' } }
    renderWithState(<ProjectModal project={rich} onClose={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Key features' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Challenges and lessons learned' })).toBeInTheDocument()
  })

  it('omits the links section when the project has none', () => {
    // the orquestrador has neither links nor a gallery
    const orquestrador = projects.find((p) => p.id === 'orquestrador')!
    renderWithState(<ProjectModal project={orquestrador} onClose={() => {}} />)
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('Esc closes and restores focus to the opener', async () => {
    const user = userEvent.setup()
    renderWithState(<Harness />)
    const opener = screen.getByRole('button', { name: 'opener' })
    await user.click(opener)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('closes from the close button and from the backdrop', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    renderWithState(<ProjectModal project={reveste} onClose={onClose} />)
    await user.click(screen.getByRole('button', { name: 'Fechar' }))
    await user.click(screen.getByTestId('modal-backdrop'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('Tab cycles inside the dialog', async () => {
    const user = userEvent.setup()
    renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    const close = screen.getByRole('button', { name: 'Fechar' })
    const links = [...screen.getByRole('dialog').querySelectorAll<HTMLElement>('a[href], button')].filter((el) => el !== close)
    const last = links[links.length - 1]
    expect(close).toHaveFocus()
    await user.tab({ shift: true })
    expect(last).toHaveFocus()
    await user.tab()
    expect(close).toHaveFocus()
    await user.tab()
    expect(links[0]).toHaveFocus()
  })

  it('pulls focus back into the dialog when it escaped (e.g. after clicking plain text)', async () => {
    const user = userEvent.setup()
    renderWithState(
      <>
        <button>outside</button>
        <ProjectModal project={reveste} onClose={() => {}} />
      </>,
    )
    screen.getByRole('button', { name: 'outside' }).focus()
    await user.tab()
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true)
  })

  it('hides a section whose list is empty', () => {
    const empty = { ...reveste, funcionalidades: [], galeria: [] }
    renderWithState(<ProjectModal project={empty} onClose={() => {}} />)
    expect(screen.queryByRole('heading', { name: 'Funcionalidades' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Capturas de tela' })).toBeNull()
  })

  it('hides the whole gallery when every print fails to load', () => {
    const rich = {
      ...reveste,
      galeria: [
        { src: 'projetos/reveste/shot-1.webp', alt: { pt: 'A', en: 'A' } },
        { src: 'projetos/reveste/shot-2.webp', alt: { pt: 'B', en: 'B' } },
      ],
    }
    renderWithState(<ProjectModal project={rich} onClose={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Capturas de tela' })).toBeInTheDocument()
    for (const img of screen.getAllByRole('img', { name: /^(A|B)$/ })) fireEvent.error(img)
    expect(screen.queryByRole('heading', { name: 'Capturas de tela' })).toBeNull()
  })

  it('localizes the "Site" link label and keeps list semantics on styled lists', () => {
    localStorage.setItem('lang', 'en')
    renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    expect(screen.getByRole('link', { name: /^View site/ })).toBeInTheDocument()
    for (const ul of screen.getByRole('dialog').querySelectorAll('ul.tags, ul.actions, ul.gallery')) {
      expect(ul).toHaveAttribute('role', 'list')
    }
  })

  it('shows the English texts when the language is EN', async () => {
    localStorage.setItem('lang', 'en')
    renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toHaveTextContent('Live')
  })
})

describe('ProjectModal cover flight', () => {
  const origin = { rect: { left: 10, top: 20, width: 100, height: 150 }, src: '/capa.png' }
  const clone = () => document.body.querySelector('img[aria-hidden="true"][src="/capa.png"]')
  // jsdom lays nothing out: give every box a size so the destination is measurable
  const box = { left: 0, top: 0, width: 640, height: 360, right: 640, bottom: 360, x: 0, y: 0, toJSON: () => ({}) }

  beforeEach(() => {
    takeCoverOrigin()
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(box as DOMRect)
    return () => vi.restoreAllMocks()
  })

  it('creates an aria-hidden clone from the origin and removes it on unmount', () => {
    mockReducedMotion(false)
    setCoverOrigin(origin)
    const { unmount } = renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    const img = clone() as HTMLImageElement
    expect(img).not.toBeNull()
    expect(img.style.pointerEvents).toBe('none')
    expect(screen.getByRole('dialog')).toBeInTheDocument() // the panel never depends on the clone
    unmount()
    expect(clone()).toBeNull()
  })

  it('removes the clone when its image fails to load', () => {
    mockReducedMotion(false)
    setCoverOrigin(origin)
    renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    fireEvent.error(clone()!)
    expect(clone()).toBeNull()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('creates nothing without an origin', () => {
    mockReducedMotion(false)
    renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    expect(clone()).toBeNull()
  })

  it('creates nothing with reduced motion', () => {
    mockReducedMotion(true)
    setCoverOrigin(origin)
    renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    expect(clone()).toBeNull()
  })
})

describe('last update', () => {
  it('shows when the repository was last updated, in the visitor language', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify({ pushed_at: '2026-11-30T12:00:00Z' }), { status: 200 }))))
    renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    const time = await screen.findByText(/30 de nov\.? de 2026/)
    expect(time.tagName).toBe('TIME')
    expect(time).toHaveAttribute('datetime', '2026-11-30T12:00:00.000Z')
    expect(time.parentElement).toHaveTextContent(/^Atualizado em/)
  })

  it('shows nothing when GitHub cannot be reached (tests run offline)', async () => {
    renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    await act(() => new Promise((r) => setTimeout(r, 0)))
    expect(screen.queryByText(/Atualizado em/)).toBeNull()
  })
})

describe('shareUrl', () => {
  it('on the published site points at the project share page, which carries its own preview', () => {
    window.history.replaceState(null, '', '/Portfolio/#/p/reveste')
    expect(shareUrl('reveste', true)).toBe(`${window.location.origin}/Portfolio/p/reveste/`)
  })

  it('in development keeps the current link, since the share pages exist only in the build', () => {
    window.history.replaceState(null, '', '/#/p/reveste')
    expect(shareUrl('reveste', false)).toBe(window.location.href)
  })
})

describe('share', () => {
  it('opens the phone share sheet with the project link when there is one', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    window.location.hash = '#/p/reveste'
    renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Compartilhar' }))
    expect(share).toHaveBeenCalledWith({ title: reveste.titulo.pt, url: window.location.href })
    Reflect.deleteProperty(navigator, 'share')
  })

  it('copies the link without a share sheet, and shows it to copy by hand when that fails too', async () => {
    // userEvent installs its own clipboard, so the stub goes in after it
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const { unmount } = renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Compartilhar' }))
    expect(writeText).toHaveBeenCalledWith(window.location.href)
    expect(screen.getByRole('status')).toHaveTextContent('Link copiado')
    unmount()

    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockRejectedValue(new Error('blocked')) }, configurable: true })
    renderWithState(<ProjectModal project={reveste} onClose={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Compartilhar' }))
    expect(screen.getByRole('status')).toHaveTextContent(window.location.href)
  })
})
