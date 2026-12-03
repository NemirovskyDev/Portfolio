import { describe, it, expect, beforeEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { AppStateProvider, detectLang, useAppState } from './AppState'

const wrapper = ({ children }: { children: ReactNode }) => <AppStateProvider>{children}</AppStateProvider>

beforeEach(() => {
  localStorage.clear()
  document.documentElement.lang = 'pt-BR'
})

describe('detectLang', () => {
  it.each([
    [['pt-BR', 'en'], 'pt'],
    [['PT-pt'], 'pt'],
    [['en-GB', 'pt-BR'], 'en'],
    [['es-ES', 'pt-BR'], 'pt'], // first supported language in the list wins
    [['es-ES', 'fr'], 'en'], // nothing supported: English
    [[], 'pt'],
    [undefined, 'pt'],
  ] as const)('%j -> %s', (langs, expected) => {
    expect(detectLang(langs)).toBe(expected)
  })
})

describe('AppState', () => {
  it('starts in pt', () => {
    const { result } = renderHook(() => useAppState(), { wrapper })
    expect(result.current.lang).toBe('pt')
  })

  it('setLang updates document.documentElement.lang and persists', () => {
    const { result } = renderHook(() => useAppState(), { wrapper })
    act(() => result.current.setLang('en'))
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem('lang')).toBe('en')
  })

  it('restores the language from storage and ignores invalid values', () => {
    localStorage.setItem('lang', 'en')
    expect(renderHook(() => useAppState(), { wrapper }).result.current.lang).toBe('en')
    localStorage.setItem('lang', 'xx')
    expect(renderHook(() => useAppState(), { wrapper }).result.current.lang).toBe('pt')
  })

  it('keeps working for the session when localStorage throws', () => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = () => {
      throw new Error('blocked')
    }
    try {
      const { result } = renderHook(() => useAppState(), { wrapper })
      act(() => result.current.setLang('en'))
      expect(result.current.lang).toBe('en')
    } finally {
      Storage.prototype.setItem = original
    }
  })

  it('opens in English on a first visit from a foreign browser, but a saved choice wins', () => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'languages')!
    Object.defineProperty(navigator, 'languages', { value: ['en-US', 'en'], configurable: true })
    try {
      expect(renderHook(() => useAppState(), { wrapper }).result.current.lang).toBe('en')
      localStorage.setItem('lang', 'pt')
      expect(renderHook(() => useAppState(), { wrapper }).result.current.lang).toBe('pt')
    } finally {
      Object.defineProperty(navigator, 'languages', original)
    }
  })

  it('throws a clear error outside the provider', () => {
    expect(() => renderHook(() => useAppState())).toThrow(/AppStateProvider/)
  })
})
