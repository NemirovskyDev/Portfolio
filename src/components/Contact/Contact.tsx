import { useRef, useState } from 'react'
import contact from '../../data/contact.json'
import { gsap, useGSAP } from '../../lib/gsap'
import { t } from '../../lib/i18n'
import type { FluidColors } from '../../lib/palette'
import { useAppState } from '../../state/AppState'
import { FluidBackdrop } from '../Fluid/FluidBackdrop'
import { buzz } from '../../lib/buzz'
import { RollText } from '../RollText'
import './Contact.css'

type Props = { colors: FluidColors; live: boolean; animated: boolean; onTop: () => void; paused?: boolean }

type CopyState = 'idle' | 'copied' | 'failed'

/** Closing section: the way to reach me. No backend, so no form: email (with copy), LinkedIn and GitHub. */
export function Contact({ colors, live, animated, onTop, paused = false }: Props) {
  const { lang } = useAppState()
  const root = useRef<HTMLElement>(null)
  const [copy, setCopy] = useState<CopyState>('idle')
  const links = [
    { key: 'about.linkedin', url: contact.linkedin },
    { key: 'about.github', url: contact.github },
  ].filter((l) => /^https?:\/\//.test(l.url))

  useGSAP(
    () => {
      if (!animated) return
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // each part is written by the scroll as it crosses the lower part of the window (see About on narrow screens)
        gsap.utils.toArray<HTMLElement>('.contact-body > *', root.current).forEach((part) => {
          gsap.from(part, {
            opacity: 0,
            y: 40,
            ease: 'none',
            scrollTrigger: { trigger: part, start: 'clamp(top 95%)', end: 'clamp(top 70%)', scrub: 0.4 },
          })
        })
      })
    },
    { scope: root, dependencies: [animated] },
  )

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email)
      setCopy('copied')
      buzz()
    } catch {
      // clipboard blocked (insecure context, permission): the status message carries the address to copy by hand
      setCopy('failed')
    }
  }

  const failed = t('contact.copyFailed', lang)
  // plain text for the screen reader announcement; the visible message wraps the address so one click selects it
  const status = copy === 'copied' ? t('contact.copied', lang) : copy === 'failed' ? failed.replace('{email}', contact.email) : ''
  const [before, after = ''] = failed.split('{email}')

  return (
    <section ref={root} id="contato" className="contact" aria-labelledby="contact-title">
      <FluidBackdrop colors={colors} intensity={0.55} live={live} paused={paused} />
      <div className="contact-body">
        <h2 id="contact-title">{t('contact.title', lang)}</h2>
        <p className="contact-text">{t('contact.text', lang)}</p>
        <div className="contact-actions">
          <a className="contact-primary roll-host" data-magnetic="0.35" href={`mailto:${contact.email}`}>
            <RollText>{t('contact.write', lang)}</RollText>
          </a>
          <button type="button" className="contact-ghost roll-host" data-magnetic="0.35" onClick={copyEmail}>
            <RollText>{t('contact.copy', lang)}</RollText>
          </button>
          <a className="contact-ghost roll-host" data-magnetic="0.35" href={contact.resume[lang]} download>
            <RollText>{t('resume.download', lang)}</RollText>
            <span className="sr-only"> ({t('resume.format', lang)})</span>
          </a>
          {links.map((l) => (
            <a key={l.key} className="contact-ghost roll-host" data-magnetic="0.35" href={l.url} target="_blank" rel="noopener noreferrer">
              <RollText>{t(l.key, lang)}</RollText>
              <span className="sr-only"> ({t('link.newTab', lang)})</span>
            </a>
          ))}
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {status}
        </p>
        {status && (
          <p className="contact-status" aria-hidden="true">
            {copy === 'failed' ? (
              <>
                {before}
                <span className="contact-status-email">{contact.email}</span>
                {after}
              </>
            ) : (
              status
            )}
          </p>
        )}
        <button type="button" className="contact-top roll-host" data-magnetic="0.35" onClick={onTop}>
          <RollText>{t('contact.top', lang)}</RollText>
        </button>
      </div>
    </section>
  )
}
