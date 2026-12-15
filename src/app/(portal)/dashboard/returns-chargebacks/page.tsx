import { Undo2 } from 'lucide-react'

import { ClaimsView } from '@/components/portal/ClaimsView'
import { KpiCard } from '@/components/portal/KpiCard'
import { formatGBP, listClaimCases } from '@/lib/data/queries'
import { requireSession } from '@/lib/data/session'

export const dynamic = 'force-dynamic'

export default async function ReturnsChargebacksPage() {
  const session = await requireSession()
  const claims = await listClaimCases(session)

  const open = claims.filter(c => c.resolution_status === 'open')
  const disputed = claims.filter(c => c.resolution_status === 'disputed')
  const recovered = claims.filter(c => c.resolution_status === 'recovered')
  const total = (list: typeof claims) => list.reduce((sum, c) => sum + Number(c.amount_gbp), 0)

  return (
    <>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Returns & Chargebacks</h1>
        <p className='text-muted-foreground text-sm'>Shortages, returns and co-op claims raised by Amazon UK</p>
      </div>

      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4' data-testid='claim-kpis'>
        <KpiCard
          label='Open claims'
          value={formatGBP(total(open))}
          hint={`${open.length} awaiting action`}
          icon={<Undo2 className='size-4' />}
          href='/dashboard/returns-chargebacks'
          testId='kpi-claims-open'
        />
        <KpiCard
          label='Disputed'
          value={formatGBP(total(disputed))}
          hint={`${disputed.length} under dispute`}
          icon={<Undo2 className='size-4' />}
          href='/dashboard/returns-chargebacks'
          testId='kpi-claims-disputed'
        />
        <KpiCard
          label='Recovered'
          value={formatGBP(total(recovered))}
          hint={`${recovered.length} won back`}
          icon={<Undo2 className='size-4' />}
          href='/dashboard/returns-chargebacks'
          testId='kpi-claims-recovered'
        />
        <KpiCard
          label='Total claims'
          value={formatGBP(total(claims))}
          hint={`${claims.length} claim${claims.length === 1 ? '' : 's'} in total`}
          icon={<Undo2 className='size-4' />}
          href='/dashboard/returns-chargebacks'
          testId='kpi-claims-total'
        />
      </div>

      <ClaimsView claims={claims} />
    </>
  )
}