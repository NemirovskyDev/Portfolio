import { defineConfig, type Plugin } from 'vitest/config'
import react from '@vitejs/plugin-react'
import projects from './src/data/projects.json'
import { projectPageHtml, projectPagePath } from './src/lib/projectPage'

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

/**
 * Writes one share page per project (p/<id>/index.html) next to the site. A shared #hash link always shows the home
 * page's preview, because link previews never run JavaScript; these pages give each project its own title, summary
 * and picture, then forward the visitor to the project's window.
 */
function projectPages(): Plugin {
  return {
    name: 'project-pages',
    apply: 'build',
    generateBundle() {
      for (const p of projects) this.emitFile({ type: 'asset', fileName: `${projectPagePath(p.id)}index.html`, source: projectPageHtml(p) })
    },
  }
}

export default defineConfig({
  plugins: [react(), preloadDisplayFont(), projectPages()],
  base: './',
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
