import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { NavData, NavMenu } from './contract'

interface NavContextValue {
  navItems: NavData
  endNavItems: NavData
  setNavItems: (nav: NavData) => void
  setEndNavItems: (nav: NavData) => void
}

const NavContext = createContext<NavContextValue | null>(null)

/** Holds the menu an app wants shown. The shell reads it with `useNav`; the app writes it. */
export function NavProvider({ children }: { children: ReactNode }) {
  const [navItems, setNavItems] = useState<NavData>({ menuItems: [] })
  const [endNavItems, setEndNavItems] = useState<NavData>({ menuItems: [] })
  const value = useMemo(() => ({ navItems, endNavItems, setNavItems, setEndNavItems }), [navItems, endNavItems])
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>
}

export function useNav(): NavContextValue {
  const value = useContext(NavContext)
  if (!value) throw new Error('useNav must be used inside NavProvider.')
  return value
}

/** Puts the app's base path in front of every link, so a host can route `/billing/...` to the app. */
export function prefixHrefs({ menuItems, basePath = '' }: NavData): NavMenu[] {
  const prefix = (href?: string) => (href ? `${basePath}${href}` : href)
  return menuItems.map((item) => ({
    ...item,
    href: prefix(item.href),
    pageLinks: item.pageLinks?.map((link) => ({ ...link, href: prefix(link.href) })),
  }))
}
