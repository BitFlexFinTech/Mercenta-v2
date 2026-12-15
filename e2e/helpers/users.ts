import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/**
 * Test logins are read from the owner's vault at run time — never hardcoded,
 * never committed. If the file is missing the suite fails loudly instead of
 * silently testing nothing.
 */
const VAULT = path.join(os.homedir(), '.config/mercenta/portal-v2-test-users.env')

function readVault(): Record<string, string> {
  if (!fs.existsSync(VAULT)) {
    throw new Error(
      `Missing test-user vault at ${VAULT}. Re-run the user creation step; the suite will not guess credentials.`
    )
  }

  const out: Record<string, string> = {}

  for (const line of fs.readFileSync(VAULT, 'utf8').split('\n')) {
    if (!line || line.startsWith('#')) continue

    const split = line.indexOf('=')

    if (split > 0) out[line.slice(0, split)] = line.slice(split + 1).trim()
  }

  return out
}

const vault = readVault()

function requireKey(key: string) {
  const value = vault[key]

  if (!value) throw new Error(`Vault is missing ${key}`)

  return value
}

export const BRAND_TEST_USER = {
  email: requireKey('BRAND_EMAIL'),
  password: requireKey('BRAND_PASSWORD')
}

export const ADMIN_TEST_USER = {
  email: requireKey('ADMIN_EMAIL'),
  password: requireKey('ADMIN_PASSWORD')
}