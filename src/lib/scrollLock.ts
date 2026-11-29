import { COARSE_QUERY } from './useMediaQuery'

// Windows can overlap (a print over the project window), so the lock is counted: only the first lock applies it and only the last unlock lifts it.
let locks = 0
let restore: (() => void) | null = null

const touchDevice = (): boolean => typeof window.matchMedia === 'function' && window.matchMedia(COARSE_QUERY).matches

/**
 * Stops the page behind a window from scrolling and returns the function that lifts the lock.
 * `overflow: hidden` is enough for a mouse; iOS Safari ignores it on the body and keeps scrolling the page under the sheet,
 * so on touch devices the body is pinned with `position: fixed` at the current offset and the offset is restored afterwards.
 */
export function lockScroll(): () => void {
  if (locks === 0) {
    const body = document.body
    const before = { overflow: body.style.overflow, position: body.style.position, top: body.style.top, left: body.style.left, right: body.style.right, width: body.style.width }
    const y = window.scrollY
    const pin = touchDevice()
    body.style.overflow = 'hidden'
    if (pin) {
      body.style.position = 'fixed'
      body.style.top = `${-y}px`
      body.style.left = '0'
      body.style.right = '0'
      body.style.width = '100%'
    }
    restore = () => {
      Object.assign(body.style, before)
      if (pin) window.scrollTo(0, y)
    }
  }
  locks += 1

  let released = false
  return () => {
    if (released) return // a double call (StrictMode, cleanup plus close) must not unbalance the count
    released = true
    locks -= 1
    if (locks === 0) {
      restore?.()
      restore = null
    }
  }
}
