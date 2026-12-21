import type { NavMenu } from '@devdenvino/rts-platform-sdk'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from '@/components/ui/sidebar'
import { Link, useRouterState } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'

function Item({ item }: { item: NavMenu }) {
  const path = useRouterState({ select: (s) => s.location.pathname })
  const links = item.pageLinks ?? []

  if (links.length === 0) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton asChild tooltip={item.title} isActive={path === item.href || path.startsWith(item.href + '/')}>
          <Link to={item.href}>
            {item.icon && <item.icon className="size-4" />}
            <span>{item.title}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }

  const inSection = links.some((l) => path === l.href || path.startsWith(l.href + '/'))
  return (
    // The section is open while the current page is inside it; the user can still open it by hand otherwise.
    <Collapsible asChild defaultOpen={inSection} key={String(inSection)} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={item.title}>
            {item.icon && <item.icon className="size-4" />}
            <span>{item.title}</span>
            <ChevronRight className="ml-auto size-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {links.map((l) => (
              <SidebarMenuSubItem key={l.href}>
                <SidebarMenuSubButton asChild isActive={path === l.href}>
                  <Link to={l.href}>
                    {l.icon && <l.icon className="size-4" />}
                    <span>{l.title}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

export function NavItems({ items }: { items: NavMenu[] }) {
  if (items.length === 0) return null
  return (
    <SidebarGroup>
      <SidebarMenu>
        {items.map((item) => (
          <Item key={item.href + item.title} item={item} />
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}
