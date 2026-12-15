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

/** One of the three seeded demo brands — used when the test must not touch live data. */
export const DEMO_BRAND_RCL_ID = '11111111-1111-4111-8111-111111111111'

async function restJson<T>(pathname: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${URL_BASE}/rest/v1${pathname}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      'Accept-Profile': 'portal',
      'Content-Profile': 'portal',
      ...(init.headers ?? {})
    }
  })

  if (!res.ok) throw new Error(`fixture ${pathname} -> ${res.status}: ${await res.text()}`)

  return (await res.json()) as T
}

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

export async function seedQuarantinedOrder(poNumber: string, reason: string, asin = 'B0UNMAPPED1') {
  await rest('/quarantine_orders', {
    method: 'POST',
    body: JSON.stringify({
      po_number: poNumber,
      amazon_order_date: '2026-12-15',
      reason,
      payload: {
        purchaseOrderNumber: poNumber,
        orderDetails: { purchaseOrderDate: '2026-12-15' },
        orderItems: [{ asin, orderedQuantity: { amount: 40 }, netCost: { amount: 3.5, currencyCode: 'GBP' } }]
      },
      is_demo: false
    })
  })
}

export async function removeFixtures(poNumber: string) {
  // purchase_order_lines has ON DELETE CASCADE, so the order and its lines go together.
  await rest(`/purchase_orders?po_number=eq.${poNumber}`, { method: 'DELETE' })
  await rest(`/quarantine_orders?po_number=eq.${poNumber}`, { method: 'DELETE' })
}

/** Insert an ASIN -> brand mapping (a catalog_skus row) for either mode. */
export async function seedSkuMapping(
  asin: string,
  brandId: string,
  { approved, demo }: { approved: boolean; demo: boolean }
) {
  await rest('/catalog_skus', {
    method: 'POST',
    body: JSON.stringify({
      brand_id: brandId,
      asin,
      product_title: `E2E fixture ${asin}`,
      review_status: approved ? 'Approved' : 'Pending Mercenta Review',
      is_demo: demo
    })
  })
}

export async function removeSkuByAsin(asin: string, demo: boolean) {
  await rest(`/catalog_skus?asin=eq.${asin}&is_demo=eq.${demo}`, { method: 'DELETE' })
}

/** Did the order actually land, and in the right brand? */
export async function findPurchaseOrder(poNumber: string, demo: boolean) {
  const rows = await restJson<{ po_number: string; brand_id: string }[]>(
    `/purchase_orders?po_number=eq.${poNumber}&is_demo=eq.${demo}&select=po_number,brand_id`
  )

  return rows[0] ?? null
}