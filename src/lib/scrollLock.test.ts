import { afterEach, describe, expect, it, vi } from 'vitest'
import { lockScroll } from './scrollLock'

const original = window.matchMedia
const media = (coarse: boolean) => {
  window.matchMedia = ((query: string) => ({ matches: coarse && query.includes('coarse'), media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
}

afterEach(() => {
  window.matchMedia = original
  document.body.removeAttribute('style')
  vi.restoreAllMocks()
})

describe('lockScroll', () => {
  it('hides the body overflow for a mouse and puts the previous value back', () => {
    media(false)
    document.body.style.overflow = 'auto'
    const unlock = lockScroll()
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.body.style.position).toBe('')
    unlock()
    expect(document.body.style.overflow).toBe('auto')
  })

  it('pins the body at the current offset on touch devices and restores the scroll position', () => {
    media(true)
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(420)
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const unlock = lockScroll()
    expect(document.body.style.position).toBe('fixed')
    expect(document.body.style.top).toBe('-420px')
    unlock()
    expect(document.body.style.position).toBe('')
    expect(document.body.style.top).toBe('')
    expect(scrollTo).toHaveBeenCalledWith(0, 420)
  })

  it('stays locked until the last of two overlapping locks is released', () => {
    media(false)
    const first = lockScroll()
    const second = lockScroll()
    first()
    expect(document.body.style.overflow).toBe('hidden')
    second()
    expect(document.body.style.overflow).toBe('')
  })

  it('ignores a second call to the same unlock function', () => {
    media(false)
    const outer = lockScroll()
    const inner = lockScroll()
    inner()
    inner()
    expect(document.body.style.overflow).toBe('hidden')
    outer()
    expect(document.body.style.overflow).toBe('')
  })
})
