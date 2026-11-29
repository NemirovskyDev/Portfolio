import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resetIdleForTests, useIdle, whenIdle } from './useIdle'

type IdleWindow = { requestIdleCallback?: unknown }

afterEach(() => {
  resetIdleForTests()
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
