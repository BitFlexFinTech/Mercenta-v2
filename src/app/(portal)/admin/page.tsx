import { Building2, FileText, Package, Percent, PoundSterling, Undo2 } from 'lucide-react'
import Link from 'next/link'

import { KpiCard } from '@/components/portal/KpiCard'
import { TrendChart } from '@/components/portal/TrendChart'
import { weeklyPoints } from '@/lib/data/chart-series'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  adminKpis,
  formatGBP,
  listBrands,
  listCatalogSkus,
  listClaimCases,
  listPurchaseOrders
} from '@/lib/data/queries'
import { requireAdmin } from '@/lib/data/session'

export const dynamic = 'force-dynamic'

export default async function AdminOverviewPage() {
  const session = await requireAdmin()

  const [orders, claims, brands, skus] = await Promise.all([
    listPurchaseOrders(session),
    listClaimCases(session),
    listBrands(session),
    listCatalogSkus(session)
  ])

  const kpis = adminKpis(orders, claims, brands, skus)
  const toConfirm = orders.filter(o => o.status === 'new')
  const pendingSkus = skus.filter(s => s.review_status === 'Pending Mercenta Review')
  const openClaims = claims.filter(c => c.resolution_status === 'open')

  return (
    <>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Control Tower</h1>
        <p className='text-muted-foreground text-sm'>
          Every brand, every purchase order · {session.isDemo ? 'seeded demo data' : 'live production data'}
        </p>
      </div>

      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3' data-testid='admin-kpi-grid'>
        <KpiCard
          label='Total open PO value'
          value={formatGBP(kpis.totalOpenPoValue, true)}
          hint='Across all brands'
          icon={<PoundSterling className='size-4' />}
          href='/admin'
          testId='admin-kpi-open-po'
        />
        <KpiCard
          label='Wholesale shipped'
          value={formatGBP(kpis.shipped30d, true)}
          hint='Shipped and closed orders'
          icon={<FileText className='size-4' />}
          href='/admin'
          testId='admin-kpi-shipped'
        />
        <KpiCard
          label='Net margin'
          value={formatGBP(kpis.netMargin, true)}
          hint='12% commission less recovered claims'
          icon={<Percent className='size-4' />}
          href='/admin'
          testId='admin-kpi-margin'
        />
        <KpiCard
          label='Active brands'
          value={String(kpis.activeBrands)}
          hint={`${brands.length} brand${brands.length === 1 ? '' : 's'} on the platform`}
          icon={<Building2 className='size-4' />}
          href='/admin/brands'
          testId='admin-kpi-brands'
        />
        <KpiCard
          label='Pending SKU approvals'
          value={String(kpis.pendingSkuApprovals)}
          hint='Waiting for Mercenta review'
          icon={<Package className='size-4' />}
          href='/admin/brands'
          testId='admin-kpi-skus'
        />
        <KpiCard
          label='Open chargebacks'
          value={formatGBP(kpis.openChargebackValue)}
          hint='Open and disputed claims'
          icon={<Undo2 className='size-4' />}
          href='/admin'
          testId='admin-kpi-chargebacks'
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Wholesale by week, all brands</CardTitle>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <p className='text-muted-foreground p-6 text-center text-sm' data-testid='admin-chart-empty'>
              No purchase orders yet — switch to Demo Mode to see the seeded shape, or run Sync Amazon Now.
            </p>
          ) : (
            <TrendChart data={weeklyPoints(orders)} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Urgent action queue</CardTitle>
        </CardHeader>
        <CardContent className='grid gap-2'>
          <QueueLine
            href='/admin'
            label={`${toConfirm.length} purchase order${toConfirm.length === 1 ? '' : 's'} awaiting confirmation`}
          />
          <QueueLine
            href='/admin/brands'
            label={`${pendingSkus.length} SKU${pendingSkus.length === 1 ? '' : 's'} awaiting approval`}
          />
          <QueueLine
            href='/admin'
            label={`${openClaims.length} open chargeback${openClaims.length === 1 ? '' : 's'}`}
          />
          <QueueLine href='/admin/logistics' label='DHL quotes and live shipments' />
        </CardContent>
      </Card>
    </>
  )
}

function QueueLine({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className='hover:bg-muted flex items-center justify-between rounded-md border px-3 py-2 text-sm'
      data-testid='queue-line'
    >
      <span>{label}</span>
      <span className='text-muted-foreground text-xs'>Open →</span>
    </Link>
  )
}