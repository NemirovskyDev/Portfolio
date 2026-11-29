import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { asset } from '../../lib/assets'
import { gsap } from '../../lib/gsap'
import { useProgressEffect } from '../../lib/progress'
import { activeIndex, dragTarget, snapTarget, type Chapter } from '../../lib/chapters'
import { useAppState } from '../../state/AppState'
import { paletteFor } from '../../lib/palette'
import { readShelfCover, setCoverOrigin } from '../../lib/coverOrigin'
import { useStageProgress } from '../../lib/useStageProgress'
import { useIsCompact } from '../../lib/useMediaQuery'
import { setThemeColor } from '../../lib/themeColor'
import { useHeightVar } from '../../lib/useHeightVar'
import { ChapterText } from './ChapterText'
import { StageCanvas } from './StageCanvas'
import { TimelineBar } from './TimelineBar'
import './CinemaStage.css'

// Each chapter gets this much scroll; one extra lets the last project rest before the contact section arrives.
// A phone screen is tall and narrow, so a project needs less travel to feel the same; this keeps the page from dragging.
export const CHAPTER_SVH = 130
export const CHAPTER_SVH_COMPACT = 80
const EXTRA_CHAPTERS = 1

type Props = {
  chapters: Chapter[]
  onOpen: (id: string) => void
  /** true while a window covers the page. */
  paused?: boolean
}

/**
 * A native smooth scroll, for the phone gestures (drag and settle). Not through Lenis: on touch screens Lenis leaves the
 * scroll to the browser and ignored a glide asked right after a finger let go. Reduced motion jumps.
 */
function glideTo(y: number): void {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' })
}

