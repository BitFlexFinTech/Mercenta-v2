import { NextResponse } from 'next/server'

import { getPortalSession } from '@/lib/data/session'

const LWA_URL = 'https://api.amazon.com/auth/o2/token'

/**
 * Amazon SP-API sync. Two honest steps:
 *   1. exchange the refresh token for an access token (proves the credential works)
 *   2. ask Vendor Central for recent purchase orders and report what comes back
 *
 * It deliberately does NOT write purchase orders yet: an Amazon vendor order carries no
 * Mercenta brand_id, and guessing one would put another brand's order in front of a partner.
 * The ASIN -> brand mapping is recorded as outstanding work in PRODUCTION_READINESS.md.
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

  // 1. LWA token exchange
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

  // 2. Vendor Central purchase orders, last 30 days
  const createdAfter = new Date(Date.now() - 30 * 86_400_000).toISOString()
  const ordersUrl = `${host}/vendor/orders/v1/purchaseOrders?createdAfter=${encodeURIComponent(createdAfter)}&pageSize=50`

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

    const orders = ordersBody?.payload?.orders ?? []

    return NextResponse.json({
      tokenOk: true,
      ordersHttp: ordersRes.status,
      orderCount: orders.length,
      sample: orders.slice(0, 3).map((order: { purchaseOrderNumber?: string; orderDetails?: { purchaseOrderDate?: string } }) => ({
        purchaseOrderNumber: order.purchaseOrderNumber,
        purchaseOrderDate: order.orderDetails?.purchaseOrderDate
      })),
      note:
        'Orders are reported, not imported: Amazon vendor orders carry no Mercenta brand_id, so importing them would risk showing one brand another brand’s order.'
    })
  } catch (error) {
    return NextResponse.json(
      { tokenOk: true, error: error instanceof Error ? error.message : 'Could not reach Amazon' },
      { status: 502 }
    )
  }
}