import 'server-only'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ENV_MODE_COOKIE, normaliseMode, type EnvMode } from '@/lib/env-mode'
import { createClient } from '@/lib/supabase/server'

export type PortalSession = {
  mode: EnvMode
  isDemo: boolean
  userId: string
  email: string
  fullName: string
  role: 'admin' | 'brand'
  brandId: string | null
  workspace: string
}

/**
 * Reads the signed-in portal user and the chosen mode.
 * Returns null when the user has no portal.profiles row — which is the normal case
 * for someone who only exists in the shared auth pool from Mercenta App.
 */
export async function getPortalSession(): Promise<PortalSession | null> {
  const supabase = await createClient()

  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, brand_id, full_name, email')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile) return null

  const cookieStore = await cookies()
  const role = profile.role === 'admin' ? 'admin' : 'brand'

  // A brand user can never be put into Demo Mode, even by editing the cookie.
  const mode: EnvMode = role === 'admin' ? normaliseMode(cookieStore.get(ENV_MODE_COOKIE)?.value) : 'live'

  let workspace = 'Mercenta Control Tower'

  if (role === 'brand' && profile.brand_id) {
    const { data: brand } = await supabase.from('brands').select('name').eq('id', profile.brand_id).maybeSingle()

    workspace = brand?.name ?? 'Brand workspace'
  }

  return {
    mode,
    isDemo: mode === 'demo',
    userId: user.id,
    email: profile.email ?? user.email ?? '',
    fullName: profile.full_name ?? 'Portal user',
    role,
    brandId: profile.brand_id ?? null,
    workspace
  }
}

export async function requireSession(): Promise<PortalSession> {
  const session = await getPortalSession()

  if (!session) redirect('/login')

  return session
}

export async function requireAdmin(): Promise<PortalSession> {
  const session = await requireSession()

  if (session.role !== 'admin') redirect('/dashboard')

  return session
}