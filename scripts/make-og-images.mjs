/**
 * Builds public/projetos/<id>/og.jpg: the 1200x630 picture LinkedIn, WhatsApp and X show when a project link is shared.
 * Made from each project's landscape backdrop (the covers are portrait), scaled to fill and cropped at the centre.
 * JPEG because LinkedIn does not reliably show WebP previews.
 *
 * Run from the project root after changing a backdrop or adding a project: node scripts/make-og-images.mjs
 * Needs ffmpeg on the PATH. The images are committed, so the site build never needs ffmpeg.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const projects = JSON.parse(readFileSync(join(root, 'src/data/projects.json'), 'utf8'))

let failed = 0
for (const p of projects) {
  // the same relative-path rule the site enforces, so a bad entry cannot write outside public/projetos
  if (!/^[\w-]+$/.test(p.id) || !/^projetos\/[\w-]+\/[\w\-.]+\.(webp|png|jpe?g)$/i.test(p.fundo)) {
    console.error(`skip ${p.id}: unexpected id or backdrop path`)
    failed++
    continue
  }
  const src = join(root, 'public', p.fundo)
  const out = join(root, 'public/projetos', p.id, 'og.jpg')
  if (!existsSync(src)) {
    console.error(`skip ${p.id}: ${p.fundo} not found`)
    failed++
    continue
  }
  // fill 1200x630 keeping the aspect ratio, then crop the centre; q:v 3 is high quality at ~100-200 kB
  const r = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-y', '-i', src, '-vf', 'scale=1200:630:force_original_aspect_ratio=increase,crop=1200:630', '-q:v', '3', out],
    { stdio: 'inherit' },
  )
  if (r.error || r.status !== 0) {
    console.error(`fail ${p.id}: ${r.error?.message ?? `ffmpeg exited with ${r.status}`}`)
    failed++
  } else {
    console.log(`ok   ${p.id}`)
  }
}
process.exitCode = failed ? 1 : 0
