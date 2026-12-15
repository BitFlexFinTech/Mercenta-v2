'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'

import { ENV_MODE_COOKIE, normaliseMode } from '@/lib/env-mode'

/**
 * The mode cookie is written by the SERVER, not by document.cookie.
 * Writing it in the browser and then calling router.refresh() races the RSC request,
 * which is exactly how a screen can say "Demo Mode" while still showing live data.
 */
export async function setEnvModeAction(mode: string) {
  const store = await cookies()

  store.set(ENV_MODE_COOKIE, normaliseMode(mode), {
    path: '/',
    maxAge: 31_536_000,
    sameSite: 'lax'
  })

  // Both trees read the cookie in their layout, so both must be refreshed.
  revalidatePath('/', 'layout')
}