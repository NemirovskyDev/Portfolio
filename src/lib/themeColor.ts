/**
 * The colour phones paint their browser bar with (Chrome on Android, Safari on iOS 15+). The site's own tag in
 * index.html is the default; the project stage swaps it for the colour of the project on screen.
 */
let initial: string | null = null

function tag(): HTMLMetaElement | null {
  return document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
}

/** Paints the browser bar; `null` gives the page's own colour back. Only valid hex colours are written. */
export function setThemeColor(color: string | null): void {
  const meta = tag()
  if (!meta) return
  initial ??= meta.content
  const next = color && /^#[0-9a-f]{3,8}$/i.test(color) ? color : initial
  if (next && meta.content !== next) meta.content = next
}
