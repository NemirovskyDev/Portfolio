import { useEffect, useState } from 'react'

/** One source of truth for what "phone" means; CSS uses the same 767px edge. */
export const COMPACT_QUERY = '(max-width: 767px)'
/** A finger, not a mouse: hover effects and tilt do not apply. */
export const COARSE_QUERY = '(pointer: coarse)'

const read = (query: string): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches

/** Live result of a media query; false where matchMedia does not exist (older test environments). */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => read(query))

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    onChange() // the query may have changed between render and effect
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])

  return matches
}

export const useIsCompact = (): boolean => useMediaQuery(COMPACT_QUERY)
