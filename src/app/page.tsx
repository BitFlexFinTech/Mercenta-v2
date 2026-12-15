import { redirect } from 'next/navigation'

import { getPortalSession } from '@/lib/data/session'

export const dynamic = 'force-dynamic'

/**
 * The root door. Opening http://localhost:5185/ must never land on the showcase's theme
 * generator: no session -> /login, brand -> /dashboard, admin -> /admin.
 * (The showcase pages still work at their own paths, e.g. /theme-generator.)
 */
export default async function RootPage() {
  const session = await getPortalSession()

  if (!session) redirect('/login')

  redirect(session.role === 'admin' ? '/admin' : '/dashboard')
}