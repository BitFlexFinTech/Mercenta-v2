import type { ReactNode } from 'react'

import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'

type Props = {
  title: string
  description: string
  icon?: ReactNode
  action?: ReactNode
  testId?: string
}

/**
 * The Live Mode answer to "no real rows yet". It never falls back to demo data —
 * it says so plainly and points at the action that would create realdata.
 */
export function EmptyState({ title, description, icon, action, testId }: Props) {
  return (
    <Empty className='rounded-lg border border-dashed' data-testid={testId ?? 'empty-state'}>
      <EmptyHeader>
        {icon && <EmptyMedia variant='icon'>{icon}</EmptyMedia>}
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  )
}