import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import seed from '../data/projects.json'
import { projectPageHtml, projectPagePath, SITE_URL } from './projectPage'

const p = { id: 'jarvis', titulo: { pt: 'Jarvis', en: 'Jarvis' }, resumo: { pt: 'Assistente "de voz" <local> & rápido', en: '' } }

describe('projectPageHtml', () => {
  it('carries absolute preview tags for the project and its 1200x630 picture', () => {
    const html = projectPageHtml(p)
    expect(html).toContain(`<meta property="og:url" content="${SITE_URL}p/jarvis/" />`)
    expect(html).toContain(`<meta property="og:image" content="${SITE_URL}projetos/jarvis/og.jpg" />`)
    expect(html).toContain('<title>Jarvis | Bernardo Nemirovsky</title>')
    expect(html).toContain('name="robots" content="noindex, follow"')
  })

  it('sends the visitor to the project window, relative so a local preview works too', () => {
    const html = projectPageHtml(p)
    expect(html).toContain('content="0; url=../../#/p/jarvis"')
    expect(html).toContain('location.replace("../../#/p/jarvis")')
    expect(html).toContain('<a href="../../#/p/jarvis">')
  })

  it('escapes the texts, so a quote or a tag in a summary cannot break the page', () => {
    const html = projectPageHtml(p)
    expect(html).toContain('Assistente &quot;de voz&quot; &lt;local&gt; &amp; rápido')
    expect(html).not.toContain('<local>')
  })

  it('refuses an id that could leave its folder or break the markup', () => {
    for (const id of ['../x', 'a b', 'x"y', '']) expect(() => projectPageHtml({ ...p, id })).toThrow(/unsafe/)
  })

  it('every seed project has its preview picture', () => {
    for (const { id } of seed) {
      expect(projectPagePath(id)).toBe(`p/${id}/`)
      expect(existsSync(resolve(__dirname, '../../public/projetos', id, 'og.jpg')), id).toBe(true)
    }
  })
})
