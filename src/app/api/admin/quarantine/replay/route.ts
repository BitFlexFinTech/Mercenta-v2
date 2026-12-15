import { NextResponse } from 'next/server'

import { planOrder, type AmazonOrder, type AsinMapEntry } from '@/lib/data/amazon-import'
import { writerFor } from '@/lib/data/queries'
import { getPortalSession } from '@/lib/data/session'

/**
 * Re-check the quarantine queue against the CURRENT ASIN map.
 *
 * Why this exists: an order is held back when its ASINs cannot be attributed to one
 * brand. Fixing the map does not by itself rescue that order — Amazon may have moved it
 * outside the sync window. This re-runs the same planner on the stored raw payload, so a
 * corrected mapping imports the order immediately, and nothing has to be re-downloaded.
 */
export async function POST() {
  const session = await getPortalSession()

  if (!session) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })
  if (session.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 })

  const client = await writerFor(session)

  const { data: skus, error: mapError } = await client
    .from('catalog_skus')
    .select('asin, brand_id, review_status')
    .eq('is_demo', session.isDemo)
    .not('asin', 'is', null)

  if (mapError) return NextResponse.json({ error: `Could not read the ASIN map: ${mapError.message}` }, { status: 500 })

  const asinMap = new Map<string, AsinMapEntry>(
    (skus ?? []).map(sku => [
      String(sku.asin).toUpperCase(),
      { brandId: sku.brand_id as string, approved: sku.review_status === 'Approved' }
    ])
  )

  const { data: rows, error: queueError } = await client
    .from('quarantine_orders')
    .select('id, po_number, payload')
    .eq('is_demo', session.isDemo)

  if (queueError) return NextResponse.json({ error: `Could not read the queue: ${queueError.message}` }, { status: 500 })

  let replayed = 0
  let stillWaiting = 0
  const updatedReasons: { poNumber: string; reason: string }[] = []

  for (const row of rows ?? []) {
    const order = row.payload as AmazonOrder
    const plan = planOrder(order, asinMap)

    if (plan.kind === 'quarantine') {
      stillWaiting++

      // Keep the reason current so the admin sees the present cause, not the original one.
      await client
        .from('quarantine_orders')
        .update({ reason: plan.reason })
        .eq('id', row.id)
        .eq('is_demo', session.isDemo)

      updatedReasons.push({ poNumber: plan.poNumber, reason: plan.reason })
      continue
    }

    const { data: po, error: poError } = await client
      .from('purchase_orders')
      .upsert(
        {
          po_number: plan.poNumber,
          brand_id: plan.brandId,
          order_date: plan.orderDate,
          ordered_units: plan.orderedUnits,
          accepted_units: 0,
          wholesale_total_gbp: plan.wholesaleTotal,
          status: 'new',
          is_demo: session.isDemo
        },
        { onConflict: 'po_number,brand_id,is_demo' }
      )
      .select('id')
      .single()

    if (poError || !po) {
      stillWaiting++
      updatedReasons.push({ poNumber: plan.poNumber, reason: `Still cannot save: ${poError?.message ?? 'unknown'}` })
      continue
    }

    await client.from('purchase_order_lines').delete().eq('po_id', po.id)
    await client.from('purchase_order_lines').insert(
      plan.lines.map(line => ({
        po_id: po.id,
        asin: line.asin,
        units_ordered: line.unitsOrdered,
        units_accepted: 0,
        unit_price_gbp: line.unitPrice,
        is_demo: session.isDemo
      }))
    )

    await client
      .from('quarantine_orders')
      .delete()
      .eq('id', row.id)
      .eq('is_demo', session.isDemo)

    replayed++
  }

  return NextResponse.json({ replayed, stillWaiting, updatedReasons })
}