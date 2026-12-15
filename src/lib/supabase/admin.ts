import 'server-only'

import { createClient } from '@supabase/supabase-js'

/**
 * SERVICE ROLE — server only. This is the ONLY key that can read demo rows
 * (is_demo = true), because every RLS policy for a real session requires
 * is_demo = false. Import this file only from src/lib/data/**.
 *
 * `server-only` makes a client component importing it fail at BUILD time,
 * which is how the isolation rule is enforced rather than promised.
 */
function buildClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: 'portal' }
  })
}

type AdminClient = ReturnType<typeof buildClient>

let cached: AdminClient | null = null

export function createAdminClient(): AdminClient {
  if (!cached) cached = buildClient()

  return cached
}

export type { AdminClient }