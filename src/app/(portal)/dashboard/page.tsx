import { FileText, Percent, PoundSterling, Undo2 } from 'lucide-react'

import { EmptyState } from '@/components/portal/EmptyState'
import { KpiCard } from '@/components/portal/KpiCard'
import { TrendChart } from '@/components/portal/TrendChart'
import { weeklyPoints } from '@/lib/data/chart-series'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { brandKpis, formatGBP, listClaimCases, listPurchaseOrders } from '@/lib/data/queries'
import { requireSession } from '@/lib/data/session'

export const dynamic = 'force-dynamic'

export default async function BrandOverviewPage() {
  const session = await requireSession()
  const [orders, claims] = await Promise.all([listPurchaseOrders(session), listClaimCases(session)])
  const kpis = brandKpis(orders, claims)
  const recent = orders.slice(0, 5)

  return (
    <>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Overview</h1>
        <p className='text-muted-foreground text-sm'>
          {session.workspace} · {session.isDemo ? 'Seeded demo data' : 'Live Amazon UK data'}
        </p>
      </div>

      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4' data-testid='kpi-grid'>
        <KpiCard
          label='Open PO value'
          value={formatGBP(kpis.openPoValue, true)}
          hint={`${orders.filter(o => o.status === 'new' || o.status === 'confirmed').length} open orders`}
          icon={<PoundSterling className='size-4' />}
          href='/dashboard/purchase-orders'
          testId='kpi-open-po-value'
        />
        <KpiCard
          label='Shipped revenue'
          value={formatGBP(kpis.shippedRevenue30d, true)}
          hint='Shipped and closed orders'
          icon={<FileText className='size-4' />}
          href='/dashboard/purchase-orders'
          testId='kpi-shipped-revenue'
        />
        <KpiCard
          label='Order fill rate'
          value={`${kpis.fillRate.toFixed(1)}%`}
          hint='Accepted units ÷ ordered units'
          icon={<Percent className='size-4' />}
          href='/dashboard/purchase-orders'
          testId='kpi-fill-rate'
        />
        <KpiCard
          label='Open chargebacks'
          value={formatGBP(kpis.openChargebacks)}
          hint='Open and disputed claims'
          icon={<Undo2 className='size-4' />}
          href='/dashboard/returns-chargebacks'
          testId='kpi-open-chargebacks'
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Weekly purchase orders & wholesale</CardTitle>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <EmptyState
              testId='overview-chart-empty'
              title='No purchase orders to chart yet'
              description='Once Amazon UK sends your first purchase order, the weekly trend appears here. Demo data is not substituted in Live Mode.'
            />
          ) : (
            <TrendChart data={weeklyPoints(orders)} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Amazon UK purchase orders</CardTitle>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <EmptyState
              testId='overview-po-empty'
              title='No live Purchase Orders synced yet'
              description='Nothing has been received from Amazon Vendor Central for this brand. Click Sync Amazon Now in the admin console, or wait for the next scheduled sync.'
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>PO number</TableHead>
                  <TableHead>Order date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className='text-right'>Units</TableHead>
                  <TableHead className='text-right'>Wholesale</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recent.map(po => (
                  <TableRow key={po.id} data-testid='recent-po-row'>
                    <TableCell className='font-medium'>{po.po_number}</TableCell>
                    <TableCell>{po.order_date}</TableCell>
                    <TableCell className='capitalize'>{po.status}</TableCell>
                    <TableCell className='text-right'>
                      {po.accepted_units}/{po.ordered_units}
                    </TableCell>
                    <TableCell className='text-right'>{formatGBP(Number(po.wholesale_total_gbp))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  )
}