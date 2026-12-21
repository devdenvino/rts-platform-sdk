import { prefixHrefs, useAuth, useNav } from '@devdenvino/rts-platform-sdk'
import { Separator } from '@/components/ui/separator'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import type { ReactNode } from 'react'
import { AppSwitcher, type ShellApp } from './app-switcher'
import { NavItems } from './nav-items'
import { resourceAccess, visibleNav } from './nav-access'
import { UserMenu } from './user-menu'

export interface AppShellProps {
  /** Apps to switch between. Leave out for a standalone app: the switcher is not shown. */
  apps?: ShellApp[]
  /** Where "See all apps" goes. */
  seeAllHref?: string
  /** Shown in the top bar next to the sidebar button, e.g. breadcrumbs. */
  header?: ReactNode
  /** Extra items in the user menu, e.g. a theme switch. */
  userMenuItems?: ReactNode
  /** Shown in the sidebar header when there is no app switcher, e.g. the app's name. */
  brand?: ReactNode
  children: ReactNode
}

/**
 * Sidebar, app switcher, navigation and user menu. The menu comes from `useNav`, so an app (or a host
 * on its behalf) calls `setNavItems`. Render it inside the sign-in provider and `NavProvider`.
 */
export function AppShell({ apps, seeAllHref = '/', header, userMenuItems, brand, children }: AppShellProps) {
  const { user } = useAuth()
  const { navItems, endNavItems } = useNav()
  const access = resourceAccess(user?.access_token)
  // prefixHrefs adds the app's base path to its links.
  const nav = visibleNav(prefixHrefs(navItems), access)
  const endNav = visibleNav(prefixHrefs(endNavItems), access)
  const userLinks = navItems.userLinks?.map((link) => ({ ...link, href: `${navItems.basePath ?? ''}${link.href}` }))

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        {apps?.length || brand ? (
          <SidebarHeader>{apps?.length ? <AppSwitcher apps={apps} seeAllHref={seeAllHref} /> : brand}</SidebarHeader>
        ) : null}
        <SidebarContent>
          <div className="flex-1 overflow-y-auto">
            <NavItems items={nav} />
          </div>
          <div className="mt-auto">
            <NavItems items={endNav} />
          </div>
        </SidebarContent>
        <SidebarFooter>
          <UserMenu links={userLinks}>{userMenuItems}</UserMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset className="h-screen overflow-y-hidden">
        <header className="flex h-16 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            {header}
          </div>
        </header>
        <div className="h-0 flex-1 overflow-y-auto">
          <div className="flex w-full flex-col gap-4">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
