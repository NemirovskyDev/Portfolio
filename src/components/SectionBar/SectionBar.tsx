import { useEffect, useState } from 'react'
import { t } from '../../lib/i18n'
import { scrollToTarget } from '../../lib/useSmoothScroll'
import { useAppState } from '../../state/AppState'
import './SectionBar.css'

export const SECTIONS = [
  { id: 'sobre', key: 'nav.about' },
  { id: 'projetos', key: 'nav.projects' },
  { id: 'contato', key: 'nav.contact' },
] as const

type SectionKey = (typeof SECTIONS)[number]['id']

/** Which section crosses the middle of the window, or null while the first screen is still showing. */
function useCurrentSection(): SectionKey | null {
  const [current, setCurrent] = useState<SectionKey | null>(null)
  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => Boolean(el))
    if (!els.length || typeof IntersectionObserver === 'undefined') return
    const inside = new Set<string>()
    // a line across the middle of the window: the section under it is the one being read
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inside.add(e.target.id)
          else inside.delete(e.target.id)
        }
        setCurrent((SECTIONS.find((s) => inside.has(s.id))?.id ?? null) as SectionKey | null)
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  return current
}

/**
 * Phones only: the sections at the bottom of the screen, where the thumb rests (the top bar is the hardest place to
 * reach with one hand). It also says where the visitor is. Hidden over the first screen, which has its own buttons.
 */
export function SectionBar() {
  const { lang } = useAppState()
  const current = useCurrentSection()
  const visible = current !== null

  return (
    <nav className="section-bar" data-visible={visible} aria-label={t('nav.label', lang)}>
      <ul role="list">
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              className="section-bar-link"
              aria-current={current === s.id ? 'location' : undefined}
              onClick={() => {
                const el = document.getElementById(s.id)
                if (el) scrollToTarget(el)
              }}
            >
              {t(s.key, lang)}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
