import type { Metadata } from 'next'

import { LoginForm } from '@/components/portal/LoginForm'
import { MercentaLockup } from '@/components/portal/PortalSidebar'
import { QuickSignIn } from '@/components/portal/QuickSignIn'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export const metadata: Metadata = {
  title: { absolute: 'Sign in — Mercenta Partners' }
}

export default function LoginPage() {
  // Server-side gate: in a production build the quick sign-in is never rendered at all.
  const isDev = process.env.NODE_ENV === 'development'
  const adminEmail = process.env.DEMO_ADMIN_EMAIL ?? 'admin@mercenta.co.uk'
  const brandEmail = process.env.DEMO_BRAND_EMAIL ?? 'brand@rclfoods.co.uk'

  return (
    <Card className='w-full max-w-sm'>
      <CardHeader className='gap-3'>
        <MercentaLockup />
        <div>
          <CardTitle className='text-xl'>Partner sign in</CardTitle>
          <CardDescription>Global Brands. UK Distribution. Smarter Growth.</CardDescription>
        </div>
      </CardHeader>
      <CardContent className='grid gap-5'>
        <LoginForm />
        {isDev && <QuickSignIn adminEmail={adminEmail} brandEmail={brandEmail} />}
      </CardContent>
    </Card>
  )
}