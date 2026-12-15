import { NextResponse } from 'next/server'
import { z } from 'zod'

import { writerFor } from '@/lib/data/queries'
import { getPortalSession } from '@/lib/data/session'

const bodySchema = z.object({ rows: z.array(z.record(z.string(), z.string())).min(1).max(500) })

/** CSV headers vary; accept the obvious spellings rather than failing silently. */
function pick(row: Record<string, string>, names: string[]) {
  const lower: Record<string, string> = {}

  for (const [key, value] of Object.entries(row)) lower[key.trim().toLowerCase()] = value?.trim() ?? ''

  for (const name of names) {
    const value = lower[name]

    if (value) return value
  }

  return ''
}

export async function POST(request: Request) {
  const session = await getPortalSession()

  if (!session) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })

  const parsed = bodySchema.safeParse(await request.json())

  if (!parsed.success) return NextResponse.json({ error: 'Expected a CSV with at least one row' }, { status: 400 })

  // A brand always writes to its own brand. An admin must say which brand; in demo we fall back to a demo brand.
  const brandId = session.brandId ?? (session.isDemo ? '11111111-1111-4111-8111-111111111111' : null)

  if (!brandId) return NextResponse.json({ error: 'No brand is linked to this account' }, { status: 400 })

  const rows = parsed.data.rows
    .map(row => ({
      brand_id: brandId,
      product_title: pick(row, ['product title', 'title', 'product_title', 'product']),
      ean_upc: pick(row, ['ean/upc barcode', 'ean', 'upc', 'barcode', 'ean_upc']),
      wholesale_price_gbp: Number(pick(row, ['wholesale price gbp', 'wholesale price', 'price']) || 0) || null,
      case_pack_qty: Number(pick(row, ['case pack qty', 'case pack', 'casepack']) || 0) || null,
      carton_weight_kg: Number(pick(row, ['carton weight kg', 'carton weight', 'weight']) || 0) || null,
      hs_code: pick(row, ['hs code', 'hs_code', 'hscode']),
      review_status: 'Pending Mercenta Review' as const,
      is_demo: session.isDemo
    }))
    .filter(row => row.product_title.length > 0)

  if (rows.length === 0) {
    return NextResponse.json({ error: 'No row had a Product Title, so nothing was submitted' }, { status: 400 })
  }

  const client = await writerFor(session)
  const { error } = await client.from('catalog_skus').insert(rows)

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  return NextResponse.json({ inserted: rows.length, isDemo: session.isDemo })
}