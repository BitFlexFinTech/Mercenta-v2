'use client'

import { createContext, useCallback, useContext, useMemo, useState, useTransition } from 'react'
import type { ReactNode } from 'react'

import { useRouter } from 'next/navigation'

import type { EnvMode } from '@/lib/env-mode'
import { setEnvModeAction } from '@/app/(portal)/actions'

type EnvModeContextValue = {
  mode: EnvMode
  setMode: (mode: EnvMode) => void
  pending: boolean
}

const EnvModeContext = createContext<EnvModeContextValue | null>(null)

export function EnvModeProvider({ children, initialMode }: { children: ReactNode; initialMode: EnvMode }) {
  const [mode, setModeState] = useState<EnvMode>(initialMode)
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  const setMode = useCallback(
    (next: EnvMode) => {
      if (next === mode) return

      // The SERVER writes the cookie (setEnvModeAction). Writing it in the browser and
      // then refreshing races the request — the screen could say Demo while showing live data.
      setModeState(next)

      startTransition(async () => {
        await setEnvModeAction(next)
        router.refresh()
      })
    },
    [mode, router]
  )

  const value = useMemo(() => ({ mode, setMode, pending }), [mode, setMode, pending])

  return <EnvModeContext.Provider value={value}>{children}</EnvModeContext.Provider>
}

export function useEnvMode() {
  const ctx = useContext(EnvModeContext)

  if (!ctx) throw new Error('useEnvMode must be used inside EnvModeProvider')

  return ctx
}