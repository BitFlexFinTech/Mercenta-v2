'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

import { NavUser } from '@/components/examples/v4/components/NavUser'
import { NAV_ICONS } from '@/components/portal/nav-icons'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem
} from '@/components/ui/sidebar'
import { isNavItemActive, type NavItem, type PortalRole } from '@/config/portal-nav'
import { createClient } from '@/lib/supabase/browser'

export function MercentaLockup() {
  return (
    <div className='flex items-center gap-2.5 px-2 py-1'>
      <span className='bg-primary text-primary-foreground grid size-8 shrink-0 place-items-center rounded-md text-base font-black'>
        m.
      </span>
      <span className='grid leading-tight'>
        <span className='text-sm font-bold tracking-tight'>MERCENTA PARTNERS</span>
        <span className='text-sidebar-foreground/60 text-[10px] tracking-wide uppercase'>
          Global Brands · UK Distribution
        </span>
      </span>
    </div>
  )
}

type Props = {
  role: PortalRole
  items: NavItem[]
  workspace: string
  user: { name: string; email: string; avatar: string }
}

export function PortalSidebar({ role, items, workspace, user }: Props) {
  const pathname = usePathname()
  const router = useRouter()

  const signOut = async () => {
    await createClient().auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  return (
    <Sidebar collapsible='icon'>
      {/* Header: Mercenta ONLY. A partner brand name never appears here. */}
      <SidebarHeader>
        <MercentaLockup />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{role === 'admin' ? 'Mercenta Console' : 'Brand Portal'}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map(item => {
                const active = isNavItemActive(item, pathname)
                const Icon = NAV_ICONS[item.icon]

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                      <Link
                        href={item.href}
                        data-testid={`nav-item-${item.href}`}
                        data-active={active ? 'true' : 'false'}
                      >
                        <Icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer: the workspace (which MAY be a brand) and the signed-in user. */}
      <SidebarFooter className='gap-2'>
        <div className='border-sidebar-border rounded-md border px-3 py-2' data-testid='sidebar-workspace'>
          <p className='text-sidebar-foreground/60 text-[10px] tracking-wide uppercase'>
            {role === 'admin' ? 'Workspace · Admin' : 'Workspace · Brand Partner'}
          </p>
          <p className='truncate text-sm font-semibold'>{workspace}</p>
        </div>
        <NavUser user={user} onSignOut={signOut} showDemoItems={false} />
      </SidebarFooter>
    </Sidebar>
  )
}