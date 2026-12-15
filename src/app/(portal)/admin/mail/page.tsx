import { MailView } from '@/components/portal/MailView'
import { listEmails } from '@/lib/data/queries'
import { requireAdmin } from '@/lib/data/session'

export const dynamic = 'force-dynamic'

export default async function AdminMailPage() {
  const session = await requireAdmin()
  const emails = await listEmails(session)

  return (
    <>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Mail</h1>
        <p className='text-muted-foreground text-sm'>
          {session.isDemo
            ? 'Demo Mode — sends are recorded only and never leave the building'
            : 'Live Mode — sends go out through Resend'}
        </p>
      </div>
      <MailView emails={emails} fromEmail={process.env.MERCENTA_FROM_EMAIL ?? 'hello@mercenta.co.uk'} />
    </>
  )
}