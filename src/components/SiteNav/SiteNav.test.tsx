import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import contact from '../../data/contact.json'
import { AppStateProvider } from '../../state/AppState'
import { LangToggle } from '../LangToggle'
import { SiteNav } from './SiteNav'

beforeEach(() => {
  localStorage.clear() // a language chosen in one test must not leak into the next
})

describe('SiteNav résumé link', () => {
  it('downloads the PDF in the active language', () => {
    render(
      <AppStateProvider>
        <LangToggle />
        <SiteNav />
      </AppStateProvider>,
    )
    const pt = screen.getByRole('link', { name: /Currículo/ })
    expect(pt).toHaveAttribute('href', contact.resume.pt)
    expect(pt).toHaveAttribute('download')
    expect(pt).toHaveAccessibleName(/PDF/)

    fireEvent.click(screen.getByRole('button', { name: /mudar idioma para inglês/ }))
    expect(screen.getByRole('link', { name: /Résumé/ })).toHaveAttribute('href', contact.resume.en)
  })

  it('points at files that ship with the site, inside downloads/', () => {
    for (const path of Object.values(contact.resume)) {
      expect(path).toMatch(/^downloads\/[a-z-]+\.pdf$/)
      expect(existsSync(resolve(__dirname, '../../../public', path))).toBe(true)
    }
  })
})
