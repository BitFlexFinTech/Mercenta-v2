import { NextResponse } from 'next/server'

import { planOrder, type AmazonOrder, type AsinMapEntry } from '@/lib/data/amazon-import'
import { writerFor } from '@/lib/data/queries'
import { getPortalSession } from '@/lib/data/session'

const LWA_URL = 'https://api.amazon.com/auth/o2/token'

/**
 * Amazon SP-API sync.
 *   1. exchange the refresh token for an access token
 *   2. read Vendor Central purchase orders
 *   3. import a PO ONLY when every line ASIN maps to one approved brand
 *      (see src/lib/data/amazon-import.ts); quarantine everything else
 *
 * An order that cannot be attributed to exactly one brand never reaches
 * portal.purchase_orders, so no partner can ever see another partner's data.
 */
export async function POST() {
  const session = await getPortalSession()

  if (!session) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })
  if (session.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 })

  if (session.isDemo) {
    return NextResponse.json({
      demo: true,
      message: 'Demo Mode — no real Amazon request was made. Switch to Live Mode to sync.'
    })
  }

  const clientId = process.env.AMAZON_SP_CLIENT_ID
  const clientSecret = process.env.AMAZON_SP_CLIENT_SECRET
  const refreshToken = process.env.AMAZON_SP_REFRESH_TOKEN
  const host = process.env.AMAZON_SP_API_HOST ?? 'https://sellingpartnerapi-eu.amazon.com'

  if (!clientId || !clientSecret || !refreshToken) {
    return NextResponse.json({ error: 'Amazon SP-API credentials are not configured' }, { status: 500 })
  }

  let accessToken: string

  try {
    const tokenRes = await fetch(LWA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: clientId,
        client_secret: clientSecret
      }),
      cache: 'no-store'
    })

    const tokenBody = await tokenRes.json()

    if (!tokenRes.ok) {
      return NextResponse.json(
        {
          error: 'Amazon refused the LWA token request',
          status: tokenRes.status,
          amazonError: tokenBody?.error,
          amazonDescription: tokenBody?.error_description
        },
        { status: 502 }
      )
    }

    accessToken = tokenBody.access_token
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? `Could not reach Amazon: ${error.message}` : 'Could not reach Amazon' },
      { status: 502 }
    )
  }

  const createdAfter = new Date(Date.now() - 30 * 86_400_000).toISOString()
  const ordersUrl = `${host}/vendor/orders/v1/purchaseOrders?createdAfter=${encodeURIComponent(createdAfter)}&pageSize=50`

  let orders: AmazonOrder[]

  try {
    const ordersRes = await fetch(ordersUrl, {
      headers: { 'x-amz-access-token': accessToken, Accept: 'application/json' },
      cache: 'no-store'
    })

    const ordersBody = await ordersRes.json()

    if (!ordersRes.ok) {
      return NextResponse.json(
        {
          tokenOk: true,
          error: 'Amazon accepted the token but refused the vendor orders request',
          status: ordersRes.status,
          amazonError: ordersBody?.errors?.[0]?.code,
          amazonMessage: ordersBody?.errors?.[0]?.message
        },
        { status: 502 }
      )
    }

    orders = ordersBody?.payload?.orders ?? []
  } catch (error) {
    return NextResponse.json(
      { tokenOk: true, error: error instanceof Error ? error.message : 'Could not reach Amazon' },
      { status: 502 }
    )
  }

  // ---- 3. The ASIN -> brand map, read from the database (live rows only) ----
  const client = await writerFor(session)

  const { data: skus, error: mapError } = await client
    .from('catalog_skus')
    .select('asin, brand_id, review_status')
    .eq('is_demo', false)
    .not('asin', 'is', null)

  if (mapError) {
    return NextResponse.json({ error: `Could not read the ASIN map: ${mapError.message}` }, { status: 500 })
  }

  const asinMap = new Map<string, AsinMapEntry>(
    (skus ?? []).map(sku => [
      String(sku.asin).toUpperCase(),
      { brandId: sku.brand_id as string, approved: sku.review_status === 'Approved' }
    ])
  )

  let imported = 0
  let quarantined = 0
  const quarantinedDetail: { poNumber: string; reason: string }[] = []

  for (const order of orders) {
    const plan = planOrder(order, asinMap)

    if (plan.kind === 'quarantine') {
      await client.from('quarantine_orders').upsert(
        {
          po_number: plan.poNumber,
          amazon_order_date: plan.orderDate,
          reason: plan.reason,
          payload: order,
          is_demo: false
        },
        { onConflict: 'po_number,is_demo' }
      )

      quarantined++
      quarantinedDetail.push({ poNumber: plan.poNumber, reason: plan.reason })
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
          is_demo: false
        },
        { onConflict: 'po_number,brand_id,is_demo' }
      )
      .select('id')
      .single()

    if (poError || !po) {
      await client.from('quarantine_orders').upsert(
        {
          po_number: plan.poNumber,
          amazon_order_date: plan.orderDate,
          reason: `Could not save the purchase order: ${poError?.message ?? 'unknown error'}`,
          payload: order,
          is_demo: false
        },
        { onConflict: 'po_number,is_demo' }
      )

      quarantined++
      quarantinedDetail.push({ poNumber: plan.poNumber, reason: poError?.message ?? 'save failed' })
      continue
    }

    // Replace lines rather than append, so re-syncing cannot duplicate them.
    await client.from('purchase_order_lines').delete().eq('po_id', po.id)
    await client.from('purchase_order_lines').insert(
      plan.lines.map(line => ({
        po_id: po.id,
        asin: line.asin,
        units_ordered: line.unitsOrdered,
        units_accepted: 0,
        unit_price_gbp: line.unitPrice,
        is_demo: false
      }))
    )

    imported++
  }

  return NextResponse.json({
    tokenOk: true,
    orderCount: orders.length,
    imported,
    quarantined,
    quarantinedDetail,
    mappedAsins: asinMap.size
  })
}