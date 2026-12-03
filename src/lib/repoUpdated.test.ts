import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { fetchPushedAt, repoOf, useRepoUpdated } from './repoUpdated'

const ok = (body: unknown) => vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status: 200 })))
const link = (url: string) => ({ links: [{ label: 'Código', url }] })

describe('repoOf', () => {
  it('takes owner/name from the first GitHub link and ignores the rest', () => {
    expect(repoOf({ links: [{ label: 'Site', url: 'https://x.dev' }, { label: 'Código', url: 'https://github.com/NemirovskyDev/Jarvis' }] })).toBe('NemirovskyDev/Jarvis')
    expect(repoOf(link('https://github.com/a-b/c.d_e.git'))).toBe('a-b/c.d_e')
    expect(repoOf(link('https://github.com/a/b/'))).toBe('a/b')
  })

  it('returns null without a repository link or for anything that is not a plain repo address', () => {
    expect(repoOf({})).toBeNull()
    for (const url of ['https://github.com/NemirovskyDev', 'https://github.com/a/b/tree/main', 'http://github.com/a/b', 'https://github.com/a/b?x=1']) {
      expect(repoOf(link(url)), url).toBeNull()
    }
  })
})

describe('fetchPushedAt', () => {
  it('reads pushed_at from the public API and remembers it for the visit', async () => {
    const f = ok({ pushed_at: '2026-11-30T12:00:00Z' })
    expect((await fetchPushedAt('a/b', f))?.toISOString()).toBe('2026-11-30T12:00:00.000Z')
    expect(f).toHaveBeenCalledWith('https://api.github.com/repos/a/b', expect.objectContaining({ signal: expect.any(AbortSignal) }))
    await fetchPushedAt('a/b', f)
    expect(f).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['an error status (rate limit, private repo)', vi.fn(() => Promise.resolve(new Response('{}', { status: 403 })))],
    ['no network', vi.fn(() => Promise.reject(new Error('offline')))],
    ['no date', ok({})],
    ['a date that is not one', ok({ pushed_at: 'yesterday' })],
    ['a date in the future', ok({ pushed_at: '2999-01-01T00:00:00Z' })],
  ])('gives null on %s, and does not ask again in the same visit', async (_why, f) => {
    expect(await fetchPushedAt('a/b', f as typeof fetch)).toBeNull()
    expect(await fetchPushedAt('a/b', f as typeof fetch)).toBeNull()
    expect(f).toHaveBeenCalledTimes(1)
  })

  it('gives up after the timeout instead of waiting forever', async () => {
    vi.useFakeTimers()
    try {
      const hang = vi.fn((_u: string, init?: RequestInit) => new Promise<Response>((_r, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))))
      const p = fetchPushedAt('a/b', hang as typeof fetch)
      await vi.advanceTimersByTimeAsync(6000)
      expect(await p).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('useRepoUpdated', () => {
  it('is null without a repository and never calls GitHub', async () => {
    const { result } = renderHook(() => useRepoUpdated({}))
    await act(() => Promise.resolve())
    expect(result.current).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('shows the date once GitHub answers', async () => {
    vi.stubGlobal('fetch', ok({ pushed_at: '2026-11-30T12:00:00Z' }))
    const { result } = renderHook(() => useRepoUpdated(link('https://github.com/a/b')))
    await waitFor(() => expect(result.current?.toISOString()).toBe('2026-11-30T12:00:00.000Z'))
  })
})
