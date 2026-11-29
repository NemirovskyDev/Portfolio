import { Fragment, useEffect, useRef, useState } from 'react'
import { projects } from '../../data/projects'
import { gsap, ScrollTrigger, useGSAP } from '../../lib/gsap'
import { t } from '../../lib/i18n'
import { SKILL_GROUPS as groups } from '../../lib/skills'
import { useIsCompact } from '../../lib/useMediaQuery'
import { useAppState } from '../../state/AppState'
import { SkillIcon } from './SkillIcon'
import './About.css'

type Props = {
  /** true pins the section while the scroll reveals each group; false shows everything at once. */
  animated: boolean
  /** Opens a project window (the same handler the rest of the page uses). */
  onOpenProject: (id: string) => void
  /** A request from outside (the command palette) to open and focus one skill; `n` grows on every request so the same skill can be asked twice. */
  focusSkill?: { id: string; n: number } | null
}

/** Room kept free while pinned: the fixed top bar above, a little air below. The content is scaled to fit what is left. */
const SAFE_TOP = 80
const SAFE_BOTTOM = 24

/** Smallest scale the content may shrink to on a very short window; below this the text would stop being readable. */
const MIN_FIT = 0.55

/** Screen heights of scroll per unit of the timeline; one skill takes about a third of a unit, so roughly one wheel notch. */
const UNIT_SCROLL = 0.4

/**
 * Text split into words so the scroll can bring them in one by one. Done in React (not by rewriting the DOM), so a
 * language change simply renders new words. The spaces stay as plain text between the spans: the accessible name keeps them.
 */
function Words({ text, letters = false }: { text: string; letters?: boolean }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <Fragment key={`${i}-${w}`}>
          {i > 0 ? ' ' : null}
          {/* letters: each letter is its own box too, for the accordion that writes a group letter by letter. The
              letters sit side by side with no space between them, so the accessible name still reads whole words. */}
          <span className="w">{letters ? [...w].map((c, j) => <span key={j} className="c">{c}</span>) : w}</span>
        </Fragment>
      ))}
    </>
  )
}

