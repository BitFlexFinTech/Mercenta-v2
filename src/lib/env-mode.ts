export const ENV_MODE_COOKIE = 'mercenta_env_mode'

export type EnvMode = 'demo' | 'live'

/**
 * The toggle's stored value. DEFAULTS TO LIVE on purpose: a real brand must never
 * land on seeded data by accident. Demo Mode is opt-in by an admin.
 */
export function normaliseMode(value: string | undefined | null): EnvMode {
  return value === 'demo' ? 'demo' : 'live'
}