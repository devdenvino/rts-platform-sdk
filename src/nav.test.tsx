// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { NavProvider, prefixHrefs, useNav } from './nav'

afterEach(cleanup)

describe('prefixHrefs', () => {
  it('prefixes links and page links, leaving missing hrefs alone', () => {
    const out = prefixHrefs({
      basePath: '/billing',
      menuItems: [{ title: 'A', href: '/a', pageLinks: [{ title: 'B', href: '/b' }, { title: 'C' }] }, { title: 'D' }],
    })
    expect(out[0]).toMatchObject({ href: '/billing/a', pageLinks: [{ href: '/billing/b' }, { href: undefined }] })
    expect(out[1].href).toBeUndefined()
  })
  it('does nothing without a base path', () => {
    expect(prefixHrefs({ menuItems: [{ title: 'A', href: '/a' }] })[0].href).toBe('/a')
  })
})

describe('NavProvider', () => {
  it('lets one component write the menu and another read it', () => {
    let set!: ReturnType<typeof useNav>['setNavItems']
    function Writer() { set = useNav().setNavItems; return null }
    function Reader() { return <p>{useNav().navItems.menuItems.map((m) => m.title).join(',') || 'empty'}</p> }
    render(<NavProvider><Writer /><Reader /></NavProvider>)
    expect(screen.getByText('empty')).toBeTruthy()
    act(() => set({ menuItems: [{ title: 'Home' }, { title: 'Notes' }] }))
    expect(screen.getByText('Home,Notes')).toBeTruthy()
  })
  it('fails clearly outside a provider', () => {
    function Bad() { useNav(); return null }
    expect(() => render(<Bad />)).toThrow(/NavProvider/)
  })
})
