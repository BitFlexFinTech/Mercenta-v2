import type { ReactNode } from 'react'

import { PortalHeader } from '@/components/portal/PortalHeader'
import { PortalSidebar } from '@/components/portal/PortalSidebar'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { navForRole, type PortalRole } from '@/config/portal-nav'

type Props = {
  role: PortalRole
  workspace: string
  user: { name: string; email: string; avatar: string }
  canSwitchMode: boolean
  children: ReactNode
}

/**
 * The ONE portal shell. Brand and admin differ only by the nav list in
 * src/config/portal-nav.ts — never by duplicated markup.
 */
export function PortalShell({ role, workspace, user, canSwitchMode, children }: Props) {
  const items = navForRole(role)

  return (
    <SidebarProvider>
      <PortalSidebar role={role} items={items} workspace={workspace} user={user} />
      <SidebarInset>
        <PortalHeader canSwitchMode={canSwitchMode} items={items} />
        <main className='flex flex-1 flex-col gap-6 p-6'>{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}