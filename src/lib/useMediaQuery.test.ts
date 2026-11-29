import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useMediaQuery } from './useMediaQuery'

const original = window.matchMedia

/** A controllable matchMedia: `set(true)` flips the result and notifies listeners. */
function fakeMedia(initial: boolean) {
  let matches = initial
  const listeners = new Set<() => void>()
  window.matchMedia = ((query: string) => ({
    get matches() {
      return matches
    },
    media: query,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
    onchange: null,
  })) as unknown as typeof window.matchMedia
  return {
    set(value: boolean) {
      matches = value
      listeners.forEach((fn) => fn())
    },
    count: () => listeners.size,
  }
}

afterEach(() => {
  window.matchMedia = original
})

describe('useMediaQuery', () => {
  it('reports the current match and follows changes', () => {
    const media = fakeMedia(false)
    const { result } = renderHook(() => useMediaQuery('(max-width: 767px)'))
    expect(result.current).toBe(false)
    act(() => media.set(true))
    expect(result.current).toBe(true)
  })

  it('removes its listener on unmount', () => {
    const media = fakeMedia(true)
    const { unmount } = renderHook(() => useMediaQuery('(pointer: coarse)'))
    expect(media.count()).toBe(1)
    unmount()
    expect(media.count()).toBe(0)
  })

  it('is false when matchMedia does not exist', () => {
    vi.stubGlobal('matchMedia', undefined)
    const { result } = renderHook(() => useMediaQuery('(max-width: 767px)'))
    expect(result.current).toBe(false)
    vi.unstubAllGlobals()
  })
})
