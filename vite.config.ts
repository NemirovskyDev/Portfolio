import { defineConfig, type Plugin } from 'vitest/config'
import react from '@vitejs/plugin-react'

/**
 * Preloads the display font of the first screen. The browser otherwise finds it only after downloading and parsing the
 * CSS, so on a phone the name is first drawn in the fallback font and then jumps. The file name carries a hash, so the
 * tag is written after the build knows it. Latin only: the name and the Portuguese text never need the other subsets.
 */
function preloadDisplayFont(): Plugin {
  return {
    name: 'preload-display-font',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const file = Object.keys(ctx.bundle ?? {}).find((f) => /league-gothic-latin-400-normal[^/]*\.woff2$/.test(f))
        // a renamed package would silently lose the preload; fail the build instead so it is noticed
        if (!file) throw new Error('preload-display-font: League Gothic latin woff2 not found in the bundle')
        return [{ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `./${file}`, crossorigin: '' }, injectTo: 'head' }]
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), preloadDisplayFont()],
  base: './',
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
