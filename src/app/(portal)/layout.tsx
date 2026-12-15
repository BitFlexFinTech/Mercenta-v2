import type { ReactNode } from 'react'

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { PortalShell } from '@/components/portal/PortalShell'
import { getPortalSession } from '@/lib/data/session'
import { EnvModeProvider } from '@/providers/EnvModeProvider'

export const metadata: Metadata = {
  // absolute: bypasses the showcase's "%s - Shadcn Studio" template so the tab never lies
  title: { absolute: 'Mercenta Partners — Vendor Portal' },
  description: 'Global Brands. UK Distribution. Smarter Growth.'
}

// Session cookie + mode cookie are read on every request.
export const dynamic = 'force-dynamic'

export default async function PortalLayout({ children }: { children: ReactNode }) {
  const session = await getPortalSession()

  // No signed-in user, or a user with no portal.profiles row -> no portal access.
  if (!session) redirect('/login')

  return (
    <EnvModeProvider initialMode={session.mode}>
      <PortalShell
        role={session.role}
        workspace={session.workspace}
        user={{ name: session.fullName, email: session.email, avatar: '' }}
        canSwitchMode={session.role === 'admin'}
      >
        {children}
      </PortalShell>
    </EnvModeProvider>
  )
}