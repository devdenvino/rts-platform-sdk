import { useAuth, type UserLink } from '@devdenvino/rts-platform-sdk'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar'
import { Link } from '@tanstack/react-router'
import { ChevronsUpDown, LogOut } from 'lucide-react'
import type { ReactNode } from 'react'

function initialsOf(name: string): string {
  let initials = ''
  for (const part of name.split(' ')) {
    initials += part.length > 1 ? part[0].toUpperCase() : ''
    if (initials.length > 2) break
  }
  return initials
}

/** The identity provider's `picture` is a URL, a data URL or bare base64. */
function pictureSrc(picture?: string): string | undefined {
  if (!picture) return undefined
  return picture.startsWith('http') || picture.startsWith('data:image') ? picture : `data:image/png;base64, ${picture}`
}

/**
 * The signed-in user with a menu: Profile, Status, Settings and so on (`links`, supplied by the open
 * app), a row for quick controls (`children`, e.g. theme and colour), and sign-out.
 */
export function UserMenu({ links = [], children }: { links?: UserLink[]; children?: ReactNode }) {
  const { user, isAuthenticated, signoutRedirect } = useAuth()
  const { isMobile } = useSidebar()
  if (!isAuthenticated || !user) return null

  const fullName = user.profile.name ?? user.profile.preferred_username ?? ''
  const firstName = user.profile.given_name || fullName.split(' ')[0] || 'User'
  const email = user.profile.email ?? ''
  const initials = initialsOf(fullName)
  const picture = pictureSrc(user.profile.picture)

  const identity = (
    <>
      <Avatar className="h-8 w-8 rounded-lg">
        <AvatarImage src={picture} alt={firstName} />
        <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
      </Avatar>
      <div className="grid flex-1 text-left text-sm leading-tight">
        <span className="truncate font-medium">{firstName}</span>
        <span className="truncate text-xs">{email}</span>
      </div>
    </>
  )

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" className="cursor-pointer data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground">
              {identity}
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg" side={isMobile ? 'bottom' : 'right'} align="end" sideOffset={4}>
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">{identity}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {links.map(({ title, href, icon: Icon }) => (
              <DropdownMenuItem key={href} asChild>
                <Link to={href}>
                  {Icon ? <Icon className="size-4" /> : null} {title}
                </Link>
              </DropdownMenuItem>
            ))}
            {links.length ? <DropdownMenuSeparator /> : null}
            {children ? (
              <>
                <div className="flex flex-row items-center gap-2 px-1 py-0.5">{children}</div>
                <DropdownMenuSeparator />
              </>
            ) : null}
            <DropdownMenuItem onClick={() => void signoutRedirect({ post_logout_redirect_uri: window.location.origin })}>
              <LogOut className="size-4" /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
