'use client'

import { Database, Radio } from 'lucide-react'

import { cn } from '@/lib/utils'
import { useEnvMode } from '@/providers/EnvModeProvider'

/**
 * The one control that decides which data set the portal reads.
 * Amber = demo/seeded. Emerald = live/production. Nothing else changes colour by mode.
 */
export function EnvModeToggle({ className }: { className?: string }) {
  const { mode, setMode, pending } = useEnvMode()

  return (
    <div
      data-testid='env-mode-toggle'
      role='group'
      aria-label='Data mode'
      className={cn('bg-muted/60 inline-flex items-center gap-0.5 rounded-full border p-0.5', className)}
    >
      <button
        type='button'
        data-testid='env-mode-demo'
        aria-pressed={mode === 'demo'}
        onClick={() => setMode('demo')}
        disabled={pending}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors',
          mode === 'demo'
            ? 'bg-amber-500/15 text-amber-700 ring-1 ring-amber-500/40 dark:text-amber-400'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <Database className='size-3.5' />
        DEMO MODE — Seeded Data
      </button>
      <button
        type='button'
        data-testid='env-mode-live'
        aria-pressed={mode === 'live'}
        onClick={() => setMode('live')}
        disabled={pending}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors',
          mode === 'live'
            ? 'bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/40 dark:text-emerald-400'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <Radio className='size-3.5' />
        LIVE MODE — Production Data
      </button>
    </div>
  )
}