import { NextResponse } from 'next/server'
import { z } from 'zod'

import { getPortalSession } from '@/lib/data/session'

const bodySchema = z.object({
  originCountry: z.string().length(2),
  weightKg: z.coerce.number().positive(),
  destination: z.string().min(3),
  dimensions: z.string().regex(/^\d+x\d+x\d+$/i, 'Use the form 120x100x110')
})

const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/i

export async function POST(request: Request) {
  const session = await getPortalSession()

  if (!session) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })

  const parsed = bodySchema.safeParse(await request.json())

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 })
  }

  // Demo Mode must never touch a real carrier API.
  if (session.isDemo) {
    return NextResponse.json({
      environment: 'demo',
      demo: true,
      message: 'Demo Mode — no real DHL request was made. Switch to Live Mode to quote against the DHL test API.'
    })
  }

  const key = process.env.DHL_API_KEY
  const secret = process.env.DHL_API_SECRET
  const account = process.env.DHL_ACCOUNT_NUMBER
  const base = process.env.DHL_BASE_URL

  if (!key || !secret || !base) {
    return NextResponse.json({ error: 'DHL credentials are not configured on the server' }, { status: 500 })
  }

  if (!account) {
    return NextResponse.json({ error: 'DHL account number is not configured' }, { status: 500 })
  }

  const [length, width, height] = parsed.data.dimensions.split('x').map(Number)
  const isPostcode = UK_POSTCODE.test(parsed.data.destination)
  const planned = new Date(Date.now() + 86_400_000).toISOString().replace(/\.\d{3}Z$/, 'GMT+00:00')

  const payload = {
    customerDetails: {
      shipperDetails: {
        postalCode: '0001',
        cityName: 'Johannesburg',
        countryCode: parsed.data.originCountry.toUpperCase()
      },
      receiverDetails: isPostcode
        ? { postalCode: parsed.data.destination.toUpperCase(), cityName: 'Stowmarket', countryCode: 'GB' }
        : { cityName: parsed.data.destination, countryCode: 'GB' }
    },
    accounts: [{ typeCode: 'shipper', number: account }],
    plannedShippingDateAndTime: planned,
    unitOfMeasurement: 'metric',
    isCustomsDeclarable: true,
    packages: [{ weight: parsed.data.weightKg, dimensions: { length, width, height } }]
  }

  try {
    const res = await fetch(`${base}/rates`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`
      },
      body: JSON.stringify(payload),
      cache: 'no-store'
    })

    const body = await res.json()

    if (!res.ok) {
      const detail =
        body?.detail ??
        body?.title ??
        body?.additionalDetails?.[0] ??
        `DHL returned HTTP ${res.status}`

      return NextResponse.json({ error: String(detail) }, { status: 502 })
    }

    const products = (body.products ?? []).map(
      (product: { productName: string; totalPrice: { price: number; priceCurrency: string }[] }) => ({
        name: product.productName,
        totalPrice: product.totalPrice?.[0]?.price ?? 0,
        currency: product.totalPrice?.[0]?.priceCurrency ?? 'GBP'
      })
    )

    return NextResponse.json({ environment: process.env.DHL_ENVIRONMENT ?? 'test', products })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? `Could not reach DHL: ${error.message}` : 'Could not reach DHL' },
      { status: 502 }
    )
  }
}