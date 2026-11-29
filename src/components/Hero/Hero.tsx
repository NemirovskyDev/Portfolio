import { Fragment, useRef } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'
import { COMPACT_QUERY } from '../../lib/useMediaQuery'
import { t } from '../../lib/i18n'
import type { FluidColors } from '../../lib/palette'
import { useSectionProgress } from '../../lib/useSectionProgress'
import { scrollToTarget } from '../../lib/useSmoothScroll'
import { useAppState } from '../../state/AppState'
import { FluidBackdrop } from '../Fluid/FluidBackdrop'
import { RollText } from '../RollText'
import './Hero.css'

type Props = { colors: FluidColors; projectCount: number; live: boolean; paused?: boolean }

/** Longest wait for the display font before the entrance plays anyway (in the fallback font). */
const FONT_WAIT_MS = 1200

const goTo = (id: string) => {
  const el = document.getElementById(id)
  if (el) scrollToTarget(el)
}

/** First screen: the name over a living gradient, one line about the focus, and the two paths a visitor takes. */
export function Hero({ colors, projectCount, live, paused = false }: Props) {
  const { lang } = useAppState()
  const root = useRef<HTMLElement>(null)
  const progress = useSectionProgress(root)
  const name = t('site.name', lang)
  const words = name.split(' ')
  const sub = t('hero.line', lang).split(' ')

  // Entrance: the name is written letter by letter and the line under it word by word, the same way the About section is
  // written (each piece fades in from the left, one after the other); the buttons then settle in, and last the tabs of the
  // top bar, so the page is discovered in reading order. Skipped with reduced motion; quicker on phones, where people
  // arrive scrolling. It waits for the display font, so the letters are never written in the fallback and then swapped.
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add({ calm: '(prefers-reduced-motion: no-preference)', compact: COMPACT_QUERY }, (ctx) => {
        if (!ctx.conditions?.calm) return
        const quick = Boolean(ctx.conditions.compact)
        // The tabs live in the top bar, outside this section: they are passed as elements, not as scoped selectors.
        // Opacity only, so the magnetic hover (which moves these buttons with transforms) never fights the entrance.
        const tabs = document.querySelectorAll('.topbar .wordmark, .topbar-actions .sitenav-link, .topbar-actions .topbar-btn, .topbar-actions .lang-toggle')
        const tl = gsap
          .timeline({ paused: true, defaults: { ease: 'power3.out' } })
          .from('.hero-char', { opacity: 0, xPercent: -40, duration: quick ? 0.4 : 0.5, stagger: quick ? 0.035 : 0.06 })
          .from('.hero-sub .w', { opacity: 0, x: -24, duration: 0.45, stagger: quick ? 0.03 : 0.05 }, '-=0.3')
          .from('.hero-reveal:not(.hero-sub)', { opacity: 0, y: 16, duration: 0.6, stagger: 0.1 }, '-=0.4')
          .from(tabs, { opacity: 0, duration: 0.45, stagger: 0.08, ease: 'power2.out' }, '-=0.5')
        // from() hides everything right away; play once the font is in, or after a short wait if it never comes
        const fonts = document.fonts as FontFaceSet | undefined
        const fontReady = fonts?.load ? fonts.load('1em "League Gothic"').catch(() => undefined) : Promise.resolve()
        const start = () => tl.play()
        const guard = window.setTimeout(start, FONT_WAIT_MS)
        void fontReady.then(() => {
          window.clearTimeout(guard)
          start()
        })
        return () => window.clearTimeout(guard)
      })
    },
    { scope: root, dependencies: [] },
  )

  return (
    <section ref={root} id="inicio" className="hero" aria-label={name}>
      <FluidBackdrop colors={colors} live={live} scroll={progress} paused={paused} />
      <div className="hero-body">
        {/* the letters are separate boxes for the animation, so the name is given whole and the pieces are hidden from screen readers */}
        <h1 className="hero-title" tabIndex={-1} aria-label={name}>
          {words.map((w, i) => (
            <Fragment key={`${i}-${w}`}>
              {i > 0 ? ' ' : null}
              <span className="hero-line" aria-hidden="true">
                {[...w].map((c, j) => (
                  <span key={j} className="hero-char">
                    {c}
                  </span>
                ))}
              </span>
            </Fragment>
          ))}
        </h1>
        <p className="hero-sub hero-reveal">
          {sub.map((w, i) => (
            <Fragment key={`${i}-${w}`}>
              {i > 0 ? ' ' : null}
              <span className="w">{w}</span>
            </Fragment>
          ))}
        </p>
        <div className="hero-actions hero-reveal">
          <button type="button" className="hero-cta roll-host" data-magnetic="0.35" onClick={() => goTo('projetos')}>
            <RollText>{t('hero.cta', lang)}</RollText>
          </button>
          <button type="button" className="hero-ghost roll-host" data-magnetic="0.35" onClick={() => goTo('contato')}>
            <RollText>{t('hero.contact', lang)}</RollText>
          </button>
        </div>
        <p className="hero-meta hero-reveal">
          <span>{t('hero.count', lang).replace('{n}', String(projectCount))}</span>
          <span className="hero-scroll">{t('hero.scroll', lang)}</span>
        </p>
      </div>
    </section>
  )
}
