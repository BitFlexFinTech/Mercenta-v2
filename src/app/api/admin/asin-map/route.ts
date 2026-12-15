import { NextResponse } from 'next/server'
import { z } from 'zod'

import { writerFor } from '@/lib/data/queries'
import { getPortalSession } from '@/lib/data/session'

const bodySchema = z.union([
  z.object({ action: z.literal('assign'), skuId: z.string().uuid(), brandId: z.string().uuid() }),
  z.object({ action: z.literal('upload'), rows: z.array(z.record(z.string(), z.string())).min(1).max(500) })
])

function pick(row: Record<string, string>, names: string[]) {
  const lower: Record<string, string> = {}

  for (const [key, value] of Object.entries(row)) lower[key.trim().toLowerCase()] = value?.trim() ?? ''

  for (const name of names) if (lower[name]) return lower[name]

  return ''
}

export async function POST(request: Request) {
  const session = await getPortalSession()

  if (!session) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })
  if (session.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 })

  const parsed = bodySchema.safeParse(await request.json())

  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })

  const client = await writerFor(session)

  // ---- single assignment ----
  if (parsed.data.action === 'assign') {
    const { error } = await client
      .from('catalog_skus')
      .update({ brand_id: parsed.data.brandId })
      .eq('id', parsed.data.skuId)
      .eq('is_demo', session.isDemo)

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    return NextResponse.json({ ok: true })
  }

  // ---- bulk CSV: columns `asin` and `brand` (name or id) ----
  const { data: brands, error: brandError } = await client
    .from('brands')
    .select('id, name')
    .eq('is_demo', session.isDemo)

  if (brandError) return NextResponse.json({ error: brandError.message }, { status: 500 })

  const byName = new Map((brands ?? []).map(b => [String(b.name).trim().toLowerCase(), b.id as string]))
  const byId = new Set((brands ?? []).map(b => b.id as string))

  let created = 0
  let updated = 0
  const rejected: { asin: string; reason: string }[] = []

  for (const row of parsed.data.rows) {
    const asin = pick(row, ['asin', 'asin/fsn', 'fsn']).toUpperCase()
    const brandRef = pick(row, ['brand', 'brand name', 'brand id', 'brand_name'])

    if (!asin) {
      rejected.push({ asin: '(blank)', reason: 'No ASIN in the row' })
      continue
    }

    const brandId = byId.has(brandRef) ? brandRef : byName.get(brandRef.toLowerCase())

    if (!brandId) {
      rejected.push({ asin, reason: `Brand "${brandRef || '(blank)'}" does not exist for this mode` })
      continue
    }

    // The unique index is on upper(asin), so match case-insensitively and then insert or update.
    const { data: existing } = await client
      .from('catalog_skus')
      .select('id')
      .ilike('asin', asin)
      .eq('is_demo', session.isDemo)
      .maybeSingle()

    if (existing) {
      const { error } = await client
        .from('catalog_skus')
        .update({ brand_id: brandId })
        .eq('id', existing.id)
        .eq('is_demo', session.isDemo)

      if (error) rejected.push({ asin, reason: error.message })
      else updated++
      continue
    }

    const { error } = await client.from('catalog_skus').insert({
      brand_id: brandId,
      asin,
      product_title: `Amazon listing ${asin}`,
      review_status: 'Pending Mercenta Review',
      is_demo: session.isDemo
    })

    if (error) rejected.push({ asin, reason: error.message })
    else created++
  }

  return NextResponse.json({ created, updated, rejected })
}