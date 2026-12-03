import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(cleanup)

// Tests never reach the network: the project window asks GitHub for the last update, and that must not depend on the
// connection or spend the real rate limit. Each test starts offline with an empty session cache; a test that needs an
// answer stubs fetch itself.
beforeEach(() => {
  sessionStorage.clear()
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('network disabled in tests'))))
})
afterEach(() => vi.unstubAllGlobals())

// jsdom reports en-US, but the site follows the browser language on a first visit: tests start from a Brazilian
// browser so the default stays Portuguese (AppState.test overrides this to check the detection itself)
Object.defineProperty(navigator, 'languages', { value: ['pt-BR', 'pt'], configurable: true })
Object.defineProperty(navigator, 'language', { value: 'pt-BR', configurable: true })

// jsdom has no canvas; make the probe quiet (tests that need a context mock it themselves)
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext

// scroll-linked effects observe sizes and visibility, which jsdom lacks
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}
window.ResizeObserver ??= NoopObserver as unknown as typeof ResizeObserver
window.IntersectionObserver ??= NoopObserver as unknown as typeof IntersectionObserver

// GSAP's ScrollTrigger queries media at import time; tests that care about reduced motion replace this
window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
  onchange: null,
})) as typeof window.matchMedia
