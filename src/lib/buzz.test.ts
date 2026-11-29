import { afterEach, describe, expect, it, vi } from 'vitest'
import { buzz } from './buzz'

afterEach(() => {
  Reflect.deleteProperty(navigator, 'vibrate')
})

describe('buzz', () => {
  it('asks for a short vibration where the browser has one', () => {
    const vibrate = vi.fn(() => true)
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
    buzz()
    expect(vibrate).toHaveBeenCalledWith(15)
  })

  it('does nothing (and does not throw) without vibration, or when it is blocked', () => {
    expect(() => buzz()).not.toThrow()
    Object.defineProperty(navigator, 'vibrate', {
      value: () => {
        throw new Error('blocked')
      },
      configurable: true,
    })
    expect(() => buzz()).not.toThrow()
  })
})
