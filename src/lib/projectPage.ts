import type { L10n } from './types'

/** Where the site is published. Social previews need absolute URLs; relative ones show no image on LinkedIn. */
export const SITE_URL = 'https://nemirovskydev.github.io/Portfolio/'

/** The fields a project page needs (a subset of Project, so the build can pass the raw JSON). */
export type PageProject = { id: string; titulo: L10n; resumo: L10n }

/** Path of a project's share page, relative to the site root: p/<id>/ */
export const projectPagePath = (id: string): string => `p/${id}/`

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/**
 * A tiny page per project, made at build time, for one job: when the link is shared, LinkedIn, WhatsApp and X read its
 * title, summary and picture (they do not run JavaScript, and a #hash link always shows the home page's preview).
 * A visitor is sent straight on to the project's window in the portfolio. Not indexed: the content lives in the site.
 */
export function projectPageHtml(p: PageProject, siteUrl: string = SITE_URL): string {
  if (!/^[\w-]+$/.test(p.id)) throw new Error(`projectPageHtml: unsafe project id "${p.id}"`)
  const title = escapeHtml(`${p.titulo.pt} | Bernardo Nemirovsky`)
  const desc = escapeHtml(p.resumo.pt)
  const pageUrl = escapeHtml(siteUrl + projectPagePath(p.id))
  const image = escapeHtml(`${siteUrl}projetos/${p.id}/og.jpg`)
  // relative, so it also works from a local preview of the build
  const target = `../../#/p/${p.id}`
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <meta name="description" content="${desc}" />
    <meta name="robots" content="noindex, follow" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Bernardo Nemirovsky" />
    <meta property="og:locale" content="pt_BR" />
    <meta property="og:url" content="${pageUrl}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${desc}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHtml(p.titulo.pt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${desc}" />
    <meta name="twitter:image" content="${image}" />
    <meta http-equiv="refresh" content="0; url=${target}" />
    <script>location.replace(${JSON.stringify(target)})</script>
    <style>body{margin:0;display:grid;place-content:center;min-height:100svh;padding:24px;font-family:system-ui,sans-serif;color:#f4f2ee;background:#08090c;text-align:center}a{color:#f5b83d}</style>
  </head>
  <body>
    <main>
      <h1>${escapeHtml(p.titulo.pt)}</h1>
      <p>${desc}</p>
      <p><a href="${target}">Abrir no portfólio</a></p>
    </main>
  </body>
</html>
`
}
