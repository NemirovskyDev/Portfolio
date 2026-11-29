import { createRef } from 'react'
import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { classifySwipe, useSwipe, type SwipeDirection } from './swipe'

const ALL: SwipeDirection[] = ['left', 'right', 'down']

describe('classifySwipe', () => {
  it.each([
    ['a long swipe to the left', { dx: -120, dy: 10, ms: 400 }, 'left'],
    ['a long swipe to the right', { dx: 90, dy: -20, ms: 400 }, 'right'],
    ['a long swipe down', { dx: 5, dy: 140, ms: 500 }, 'down'],
    ['a short but fast flick', { dx: -40, dy: 0, ms: 60 }, 'left'],
  ])('recognises %s', (_, g, expected) => {
    expect(classifySwipe(g, ALL)).toBe(expected)
  })

  it.each([
    ['a tap', { dx: 3, dy: 2, ms: 80 }],
    ['a short slow drag', { dx: -40, dy: 0, ms: 900 }],
    ['a diagonal drag', { dx: -100, dy: 90, ms: 300 }],
    ['an upward swipe (only down is a swipe)', { dx: 0, dy: -150, ms: 300 }],
  ])('ignores %s', (_, g) => {
    expect(classifySwipe(g, ALL)).toBeNull()
  })

  it('ignores a direction that is not allowed', () => {
    expect(classifySwipe({ dx: -120, dy: 0, ms: 300 }, ['down'])).toBeNull()
  })
})

function Probe({ onSwipe, enabled = true, canStart }: { onSwipe: (d: SwipeDirection) => void; enabled?: boolean; canStart?: () => boolean }) {
  const ref = createRef<HTMLDivElement>()
  useSwipe(ref, { onSwipe, directions: ALL, enabled, canStart })
  return <div ref={ref} data-testid="surface" />
}

const touch = (type: string, el: Element, x: number, y: number, extra = 0) => {
  const point = { clientX: x, clientY: y } as Touch
  const list = [point, ...Array.from({ length: extra }, () => point)]
  const e = new Event(type, { bubbles: true }) as TouchEvent
  Object.defineProperty(e, 'touches', { value: type === 'touchend' ? [] : list })
  Object.defineProperty(e, 'changedTouches', { value: [point] })
  el.dispatchEvent(e)
}

describe('useSwipe', () => {
  it('reports a swipe made with one finger', () => {
    const onSwipe = vi.fn()
    const { getByTestId } = render(<Probe onSwipe={onSwipe} />)
    const el = getByTestId('surface')
    touch('touchstart', el, 200, 100)
    touch('touchend', el, 80, 104)
    expect(onSwipe).toHaveBeenCalledWith('left')
  })

  it('does nothing when disabled', () => {
    const onSwipe = vi.fn()
    const { getByTestId } = render(<Probe onSwipe={onSwipe} enabled={false} />)
    const el = getByTestId('surface')
    touch('touchstart', el, 200, 100)
    touch('touchend', el, 80, 100)
    expect(onSwipe).not.toHaveBeenCalled()
  })

  it('ignores a pinch (two fingers)', () => {
    const onSwipe = vi.fn()
    const { getByTestId } = render(<Probe onSwipe={onSwipe} />)
    const el = getByTestId('surface')
    touch('touchstart', el, 200, 100, 1)
    touch('touchend', el, 80, 100)
    expect(onSwipe).not.toHaveBeenCalled()
  })

  it('ignores a gesture that canStart refuses', () => {
    const onSwipe = vi.fn()
    const { getByTestId } = render(<Probe onSwipe={onSwipe} canStart={() => false} />)
    const el = getByTestId('surface')
    touch('touchstart', el, 100, 50)
    touch('touchend', el, 100, 250)
    expect(onSwipe).not.toHaveBeenCalled()
  })
})