export function About({ animated, onOpenProject, focusSkill }: Props) {
  const { lang } = useAppState()
  const root = useRef<HTMLElement>(null)
  const triggers = useRef(new Map<string, HTMLButtonElement>())
  const [openId, setOpenId] = useState<string | null>(null)
  // Phones: the groups fold like an accordion (all closed at first), so the 40-odd tools do not make one endless list
  const compact = useIsCompact()
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set())
  const isShown = (groupId: string) => !compact || expanded.has(groupId)
  // the group just opened by a tap, with a counter so opening the same group again writes it again
  const [writing, setWriting] = useState<{ id: string; n: number } | null>(null)
  const toggleGroup = (groupId: string) => {
    const opening = !expanded.has(groupId)
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(groupId)) next.delete(groupId)
      else next.add(groupId)
      return next
    })
    if (opening) setWriting((prev) => ({ id: groupId, n: (prev?.n ?? 0) + 1 }))
  }
  // A group that opens is written like the name on the first screen: tool after tool, each one letter by letter from
  // the left, its icon and bar fading in with it. Quick, because a group holds up to 13 tools. Skipped with reduced motion.
  useEffect(() => {
    const list = writing && root.current?.querySelector<HTMLElement>(`#skill-list-${CSS.escape(writing.id)}`)
    if (!list || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      list.querySelectorAll<HTMLElement>(':scope > li').forEach((li, i) => {
        const at = i * 0.09
        tl.from(li, { opacity: 0, duration: 0.25 }, at)
        tl.from(li.querySelectorAll('.c'), { opacity: 0, xPercent: -60, duration: 0.3, stagger: 0.018 }, at)
      })
    }, list)
    return () => ctx.revert()
  }, [writing])
  // a group that opens or closes changes the page height: every scroll trigger below must measure again
  useEffect(() => {
    if (!compact) return
    const id = requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => cancelAnimationFrame(id)
  }, [expanded, compact])

  const focusId = focusSkill?.id
  const focusN = focusSkill?.n
  useEffect(() => {
    if (!focusId) return
    // a closed group hides its tools: open it first, then focus once it is on the page
    // (the state changes go in a frame too: set straight in the effect they would render the page twice in a row)
    const group = groups.find((g) => g.itens.some((it) => it.id === focusId))
    let frame = requestAnimationFrame(() => {
      if (group) setExpanded((prev) => (prev.has(group.id) ? prev : new Set(prev).add(group.id)))
      setOpenId(focusId)
      frame = requestAnimationFrame(() => {
        const btn = triggers.current.get(focusId)
        if (!btn) return
        btn.scrollIntoView?.({ block: 'center' }) // optional call: jsdom has no scrollIntoView
        btn.focus()
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [focusId, focusN])

  // Esc closes and hands focus back to the item; a press outside only closes (the click keeps the focus it chose).
  useEffect(() => {
    if (!openId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpenId(null)
      triggers.current.get(openId)?.focus()
    }
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.(`[data-skill="${openId}"]`)) setOpenId(null)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [openId])

  const openProject = (skillId: string, projectId: string) => {
    // focus goes back to the item first, so the project window later restores focus to something that still exists
    setOpenId(null)
    triggers.current.get(skillId)?.focus()
    onOpenProject(projectId)
  }

  // The pin lives as long as the layout does; the words in it are refilled when the language changes (see the effect below).
  const refill = useRef<(() => void) | null>(null)

  // The section starts empty and is written by the scroll: title, intro, then every group title and skill, word by word.
  useGSAP(
    () => {
      if (!animated) return
      const mm = gsap.matchMedia()
      const calm = '(prefers-reduced-motion: no-preference)'
      // Pinned at any window height, and the screen stays still while the scroll writes it: when the content is taller
      // than the window it is made smaller to fit (see fit), never slid up.
      mm.add(`${calm} and (min-width: 861px)`, () => {
        const el = root.current
        if (!el) return
        el.classList.add('about--pinned')
        const inner = el.querySelector<HTMLElement>('.about-inner')
        // Measured at full size, then scaled by CSS zoom (which re-wraps the text) so everything fits one screen.
        const fit = () => {
          if (!inner) return
          inner.style.zoom = '1'
          const room = window.innerHeight - SAFE_TOP - SAFE_BOTTOM
          inner.style.zoom = String(Math.min(1, Math.max(MIN_FIT, room / inner.offsetHeight)))
        }
        const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })

        const build = () => {
          tl.clear()
          fit() // the language changes the text, and with it the height
          // clear() keeps the inline styles of the previous tweens; a from() would read their opacity 0 as its end value
          gsap.set(el.querySelectorAll('.w, .skill-group li'), { clearProps: 'opacity,transform' })
          // each call brings a run of words in from the left, one after the other, starting just before the previous run ends
          const say = (targets: HTMLElement[], gap: number, at = '>-0.35') => {
            if (targets.length) tl.from(targets, { opacity: 0, x: -24, duration: 0.5, stagger: gap }, at)
          }
          const words = (selector: string, from: ParentNode = el) => gsap.utils.toArray<HTMLElement>(`${selector} .w`, from)
          say(words('.about-head h2'), 0.25)
          say(words('.about-head p'), 0.09)
          groups.forEach((_, i) => {
            const group = `.skill-group[data-i="${i}"]`
            say(words(`${group} h3`), 0.2)
            el.querySelectorAll<HTMLElement>(`${group} li`).forEach((li) => {
              // The item's own left bar must not show before its words: it comes in with them. It goes first so the next
              // item still chains from the end of the words (a position like '>' counts from the last tween added).
              tl.from(li, { opacity: 0, duration: 0.3 }, '>-0.35')
              say(gsap.utils.toArray<HTMLElement>('.w', li), 0.18, '<')
            })
          })
        }
        build()
        refill.current = build

        ScrollTrigger.create({
          animation: tl,
          trigger: el,
          start: 'top top',
          // the scroll is proportional to the timeline, so every word and every skill gets its own stretch
          end: () => `+=${tl.duration() * UNIT_SCROLL * window.innerHeight}`,
          pin: true,
          scrub: 0.5,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onRefreshInit: fit, // a resize changes the window height before the pin is measured again
        })
        return () => {
          refill.current = null
          if (inner) inner.style.zoom = ''
          el.classList.remove('about--pinned')
        }
      })
      // Narrow screens: no pin (a pinned page fights the phone's own scroll), but each part is still written by the scroll:
      // it rises while it crosses the lower part of the window, and goes back if the visitor scrolls up.
      mm.add(`${calm} and (max-width: 860px)`, () => {
        gsap.utils.toArray<HTMLElement>('.about-head > *, .skill-group', root.current).forEach((part) => {
          gsap.from(part, {
            opacity: 0,
            y: 40,
            ease: 'none',
            scrollTrigger: { trigger: part, start: 'clamp(top 92%)', end: 'clamp(top 62%)', scrub: 0.4 },
          })
        })
      })
    },
    // Not [lang]: rebuilding the pin on a language change dropped its spacer and left the stage trigger out of place.
    { scope: root, dependencies: [animated] },
  )

  // A language change renders new word elements: refill the same timeline with them. Home measures the page right after.
  useEffect(() => {
    refill.current?.()
  }, [lang])

  return (
    <section ref={root} id="sobre" className="about" aria-labelledby="about-title">
      <div className="about-inner">
        <div className="about-head">
          <h2 id="about-title">
            <Words text={t('about.title', lang)} />
          </h2>
          <p>
            <Words text={t('about.text', lang)} />
          </p>
        </div>
        <div className="about-skills" role="group" aria-label={t('about.skills', lang)}>
          {groups.map((g, i) => (
            <div key={g.id} className="skill-group" data-i={i}>
              <h3>
                {compact ? (
                  <button type="button" className="skill-group-toggle" aria-expanded={isShown(g.id)} aria-controls={`skill-list-${g.id}`} onClick={() => toggleGroup(g.id)}>
                    <span className="skill-group-name">
                      <Words text={g.grupo[lang]} />
                    </span>
                    <span className="skill-group-count">
                      <span aria-hidden="true">{g.itens.length}</span>
                      <span className="sr-only">, {t('about.toolsCount', lang).replace('{n}', String(g.itens.length))}</span>
                    </span>
                    <svg className="skill-group-chevron" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
                      <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                ) : (
                  <Words text={g.grupo[lang]} />
                )}
              </h3>
              <ul id={`skill-list-${g.id}`} role="list" hidden={!isShown(g.id)}>
                {g.itens.map((it) => {
                  const open = openId === it.id
                  const panelId = `skill-panel-${it.id}`
                  return (
                    <li key={it.id} data-skill={it.id}>
                      <button
                        type="button"
                        ref={(el) => {
                          if (el) triggers.current.set(it.id, el)
                          else triggers.current.delete(it.id)
                        }}
                        className="skill-btn"
                        aria-expanded={open}
                        aria-controls={panelId}
                        onClick={() => setOpenId(open ? null : it.id)}
                      >
                        <SkillIcon groupId={g.id} id={it.id} />
                        <Words text={it[lang]} letters={compact} />
                      </button>
                      {open && (
                        // absolute: the pinned section was measured once, so opening this must not change its height
                        <div id={panelId} className="skill-used" role="group" aria-label={t('about.usedIn', lang)}>
                          <span className="skill-used-label">{t('about.usedIn', lang)}:</span>
                          {it.projetos.map((pid) => {
                            const project = projects.find((p) => p.id === pid)
                            return project ? (
                              <button key={pid} type="button" className="skill-chip" onClick={() => openProject(it.id, pid)}>
                                {project.titulo[lang]}
                              </button>
                            ) : null
                          })}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
