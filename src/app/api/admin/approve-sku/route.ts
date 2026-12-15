import { NextResponse } from 'next/server'
import { z } from 'zod'

import { writerFor } from '@/lib/data/queries'
import { getPortalSession } from '@/lib/data/session'

const bodySchema = z.object({
  skuId: z.string().uuid(),
  decision: z.enum(['Approved', 'Rejected'])
})

export async function POST(request: Request) {
  const session = await getPortalSession()

  if (!session) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })
  if (session.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 })

  const parsed = bodySchema.safeParse(await request.json())

  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })

  const client = await writerFor(session)

  const { error } = await client
    .from('catalog_skus')
    .update({ review_status: parsed.data.decision })
    .eq('id', parsed.data.skuId)
    .eq('is_demo', session.isDemo)

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  return NextResponse.json({ ok: true, decision: parsed.data.decision })
}