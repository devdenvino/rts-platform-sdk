import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { ChevronsUpDown, Plus } from 'lucide-react'
import type { ComponentType } from 'react'

/** An app the user can switch to. */
export interface ShellApp {
  title: string
  href: string
  description?: string
  logo: ComponentType<{ className?: string }>
}

/** Longest href prefix wins, so /billing/x selects Billing and /home selects Hub. */
function activeFor(apps: ShellApp[], pathname: string): ShellApp | undefined {
  return apps
    .filter((a) => a.href && (pathname === a.href || pathname.startsWith(a.href + '/')))
    .sort((a, b) => (b.href?.length ?? 0) - (a.href?.length ?? 0))[0] ?? apps[0]
}

export function AppSwitcher({ apps, seeAllHref }: { apps: ShellApp[]; seeAllHref: string }) {
  const { isMobile } = useSidebar()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const active = activeFor(apps, pathname)
  if (!active) return null

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <active.logo className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">{active.title}</span>
                <span className="truncate text-xs">{active.description}</span>
              </div>
              <ChevronsUpDown className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="min-w-56 rounded-lg"
            align="start"
            side={isMobile ? 'bottom' : 'right'}
            sideOffset={4}
          >
            <DropdownMenuLabel className="text-xs text-muted-foreground">Switch app</DropdownMenuLabel>
            {apps.map((app, i) => (
              <DropdownMenuItem
                key={app.title}
                onClick={() => void navigate({ to: app.href })}
                className="gap-2 p-2"
              >
                <div className="flex size-6 items-center justify-center rounded-sm border">
                  <app.logo className="size-4 shrink-0" />
                </div>
                {app.title}
                <DropdownMenuShortcut>⌘{i + 1}</DropdownMenuShortcut>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="gap-2 p-2" onClick={() => void navigate({ to: seeAllHref })}>
              <div className="flex size-6 items-center justify-center rounded-md border bg-background">
                <Plus className="size-4" />
              </div>
              <div className="font-medium text-muted-foreground">See all apps</div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
