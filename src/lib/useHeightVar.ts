import { useLayoutEffect } from 'react'

/**
 * Keeps a CSS variable on `target` equal to the rendered height of `source`, in px. For layouts that must clear a bar
 * whose height is not fixed: it grows when the visitor enlarges the text, wraps a line, or gains a safe-area inset.
 * The getters are read once on mount (both elements must exist by then).
 */
export function useHeightVar(source: () => HTMLElement | null, target: () => HTMLElement | null, name: `--${string}`): void {
  useLayoutEffect(() => {
    const src = source()
    const dst = target()
    if (!src || !dst) return
    const write = () => dst.style.setProperty(name, `${Math.ceil(src.getBoundingClientRect().height)}px`)
    write()
    if (typeof ResizeObserver === 'undefined') return () => dst.style.removeProperty(name)
    const ro = new ResizeObserver(write)
    ro.observe(src)
    return () => {
      ro.disconnect()
      dst.style.removeProperty(name)
    }
    // the getters are stable in intent (they find fixed elements); re-running on every render would re-observe for nothing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name])
}
