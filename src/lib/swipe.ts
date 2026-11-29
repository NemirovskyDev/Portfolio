import { useEffect, useRef, type RefObject } from 'react'

export type SwipeDirection = 'left' | 'right' | 'down'

export type Gesture = { dx: number; dy: number; ms: number }

/** Distance in px that counts as a deliberate swipe, or a faster flick (px per ms) over a shorter distance. */
export const SWIPE_DISTANCE = 60
export const SWIPE_VELOCITY = 0.4

/** Which way a finished gesture went, or null if it was too short, too slow or too diagonal. Pure, so it is easy to test. */
export function classifySwipe({ dx, dy, ms }: Gesture, directions: readonly SwipeDirection[]): SwipeDirection | null {
  const ax = Math.abs(dx)
  const ay = Math.abs(dy)
  const horizontal = ax > ay * 1.5
  const vertical = ay > ax * 1.5
  const far = (d: number) => d >= SWIPE_DISTANCE || (d >= 30 && d / Math.max(ms, 1) >= SWIPE_VELOCITY)

  let found: SwipeDirection | null = null
  if (horizontal && far(ax)) found = dx < 0 ? 'left' : 'right'
  else if (vertical && dy > 0 && far(ay)) found = 'down'
  return found && directions.includes(found) ? found : null
}

type Options = {
  /** Called once per recognised swipe. */
  onSwipe: (direction: SwipeDirection) => void
  directions: readonly SwipeDirection[]
  enabled?: boolean
  /** Return false to ignore a gesture that starts here (for example while an inner list is scrolled, or on a child that scrolls sideways itself). */
  canStart?: (el: HTMLElement, target: EventTarget | null) => boolean
  /** Keep the gesture from reaching a parent that also listens (a print over a window that swipes to close). */
  stop?: boolean
}

/**
 * Touch swipes on one element, with native listeners so the direction can be decided before the browser starts scrolling.
 * Fingers only (touch events): a mouse never triggers it.
 */
export function useSwipe(ref: RefObject<HTMLElement | null>, { onSwipe, directions, enabled = true, canStart, stop = false }: Options): void {
  // latest callbacks without re-binding the listeners on every render
  const latest = useRef({ onSwipe, directions, canStart })
  useEffect(() => {
    latest.current = { onSwipe, directions, canStart }
  })

  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let start: { x: number; y: number; t: number } | null = null

    const onStart = (e: TouchEvent) => {
      if (stop) e.stopPropagation()
      const touch = e.touches[0]
      // one finger only: a second finger is a pinch (zoom), not a swipe
      if (e.touches.length !== 1 || !touch || latest.current.canStart?.(el, e.target) === false) {
        start = null
        return
      }
      start = { x: touch.clientX, y: touch.clientY, t: e.timeStamp }
    }
    const onEnd = (e: TouchEvent) => {
      if (stop) e.stopPropagation()
      const touch = e.changedTouches[0]
      const from = start
      start = null
      if (!from || !touch) return
      const direction = classifySwipe({ dx: touch.clientX - from.x, dy: touch.clientY - from.y, ms: e.timeStamp - from.t }, latest.current.directions)
      if (direction) latest.current.onSwipe(direction)
    }
    const onCancel = () => {
      start = null
    }

    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchend', onEnd, { passive: true })
    el.addEventListener('touchcancel', onCancel, { passive: true })
    return () => {
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchend', onEnd)
      el.removeEventListener('touchcancel', onCancel)
    }
  }, [ref, enabled, stop])
}
