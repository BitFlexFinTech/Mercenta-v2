'use server'

import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'

/**
 * One-click sign-in for LOCAL DEVELOPMENT only.
 *
 * The password never reaches the browser: the button asks this server action to sign in,
 * the action reads the credentials from the server environment, and the session cookie is
 * set server-side. In a production build this refuses outright, so the convenience cannot
 * become a hole.
 */
export async function quickSignIn(role: string): Promise<{ error: string } | undefined> {
  if (process.env.NODE_ENV !== 'development') {
    return { error: 'Quick sign-in is only available in development' }
  }

  const isAdmin = role === 'admin'
  const email = isAdmin ? process.env.DEMO_ADMIN_EMAIL : process.env.DEMO_BRAND_EMAIL
  const password = isAdmin ? process.env.DEMO_ADMIN_PASSWORD : process.env.DEMO_BRAND_PASSWORD

  if (!email || !password) {
    return {
      error: `Quick sign-in is not configured. Add DEMO_${isAdmin ? 'ADMIN' : 'BRAND'}_EMAIL and DEMO_${
        isAdmin ? 'ADMIN' : 'BRAND'
      }_PASSWORD to .env.local.`
    }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) return { error: error.message }

  // Returns nothing: redirect() throws a control-flow value that must NOT be caught.
  redirect(isAdmin ? '/admin' : '/dashboard')
}