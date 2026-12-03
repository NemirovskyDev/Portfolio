import { useEffect, useState } from 'react'
import type { Project } from './types'

/** Longest wait for GitHub; past it the line is simply not shown. */
export const REPO_TIMEOUT_MS = 6000
const CACHE_PREFIX = 'gh-pushed:'
// a repository that failed is remembered too, so reopening the window does not ask GitHub again in the same visit
const FAILED = 'none'

// owner and name as GitHub allows them; anything else is not asked for
const REPO_URL = /^https:\/\/github\.com\/([A-Za-z0-9-]+)\/([\w.-]+?)(?:\.git)?\/?$/

/** "owner/repo" of the project's first GitHub link, or null when it has none. */
export function repoOf(project: Pick<Project, 'links'>): string | null {
  for (const l of project.links ?? []) {
    const m = REPO_URL.exec(l.url)
    if (m) return `${m[1]}/${m[2]}`
  }
  return null
}

function readCache(repo: string): Date | null | undefined {
  try {
    const v = sessionStorage.getItem(CACHE_PREFIX + repo)
    if (v === null) return undefined
    if (v === FAILED) return null
    const d = new Date(v)
    return Number.isNaN(d.getTime()) ? undefined : d
  } catch {
    return undefined // storage blocked: just ask GitHub
  }
}

function writeCache(repo: string, value: string): void {
  try {
    sessionStorage.setItem(CACHE_PREFIX + repo, value)
  } catch {
    /* a visit without storage asks again next time, which is fine */
  }
}

/**
 * When the repository last received a push, from GitHub's public API (no key: 60 requests an hour per visitor, plenty
 * for one request per project per visit). Asked in the browser, not at build time, so the date is current even when the
 * portfolio itself has not been published for months. Any failure (offline, rate limit, private or renamed repository)
 * resolves to null and the window shows nothing.
 */
export async function fetchPushedAt(repo: string, fetchFn: typeof fetch = fetch): Promise<Date | null> {
  const cached = readCache(repo)
  if (cached !== undefined) return cached
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), REPO_TIMEOUT_MS)
  try {
    const res = await fetchFn(`https://api.github.com/repos/${repo}`, {
      signal: ctrl.signal,
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`)
    const body: unknown = await res.json()
    const pushed = typeof body === 'object' && body !== null ? (body as { pushed_at?: unknown }).pushed_at : undefined
    const date = typeof pushed === 'string' ? new Date(pushed) : null
    // a date in the future or unparseable would be a lie on the page
    if (!date || Number.isNaN(date.getTime()) || date.getTime() > Date.now() + 86_400_000) throw new Error('no usable pushed_at')
    writeCache(repo, date.toISOString())
    return date
  } catch {
    writeCache(repo, FAILED)
    return null
  } finally {
    clearTimeout(timer)
  }
}

/** The project's last push, once known; null while asking, without a repository, or after a failure. */
export function useRepoUpdated(project: Pick<Project, 'links'>): Date | null {
  const repo = repoOf(project)
  const [state, setState] = useState<{ repo: string | null; date: Date | null }>({ repo: null, date: null })
  useEffect(() => {
    if (!repo) return
    let alive = true
    void fetchPushedAt(repo).then((date) => alive && setState({ repo, date }))
    return () => {
      alive = false
    }
  }, [repo])
  // a result that belongs to the previous project is never shown for the next one
  return state.repo === repo ? state.date : null
}
