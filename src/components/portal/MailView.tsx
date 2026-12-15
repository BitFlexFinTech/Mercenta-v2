'use client'

import { useState } from 'react'

import { useRouter } from 'next/navigation'
import { Inbox, Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { AdminEmail } from '@/lib/data/types'

export const TEMPLATES: { key: string; label: string; subject: string; body: string }[] = [
  {
    key: 'portal_invite',
    label: 'Brand Portal Invite',
    subject: 'Your Mercenta Partners portal access',
    body: 'Hello,\n\nYour Mercenta Partners brand portal is ready. Sign in at http://localhost:5185/login with this email address to see your purchase orders, shipments and catalog.\n\nMercenta Partners'
  },
  {
    key: 'new_po_alert',
    label: 'New Amazon PO Alert',
    subject: 'New Amazon UK Purchase Order',
    body: 'Hello,\n\nA new purchase order has been received from Amazon UK Vendor Central. Please confirm the delivery window in the portal.\n\nMercenta Partners'
  },
  {
    key: 'sku_approval',
    label: 'SKU Approval',
    subject: 'Your SKU submission has been approved',
    body: 'Hello,\n\nGood news — your submitted SKU has been approved for Amazon UK listing.\n\nMercenta Partners'
  },
  {
    key: 'loa_request',
    label: 'LOA Request',
    subject: 'Amazon Letter of Authorization required',
    body: 'Hello,\n\nTo list your products on Amazon UK we need a signed Letter of Authorization (LOA). Please reply with the signed document.\n\nMercenta Partners'
  }
]

type Folder = 'inbox' | 'sent' | 'templates'

export function MailView({ emails, fromEmail }: { emails: AdminEmail[]; fromEmail: string }) {
  const [folder, setFolder] = useState<Folder>('sent')
  const [selected, setSelected] = useState<AdminEmail | null>(emails[0] ?? null)
  const [template, setTemplate] = useState(TEMPLATES[0].key)
  const [to, setTo] = useState('')
  const [subject, setSubject] = useState(TEMPLATES[0].subject)
  const [body, setBody] = useState(TEMPLATES[0].body)
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  const applyTemplate = (key: string) => {
    const found = TEMPLATES.find(t => t.key === key)

    setTemplate(key)

    if (found) {
      setSubject(found.subject)
      setBody(found.body)
    }
  }

  const send = async () => {
    setBusy(true)

    try {
      const res = await fetch('/api/mail/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, subject, body, templateKey: template })
      })

      const payload = await res.json()

      if (!res.ok) throw new Error(payload.error ?? 'Send failed')

      toast.success(payload.demo ? 'Demo Mode: recorded only, nothing was sent' : 'Email sent via Resend')
      setTo('')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Send failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className='grid min-h-[560px] gap-4 lg:grid-cols-[180px_minmax(0,1fr)_minmax(0,1.2fr)]'>
      <nav className='grid content-start gap-1 rounded-lg border p-2'>
        {(
          [
            ['inbox', 'Inbox', Inbox],
            ['sent', 'Sent', Send],
            ['templates', 'Templates', Loader2]
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type='button'
            onClick={() => setFolder(key)}
            data-testid={`mail-folder-${key}`}
            className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
              folder === key ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            <Icon className='size-4' />
            {label}
          </button>
        ))}
        <p className='text-muted-foreground mt-2 px-3 text-xs'>From {fromEmail}</p>
      </nav>

      <div className='overflow-hidden rounded-lg border'>
        {folder === 'templates' ? (
          <ul className='divide-y'>
            {TEMPLATES.map(t => (
              <li key={t.key}>
                <button
                  type='button'
                  onClick={() => applyTemplate(t.key)}
                  data-testid={`mail-template-${t.key}`}
                  className='hover:bg-muted w-full px-4 py-3 text-left text-sm'
                >
                  <p className='font-medium'>{t.label}</p>
                  <p className='text-muted-foreground truncate text-xs'>{t.subject}</p>
                </button>
              </li>
            ))}
          </ul>
        ) : emails.length === 0 ? (
          <p className='text-muted-foreground p-6 text-sm' data-testid='mail-list-empty'>
            No {folder} messages for this mode yet.
          </p>
        ) : (
          <ul className='divide-y'>
            {emails.map(email => (
              <li key={email.id}>
                <button
                  type='button'
                  onClick={() => setSelected(email)}
                  data-testid='mail-row'
                  className={`w-full px-4 py-3 text-left text-sm ${selected?.id === email.id ? 'bg-muted' : ''}`}
                >
                  <div className='flex items-center justify-between gap-2'>
                    <span className='truncate font-medium'>{email.to_email}</span>
                    <Badge variant={email.status === 'sent' ? 'secondary' : 'outline'}>{email.status}</Badge>
                  </div>
                  <p className='truncate'>{email.subject}</p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className='grid content-start gap-3 rounded-lg border p-4'>
        {selected && folder === 'sent' ? (
          <>
            <p className='text-sm font-semibold'>{selected.subject}</p>
            <p className='text-muted-foreground text-xs'>
              {selected.from_email} → {selected.to_email}
            </p>
            <p className='whitespace-pre-wrap text-sm'>{selected.body}</p>
          </>
        ) : (
          <>
            <p className='text-sm font-semibold'>Compose</p>
            <div className='grid gap-2'>
              <Label htmlFor='mail-to'>To</Label>
              <Input
                id='mail-to'
                type='email'
                value={to}
                onChange={e => setTo(e.target.value)}
                placeholder='partner@brand.co.uk'
                data-testid='mail-to'
              />
            </div>
            <div className='grid gap-2'>
              <Label htmlFor='mail-template'>Template</Label>
              <select
                id='mail-template'
                value={template}
                onChange={e => applyTemplate(e.target.value)}
                className='border-input h-9 rounded-md border bg-transparent px-3 text-sm'
              >
                {TEMPLATES.map(t => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className='grid gap-2'>
              <Label htmlFor='mail-subject'>Subject</Label>
              <Input id='mail-subject' value={subject} onChange={e => setSubject(e.target.value)} />
            </div>
            <div className='grid gap-2'>
              <Label htmlFor='mail-body'>Body</Label>
              <Textarea id='mail-body' rows={8} value={body} onChange={e => setBody(e.target.value)} />
            </div>
            <Button onClick={send} disabled={busy || !to || !subject} data-testid='mail-send'>
              {busy && <Loader2 className='size-4 animate-spin' />}
              Send
            </Button>
          </>
        )}
      </div>
    </div>
  )
}