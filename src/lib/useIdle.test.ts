import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resetIdleForTests, useDecorReady, useIdle, whenEngaged, whenIdle } from './useIdle'

type IdleWindow = { requestIdleCallback?: unknown }

const originalMatchMedia = window.matchMedia

/** Makes the phone query match (or not); every other query stays false. */
function setCompact(compact: boolean) {
  window.matchMedia = ((query: string) => ({
    ...originalMatchMedia(query),
    matches: compact && query.includes('max-width: 767px'),
  })) as typeof window.matchMedia
}

afterEach(() => {
  resetIdleForTests()
  window.matchMedia = originalMatchMedia
  Reflect.deleteProperty(window, 'requestIdleCallback')
  vi.useRealTimers()
})

describe('whenIdle', () => {
  it('waits for the browser idle callback after load, with a timeout so a busy page still gets there', async () => {
    let fire: (() => void) | undefined
    const ric = vi.fn((cb: () => void) => {
      fire = cb
      return 1
    })
    ;(window as unknown as IdleWindow).requestIdleCallback = ric
    let resolved = false
    void whenIdle().then(() => (resolved = true))
    expect(ric).toHaveBeenCalledWith(expect.any(Function), { timeout: expect.any(Number) })
    await Promise.resolve()
    expect(resolved).toBe(false)
    fire?.()
    await Promise.resolve()
    expect(resolved).toBe(true)
  })

  it('falls back to a short timer where requestIdleCallback does not exist (Safari)', async () => {
    vi.useFakeTimers()
    let resolved = false
    void whenIdle().then(() => (resolved = true))
    await vi.advanceTimersByTimeAsync(299)
    expect(resolved).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(resolved).toBe(true)
  })

  it('is shared: a second caller does not schedule a second wait', () => {
    const ric = vi.fn(() => 1)
    ;(window as unknown as IdleWindow).requestIdleCallback = ric
    void whenIdle()
    void whenIdle()
    expect(ric).toHaveBeenCalledTimes(1)
  })
})

describe('useIdle', () => {
  it('is false first and true once the page is idle', async () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useIdle())
    expect(result.current).toBe(false)
    await act(() => vi.advanceTimersByTimeAsync(300))
    expect(result.current).toBe(true)
  })
})

describe('whenEngaged', () => {
  it.each(['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'])('resolves on the first %s, once for every caller', async (type) => {
    let a = false
    let b = false
    void whenEngaged().then(() => (a = true))
    void whenEngaged().then(() => (b = true))
    await Promise.resolve()
    expect(a).toBe(false)
    window.dispatchEvent(new Event(type))
    await Promise.resolve()
    expect([a, b]).toEqual([true, true])
  })
})

describe('useDecorReady', () => {
  it('on a large screen only waits for the idle moment', async () => {
    vi.useFakeTimers()
    setCompact(false)
    const { result } = renderHook(() => useDecorReady())
    await act(() => vi.advanceTimersByTimeAsync(300))
    expect(result.current).toBe(true)
  })

  it('on a phone also waits for the first touch or scroll', async () => {
    vi.useFakeTimers()
    setCompact(true)
    const { result } = renderHook(() => useDecorReady())
    await act(() => vi.advanceTimersByTimeAsync(5000))
    expect(result.current).toBe(false)
    await act(async () => {
      window.dispatchEvent(new Event('scroll'))
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(result.current).toBe(true)
  })

  it('on a phone, a touch before the idle moment still waits for idle', async () => {
    vi.useFakeTimers()
    setCompact(true)
    const { result } = renderHook(() => useDecorReady())
    await act(async () => {
      window.dispatchEvent(new Event('pointerdown'))
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(result.current).toBe(false)
    await act(() => vi.advanceTimersByTimeAsync(300))
    expect(result.current).toBe(true)
  })
})
