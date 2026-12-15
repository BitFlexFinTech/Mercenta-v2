'use client'

import { usePathname } from 'next/navigation'

import { isNavItemActive, type NavItem } from '@/config/portal-nav'
import { EnvModeToggle } from '@/components/portal/EnvModeToggle'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'

export function PortalHeader({ canSwitchMode, items }: { canSwitchMode: boolean; items: NavItem[] }) {
  const pathname = usePathname()
  const pageTitle = items.find(item => isNavItemActive(item, pathname))?.title ?? 'Portal'

  return (
    <header className='bg-background/80 sticky top-0 z-10 flex h-14 w-full shrink-0 items-center gap-3 border-b px-4 backdrop-blur'>
      <SidebarTrigger />
      <Separator orientation='vertical' className='h-5' />
      {/* keyed on pathname so assistive tech announces the new page, not the old one */}
      <p key={pathname} className='text-sm font-semibold' data-testid='page-title'>
        {pageTitle}
      </p>
      <div className='ms-auto flex items-center gap-2'>
        {canSwitchMode ? (
          <EnvModeToggle />
        ) : (
          <span
            data-testid='env-mode-locked'
            className='text-muted-foreground rounded-full border px-2.5 py-1 text-xs font-medium'
          >
            Live data only
          </span>
        )}
      </div>
    </header>
  )
}