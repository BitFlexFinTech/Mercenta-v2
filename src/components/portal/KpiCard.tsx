import type { ReactNode } from 'react'

import Link from 'next/link'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

type Props = {
  label: string
  value: string
  hint?: string
  icon: ReactNode

  /** Every summary card must open something — a number with no drill-down is incomplete. */
  href: string
  testId: string
}

export function KpiCard({ label, value, hint, icon, href, testId }: Props) {
  return (
    <Link href={href} className='block rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'>
      <Card className='hover:border-primary/40 h-full transition-colors'>
        <CardHeader className='flex-row items-center justify-between gap-2 pb-2'>
          <CardTitle className='text-muted-foreground text-sm font-medium'>{label}</CardTitle>
          <span className='bg-primary/10 text-primary grid size-8 shrink-0 place-items-center rounded-md'>{icon}</span>
        </CardHeader>
        <CardContent className='grid gap-1'>
          <p className='text-2xl font-bold tracking-tight' data-testid={testId}>
            {value}
          </p>
          {hint && <p className='text-muted-foreground text-xs'>{hint}</p>}
        </CardContent>
      </Card>
    </Link>
  )
}