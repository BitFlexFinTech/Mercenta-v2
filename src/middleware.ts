import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

/** Routes that require a signed-in user. */
const PROTECTED = ['/dashboard', '/admin']

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      db: { schema: 'portal' },
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        }
      }
    }
  )

  // Refreshes the session if needed, and tells us who this is.
  const {
    data: { user }
  } = await supabase.auth.getUser()

  const path = request.nextUrl.pathname
  const isProtected = PROTECTED.some(prefix => path === prefix || path.startsWith(`${prefix}/`))

  if (isProtected && !user) {
    const url = request.nextUrl.clone()

    url.pathname = '/login'

    return NextResponse.redirect(url)
  }

  // Send each role to its own home, so /dashboard never shows an admin shell.
  if (user && (path === '/dashboard' || path === '/admin')) {
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
    const home = profile?.role === 'admin' ? '/admin' : '/dashboard'

    if (home !== path) {
      const url = request.nextUrl.clone()

      url.pathname = home

      return NextResponse.redirect(url)
    }
  }

  if (user && path === '/login') {
    const url = request.nextUrl.clone()

    url.pathname = '/dashboard'

    return NextResponse.redirect(url)
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)']
}