/** The projects: one tall block whose scroll drives the 3D shelf, the text, the color and the timeline. */
export function CinemaStage({ chapters, onOpen, paused = false }: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  const last = chapters.length - 1
  const stickyRef = useRef<HTMLDivElement>(null)
  const progress = useStageProgress(stageRef, chapters.length)
  const [active, setActive] = useState(0)
  const [announce, setAnnounce] = useState('')
  const { lang } = useAppState()
  const compact = useIsCompact()

  // One interpolator per color across every chapter, so the page blends from one project's palette to the next.
  const blend = useMemo(() => {
    const palettes = chapters.map((c) => paletteFor(c.id))
    const across = (key: 'ground' | 'ink' | 'accent') => {
      const colors = palettes.map((p) => p[key])
      // a single chapter has nothing to blend between
      return colors.length > 1 ? gsap.utils.interpolate(colors) : () => colors[0] ?? '#08090c'
    }
    return { ground: across('ground'), ink: across('ink'), accent: across('accent') }
  }, [chapters])

  useProgressEffect(progress, (f) => {
    setActive(activeIndex(f, chapters.length)) // React skips the render when the index did not change
    const el = stickyRef.current
    if (!el) return
    const p = last > 0 ? Math.min(Math.max(f / last, 0), 1) : 0
    const ground = blend.ground(p)
    el.style.setProperty('--ground', ground)
    el.style.setProperty('--ink', blend.ink(p))
    el.style.setProperty('--accent-chapter', blend.accent(p))
    el.style.backgroundColor = ground
  })

  // the chapter text sits above the timeline at its real height (it grows with enlarged text and on phones)
  useHeightVar(() => stickyRef.current?.querySelector<HTMLElement>('.timeline') ?? null, () => stickyRef.current, '--timeline-h')

  const covers = useMemo(() => chapters.map((c) => asset(c.project.capa)), [chapters])
  const backdrops = useMemo(() => chapters.map((c) => asset(c.project.fundo)), [chapters])

  /** The stage's page offset and how far it scrolls, measured now (the address bar and fonts change both). */
  const measure = () => {
    const el = stageRef.current
    if (!el) return null
    // page offset from the layout box: the stage sits inside its section, so offsetTop alone is not enough
    return { top: el.getBoundingClientRect().top + window.scrollY, travel: Math.max(el.offsetHeight - window.innerHeight, 0) }
  }

  const jumpTo = (index: number, glide = false) => {
    const m = measure()
    if (!m || last < 1) return
    const y = Math.max(m.top + (index / last) * m.travel, 0)
    // the timeline jumps at once; a swipe glides, so the shelf is seen turning to the next project
    if (glide) glideTo(y)
    else window.scrollTo({ top: y, behavior: 'auto' })
    // a jump swaps the visible chapter while focus stays on the marker, so say what is now showing
    const c = chapters[index]
    if (c) setAnnounce(`${c.project.titulo[lang]}, ${index + 1}/${chapters.length}`)
  }

  // The browser bar of a phone takes the colour of the project on screen, and the page's own colour back outside the stage.
  // Once per project, not per frame: the bar is repainted by the browser, outside the page.
  const [onStage, setOnStage] = useState(false)
  useEffect(() => {
    const el = stageRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setOnStage(Boolean(e?.isIntersecting)), { rootMargin: '-50% 0px -50% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const activeId = chapters[active]?.id
  useEffect(() => {
    setThemeColor(onStage && activeId ? paletteFor(activeId).ground : null)
  }, [onStage, activeId])
  useEffect(() => () => setThemeColor(null), [])

  // Phones: the stage follows a sideways drag, like a carousel. The finger pulls the scroll (one screen width = one
  // project), so the shelf, the text and the colours move live; on release the stage settles on a project (see
  // dragTarget). Vertical drags stay the browser's own scroll (touch-action: pan-y in the CSS), and the timeline, which
  // scrolls sideways itself, is left alone.
  const activeRef = useRef(active)
  useEffect(() => {
    activeRef.current = active
  }, [active])
  useEffect(() => {
    const el = stickyRef.current
    if (!el || !compact || paused || last < 1) return
    type Drag = { x: number; y: number; t: number; scroll: number; top: number; step: number; mode: 'undecided' | 'drag' | 'off' }
    let drag: Drag | null = null
    let lastMove = { x: 0, t: 0, v: 0 }

    const onStart = (e: TouchEvent) => {
      const touch = e.touches[0]
      const m = measure()
      // one finger only (two is a pinch), never from the timeline
      if (e.touches.length !== 1 || !touch || !m || (e.target instanceof Element && e.target.closest('.timeline'))) {
        drag = null
        return
      }
      drag = { x: touch.clientX, y: touch.clientY, t: e.timeStamp, scroll: window.scrollY, top: m.top, step: m.travel / last, mode: 'undecided' }
      lastMove = { x: touch.clientX, t: e.timeStamp, v: 0 }
    }
    const onMove = (e: TouchEvent) => {
      const touch = e.touches[0]
      if (!drag || !touch || drag.mode === 'off') return
      const dx = touch.clientX - drag.x
      const dy = touch.clientY - drag.y
      if (drag.mode === 'undecided') {
        // decide once, after a few pixels, so a tap on the button and a vertical scroll are never taken for a drag
        if (Math.hypot(dx, dy) < 10) return
        drag.mode = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'drag' : 'off'
        if (drag.mode === 'off') return
      }
      const dt = Math.max(e.timeStamp - lastMove.t, 1)
      lastMove = { x: touch.clientX, t: e.timeStamp, v: (touch.clientX - lastMove.x) / dt }
      const y = drag.scroll - (dx / window.innerWidth) * drag.step
      window.scrollTo({ top: Math.min(Math.max(y, drag.top), drag.top + drag.step * last), behavior: 'auto' })
    }
    const onEnd = (e: TouchEvent) => {
      const d = drag
      drag = null
      if (!d || d.mode !== 'drag') return
      const touch = e.changedTouches[0]
      const dx = (touch?.clientX ?? lastMove.x) - d.x
      // a finger held still before lifting is not a flick, however fast it moved earlier
      const velocity = e.timeStamp - lastMove.t > 80 ? 0 : lastMove.v
      const base = (d.scroll - d.top) / d.step
      const index = dragTarget(base, -dx / window.innerWidth, -velocity, chapters.length)
      jumpTo(index, true)
    }
    const onCancel = () => {
      drag = null
    }
    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchmove', onMove, { passive: true })
    el.addEventListener('touchend', onEnd, { passive: true })
    el.addEventListener('touchcancel', onCancel, { passive: true })
    return () => {
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onEnd)
      el.removeEventListener('touchcancel', onCancel)
    }
    // measure and jumpTo read refs and the latest chapters through closures that only depend on what is listed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact, paused, last, chapters.length])

  // Phones: when the scroll comes to rest between two projects, it settles on the nearer one, so a project is never
  // left half drawn. Waits for the scroll to end (momentum included), and never runs under a window, whose scroll lock
  // moves the page by itself.
  const pausedRef = useRef(paused)
  useEffect(() => {
    pausedRef.current = paused
  }, [paused])
  useEffect(() => {
    if (!compact || last < 1) return
    let touching = false
    let timer = 0
    const settle = () => {
      if (touching || pausedRef.current) return
      const m = measure()
      const target = m && snapTarget(window.scrollY, m.top, m.travel, chapters.length)
      if (target !== null && target !== undefined) glideTo(target)
    }
    const native = 'onscrollend' in window
    // without the scrollend event (older Safari), a short pause in scroll events stands in for it
    const onScroll = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(settle, 180)
    }
    const onTouchStart = () => {
      touching = true
      window.clearTimeout(timer)
    }
    const onTouchEnd = () => {
      touching = false
      if (!native) onScroll()
    }
    if (native) window.addEventListener('scrollend', settle)
    else window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scrollend', settle)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
    }
    // measure reads refs only; chapters.length is the only input that changes the rest points
  }, [compact, last, chapters.length])

  // the window flies out of the cover shown in the shelf; without one (static chapters) it just opens
  const open = (id: string, index: number) => {
    const origin = readShelfCover(index)
    if (origin) setCoverOrigin(origin)
    onOpen(id)
  }

  const style = {
    height: `${(chapters.length + EXTRA_CHAPTERS) * (compact ? CHAPTER_SVH_COMPACT : CHAPTER_SVH)}svh`,
  } as CSSProperties
  return (
    <div ref={stageRef} className="cinema" style={style}>
      <div ref={stickyRef} className="cinema-sticky">
        <StageCanvas covers={covers} backdrops={backdrops} progress={progress} fallback={null} paused={paused} />
        <div className="cinema-scrim" aria-hidden="true" />
        <div className="cinema-bar cinema-bar--top" aria-hidden="true" />
        <div className="cinema-bar cinema-bar--bottom" aria-hidden="true" />
        {chapters.map((c, i) => (
          <ChapterText key={c.id} chapter={c} index={i} progress={progress} active={i === active} onOpen={(id) => open(id, i)} />
        ))}
        <p className="sr-only" role="status" aria-live="polite">
          {announce}
        </p>
        <TimelineBar chapters={chapters} activeIndex={active} onJump={jumpTo} progress={progress} />
        <div className="cinema-grain" aria-hidden="true" />
      </div>
    </div>
  )
}
