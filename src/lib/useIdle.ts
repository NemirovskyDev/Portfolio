import { useEffect, useState } from 'react'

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

/** Test helper: forget that the page was idle. */
export function resetIdleForTests(): void {
  ready = false
  waiting = null
}
