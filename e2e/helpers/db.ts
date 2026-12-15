import fs from 'node:fs'
import path from 'node:path'

/**
 * Test fixtures written straight to the database with the service key, then removed.
 * PostgREST reaches a custom schema through the Accept-Profile / Content-Profile headers.
 * Credentials are read at run time from .env.local — never committed.
 */
const ENV_PATH = path.join(process.cwd(), '.env.local')

function env(key: string) {
  const line = fs
    .readFileSync(ENV_PATH, 'utf8')
    .split('\n')
    .find(row => row.startsWith(`${key}=`))

  if (!line) throw new Error(`.env.local is missing ${key}`)

  return line.slice(key.length + 1).trim().replace(/^"|"$/g, '')
}

const URL_BASE = env('NEXT_PUBLIC_SUPABASE_URL')
const SERVICE_KEY = env('SUPABASE_SERVICE_ROLE_KEY')

/** The live (non-demo) brand created during setup. */
export const LIVE_BRAND_ID = '99999999-9999-4999-8999-999999999999'

async function rest(pathname: string, init: RequestInit = {}) {
  const res = await fetch(`${URL_BASE}/rest/v1${pathname}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      'Accept-Profile': 'portal',
      'Content-Profile': 'portal',
      Prefer: 'return=minimal,resolution=merge-duplicates',
      ...(init.headers ?? {})
    }
  })

  if (!res.ok) throw new Error(`fixture ${pathname} -> ${res.status}: ${await res.text()}`)
}

export async function seedMappedPurchaseOrder(poNumber: string) {
  await rest('/purchase_orders', {
    method: 'POST',
    body: JSON.stringify({
      po_number: poNumber,
      brand_id: LIVE_BRAND_ID,
      order_date: '2026-12-15',
      ordered_units: 120,
      accepted_units: 120,
      wholesale_total_gbp: 480,
      status: 'new',
      is_demo: false
    })
  })
}

export async function seedQuarantinedOrder(poNumber: string, reason: string) {
  await rest('/quarantine_orders', {
    method: 'POST',
    body: JSON.stringify({
      po_number: poNumber,
      amazon_order_date: '2026-12-15',
      reason,
      payload: { purchaseOrderNumber: poNumber, orderItems: [{ asin: 'B0UNMAPPED1' }] },
      is_demo: false
    })
  })
}

export async function removeFixtures(poNumber: string) {
  // purchase_order_lines has ON DELETE CASCADE, so the order and its lines go together.
  await rest(`/purchase_orders?po_number=eq.${poNumber}`, { method: 'DELETE' })
  await rest(`/quarantine_orders?po_number=eq.${poNumber}`, { method: 'DELETE' })
}