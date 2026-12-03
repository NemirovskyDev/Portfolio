import { useEffect, useRef, useState, type ReactNode } from 'react'
import contact from '../../data/contact.json'
import { t } from '../../lib/i18n'
import { scrollToTarget } from '../../lib/useSmoothScroll'
import { useAppState } from '../../state/AppState'
import { RollText } from '../RollText'
import './SiteNav.css'

const ITEMS = [
  { id: 'sobre', key: 'nav.about' },
  { id: 'projetos', key: 'nav.projects' },
  { id: 'contato', key: 'nav.contact' },
] as const

type Props = {
  /** Extra menu entries (rendered as <li>), given a function that closes the menu; used on phones to fold the other top bar buttons in. */
  extras?: (close: () => void) => ReactNode
}

/** In-page links in the top bar. On narrow screens they fold into a menu button. */
export function SiteNav({ extras }: Props) {
  const { lang } = useAppState()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  const go = (id: string) => {
    setOpen(false)
    const el = document.getElementById(id)
    if (el) scrollToTarget(el)
  }

  return (
    <nav ref={root} className="sitenav" aria-label={t('nav.label', lang)}>
      <button
        ref={toggle}
        type="button"
        className="sitenav-toggle topbar-btn roll-host"
        data-magnetic="0.3"
        aria-expanded={open}
        aria-controls="sitenav-list"
        onClick={() => setOpen((v) => !v)}
      >
        <RollText>{t('nav.menu', lang)}</RollText>
      </button>
      <ul id="sitenav-list" className={open ? 'sitenav-list sitenav-list--open' : 'sitenav-list'} role="list">
        {ITEMS.map((it) => (
          <li key={it.id}>
            <button type="button" className="sitenav-link roll-host" data-magnetic="0.3" onClick={() => go(it.id)}>
              <RollText>{t(it.key, lang)}</RollText>
            </button>
          </li>
        ))}
        <li>
          {/* a file, not a section: a real link so it can be opened in a new tab or saved */}
          <a className="sitenav-link roll-host" data-magnetic="0.3" href={contact.resume[lang]} download onClick={() => setOpen(false)}>
            <RollText>{t('nav.resume', lang)}</RollText>
            <span className="sr-only"> ({t('resume.format', lang)})</span>
          </a>
        </li>
        {extras?.(() => setOpen(false))}
      </ul>
    </nav>
  )
}
