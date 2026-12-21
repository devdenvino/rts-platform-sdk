import { useAuth, type UserLink } from '@devdenvino/rts-platform-sdk'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar'
import { ChevronsUpDown, LogOut } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
}

/** The signed-in user and sign-out. `links` come from the open app (Profile, Settings); `children` are extra items, e.g. a theme switch. */
export function UserMenu({ links = [], children }: { links?: UserLink[]; children?: ReactNode }) {
  const { user, signoutRedirect } = useAuth()
  const { isMobile } = useSidebar()
  const name = user?.profile.name ?? user?.profile.preferred_username ?? 'User'
  const email = user?.profile.email ?? ''

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent">
              <Avatar className="size-8 rounded-lg">
                <AvatarFallback className="rounded-lg">{initials(name)}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">{name}</span>
                <span className="truncate text-xs">{email}</span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="min-w-56 rounded-lg" side={isMobile ? 'bottom' : 'right'} align="end" sideOffset={4}>
            <DropdownMenuLabel className="text-xs text-muted-foreground">{email || name}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {links.map(({ title, href, icon: Icon }) => (
              <DropdownMenuItem key={href} asChild>
                <Link to={href}>
                  {Icon ? <Icon className="size-4" /> : null} {title}
                </Link>
              </DropdownMenuItem>
            ))}
            {links.length ? <DropdownMenuSeparator /> : null}
            {children}
            {children ? <DropdownMenuSeparator /> : null}
            <DropdownMenuItem onClick={() => void signoutRedirect()}>
              <LogOut className="size-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
