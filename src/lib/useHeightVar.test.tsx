import { render } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useHeightVar } from './useHeightVar'

let resize: () => void = () => {}
class FakeResizeObserver {
  constructor(cb: () => void) {
    resize = cb
  }
  observe() {}
  disconnect() {}
}

function Probe() {
  const src = useRef<HTMLDivElement>(null)
  const dst = useRef<HTMLDivElement>(null)
  useHeightVar(() => src.current, () => dst.current, '--bar-h')
  return (
    <div ref={dst} data-testid="dst">
      <div ref={src} data-testid="src" />
    </div>
  )
}

afterEach(() => vi.unstubAllGlobals())

describe('useHeightVar', () => {
  it('writes the height of the source on the target, follows its resizes, and cleans up', () => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    let height = 120.2
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ height }) as DOMRect)
    const { getByTestId, unmount } = render(<Probe />)
    const dst = getByTestId('dst')
    expect(dst.style.getPropertyValue('--bar-h')).toBe('121px')
    height = 240
    resize()
    expect(dst.style.getPropertyValue('--bar-h')).toBe('240px')
    unmount()
    expect(dst.style.getPropertyValue('--bar-h')).toBe('')
    vi.restoreAllMocks()
  })
})
