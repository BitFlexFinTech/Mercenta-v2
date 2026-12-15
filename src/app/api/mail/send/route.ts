import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { z } from 'zod'

import { writerFor } from '@/lib/data/queries'
import { getPortalSession } from '@/lib/data/session'

const bodySchema = z.object({
  to: z.string().email(),
  subject: z.string().min(1).max(200),
  body: z.string().min(1).max(20_000),
  templateKey: z.string().max(60).optional()
})

export async function POST(request: Request) {
  const session = await getPortalSession()

  if (!session) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })
  if (session.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 })

  const parsed = bodySchema.safeParse(await request.json())

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid email' }, { status: 400 })
  }

  const { to, subject, body, templateKey } = parsed.data
  const from = process.env.MERCENTA_FROM_EMAIL ?? 'hello@mercenta.co.uk'
  const client = await writerFor(session)

  // Demo Mode: record the action, send nothing. This is the rule, not a limitation.
  if (session.isDemo) {
    await client.from('admin_emails').insert({
      direction: 'sent',
      from_email: from,
      to_email: to,
      subject,
      body,
      template_key: templateKey ?? null,
      status: 'sent',
      is_demo: true
    })

    return NextResponse.json({ demo: true, message: 'Demo Mode — recorded only, nothing was sent' })
  }

  const apiKey = process.env.RESEND_API_KEY

  if (!apiKey) {
    return NextResponse.json({ error: 'RESEND_API_KEY is not configured on the server' }, { status: 500 })
  }

  const resend = new Resend(apiKey)

  const { data, error } = await resend.emails.send({
    from: `Mercenta Partners <${from}>`,
    to,
    subject,
    text: body
  })

  await client.from('admin_emails').insert({
    direction: 'sent',
    from_email: from,
    to_email: to,
    subject,
    body,
    template_key: templateKey ?? null,
    status: error ? 'failed' : 'sent',
    provider_id: data?.id ?? null,
    is_demo: false
  })

  if (error) return NextResponse.json({ error: error.message }, { status: 502 })

  return NextResponse.json({ demo: false, id: data?.id })
}