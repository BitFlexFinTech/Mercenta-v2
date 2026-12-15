import type { ReactNode } from 'react'

import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: { absolute: 'Sign in — Mercenta Partners' }
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <div className='bg-muted/40 flex min-h-dvh w-full items-center justify-center p-4'>{children}</div>
}