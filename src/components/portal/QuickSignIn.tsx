'use client'

import { useState, useTransition } from 'react'

import { Loader2, ShieldCheck, Store } from 'lucide-react'

import { quickSignIn } from '@/app/(auth)/actions'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

/** Development-only shortcuts. The password never leaves the server. */
export function QuickSignIn({ adminEmail, brandEmail }: { adminEmail: string; brandEmail: string }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const go = (role: 'admin' | 'brand') => {
    setError(null)

    startTransition(async () => {
      const result = await quickSignIn(role)

      if (result?.error) setError(result.error)
    })
  }

  return (
    <div className='grid gap-3' data-testid='quick-sign-in'>
      <div className='flex items-center gap-3'>
        <Separator className='flex-1' />
        <span className='text-muted-foreground text-xs tracking-wide uppercase'>Local development</span>
        <Separator className='flex-1' />
      </div>

      <Button
        type='button'
        variant='outline'
        onClick={() => go('admin')}
        disabled={pending}
        data-testid='quick-sign-in-admin'
      >
        {pending ? <Loader2 className='size-4 animate-spin' /> : <ShieldCheck className='size-4' />}
        Quick Sign In: Admin ({adminEmail})
      </Button>

      <Button
        type='button'
        variant='outline'
        onClick={() => go('brand')}
        disabled={pending}
        data-testid='quick-sign-in-brand'
      >
        {pending ? <Loader2 className='size-4 animate-spin' /> : <Store className='size-4' />}
        Quick Sign In: Brand ({brandEmail})
      </Button>

      <p className='text-muted-foreground text-xs'>
        These two buttons appear in development only and never in a production build.
      </p>

      {error && (
        <p className='text-destructive text-sm' role='alert' data-testid='quick-sign-in-error'>
          {error}
        </p>
      )}
    </div>
  )
}