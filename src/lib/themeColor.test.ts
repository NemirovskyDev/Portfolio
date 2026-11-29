import { afterEach, describe, expect, it } from 'vitest'
import { setThemeColor } from './themeColor'

const meta = () => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!

afterEach(() => {
  setThemeColor(null)
})

describe('setThemeColor', () => {
  it('paints the browser bar and gives the page colour back on null', () => {
    document.head.insertAdjacentHTML('beforeend', '<meta name="theme-color" content="#07080d">')
    setThemeColor('#2f1324')
    expect(meta().content).toBe('#2f1324')
    setThemeColor(null)
    expect(meta().content).toBe('#07080d')
  })

  it('ignores anything that is not a hex colour', () => {
    setThemeColor('url(javascript:alert(1))')
    expect(meta().content).toBe('#07080d')
  })
})
