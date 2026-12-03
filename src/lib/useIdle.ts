import { useEffect, useState } from 'react'
import { useIsCompact } from './useMediaQuery'

/** Longest wait for an idle moment; a busy page still gets its decoration after this. */
export const IDLE_TIMEOUT_MS = 2500

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
  cancelIdleCallback?: (id: number) => void
}

let ready = false
let waiting: Promise<void> | null = null

/**
 * Resolves once the page has loaded and the browser has a free moment (shared by every caller, so it runs once).
 * Heavy decoration (three.js is ~240 kB compressed) waits for this, so on a phone it never competes with the text,
 * fonts and images of the first screen for the network or the processor.
 */
export function whenIdle(): Promise<void> {
  if (ready) return Promise.resolve()
  waiting ??= new Promise<void>((resolve) => {
    const w = window as IdleWindow
    const done = () => {
      ready = true
      resolve()
    }
    const afterLoad = () => {
      // Safari has no requestIdleCallback: a short timer after load does the same job there
      if (w.requestIdleCallback) w.requestIdleCallback(done, { timeout: IDLE_TIMEOUT_MS })
      else window.setTimeout(done, 300)
    }
    if (document.readyState === 'complete') afterLoad()
    else window.addEventListener('load', afterLoad, { once: true })
  })
  return waiting
}

/** True once `whenIdle` has resolved. */
export function useIdle(): boolean {
  const [idle, setIdle] = useState(ready)
  useEffect(() => {
    if (idle) return
    let alive = true
    void whenIdle().then(() => alive && setIdle(true))
    return () => {
      alive = false
    }
  }, [idle])
  return idle
}

// Anything a visitor does to start reading: a touch, a click, a key, a wheel turn or a scroll.
const ENGAGE_EVENTS = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'] as const

let engaged = false
let engaging: Promise<void> | null = null

/**
 * Resolves on the visitor's first interaction (shared by every caller, so the listeners are added once). On a phone,
 * starting WebGL compiles shaders and runs three.js on the one thread the page has: done right after load it freezes
 * the first screen for a second or more, so the live decoration waits until the visitor has shown they are there.
 */
export function whenEngaged(): Promise<void> {
  if (engaged) return Promise.resolve()
  engaging ??= new Promise<void>((resolve) => {
    const done = () => {
      for (const type of ENGAGE_EVENTS) window.removeEventListener(type, done, { capture: true })
      engaged = true
      resolve()
    }
    // capture + passive: seen before any handler can stop it, and never delays the scroll itself
    for (const type of ENGAGE_EVENTS) window.addEventListener(type, done, { capture: true, passive: true })
  })
  return engaging
}

/**
 * True when heavy decoration (three.js scenes) may start: after the page is idle, and on a phone also after the first
 * interaction. Until then the still gradient and the flat covers stand in, so nothing is missing, only not moving.
 */
export function useDecorReady(): boolean {
  const idle = useIdle()
  const compact = useIsCompact()
  const [touched, setTouched] = useState(engaged)
  useEffect(() => {
    if (!compact || touched) return
    let alive = true
    void whenEngaged().then(() => alive && setTouched(true))
    return () => {
      alive = false
    }
  }, [compact, touched])
  return idle && (!compact || touched)
}

/** Test helper: forget that the page was idle or touched. */
export function resetIdleForTests(): void {
  ready = false
  waiting = null
  engaged = false
  engaging = null
}
