'use client'

import { useState } from 'react'

import { useRouter } from 'next/navigation'
import { AlertCircle, Loader2 } from 'lucide-react'

import { MercentaLockup } from '@/components/portal/PortalSidebar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/browser'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError(null)

    const supabase = createClient()
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password })

    if (signInError) {
      setError(signInError.message)
      setBusy(false)

      return
    }

    // Role decides the landing page. No profile row -> no portal access.
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle()

    if (!profile) {
      await supabase.auth.signOut()
      setError('This account has no access to the Mercenta portal.')
      setBusy(false)

      return
    }

    router.replace(profile.role === 'admin' ? '/admin' : '/dashboard')
    router.refresh()
  }

  return (
    <Card className='w-full max-w-sm'>
      <CardHeader className='gap-3'>
        <MercentaLockup />
        <div>
          <CardTitle className='text-xl'>Partner sign in</CardTitle>
          <CardDescription>Global Brands. UK Distribution. Smarter Growth.</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className='grid gap-4'>
          <div className='grid gap-2'>
            <Label htmlFor='email'>Email</Label>
            <Input
              id='email'
              name='email'
              type='email'
              autoComplete='email'
              required
              data-testid='login-email'
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder='you@brand.co.uk'
            />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='password'>Password</Label>
            <Input
              id='password'
              name='password'
              type='password'
              autoComplete='current-password'
              required
              data-testid='login-password'
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <p className='text-destructive flex items-start gap-2 text-sm' role='alert' data-testid='login-error'>
              <AlertCircle className='mt-0.5 size-4 shrink-0' />
              {error}
            </p>
          )}
          <Button type='submit' disabled={busy} data-testid='login-submit'>
            {busy && <Loader2 className='size-4 animate-spin' />}
            Sign in
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}