import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Lang } from '../lib/types'
import { safeGet, safeSet } from '../lib/storage'

type AppState = {
  lang: Lang
  setLang: (l: Lang) => void
}

const Ctx = createContext<AppState | null>(null)

/**
 * First visit (nothing saved): follow the browser's preferred languages, in order. Portuguese or English wins as soon
 * as it appears; any other language gets English, the one a foreign recruiter is most likely to read. No list at all
 * (old or locked-down browser) keeps Portuguese, the site's own language.
 */
export function detectLang(languages: readonly string[] | undefined): Lang {
  if (!languages?.length) return 'pt'
  for (const tag of languages) {
    const base = tag.toLowerCase().split('-')[0]
    if (base === 'pt' || base === 'en') return base
  }
  return 'en'
}

const readLang = (): Lang => {
  const v = safeGet('lang')
  if (v === 'en' || v === 'pt') return v
  // navigator.languages can be missing or empty; navigator.language is the single-value fallback
  const langs = navigator.languages?.length ? navigator.languages : navigator.language ? [navigator.language] : []
  return detectLang(langs)
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang)

  useEffect(() => {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en'
  }, [lang])

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    safeSet('lang', l)
  }, [])

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAppState(): AppState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider')
  return ctx
}
